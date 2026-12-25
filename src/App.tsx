import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  INITIAL_COLLECTIONS,
  INITIAL_FONTS,
  INITIAL_SIGHTINGS,
  INITIAL_WATCHED_FOLDERS,
  MAC_SYSTEM_FONTS,
  STARTER_IDS,
} from './data/satoriData';
import type {
  CatalogEntry,
  FontCollection,
  FontItem,
  MacSystemFont,
  NavRoute,
  SightingCard,
  ThemeMode,
  WatchedFolder,
} from './types';
import { Sidebar } from './components/Sidebar';
import { LibraryView } from './components/LibraryView';
import { SpecimenView } from './components/SpecimenView';
import { playToggleChime, playHoverTick, playClickDetent, playStepTick } from './utils/sound';
import { normalizeFamilyName, parseLocalFontMetadata, resolveBatchFamilyName } from './utils/fontParser';
import { fetchWebFontMetadata } from './utils/webMetadata';
import { CompareView } from './components/CompareView';
import { PairingLabView } from './components/PairingLabView';
import { SightingsView } from './components/SightingsView';
import { ImportView } from './components/ImportView';
import { CollectionsView } from './components/CollectionsView';
import { CaptureView } from './components/CaptureView';
import { SettingsView } from './components/SettingsView';
import { TypeGuideView } from './components/TypeGuideView';
import { EmptyStateView } from './components/EmptyStateView';
import { CommandPalette } from './components/CommandPalette';
import { OnboardingView } from './components/OnboardingView';

const STORAGE_KEY = 'satori_app_state_v1';
const ONBOARDED_KEY = 'satori_onboarded_v1';

export const App: React.FC = () => {
  const [fonts, setFonts] = useState<FontItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.fonts) && parsed.fonts.length > 0) {
          // Auto-merge any previously split local font entries (e.g. "new-display-medium" + "new-display-extra-bold")
          const merged = new Map<string, FontItem>();
          for (const item of parsed.fonts as FontItem[]) {
            if (!item.isCustomLocal) {
              merged.set(item.id, item);
              continue;
            }
            const normName = normalizeFamilyName(item.name);
            const key = `local-group-${normName.toLowerCase()}`;
            const rawLabel = item.name.trim();
            const lowerRaw = rawLabel.toLowerCase();
            const isItalic = /italic|oblique/i.test(lowerRaw);
            const w = item.weights?.[0] ?? 400;
            const itemStyles =
              item.styles && item.styles.length > 0
                ? item.styles
                : [{ label: rawLabel.replace(new RegExp(`^${normName}\\s*[-_ ]*`, 'i'), '').trim() || `${w}${isItalic ? ' Italic' : ''}`, weight: w, style: (isItalic ? 'italic' : 'normal') as 'normal' | 'italic' }];

            const existing = merged.get(key);
            if (existing) {
              const weights = Array.from(new Set([...existing.weights, ...item.weights])).sort((a, b) => a - b);
              const axes = Array.from(new Set([...existing.axes, ...item.axes]));
              const styleMap = new Map<string, { label: string; weight: number; style: 'normal' | 'italic' }>();
              for (const s of [...(existing.styles ?? []), ...itemStyles]) {
                styleMap.set(s.label, s);
              }
              const styles = Array.from(styleMap.values()).sort((a, b) =>
                a.weight !== b.weight ? a.weight - b.weight : a.style.localeCompare(b.style),
              );
              merged.set(key, { ...existing, weights, axes, styles });
            } else {
              merged.set(key, {
                ...item,
                name: normName,
                cssFamily: `'${item.name}', '${normName}', 'Inter', sans-serif`,
                styles: itemStyles,
              });
            }
          }
          return Array.from(merged.values());
        }
      }
    } catch {}
    return INITIAL_FONTS;
  });

  const [collections, setCollections] = useState<FontCollection[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.collections) && parsed.collections.length > 0) {
          const legacySwatchNames = new Set([
            'Espresso',
            'Kraft Bag',
            'Oat Cream',
            'Warm Rag',
            'Stone',
            'Archive',
            'Blueprint',
            'Graphite',
          ]);
          const byId = new Map(INITIAL_COLLECTIONS.map((c) => [c.id, c]));
          return parsed.collections.map((c: FontCollection) => {
            const fresh = byId.get(c.id);
            const hasLegacySwatch = Array.isArray(c.swatches) && c.swatches.some((sw) => legacySwatchNames.has(sw.name));
            if (fresh && hasLegacySwatch) return fresh;
            return c;
          });
        }
      }
    } catch {}
    return INITIAL_COLLECTIONS;
  });

  const [sightings, setSightings] = useState<SightingCard[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.sightings) && parsed.sightings.length > 0) return parsed.sightings;
      }
    } catch {}
    return INITIAL_SIGHTINGS;
  });

  const [watchedFolders, setWatchedFolders] = useState<WatchedFolder[]>(INITIAL_WATCHED_FOLDERS);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('satori_theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {}
    return 'dark';
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true,
  );
  const [route, setRoute] = useState<NavRoute>('library');
  const [activeClassFilter, setActiveClassFilter] = useState('');
  const [selectedFontId, setSelectedFontId] = useState<string>('space-grotesk');
  const [compareSeedFontId, setCompareSeedFontId] = useState<string>('space-grotesk');
  const [pairingSeedFontId, setPairingSeedFontId] = useState<string>('space-grotesk');
  const [backTarget, setBackTarget] = useState<{ route: NavRoute; fontId?: string; label: string } | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('coffee-brand');
  const [importInitialTab, setImportInitialTab] = useState<'catalog' | 'local' | 'mac'>('catalog');
  const [autoLookalike, setAutoLookalike] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('satori_sound');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDED_KEY) !== 'true';
    } catch {}
    return true;
  });
  const [commandOpen, setCommandOpen] = useState(false);
  const [pendingRemoveIds, setPendingRemoveIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);

  const effectiveTheme: 'dark' | 'light' =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    try {
      localStorage.setItem('satori_theme', theme);
    } catch {}
  }, [theme, effectiveTheme]);

  useEffect(() => {
    try {
      localStorage.setItem('satori_sound', String(soundEnabled));
    } catch {}
  }, [soundEnabled]);

  // Consistent delegated tactile sound for every header control and every range slider across all views.
  useEffect(() => {
    if (!soundEnabled) return;
    let lastHoveredEl: Element | null = null;
    const HEADER_SELECTOR = 'header button, header select, header [role="button"], header .satori-btn';

    const onPointerOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const control = target?.closest?.(HEADER_SELECTOR) ?? null;
      if (control && control !== lastHoveredEl && !(control as HTMLButtonElement).disabled) {
        lastHoveredEl = control;
        playHoverTick(true);
      } else if (!control) {
        lastHoveredEl = null;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const control = target?.closest?.(HEADER_SELECTOR) ?? null;
      if (control && !(control as HTMLButtonElement).disabled) {
        playClickDetent(true);
      }
    };

    const onInput = (e: Event) => {
      const target = e.target as HTMLInputElement | null;
      if (target?.tagName === 'INPUT' && target.type === 'range') {
        playStepTick(true);
      }
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('input', onInput, true);
    return () => {
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('input', onInput, true);
    };
  }, [soundEnabled]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ fonts, collections, sightings }));
    } catch {}
  }, [fonts, collections, sightings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setRoute('settings');
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setPendingRemoveIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Keep latest capture handler in a ref so Electron IPC subscribes once with zero stale closures.
  const captureHandlerRef = useRef<((payload: Record<string, unknown>) => void) | null>(null);
  captureHandlerRef.current = (payload: Record<string, unknown>) => {
    const domain = String(payload.domain ?? 'captured-site.example');
    const primaryName = String(payload.primaryName ?? 'Fraunces');
    const secondaryName = String(payload.secondaryName ?? 'DM Sans');
    const rawSource = String(payload.source ?? 'CHROME').toUpperCase();
    const validSources: SightingCard['source'][] = ['AURA', 'CHROME', 'BRAVE', 'ARC', 'EDGE', 'EXT'];
    const source = validSources.includes(rawSource as SightingCard['source'])
      ? (rawSource as SightingCard['source'])
      : 'EXT';
    handleSimulateCapture(domain, primaryName, secondaryName, {
      url: String(payload.url ?? `https://${domain}`),
      source,
      primarySize: Number(payload.primarySize) || 48,
      primaryWeight: Number(payload.primaryWeight) || 600,
      primaryTracking: String(payload.primaryTracking ?? '-0.02em'),
      headline: payload.headline ? String(payload.headline) : undefined,
      snippet: payload.snippet ? String(payload.snippet) : undefined,
      primaryStack: payload.primaryStack ? String(payload.primaryStack) : undefined,
      secondaryStack: payload.secondaryStack ? String(payload.secondaryStack) : undefined,
    });
  };

  // Electron localhost bridge real capture subscription (Chrome, Brave, Arc, Edge, Aura extension)
  useEffect(() => {
    if (!window.satoriBridge?.onCaptureReceived) return;
    return window.satoriBridge.onCaptureReceived((payload) => {
      captureHandlerRef.current?.(payload);
    });
  }, []);

  const notify = (msg: string) => {
    const id = Date.now();
    setToast({ id, msg });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2600);
  };

  const classCounts = useMemo(
    () => ({
      sans: fonts.filter((f) => f.category === 'Sans-Serif').length,
      serif: fonts.filter((f) => f.category === 'Serif').length,
      mono: fonts.filter((f) => f.category === 'Monospace').length,
      display: fonts.filter((f) => f.category === 'Display').length,
    }),
    [fonts],
  );

  const collectionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of collections) {
      map[c.id] = fonts.filter((f) => f.collectionIds.includes(c.id)).length;
    }
    return map;
  }, [collections, fonts]);

  const captureReturnTarget = () => {
    if (route === 'specimen') {
      const f = fonts.find((x) => x.id === selectedFontId);
      return { route: 'specimen' as NavRoute, fontId: selectedFontId, label: f?.name ?? 'Specimen' };
    }
    if (route === 'library') return { route: 'library' as NavRoute, label: 'Library' };
    if (route === 'favorites') return { route: 'favorites' as NavRoute, label: 'Favorites' };
    if (route === 'active') return { route: 'active' as NavRoute, label: 'Active' };
    if (route === 'sightings') return { route: 'sightings' as NavRoute, label: 'Sightings' };
    if (route === 'collections') return { route: 'collections' as NavRoute, label: 'Collections' };
    return null;
  };

  const handleNavigate = (r: NavRoute, colId?: string) => {
    if (colId) setSelectedCollectionId(colId);
    setBackTarget(null);
    setRoute(r);
  };

  const handleOpenSpecimen = (fontId: string) => {
    setSelectedFontId(fontId);
    setRoute('specimen');
  };

  const handleOpenCompare = (fontId?: string) => {
    setBackTarget(captureReturnTarget());
    if (fontId) setCompareSeedFontId(fontId);
    setRoute('compare');
  };

  const handleOpenPairing = (fontId?: string) => {
    setBackTarget(captureReturnTarget());
    if (fontId) setPairingSeedFontId(fontId);
    setRoute('pairing');
  };

  const handleGoBack = () => {
    if (backTarget) {
      if (backTarget.route === 'specimen' && backTarget.fontId) {
        setSelectedFontId(backTarget.fontId);
      }
      setRoute(backTarget.route);
      setBackTarget(null);
    } else {
      setRoute('library');
    }
  };

  const handleToggleFavorite = (fontId: string) => {
    setFonts((prev) =>
      prev.map((f) => {
        if (f.id !== fontId) return f;
        const next = !f.favorite;
        notify(next ? `Added ${f.name} to Favorites` : `Removed ${f.name} from Favorites`);
        return { ...f, favorite: next };
      }),
    );
  };

  const handleToggleActiveMac = (fontId: string) => {
    const target = fonts.find((f) => f.id === fontId);
    if (!target) return;
    const nextActive = !target.activeOnMac;
    if (window.satoriBridge?.toggleMacActivation) {
      window.satoriBridge.toggleMacActivation({
        familySlug: target.name.toLowerCase().replace(/\s+/g, '-'),
        activate: nextActive,
      });
    }
    setFonts((prev) => prev.map((f) => (f.id === fontId ? { ...f, activeOnMac: nextActive } : f)));
    notify(
      nextActive
        ? `Activated ${target.name} on Mac (~/Library/Fonts/Satori)`
        : `Deactivated ${target.name} from Mac Font Book`,
    );
  };

  const handleRemoveFont = (fontId: string) => {
    setPendingRemoveIds([fontId]);
  };

  const handleBulkRemoveFonts = (fontIds: string[]) => {
    if (fontIds.length === 0) return;
    setPendingRemoveIds(fontIds);
  };

  const handleMergeFonts = (fontIds: string[]) => {
    const picked = fonts.filter((f) => fontIds.includes(f.id));
    if (picked.length < 2) return;
    const primary = picked.reduce((a, b) => (a.name.length <= b.name.length ? a : b));
    const weights = Array.from(new Set(picked.flatMap((f) => f.weights))).sort((a, b) => a - b);
    const axes = Array.from(new Set(picked.flatMap((f) => f.axes)));
    const styleMap = new Map<string, { label: string; weight: number; style: 'normal' | 'italic' }>();
    for (const f of picked) {
      const entries =
        f.styles && f.styles.length > 0
          ? f.styles
          : [{ label: f.name, weight: f.weights[0] ?? 400, style: (f.axes.includes('ITAL') ? 'italic' : 'normal') as 'normal' | 'italic' }];
      for (const st of entries) {
        const cleanLabel = st.label.trim() || f.name;
        styleMap.set(`${cleanLabel}-${st.weight}-${st.style}`, { ...st, label: cleanLabel });
      }
    }
    const styles = Array.from(styleMap.values()).sort((a, b) =>
      a.weight !== b.weight ? a.weight - b.weight : a.style.localeCompare(b.style),
    );
    const removeIds = new Set(picked.filter((f) => f.id !== primary.id).map((f) => f.id));
    const mergedItem: FontItem = {
      ...primary,
      weights,
      axes,
      styles,
      glyphCount: Math.max(...picked.map((f) => f.glyphCount)),
    };
    setFonts((prev) => prev.filter((f) => !removeIds.has(f.id)).map((f) => (f.id === primary.id ? mergedItem : f)));
    notify(`Merged ${picked.length} entries into "${primary.name}" (${styles.length} styles)`);
  };

  const handleFetchWebMetadata = async (fontId: string) => {
    const target = fonts.find((f) => f.id === fontId);
    if (!target) return;
    const info = await fetchWebFontMetadata(target);
    setFonts((prev) =>
      prev.map((f) =>
        f.id === fontId
          ? {
              ...f,
              foundry: info.foundry,
              designer: info.designer,
              category: info.category,
              license: info.license,
              weights: info.weights.length > 0 ? info.weights : f.weights,
              axes: Array.from(new Set([...f.axes, ...info.axes])),
              story: info.story,
              industries: info.industries,
              tone: info.tone,
              lookalikes: info.lookalikes,
              pairings: info.pairings,
              tagline: `${info.name} — ${info.foundry} · ${info.license}.`,
            }
          : f,
      ),
    );
    notify(
      info.matchedFrom === 'fontsource'
        ? `Updated ${target.name} from Fontsource with free lookalikes`
        : info.matchedFrom === 'curated'
          ? `Matched ${target.name} lineage & loaded free lookalikes`
          : `Added closest free ${info.category.toLowerCase()} lookalikes for ${target.name}`,
    );
  };

  const confirmRemoveFont = () => {
    if (pendingRemoveIds.length === 0) return;
    const toRemove = fonts.filter((f) => pendingRemoveIds.includes(f.id));
    setPendingRemoveIds([]);
    if (toRemove.length === 0) return;
    for (const target of toRemove) {
      if (target.activeOnMac && window.satoriBridge?.toggleMacActivation) {
        window.satoriBridge.toggleMacActivation({
          familySlug: target.name.toLowerCase().replace(/\s+/g, '-'),
          activate: false,
        });
      }
    }
    const removeSet = new Set(toRemove.map((f) => f.id));
    setFonts((prev) => prev.filter((f) => !removeSet.has(f.id)));
    if (removeSet.has(selectedFontId) && route === 'specimen') {
      setRoute('library');
    }
    notify(
      toRemove.length === 1
        ? `Removed ${toRemove[0].name} from Satori`
        : `Removed ${toRemove.length} fonts from Satori`,
    );
  };

  const handleAddFontFromCatalog = (entry: CatalogEntry, activateOnMac: boolean) => {
    if (window.satoriBridge?.downloadFreeFamily) {
      window.satoriBridge.downloadFreeFamily({
        familyName: entry.name,
        familySlug: entry.id,
      });
    }
    const newFont: FontItem = {
      id: entry.id,
      name: entry.name,
      cssFamily: entry.cssFamily,
      foundry: entry.foundry,
      designer: entry.foundry,
      year: 2023,
      category: entry.category,
      origin: entry.source,
      license: entry.license,
      weights: [400, 500, 600, 700],
      axes: entry.variable ? ['WGHT'] : [],
      glyphCount: 640,
      upm: 1000,
      capHeight: 702,
      xHeight: 516,
      sizeMb: entry.sizeMb,
      activeOnMac: activateOnMac,
      favorite: false,
      collectionIds: [],
      tagline: entry.description,
      story: `${entry.name} was selectively downloaded from ${entry.source} into Satori's managed font store without syncing unrelated catalog families.`,
      industries: ['Product UI', 'Editorial Web', 'Brand Systems'],
      tone: ['CURATED', 'OPT-IN', entry.category.toUpperCase()],
      pairings: [
        { name: 'Editorial Contrast', fontId: 'newsreader', role: 'Serif Partner', desc: 'Crisp balance for long-form sections.' },
      ],
      lookalikes: [{ name: 'Inter', fontId: 'inter', score: 90, note: 'Neutral fallback' }],
    };
    setFonts((prev) => (prev.some((f) => f.id === newFont.id) ? prev : [newFont, ...prev]));
    notify(`Downloaded ${entry.name} (${entry.sizeMb}) into Satori`);
  };

  const handleImportLocalFiles = async (files: FileList | File[]) => {
    const fontFiles = Array.from(files).filter((f) => /\.(ttf|otf|woff2|woff)$/i.test(f.name));
    if (fontFiles.length === 0) {
      notify('No .ttf, .otf, .woff2, or .woff font files found in selection');
      return;
    }

    // Pass 1: Read binary OpenType metadata from every file BEFORE grouping or rendering
    const parsedBatch: Array<{
      file: File;
      buffer: ArrayBuffer;
      meta: ReturnType<typeof parseLocalFontMetadata>;
    }> = [];

    for (const file of fontFiles) {
      const buffer = await file.arrayBuffer();
      const meta = parseLocalFontMetadata(file.name, buffer.slice(0));
      parsedBatch.push({ file, buffer, meta });
    }

    // Pass 2: Cross-check all normalized names in this batch against each other & existing Satori families
    const allNormalizedNames = parsedBatch.map((p) => p.meta.familyName);
    const existingFamilyNames = fonts.map((f) => f.name);

    const groups = new Map<
      string,
      {
        familyName: string;
        foundry: string;
        designer: string;
        license: string;
        description: string;
        category: FontItem['category'];
        upm: number;
        capHeight: number;
        xHeight: number;
        glyphCount: number;
        year: number;
        axes: Set<string>;
        weights: Set<number>;
        stylesMap: Map<string, { label: string; weight: number; style: 'normal' | 'italic' }>;
        hasItalic: boolean;
        totalBytes: number;
        fileNames: string[];
      }
    >();

    for (const { file, buffer, meta } of parsedBatch) {
      const { familyName, extraStyleLabel } = resolveBatchFamilyName(
        meta.familyName,
        allNormalizedNames,
        existingFamilyNames,
      );
      const key = familyName.toLowerCase();
      const displayStyleLabel = extraStyleLabel
        ? `${extraStyleLabel} ${meta.subfamily}`.replace(/\s+/g, ' ').trim()
        : meta.subfamily;

      try {
        const face = new FontFace(familyName, buffer, {
          weight: String(meta.weight),
          style: meta.style,
        });
        await face.load();
        document.fonts.add(face);
      } catch {
        // Still group metadata gracefully if a font binary can't load in Chromium
      }

      const existing = groups.get(key);
      if (existing) {
        existing.weights.add(meta.weight);
        existing.stylesMap.set(displayStyleLabel, {
          label: displayStyleLabel,
          weight: meta.weight,
          style: meta.style,
        });
        if (meta.style === 'italic') existing.hasItalic = true;
        meta.axes.forEach((ax) => existing.axes.add(ax));
        if (meta.glyphCount > existing.glyphCount) existing.glyphCount = meta.glyphCount;
        if (existing.foundry === 'Local Import' && meta.foundry !== 'Local Import') existing.foundry = meta.foundry;
        if (existing.license === 'Local File' && meta.license !== 'Local File') existing.license = meta.license;
        if (!existing.description && meta.description) existing.description = meta.description;
        existing.totalBytes += file.size;
        existing.fileNames.push(file.name);
      } else {
        groups.set(key, {
          familyName,
          foundry: meta.foundry,
          designer: meta.designer,
          license: meta.license,
          description: meta.description,
          category: meta.categoryGuess,
          upm: meta.upm,
          capHeight: meta.capHeight,
          xHeight: meta.xHeight,
          glyphCount: meta.glyphCount,
          year: meta.year,
          axes: new Set(meta.axes),
          weights: new Set([meta.weight]),
          stylesMap: new Map([
            [displayStyleLabel, { label: displayStyleLabel, weight: meta.weight, style: meta.style }],
          ]),
          hasItalic: meta.style === 'italic',
          totalBytes: file.size,
          fileNames: [file.name],
        });
      }
    }

    let createdFamilies = 0;
    let mergedFamilies = 0;

    setFonts((prev) => {
      const next = [...prev];
      for (const [key, grp] of groups.entries()) {
        const sortedWeights = Array.from(grp.weights).sort((a, b) => a - b);
        const sortedStyles = Array.from(grp.stylesMap.values()).sort((a, b) =>
          a.weight !== b.weight ? a.weight - b.weight : a.style.localeCompare(b.style),
        );
        const axesList = Array.from(grp.axes);
        if (grp.hasItalic && !axesList.includes('ITAL')) axesList.push('ITAL');

        const totalSizeLabel =
          grp.totalBytes >= 1024 * 1024
            ? `${(grp.totalBytes / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(grp.totalBytes / 1024))} KB`;

        const existingIdx = next.findIndex((f) => f.name.toLowerCase() === key);
        if (existingIdx >= 0) {
          const prevFont = next[existingIdx];
          const mergedWeights = Array.from(new Set([...prevFont.weights, ...sortedWeights])).sort((a, b) => a - b);
          const mergedAxes = Array.from(new Set([...prevFont.axes, ...axesList]));
          next[existingIdx] = {
            ...prevFont,
            foundry: prevFont.foundry === 'Local Import' ? grp.foundry : prevFont.foundry,
            designer: prevFont.designer === 'Unknown' ? grp.designer : prevFont.designer,
            license: prevFont.license === 'Local File' ? grp.license : prevFont.license,
            weights: mergedWeights,
            styles: Array.from(
              new Map(
                [...(prevFont.styles ?? []), ...sortedStyles].map((s) => [s.label, s]),
              ).values(),
            ).sort((a, b) => (a.weight !== b.weight ? a.weight - b.weight : a.style.localeCompare(b.style))),
            axes: mergedAxes,
            upm: grp.upm || prevFont.upm,
            capHeight: grp.capHeight || prevFont.capHeight,
            xHeight: grp.xHeight || prevFont.xHeight,
            glyphCount: grp.glyphCount || prevFont.glyphCount,
            sizeMb: totalSizeLabel,
          };
          mergedFamilies += 1;
        } else {
          createdFamilies += 1;
          next.unshift({
            id: `local-${key.replace(/\s+/g, '-')}-${Date.now()}`,
            name: grp.familyName,
            cssFamily: `'${grp.familyName}', 'Inter', sans-serif`,
            foundry: grp.foundry,
            designer: grp.designer,
            year: grp.year,
            category: grp.category,
            origin: 'Local Disk',
            license: grp.license,
            weights: sortedWeights,
            styles: sortedStyles,
            axes: axesList,
            glyphCount: grp.glyphCount || 0,
            upm: grp.upm,
            capHeight: grp.capHeight,
            xHeight: grp.xHeight,
            sizeMb: totalSizeLabel,
            activeOnMac: false,
            favorite: true,
            collectionIds: [],
            tagline:
              grp.description ||
              `${grp.familyName} by ${grp.foundry} — ${grp.fileNames.length} ${grp.fileNames.length === 1 ? 'file' : 'files'} (${sortedWeights.join(', ')}).`,
            story:
              grp.description ||
              `Parsed directly from OpenType tables (${grp.fileNames.join(', ')}). Foundry: ${grp.foundry}. Designer: ${grp.designer}. License: ${grp.license}.`,
            industries: ['Local Project', 'Custom Library'],
            tone: ['LOCAL', grp.category.toUpperCase()],
            pairings: [],
            lookalikes: [],
            isCustomLocal: true,
          });
        }
      }
      return next;
    });

    const famCount = groups.size;
    notify(
      `Imported ${fontFiles.length} ${fontFiles.length === 1 ? 'file' : 'files'} into ${famCount} ${famCount === 1 ? 'family' : 'families'} with OpenType metadata` +
        (mergedFamilies > 0 ? ` (${mergedFamilies} updated)` : createdFamilies > 0 ? '' : ''),
    );
    setRoute('library');
  };

  const handleImportMacFonts = (picked: MacSystemFont[]) => {
    let addedCount = 0;
    setFonts((prev) => {
      const next = [...prev];
      for (const m of picked) {
        if (!next.some((f) => f.name.toLowerCase() === m.name.toLowerCase())) {
          addedCount += 1;
          next.unshift({
            id: m.id,
            name: m.name,
            cssFamily: m.cssFamily,
            foundry: m.source === 'user' ? 'Installed on Mac' : 'macOS Opt-In',
            designer: m.source === 'user' ? 'Local Font' : 'System Foundry',
            year: 2024,
            category: m.category,
            origin: 'Mac Opt-In',
            license: m.source === 'user' ? 'User Installed' : 'macOS System',
            weights: [400, 600, 700],
            axes: [],
            glyphCount: 460,
            upm: 1000,
            capHeight: 700,
            xHeight: 510,
            sizeMb: m.source === 'user' ? 'Local' : 'System',
            activeOnMac: true,
            favorite: false,
            collectionIds: [],
            tagline: m.note,
            story: `Explicitly opted in from ${m.path} via Satori's Mac font browser.`,
            industries: ['Classic Editorial', 'Product UI'],
            tone: ['OPT-IN', 'MAC'],
            pairings: [],
            lookalikes: [],
          });
        }
      }
      return next;
    });
    notify(
      addedCount > 0
        ? `Added ${addedCount} selected Mac font${addedCount > 1 ? 's' : ''} to Satori`
        : 'Selected Mac fonts are already inside Satori',
    );
    setRoute('library');
  };

  const handleAddWatchedFolder = (folderPath: string) => {
    if (watchedFolders.some((w) => w.path === folderPath)) {
      notify('That folder is already linked');
      return;
    }
    setWatchedFolders((prev) => [
      { id: `wf-${Date.now()}`, path: folderPath, familyCount: 8, mode: 'AUTO', status: 'Watching live' },
      ...prev,
    ]);
    notify(`Linked custom folder ${folderPath}`);
  };

  const handleCreateCollection = (name: string) => {
    const id = `col-${Date.now()}`;
    setCollections((prev) => [
      ...prev,
      {
        id,
        name,
        color: '#E63329',
        description: `Curated typeface group for ${name}.`,
        swatches: [
          { name: 'Signal Red', bg: '#E63329', ink: '#FFFFFF', accent: '#FFFFFF' },
          { name: 'Obsidian', bg: '#060606', ink: '#F4F4F6', accent: '#E63329' },
          { name: 'Cool Mist', bg: '#F1F2F5', ink: '#060606', accent: '#E63329' },
          { name: 'Electric Blue', bg: '#1D4ED8', ink: '#FFFFFF', accent: '#DBEAFE' },
        ],
      },
    ]);
    setSelectedCollectionId(id);
    notify(`Created collection "${name}"`);
  };

  const handleDeleteCollectionSwatch = (collectionId: string, swatchName: string) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, swatches: c.swatches.filter((sw) => sw.name !== swatchName) }
          : c,
      ),
    );
    notify(`Removed swatch "${swatchName}"`);
  };

  const handleToggleCollectionMac = (collectionId: string, activate: boolean) => {
    setFonts((prev) =>
      prev.map((f) => (f.collectionIds.includes(collectionId) ? { ...f, activeOnMac: activate } : f)),
    );
    const col = collections.find((c) => c.id === collectionId);
    notify(
      activate
        ? `Activated all fonts in ${col?.name ?? 'collection'} on Mac`
        : `Deactivated all fonts in ${col?.name ?? 'collection'}`,
    );
  };

  const prettifyCapturedName = (raw: string) => {
    const cleaned = (raw || '').replace(/['"]/g, '').trim();
    if (!cleaned) return 'Unknown';
    if (cleaned === cleaned.toLowerCase() && (cleaned.includes('-') || cleaned.includes('_'))) {
      return cleaned
        .split(/[-_]+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
    return cleaned;
  };

  const handleSimulateCapture = (
    domain: string,
    primaryName: string,
    secondaryName: string,
    extra?: {
      url?: string;
      source?: SightingCard['source'];
      primarySize?: number;
      primaryWeight?: number;
      primaryTracking?: string;
      headline?: string;
      snippet?: string;
      primaryStack?: string;
      secondaryStack?: string;
    },
  ) => {
    const cleanPrimary = prettifyCapturedName(primaryName);
    const cleanSecondary = prettifyCapturedName(secondaryName);
    const matchPrimary = fonts.find(
      (f) => f.name.toLowerCase() === primaryName.toLowerCase() || f.name.toLowerCase() === cleanPrimary.toLowerCase(),
    );
    const matchSecondary = fonts.find(
      (f) => f.name.toLowerCase() === secondaryName.toLowerCase() || f.name.toLowerCase() === cleanSecondary.toLowerCase(),
    );
    const source = extra?.source ?? 'EXT';
    const newCard: SightingCard = {
      id: `sig-${Date.now()}`,
      domain,
      url: extra?.url ?? `https://${domain}`,
      source,
      industry: 'Web Capture',
      capturedAt: 'just now',
      primaryFontId: matchPrimary?.id ?? `missing-${cleanPrimary.toLowerCase().replace(/\s+/g, '-')}`,
      primaryName: cleanPrimary,
      primaryCss: extra?.primaryStack ?? matchPrimary?.cssFamily ?? `'${cleanPrimary}', sans-serif`,
      primaryWeight: extra?.primaryWeight ?? 600,
      primarySize: extra?.primarySize ?? 54,
      primaryTracking: extra?.primaryTracking ?? '-0.02em',
      secondaryName: cleanSecondary,
      secondaryCss: extra?.secondaryStack ?? matchSecondary?.cssFamily ?? `'${cleanSecondary}', sans-serif`,
      headline: extra?.headline ?? `Captured from ${domain}`,
      snippet: extra?.snippet ?? `Detected ${cleanPrimary} + ${cleanSecondary} via Satori Extension.`,
      statusLabel: matchPrimary
        ? `${cleanPrimary.toUpperCase()} · INSTALLED`
        : `${cleanPrimary.toUpperCase()} · NOT LOCAL`,
      statusTone: matchPrimary ? 'green' : 'muted',
      surface: sightings.length % 2 === 0 ? 'dark' : 'paper',
    };
    setSightings((prev) => [newCard, ...prev]);
    notify(`Saved sighting from ${domain} (${source})`);
  };

  const handleLoadStarters = () => {
    const starters = INITIAL_FONTS.filter((f) => STARTER_IDS.includes(f.id));
    setFonts((prev) => {
      const merged = [...prev];
      for (const s of starters) {
        if (!merged.some((f) => f.id === s.id)) merged.push(s);
      }
      return merged;
    });
    setRoute('library');
    notify('Loaded 6 open-source starter families into Satori');
  };

  const handleCompleteOnboarding = ({
    starterIds,
    macFonts = [],
    startEmpty,
  }: {
    starterIds: string[];
    macFonts?: MacSystemFont[];
    startEmpty: boolean;
  }) => {
    try {
      localStorage.setItem(ONBOARDED_KEY, 'true');
    } catch {}
    if (startEmpty) {
      setFonts((prev) => prev.filter((f) => f.isCustomLocal));
      setRoute('library');
      notify('Starting clean — add fonts anytime via + Import or Browser Extension');
    } else {
      const picked = INITIAL_FONTS.filter((f) => starterIds.includes(f.id));
      const macItems: FontItem[] = macFonts.map((m) => ({
        id: m.id,
        name: m.name,
        cssFamily: m.cssFamily,
        foundry: m.source === 'user' ? 'Installed on Mac' : 'macOS Opt-In',
        designer: m.source === 'user' ? 'Local Font' : 'System Foundry',
        year: 2024,
        category: m.category,
        origin: 'Mac Opt-In',
        license: m.source === 'user' ? 'User Installed' : 'macOS System',
        weights: [400, 600, 700],
        axes: [],
        glyphCount: 460,
        upm: 1000,
        capHeight: 700,
        xHeight: 510,
        sizeMb: m.source === 'user' ? 'Local' : 'System',
        activeOnMac: true,
        favorite: false,
        collectionIds: [],
        tagline: m.note,
        story: `Selected during onboarding from ${m.path}.`,
        industries: ['Product UI', 'Editorial'],
        tone: ['OPT-IN', 'MAC'],
        pairings: [],
        lookalikes: [],
      }));
      setFonts((prev) => {
        const localOnly = prev.filter((f) => f.isCustomLocal);
        const merged = [...macItems, ...localOnly];
        for (const p of picked) {
          if (!merged.some((x) => x.name.toLowerCase() === p.name.toLowerCase())) merged.push(p);
        }
        return merged.length > 0 ? merged : prev;
      });
      setRoute('library');
      notify('Welcome to satori.');
    }
    setShowOnboarding(false);
  };

  const currentSpecimenFont = fonts.find((f) => f.id === selectedFontId) ?? fonts[0];

  if (showOnboarding) {
    return (
      <MotionConfig reducedMotion="user">
        <OnboardingView
          theme={theme}
          onSetTheme={setTheme}
          autoLookalike={autoLookalike}
          onToggleLookalike={() => setAutoLookalike((prev) => !prev)}
          soundEnabled={soundEnabled}
          onImportLocalFiles={handleImportLocalFiles}
          onComplete={handleCompleteOnboarding}
          onNotify={notify}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen w-screen overflow-hidden" style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}>
        <Sidebar
          route={route}
          onNavigate={handleNavigate}
          totalFonts={route === 'empty' ? 0 : fonts.length}
          favoritesCount={route === 'empty' ? 0 : fonts.filter((f) => f.favorite).length}
          activeMacCount={route === 'empty' ? 0 : fonts.filter((f) => f.activeOnMac).length}
          sightingsCount={route === 'empty' ? 0 : sightings.length}
          classCounts={route === 'empty' ? { sans: 0, serif: 0, mono: 0, display: 0 } : classCounts}
          collections={collections}
          collectionCounts={collectionCounts}
          selectedCollectionId={selectedCollectionId}
          activeClassFilter={activeClassFilter}
          onClassSelect={setActiveClassFilter}
          theme={theme}
          effectiveTheme={effectiveTheme}
          onToggleTheme={() => setTheme(effectiveTheme === 'dark' ? 'light' : 'dark')}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            setSoundEnabled((prev) => {
              const next = !prev;
              playToggleChime(true, next);
              notify(`Audio ${next ? 'enabled' : 'muted'}`);
              return next;
            });
          }}
          onOpenCommand={() => setCommandOpen(true)}
        />

        <main key={effectiveTheme} className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={route === 'specimen' ? `specimen-${selectedFontId}` : route}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full min-h-0 flex-1 flex-col"
            >
              {(route === 'library' || route === 'favorites' || route === 'active') && (
                <LibraryView
                  fonts={fonts}
                  collections={collections}
                  titleMode={route === 'favorites' ? 'favorites' : route === 'active' ? 'active' : 'all'}
                  activeClassFilter={activeClassFilter}
                  onClassFilterChange={setActiveClassFilter}
                  onOpenSpecimen={handleOpenSpecimen}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleActiveMac={handleToggleActiveMac}
                  onRemoveFont={handleRemoveFont}
                  onBulkRemoveFonts={handleBulkRemoveFonts}
                  onMergeFonts={handleMergeFonts}
                  onOpenImport={() => {
                    setImportInitialTab('catalog');
                    setRoute('import');
                  }}
                  onOpenCompare={() => handleOpenCompare()}
                  onOpenCollection={(id) => {
                    setSelectedCollectionId(id);
                    setRoute('collections');
                  }}
                  onOpenSightings={() => setRoute('sightings')}
                  onPreviewEmpty={() => setRoute('empty')}
                  soundEnabled={soundEnabled}
                />
              )}

              {route === 'empty' && (
                <EmptyStateView
                  onBrowseCatalog={() => {
                    setImportInitialTab('catalog');
                    setRoute('import');
                  }}
                  onConfigureAura={() => setRoute('sightings')}
                  onImportLocal={() => {
                    setImportInitialTab('local');
                    setRoute('import');
                  }}
                  onLoadStarters={handleLoadStarters}
                />
              )}

              {route === 'specimen' && currentSpecimenFont && (
                <SpecimenView
                  font={currentSpecimenFont}
                  allFonts={fonts}
                  sightings={sightings}
                  onBack={() => setRoute('library')}
                  onToggleActiveMac={handleToggleActiveMac}
                  onToggleFavorite={handleToggleFavorite}
                  onRemoveFont={handleRemoveFont}
                  onFetchWebMetadata={handleFetchWebMetadata}
                  onOpenSpecimen={handleOpenSpecimen}
                  onOpenCompare={handleOpenCompare}
                  onOpenPairing={handleOpenPairing}
                  onNotify={notify}
                  soundEnabled={soundEnabled}
                />
              )}

              {route === 'compare' && (
                <CompareView
                  fonts={fonts}
                  initialFontA={compareSeedFontId}
                  onOpenSpecimen={handleOpenSpecimen}
                  backLabel={backTarget?.label}
                  onBack={backTarget ? handleGoBack : undefined}
                />
              )}

              {route === 'pairing' && (
                <PairingLabView
                  fonts={fonts}
                  initialFontA={pairingSeedFontId}
                  onOpenSpecimen={handleOpenSpecimen}
                  backLabel={backTarget?.label}
                  onBack={backTarget ? handleGoBack : undefined}
                />
              )}

              {route === 'sightings' && (
                <SightingsView
                  sightings={sightings}
                  fonts={fonts}
                  onOpenSpecimen={handleOpenSpecimen}
                  onOpenPairing={handleOpenPairing}
                  onActivateFont={handleToggleActiveMac}
                  onOpenImport={() => {
                    setImportInitialTab('mac');
                    setRoute('import');
                  }}
                  onTrackFont={(sig, displayName) => {
                    const id = `tracked-${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                    setFonts((prev) => {
                      if (prev.some((f) => f.name.toLowerCase() === displayName.toLowerCase())) return prev;
                      return [
                        {
                          id,
                          name: displayName,
                          cssFamily: `'${displayName}', sans-serif`,
                          foundry: `Saved from ${sig.domain}`,
                          designer: 'Web Sighting',
                          year: 2026,
                          category: 'Sans-Serif',
                          origin: sig.source === 'AURA' ? 'Aura Capture' : 'Chrome Capture',
                          license: 'Tracked Reference',
                          weights: [sig.primaryWeight || 400, 700],
                          axes: [],
                          glyphCount: 0,
                          upm: 1000,
                          capHeight: 700,
                          xHeight: 510,
                          sizeMb: 'Missing',
                          activeOnMac: false,
                          favorite: true,
                          collectionIds: [],
                          tagline: `Captured from ${sig.domain} — upload local files or fetch similar lookalikes anytime.`,
                          story: `Moved to All Fonts from Sightings (${sig.url}). Original specimen scale: ${sig.primarySize}px, weight ${sig.primaryWeight}, tracking ${sig.primaryTracking}.`,
                          industries: ['Web Capture', sig.industry],
                          tone: ['SIGHTING', 'TRACKED'],
                          pairings: [],
                          lookalikes: [],
                        },
                        ...prev,
                      ];
                    });
                    notify(`Moved ${displayName} to All Fonts`);
                  }}
                  onDeleteSighting={(id) => {
                    setSightings((prev) => prev.filter((s) => s.id !== id));
                    notify('Removed sighting');
                  }}
                  onSimulateCapture={handleSimulateCapture}
                  soundEnabled={soundEnabled}
                />
              )}

              {route === 'import' && (
                <ImportView
                  existingFonts={fonts}
                  watchedFolders={watchedFolders}
                  initialTab={importInitialTab}
                  onBack={() => setRoute('library')}
                  onAddFontFromCatalog={handleAddFontFromCatalog}
                  onImportLocalFiles={handleImportLocalFiles}
                  onImportMacFonts={handleImportMacFonts}
                  onAddWatchedFolder={handleAddWatchedFolder}
                  onOpenSpecimen={handleOpenSpecimen}
                />
              )}

              {route === 'collections' && (
                <CollectionsView
                  collections={collections}
                  fonts={fonts}
                  selectedCollectionId={selectedCollectionId}
                  onSelectCollection={setSelectedCollectionId}
                  onCreateCollection={handleCreateCollection}
                  onDeleteSwatch={handleDeleteCollectionSwatch}
                  onToggleCollectionMac={handleToggleCollectionMac}
                  onOpenSpecimen={handleOpenSpecimen}
                  onToggleActiveMac={handleToggleActiveMac}
                />
              )}

              {route === 'capture' && (
                <CaptureView
                  sightings={sightings}
                  onSimulateCapture={handleSimulateCapture}
                  onOpenSpecimen={handleOpenSpecimen}
                />
              )}

              {route === 'guide' && (
                <TypeGuideView onBack={() => setRoute(fonts.length === 0 ? 'empty' : 'library')} />
              )}

              {route === 'settings' && (
                <SettingsView
                  theme={theme}
                  onSetTheme={setTheme}
                  totalFonts={fonts.length}
                  activeMacCount={fonts.filter((f) => f.activeOnMac).length}
                  autoLookalike={autoLookalike}
                  onToggleLookalike={() => {
                    setAutoLookalike((prev) => !prev);
                    notify(`Auto lookalike matching ${!autoLookalike ? 'enabled' : 'disabled'}`);
                  }}
                  onDeactivateAll={() => {
                    setFonts((prev) => prev.map((f) => ({ ...f, activeOnMac: false })));
                    notify('Deactivated all non-pinned fonts from Mac');
                  }}
                  onNotify={notify}
                  onReplayOnboarding={() => setShowOnboarding(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          fonts={fonts}
          effectiveTheme={effectiveTheme}
          onSelectFont={handleOpenSpecimen}
          onNavigate={handleNavigate}
          onToggleTheme={() => setTheme(effectiveTheme === 'dark' ? 'light' : 'dark')}
        />

        {/* Confirm Remove Font(s) Modal */}
        <AnimatePresence>
          {pendingRemoveIds.length > 0 && (() => {
            const targets = fonts.filter((f) => pendingRemoveIds.includes(f.id));
            if (targets.length === 0) return null;
            const single = targets.length === 1 ? targets[0] : null;
            const anyActive = targets.some((f) => f.activeOnMac);
            return (
              <motion.div
                key="remove-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                onClick={() => setPendingRemoveIds([])}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
              >
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.985 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-[420px] border p-6 shadow-2xl"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                    CONFIRM REMOVAL
                  </div>
                  <h3 className="mt-2 font-display text-[20px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {single ? `Remove ${single.name}?` : `Remove ${targets.length} fonts?`}
                  </h3>
                  <p className="mt-2 text-[13px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                    {single ? (
                      <>
                        This removes <span style={{ color: 'var(--ink)' }}>{single.name}</span> ({single.weights.length}{' '}
                        {single.weights.length === 1 ? 'weight' : 'weights'}) from Satori
                        {anyActive ? ' and deactivates it on Mac' : ''}. Your original files on disk will not be deleted.
                      </>
                    ) : (
                      <>
                        This removes <span style={{ color: 'var(--ink)' }}>{targets.length} selected entries</span> from Satori
                        {anyActive ? ' and deactivates any active Mac symlinks' : ''}. Your original files on disk will not be deleted.
                      </>
                    )}
                  </p>
                  <div className="mt-6 flex justify-end gap-2">
                    <button
                      onClick={() => setPendingRemoveIds([])}
                      className="satori-btn h-9 cursor-pointer border px-4 text-[12px] font-medium"
                      style={{
                        backgroundColor: 'transparent',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--ink)',
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmRemoveFont}
                      className="satori-btn h-9 cursor-pointer bg-[#dc2626] px-4 text-[12px] font-semibold text-white hover:bg-[#b91c1c]"
                    >
                      {single ? 'Remove font' : `Remove ${targets.length} fonts`}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        {/* Crisp Architectural Toast Feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed right-6 top-16 z-50 flex items-center gap-3 border px-4 py-2.5 shadow-xl"
              style={{
                backgroundColor: 'var(--surface-active)',
                borderColor: 'var(--accent)',
                color: 'var(--ink)',
              }}
            >
              <span className="h-2 w-2 shrink-0" style={{ backgroundColor: 'var(--accent)' }} />
              <span className="font-mono-tech text-[11.5px] font-medium">{toast.msg}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};
