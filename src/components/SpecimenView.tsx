import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Check, Star, ArrowRight, ArrowLeftRight, RotateCcw, Trash2, Globe, Loader2, Info, X } from 'lucide-react';
import { GLYPH_SHEET } from '../data/satoriData';
import type { FontItem, SightingCard } from '../types';
import { Dropdown } from './Dropdown';
import { playHoverTick, playClickDetent, playStepTick } from '../utils/sound';
import { classifyLicense } from '../utils/license';

interface SpecimenViewProps {
  font: FontItem;
  allFonts: FontItem[];
  sightings: SightingCard[];
  onBack: () => void;
  onToggleActiveMac: (fontId: string) => void;
  onToggleFavorite: (fontId: string) => void;
  onRemoveFont: (fontId: string) => void;
  onFetchWebMetadata: (fontId: string) => Promise<void>;
  onOpenSpecimen: (fontId: string) => void;
  onOpenCompare: (fontId: string) => void;
  onOpenPairing: (fontId: string) => void;
  onNotify: (msg: string) => void;
  soundEnabled: boolean;
}

const OPENTYPE_FEATURES = [
  { key: 'liga', label: 'LIGA', desc: 'Standard ligatures (fi fl)' },
  { key: 'ss01', label: 'SS01', desc: 'Alternate single-story forms' },
  { key: 'tnum', label: 'TNUM', desc: 'Tabular aligned figures' },
  { key: 'zero', label: 'ZERO', desc: 'Slashed zero' },
  { key: 'case', label: 'CASE', desc: 'All-caps punctuation' },
];

interface ColorStack {
  id: string;
  name: string;
  bg: string;
  fg: string;
}

const COLOR_STACK_PRESETS: ColorStack[] = [
  { id: 'signal-red', name: 'Signal Red', bg: '#E63329', fg: '#FFFFFF' },
  { id: 'obsidian', name: 'Obsidian', bg: '#0B0C0E', fg: '#F4F4F6' },
  { id: 'cool-mist', name: 'Cool Mist', bg: '#F1F2F5', fg: '#0B0C0E' },
  { id: 'warm-paper', name: 'Warm Paper', bg: '#FAF8F3', fg: '#1A1916' },
  { id: 'sun-yellow', name: 'Sun Yellow', bg: '#F6D82B', fg: '#111110' },
  { id: 'electric-sky', name: 'Electric Sky', bg: '#5EB5F7', fg: '#FFFFFF' },
  { id: 'sage', name: 'Sage', bg: '#4D6B4F', fg: '#F5F2E8' },
  { id: 'rose', name: 'Rose', bg: '#F4A8C4', fg: '#1C1216' },
  { id: 'iris', name: 'Iris', bg: '#9370F7', fg: '#FFFFFF' },
  { id: 'navy', name: 'Navy', bg: '#1B365D', fg: '#E8F1FC' },
  { id: 'espresso', name: 'Espresso', bg: '#21140E', fg: '#F6EFE6' },
  { id: 'red-on-dark', name: 'Signal Dark', bg: '#14161A', fg: '#E63329' },
];

const QUICK_GLYPHS = ['A', 'R', 'g', '&', '8', 'f', 'Q', 'y', '0', '§'];
const SAVED_STACKS_KEY = 'satori_color_stacks_v1';

function hexLuminance(hex: string): number | null {
  const m = hex.trim().match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastInfo(fg: string, bg: string): { ratio: string; grade: string; ok: boolean } {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  if (l1 === null || l2 === null) return { ratio: '—', grade: 'THEME', ok: true };
  const ratioNum = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const ratio = ratioNum.toFixed(1);
  if (ratioNum >= 7) return { ratio: `${ratio}:1`, grade: 'AAA', ok: true };
  if (ratioNum >= 4.5) return { ratio: `${ratio}:1`, grade: 'AA', ok: true };
  if (ratioNum >= 3) return { ratio: `${ratio}:1`, grade: 'AA LG', ok: true };
  return { ratio: `${ratio}:1`, grade: 'LOW', ok: false };
}

interface AxisConfig {
  tag: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
  unit?: string;
}

const AXIS_DEFS: Record<string, AxisConfig> = {
  WGHT: { tag: 'wght', label: 'WEIGHT', min: 300, max: 900, step: 1, defaultVal: 600 },
  OPSZ: { tag: 'opsz', label: 'OPTICAL SIZE', min: 9, max: 144, step: 1, defaultVal: 54 },
  SOFT: { tag: 'SOFT', label: 'SOFTNESS', min: 0, max: 100, step: 1, defaultVal: 50 },
  WONK: { tag: 'WONK', label: 'WONK', min: 0, max: 1, step: 1, defaultVal: 1 },
  WDTH: { tag: 'wdth', label: 'WIDTH', min: 75, max: 100, step: 1, defaultVal: 100, unit: '%' },
};

export const SpecimenView: React.FC<SpecimenViewProps> = ({
  font,
  allFonts,
  sightings,
  onBack,
  onToggleActiveMac,
  onToggleFavorite,
  onRemoveFont,
  onFetchWebMetadata,
  onOpenSpecimen,
  onOpenCompare,
  onOpenPairing,
  onNotify,
  soundEnabled,
}) => {
  const minW = Math.min(...font.weights);
  const maxW = Math.max(...font.weights);
  const defaultWeight = font.weights.includes(600) ? 600 : font.weights[0] ?? 400;

  const [size, setSize] = useState(56);
  const [weight, setWeight] = useState(defaultWeight);
  const [tracking, setTracking] = useState(-0.02);
  const [leading, setLeading] = useState(1.06);
  const [heroSurface, setHeroSurface] = useState<'default' | 'paper' | 'vermilion' | 'cobalt'>('default');
  const [customStack, setCustomStack] = useState<{ name: string; bg: string; fg: string } | null>(null);
  const [savedStacks, setSavedStacks] = useState<ColorStack[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STACKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeFeatures, setActiveFeatures] = useState<string[]>(['liga', 'ss01']);
  const [selectedGlyph, setSelectedGlyph] = useState('g');
  const [glyphFilter, setGlyphFilter] = useState<'ALL' | 'AZ' | '09' | 'SYM'>('ALL');
  const [lookalikeFilter, setLookalikeFilter] = useState<'ALL' | 'free' | 'commercial'>('ALL');
  const [copiedCss, setCopiedCss] = useState(false);
  const [copiedGlyph, setCopiedGlyph] = useState(false);
  const [showGlyphGuides, setShowGlyphGuides] = useState(true);
  const [showGlyphInfo, setShowGlyphInfo] = useState(false);
  const [glyphPreviewMode, setGlyphPreviewMode] = useState<'single' | 'word'>('word');
  const [glyphWord, setGlyphWord] = useState('Hxgp');
  const [heroCase, setHeroCase] = useState<'none' | 'lowercase' | 'uppercase'>('none');
  const [scaleWord, setScaleWord] = useState('satori.');
  const [scaleCaps, setScaleCaps] = useState(false);
  const [matCursor, setMatCursor] = useState<{ x: number; y: number; ux: number; uy: number } | null>(null);
  const [panelTab, setPanelTab] = useState<'controls' | 'glyph'>('controls');
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [headline, setHeadline] = useState(font.tagline);
  const [viewTab, setViewTab] = useState<'specimen' | 'repertoire' | 'waterfall'>('specimen');
  const [waterfallText, setWaterfallText] = useState('The quick brown fox jumps over the lazy dog and runs away.');
  const scrollPaneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollPaneRef.current) {
      scrollPaneRef.current.scrollTop = 0;
    }
  }, [viewTab, font.id]);

  const weightLabel = (w: number) =>
    w === 100
      ? 'Thin'
      : w === 200
        ? 'ExtraLight'
        : w === 300
          ? 'Light'
          : w === 400
            ? 'Regular'
            : w === 500
              ? 'Medium'
              : w === 600
                ? 'Semibold'
                : w === 700
                  ? 'Bold'
                  : w === 800
                    ? 'ExtraBold'
                    : w === 900
                      ? 'Black'
                      : `${w}`;

  const styleOptions = useMemo(() => {
    if (font.styles && font.styles.length > 0) return font.styles;
    const opts: { label: string; weight: number; style: 'normal' | 'italic' }[] = [];
    for (const w of font.weights) {
      opts.push({ label: `${w} ${weightLabel(w)}`, weight: w, style: 'normal' });
      if (font.axes.includes('ITAL')) {
        opts.push({ label: `${w} ${weightLabel(w)} Italic`, weight: w, style: 'italic' });
      }
    }
    return opts;
  }, [font.styles, font.weights, font.axes]);

  const [selectedStyleLabel, setSelectedStyleLabel] = useState(styleOptions[0]?.label ?? '');

  useEffect(() => {
    const def = styleOptions.find((s) => s.weight === defaultWeight && s.style === 'normal') ?? styleOptions[0];
    setSelectedStyleLabel(def?.label ?? '');
  }, [font.id, styleOptions, defaultWeight]);

  const handleStyleSelect = (label: string) => {
    setSelectedStyleLabel(label);
    const chosen = styleOptions.find((s) => s.label === label);
    if (chosen) {
      handleAxisChange('wght', chosen.weight);
      setItalicOn(chosen.style === 'italic');
    }
  };

  const axisConfigs = useMemo(() => {
    return font.axes
      .filter((a) => a !== 'ITAL' && AXIS_DEFS[a])
      .map((a) => {
        const def = AXIS_DEFS[a];
        if (a === 'WGHT') {
          return { ...def, min: minW, max: maxW, defaultVal: defaultWeight };
        }
        return def;
      });
  }, [font.axes, minW, maxW, defaultWeight]);

  const [axisValues, setAxisValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const a of font.axes) {
      if (AXIS_DEFS[a]) {
        init[AXIS_DEFS[a].tag] = a === 'WGHT' ? defaultWeight : AXIS_DEFS[a].defaultVal;
      }
    }
    return init;
  });

  useEffect(() => {
    setHeadline(font.tagline);
    setWeight(defaultWeight);
    const next: Record<string, number> = {};
    for (const a of font.axes) {
      if (AXIS_DEFS[a]) {
        next[AXIS_DEFS[a].tag] = a === 'WGHT' ? defaultWeight : AXIS_DEFS[a].defaultVal;
      }
    }
    setAxisValues(next);
  }, [font.id, font.tagline, font.axes, defaultWeight]);

  const featureCss = OPENTYPE_FEATURES.map((f) => `"${f.key}" ${activeFeatures.includes(f.key) ? 1 : 0}`).join(', ');

  const variationCss = useMemo(() => {
    const entries = Object.entries(axisValues).filter(([tag]) => tag !== 'ital');
    if (entries.length === 0) return undefined;
    return entries.map(([tag, val]) => `"${tag}" ${val}`).join(', ');
  }, [axisValues]);

  const handleAxisChange = (tag: string, value: number) => {
    setAxisValues((prev) => ({ ...prev, [tag]: value }));
    if (tag === 'wght') setWeight(value);
  };

  const resetControls = () => {
    setSize(56);
    setWeight(defaultWeight);
    setTracking(-0.02);
    setLeading(1.06);
    const next: Record<string, number> = {};
    for (const cfg of axisConfigs) {
      next[cfg.tag] = cfg.defaultVal;
    }
    setAxisValues(next);
    setActiveFeatures(['liga', 'ss01']);
    onNotify(`Reset controls for ${font.name}`);
  };

  const toggleFeature = (key: string) => {
    setActiveFeatures((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const filteredGlyphs = GLYPH_SHEET.filter((g) => {
    if (glyphFilter === 'AZ') return /^[A-Za-z]$/.test(g);
    if (glyphFilter === '09') return /^[0-9]$/.test(g);
    if (glyphFilter === 'SYM') return !/^[A-Za-z0-9]$/.test(g);
    return true;
  });

  const matchingSightings = sightings.filter((s) => s.primaryFontId === font.id);
  const displaySightings = matchingSightings.length > 0 ? matchingSightings : sightings.slice(0, 4);

  const heroColors = customStack
    ? {
        bg: customStack.bg,
        ink: customStack.fg,
        muted: `color-mix(in srgb, ${customStack.fg} 76%, transparent)`,
        label: `color-mix(in srgb, ${customStack.fg} 84%, transparent)`,
        rule: `color-mix(in srgb, ${customStack.fg} 22%, transparent)`,
      }
    : {
        default: { bg: 'var(--bg)', ink: 'var(--ink)', muted: 'var(--muted)', label: 'var(--muted)', rule: 'var(--border)' },
        paper: { bg: '#FAF8F3', ink: '#111110', muted: '#4A4843', label: '#545964', rule: 'rgba(17,17,16,0.14)' },
        vermilion: { bg: '#E9E9E9', ink: '#060606', muted: '#404040', label: '#14161A', rule: 'rgba(17,17,16,0.16)' },
        cobalt: { bg: '#060606', ink: '#E9E9E9', muted: '#9A9A9A', label: '#C9C9C9', rule: 'rgba(255,255,255,0.14)' },
      }[heroSurface];

  const activeFgHex = customStack?.fg ?? (heroSurface === 'paper' ? '#111110' : heroSurface === 'vermilion' ? '#060606' : heroSurface === 'cobalt' ? '#E9E9E9' : '#F4F4F6');
  const activeBgHex = customStack?.bg ?? (heroSurface === 'paper' ? '#FAF8F3' : heroSurface === 'vermilion' ? '#E9E9E9' : heroSurface === 'cobalt' ? '#060606' : '#0B0C0E');
  const contrastInfo = getContrastInfo(activeFgHex, activeBgHex);

  const applyColorStack = (stack: { name: string; bg: string; fg: string }) => {
    playClickDetent(soundEnabled);
    setCustomStack({ name: stack.name, bg: stack.bg, fg: stack.fg });
  };

  const resetColorStack = () => {
    playClickDetent(soundEnabled);
    setCustomStack(null);
    setHeroSurface('default');
  };

  const swapColorStack = () => {
    playClickDetent(soundEnabled);
    setCustomStack({ name: 'Swapped Pair', bg: activeFgHex, fg: activeBgHex });
  };

  const saveCurrentStack = () => {
    playClickDetent(soundEnabled);
    const id = `custom-${activeBgHex.replace('#', '')}-${activeFgHex.replace('#', '')}`;
    setSavedStacks((prev) => {
      if (prev.some((s) => s.id === id)) return prev;
      const next = [{ id, name: 'Saved', bg: activeBgHex, fg: activeFgHex }, ...prev].slice(0, 6);
      try {
        localStorage.setItem(SAVED_STACKS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    onNotify(`Saved color stack ${activeFgHex} / ${activeBgHex}`);
  };

  const handleCopyCss = () => {
    const snippet = [
      `font-family: ${font.cssFamily};`,
      `font-weight: ${weight};`,
      `font-size: ${size}px;`,
      `letter-spacing: ${tracking}em;`,
      `line-height: ${leading};`,
      variationCss ? `font-variation-settings: ${variationCss};` : null,
      `font-feature-settings: ${featureCss};`,
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedCss(true);
    onNotify(`Copied CSS rules for ${font.name}`);
    setTimeout(() => setCopiedCss(false), 1800);
  };

  const handleCopyGlyph = () => {
    navigator.clipboard?.writeText(selectedGlyph).catch(() => {});
    setCopiedGlyph(true);
    onNotify(
      `Copied glyph "${selectedGlyph}" (U+${selectedGlyph.codePointAt(0)?.toString(16).toUpperCase().padStart(4, '0')})`,
    );
    setTimeout(() => setCopiedGlyph(false), 1600);
  };

  const hasItalicOnly = font.axes.includes('ITAL') && axisConfigs.length === 0;
  const [italicOn, setItalicOn] = useState(false);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Single-Row Compact Specimen Header (Both dropdowns safely beside font name, more canvas space) */}
      <header
        className="relative flex h-14 shrink-0 items-center justify-between gap-3 border-b px-5"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {fetchingMeta && (
          <div className="satori-carriage-bar pointer-events-none absolute inset-x-0 bottom-0" />
        )}
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={onBack}
            title="Back to Library"
            aria-label="Back to Library"
            className="satori-btn flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--muted)',
            }}
          >
            <ArrowLeft size={13} />
          </button>

          <span className="max-w-[190px] truncate text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
            {font.name}
          </span>

          <span className="shrink-0 font-mono-tech text-[11px]" style={{ color: 'var(--border-strong)' }}>
            /
          </span>

          {/* View Mode Dropdown (Custom Satori menu) */}
          <Dropdown
            variant="inverted"
            title="Switch view mode"
            value={viewTab}
            onChange={(val) => setViewTab(val as 'specimen' | 'repertoire' | 'waterfall')}
            menuMinWidth="150px"
            options={[
              { value: 'specimen', label: 'Specimen' },
              { value: 'repertoire', label: 'Repertoire' },
              { value: 'waterfall', label: 'Waterfall' },
            ]}
          />

          {/* Style Dropdown (Custom Satori menu, safely left-anchored) */}
          <Dropdown
            variant="surface"
            title={`${styleOptions.length} styles in this family`}
            value={selectedStyleLabel}
            onChange={handleStyleSelect}
            maxWidth="175px"
            menuMinWidth="210px"
            options={styleOptions.map((st) => ({ value: st.label, label: st.label }))}
          />
          <span className="hidden shrink-0 whitespace-nowrap font-mono-tech text-[10px] xl:inline" style={{ color: 'var(--muted-2)' }}>
            {styleOptions.length} {styleOptions.length === 1 ? 'style' : 'styles'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            onClick={() => onToggleFavorite(font.id)}
            title={font.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
            aria-label={font.favorite ? 'Remove from Favorites' : 'Add to Favorites'}
            className="satori-btn flex h-7 w-7 cursor-pointer items-center justify-center border"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            <Star size={12} fill={font.favorite ? 'var(--ink)' : 'none'} color="var(--ink)" />
          </button>
          <button
            onClick={() => onToggleActiveMac(font.id)}
            className="satori-btn flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap border px-2.5 font-mono-tech text-[10px] font-semibold"
            style={{
              backgroundColor: font.activeOnMac ? 'var(--green-soft)' : 'var(--surface-elevated)',
              borderColor: font.activeOnMac ? 'var(--green-border)' : 'var(--border-strong)',
              color: font.activeOnMac ? 'var(--green)' : 'var(--ink)',
            }}
          >
            <span
              className="satori-dot-round h-1.5 w-1.5"
              style={{ backgroundColor: font.activeOnMac ? 'var(--green)' : 'var(--muted-2)' }}
            />
            {font.activeOnMac ? 'ACTIVE' : 'ACTIVATE'}
          </button>
          <button
            onClick={() => onOpenCompare(font.id)}
            className="satori-btn flex h-7 cursor-pointer items-center whitespace-nowrap border px-2.5 text-[11.5px]"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            Compare
          </button>
          <button
            onClick={async () => {
              setFetchingMeta(true);
              try {
                await onFetchWebMetadata(font.id);
              } finally {
                setFetchingMeta(false);
              }
            }}
            disabled={fetchingMeta}
            title="Fetch family metadata, foundry, license & similar free lookalikes"
            className="satori-btn flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap border px-2.5 text-[11.5px] disabled:opacity-60"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            <Globe size={12} style={{ color: fetchingMeta ? 'var(--brand-red)' : undefined }} />
            {fetchingMeta ? 'Fetching…' : 'Metadata'}
          </button>
          <button
            onClick={handleCopyCss}
            className="satori-btn satori-btn-accent flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 text-[11.5px]"
          >
            {copiedCss ? <Check size={12} /> : <Copy size={12} />}
            {copiedCss ? 'Copied' : 'CSS'}
          </button>
          <button
            onClick={() => onRemoveFont(font.id)}
            title={`Remove ${font.name} from Satori`}
            aria-label={`Remove ${font.name} from Satori`}
            className="satori-btn flex h-7 w-7 cursor-pointer items-center justify-center border hover:border-[#ef4444] hover:text-[#ef4444]"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--muted)',
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </header>

      {/* Split Independent Scroll Area: Specimen Scrolls Left, Controller Stays Sticky Right */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT: Independently Scrolling Specimen / Repertoire / Waterfall */}
        <div ref={scrollPaneRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto border-r" style={{ borderColor: 'var(--border)' }}>
          {viewTab === 'repertoire' && (
            <div className="flex flex-col">
              {/* Font Book style Preview block */}
              <div className="border-b px-10 py-8" style={{ borderColor: 'var(--border)', backgroundColor: heroColors.bg }}>
                <div className="mb-3 flex items-center justify-between font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  <span>PREVIEW · {selectedStyleLabel.toUpperCase()}</span>
                  <span>{GLYPH_SHEET.length} COMMON GLYPHS SHOWN ({font.glyphCount} TOTAL)</span>
                </div>
                <div
                  className="text-[36px] leading-[1.2] tracking-[-0.015em]"
                  style={{
                    fontFamily: font.cssFamily,
                    fontWeight: weight,
                    fontStyle: italicOn ? 'italic' : 'normal',
                    fontVariationSettings: variationCss,
                    fontFeatureSettings: featureCss,
                    color: heroColors.ink,
                  }}
                >
                  <div>ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
                  <div>abcdefghijklmnopqrstuvwxyz</div>
                  <div>1234567890</div>
                </div>
              </div>

              {/* Font Book style full Repertoire Grid */}
              <div className="px-10 py-8">
                <div className="mb-4 flex items-center justify-between font-mono-tech text-[10px]">
                  <span style={{ color: 'var(--muted-2)' }}>REPERTOIRE</span>
                  <div className="flex">
                    {(['ALL', 'AZ', '09', 'SYM'] as const).map((tab, i) => (
                      <button
                        key={tab}
                        onClick={() => setGlyphFilter(tab)}
                        className="cursor-pointer border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                        style={{
                          borderLeftWidth: i === 0 ? 1 : 0,
                          borderColor: glyphFilter === tab ? 'var(--invert-bg)' : 'var(--border-strong)',
                          backgroundColor: glyphFilter === tab ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                          color: glyphFilter === tab ? 'var(--invert-ink)' : 'var(--muted)',
                        }}
                      >
                        {tab === 'AZ' ? 'A–Z' : tab === '09' ? '0–9' : tab}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 lg:grid-cols-12">
                  {filteredGlyphs.map((glyph) => {
                    const isSelected = selectedGlyph === glyph;
                    return (
                      <button
                        key={glyph}
                        onClick={() => {
                          setSelectedGlyph(glyph);
                          setGlyphPreviewMode('single');
                          setPanelTab('glyph');
                        }}
                        className="flex aspect-square cursor-pointer items-center justify-center border text-[22px] transition-colors duration-100 hover:bg-[var(--surface-elevated)]"
                        style={{
                          fontFamily: font.cssFamily,
                          fontWeight: weight,
                          fontVariationSettings: variationCss,
                          fontStyle: italicOn ? 'italic' : 'normal',
                          borderColor: isSelected ? 'var(--ink)' : 'var(--border)',
                          backgroundColor: isSelected ? 'var(--invert-bg)' : 'var(--surface)',
                          color: isSelected ? 'var(--invert-ink)' : 'var(--ink)',
                        }}
                      >
                        {glyph}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {viewTab === 'waterfall' && (
            <div className="flex flex-col p-8">
              <div className="mb-5 flex items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
                <input
                  value={waterfallText}
                  onChange={(e) => setWaterfallText(e.target.value)}
                  className="flex-1 border-b bg-transparent pb-1 text-[13.5px] outline-none transition-colors focus:border-[var(--ink)]"
                  style={{ color: 'var(--ink)', borderColor: 'var(--border)' }}
                  placeholder="Type a custom sample sentence…"
                />
                <span className="shrink-0 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  {styleOptions.length} {styleOptions.length === 1 ? 'STYLE' : 'STYLES'} IN FAMILY
                </span>
              </div>
              <div className="flex flex-col gap-3">
                {styleOptions.map((st) => {
                  const isCurrent = selectedStyleLabel === st.label;
                  const rowVar = variationCss
                    ? variationCss.replace(/"wght"\s*\d+/, `"wght" ${st.weight}`)
                    : undefined;
                  return (
                    <button
                      key={st.label}
                      onClick={() => handleStyleSelect(st.label)}
                      className="flex cursor-pointer flex-col gap-2 border px-6 py-5 text-left transition-colors duration-150 hover:bg-[var(--surface-elevated)]"
                      style={{
                        backgroundColor: isCurrent ? 'var(--surface-elevated)' : 'var(--surface)',
                        borderColor: isCurrent ? 'var(--ink)' : 'var(--border)',
                      }}
                    >
                      <div
                        className="w-full truncate"
                        style={{
                          fontFamily: font.cssFamily,
                          fontSize: `${Math.min(size, 44)}px`,
                          fontWeight: st.weight,
                          fontStyle: st.style,
                          letterSpacing: `${tracking}em`,
                          lineHeight: 1.2,
                          fontVariationSettings: rowVar,
                          fontFeatureSettings: featureCss,
                          color: 'var(--ink)',
                        }}
                      >
                        {waterfallText || font.tagline}
                      </div>
                      <div className="font-mono-tech text-[10.5px]" style={{ color: isCurrent ? 'var(--ink)' : 'var(--muted-2)' }}>
                        {st.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewTab === 'specimen' && (
          <>
          {/* Hero Specimen Band */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.28 }}
            className="flex flex-col justify-between gap-6 border-b p-8 transition-colors duration-200"
            style={{ backgroundColor: heroColors.bg, borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="flex flex-wrap items-center gap-2.5 font-mono-tech text-[10.5px] font-semibold tracking-[0.06em]"
                style={{ color: heroColors.label }}
              >
                <span>
                  {font.category.toUpperCase()} · {font.foundry.toUpperCase()} · {font.year}
                  {customStack ? ` · ${customStack.name.toUpperCase()} (${customStack.fg} ON ${customStack.bg})` : ''}
                </span>
                {(() => {
                  const lic = classifyLicense(font.license);
                  return (
                    <span
                      className="border px-2 py-0.5 text-[9px] font-semibold tracking-[0.06em]"
                      style={{ backgroundColor: lic.bg, borderColor: lic.border, color: lic.color }}
                    >
                      {lic.label}
                    </span>
                  );
                })()}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tech text-[9.5px] tracking-[0.06em]" style={{ color: heroColors.muted }}>
                    CASE
                  </span>
                  <div className="flex border" style={{ borderColor: heroColors.rule }}>
                    {(
                      [
                        { id: 'lowercase', label: 'aa' },
                        { id: 'none', label: 'Aa' },
                        { id: 'uppercase', label: 'AA' },
                      ] as const
                    ).map((opt, idx) => {
                      const active = heroCase === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onMouseEnter={() => playHoverTick(soundEnabled)}
                          onClick={() => {
                            playClickDetent(soundEnabled);
                            setHeroCase(opt.id);
                          }}
                          className={`h-6 cursor-pointer px-2 font-mono-tech text-[10px] font-semibold transition-colors ${idx > 0 ? 'border-l' : ''}`}
                          style={{
                            borderColor: heroColors.rule,
                            backgroundColor: active ? heroColors.ink : 'transparent',
                            color: active ? heroColors.bg : heroColors.muted,
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {customStack ? (
                  <span
                    className="border px-2 py-0.5 font-mono-tech text-[9.5px] font-semibold tracking-[0.06em]"
                    style={{ borderColor: heroColors.rule, color: heroColors.ink }}
                  >
                    CONTRAST {contrastInfo.ratio} · {contrastInfo.grade}
                  </span>
                ) : (
                  <span className="hidden font-mono-tech text-[10px] sm:inline" style={{ color: heroColors.muted }}>
                    EDITABLE LIVE SPECIMEN
                  </span>
                )}
              </div>
            </div>

            <textarea
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              rows={heroCase === 'uppercase' ? 3 : 2}
              className="w-full resize-none overflow-hidden bg-transparent outline-none"
              style={{
                fontFamily: font.cssFamily,
                fontSize: `${size}px`,
                fontWeight: weight,
                fontStyle: italicOn ? 'italic' : 'normal',
                letterSpacing: `${tracking}em`,
                lineHeight: leading,
                textTransform: heroCase,
                fontFeatureSettings: featureCss,
                fontVariationSettings: variationCss,
                color: heroColors.ink,
                fieldSizing: 'content',
              } as React.CSSProperties}
            />

            <p className="max-w-[680px] text-[14px] leading-[22px]" style={{ color: heroColors.muted }}>
              {font.story}
            </p>

            <div
              className="flex flex-wrap items-center justify-between gap-4 border-t pt-4"
              style={{ borderColor: heroColors.rule }}
            >
              <div className="flex gap-5 font-mono-tech text-[10.5px]" style={{ color: heroColors.muted }}>
                <span>UPM {font.upm}</span>
                <span>CAP {font.capHeight}</span>
                <span>X-HEIGHT {font.xHeight}</span>
                <span>GLYPHS {font.glyphCount}</span>
              </div>
              {customStack && (
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={resetColorStack}
                  className="cursor-pointer font-mono-tech text-[10px] underline opacity-80 hover:opacity-100"
                  style={{ color: heroColors.ink }}
                >
                  Reset Color Stack
                </button>
              )}
            </div>
          </motion.div>

          {/* Band 2: Weight Spectrum */}
          <div className="border-b p-8" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-5 flex items-center justify-between font-mono-tech text-[10px]">
              <span style={{ color: 'var(--muted-2)' }}>01 · WEIGHT SPECTRUM</span>
              <span style={{ color: 'var(--accent-text)' }}>{font.axes.join(' · ') || 'STATIC CUTS'}</span>
            </div>
            <div className="flex flex-col">
              {[300, 400, 500, 600, 700].map((w) => {
                const isCurrent = Math.round(weight / 100) * 100 === w;
                const rowVar = variationCss
                  ? variationCss.replace(/"wght"\s*\d+/, `"wght" ${w}`)
                  : undefined;
                return (
                  <button
                    key={w}
                    onClick={() => handleAxisChange('wght', w)}
                    className="flex cursor-pointer items-center gap-6 border-b py-3.5 text-left transition-colors duration-150 hover:bg-[var(--surface-elevated)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <span
                      className="w-[100px] shrink-0 font-mono-tech text-[10.5px] font-semibold"
                      style={{ color: isCurrent ? 'var(--accent-text)' : 'var(--muted-2)' }}
                    >
                      {w} {w === 300 ? 'LIGHT' : w === 400 ? 'REGULAR' : w === 500 ? 'MEDIUM' : w === 600 ? 'SEMIBOLD' : 'BOLD'}
                    </span>
                    <span
                      className="truncate text-[23px]"
                      style={{
                        fontFamily: font.cssFamily,
                        fontWeight: w,
                        fontStyle: italicOn ? 'italic' : 'normal',
                        fontVariationSettings: rowVar,
                        fontFeatureSettings: featureCss,
                        color: isCurrent ? 'var(--ink)' : 'var(--ink-2)',
                      }}
                    >
                      Quiet geometry across every product surface.
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand Check 02: Wordmark Scale Check (16 → 112px) + Currency & Language Strip */}
          <div className="border-b p-8" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 font-mono-tech text-[10px]">
                <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                  02 · WORDMARK SCALE CHECK
                </span>
                <span style={{ color: 'var(--muted-2)' }}>FAVICON → APP HEADER → DARK HERO → POSTER</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                  WORDMARK
                </span>
                <input
                  value={scaleWord}
                  onChange={(e) => setScaleWord(e.target.value)}
                  placeholder="satori."
                  className="satori-input h-7 w-[124px] border px-2.5 font-mono-tech text-[11px] outline-none"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
                />
                <div className="flex border" style={{ borderColor: 'var(--border-strong)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      setScaleCaps(false);
                    }}
                    className="h-7 cursor-pointer px-2 font-mono-tech text-[9.5px] font-semibold"
                    style={{
                      backgroundColor: !scaleCaps ? 'var(--ink)' : 'var(--bg)',
                      color: !scaleCaps ? 'var(--bg)' : 'var(--muted)',
                    }}
                  >
                    aa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      setScaleCaps(true);
                    }}
                    className="h-7 cursor-pointer border-l px-2 font-mono-tech text-[9.5px] font-semibold"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: scaleCaps ? 'var(--ink)' : 'var(--bg)',
                      color: scaleCaps ? 'var(--bg)' : 'var(--muted)',
                    }}
                  >
                    AA
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                { label: '16PX · FAVICON', sizePx: 16, dark: false, note: 'Check tiny counters' },
                { label: '32PX · APP HEADER', sizePx: 32, dark: false, note: 'Tracking -0.03em' },
                { label: '56PX · DARK HERO', sizePx: 56, dark: true, note: 'Inverse ink bleed' },
                { label: '96PX · POSTER', sizePx: 96, dark: false, note: 'Optical terminal check' },
              ].map((card) => (
                <div
                  key={card.label}
                  className="flex min-h-[146px] flex-col justify-between overflow-hidden border p-5"
                  style={{
                    backgroundColor: card.dark ? '#060606' : 'var(--bg)',
                    borderColor: card.dark ? '#26282E' : 'var(--border)',
                  }}
                >
                  <span
                    className="font-mono-tech text-[9.5px] tracking-[0.06em]"
                    style={{ color: card.dark ? '#9CA3AF' : 'var(--muted-2)' }}
                  >
                    {card.label}
                  </span>
                  <div
                    className="whitespace-nowrap font-bold leading-[0.95] tracking-[-0.03em]"
                    style={{
                      fontFamily: font.cssFamily,
                      fontSize: `${card.sizePx}px`,
                      fontWeight: weight,
                      fontVariationSettings: variationCss,
                      textTransform: scaleCaps ? 'uppercase' : 'none',
                      color: card.dark ? '#FFFFFF' : 'var(--ink)',
                    }}
                  >
                    {scaleWord || 'satori.'}
                  </div>
                  <span
                    className="font-mono-tech text-[9.5px]"
                    style={{ color: card.dark ? '#9CA3AF' : 'var(--muted-2)' }}
                  >
                    {card.note}
                  </span>
                </div>
              ))}
            </div>

            {(() => {
              const checkGlyph = (ch: string): boolean => {
                if (typeof document === 'undefined') return true;
                try {
                  const canvas = document.createElement('canvas');
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return true;
                  const testFamily = font.cssFamily;
                  ctx.font = `48px ${testFamily}, "Apple Color Emoji", monospace`;
                  const w1 = ctx.measureText(ch).width;
                  ctx.font = `48px "Apple Color Emoji", monospace`;
                  const w2 = ctx.measureText(ch).width;
                  ctx.font = `48px ${testFamily}, serif`;
                  const w3 = ctx.measureText(ch).width;
                  ctx.font = `48px serif`;
                  const w4 = ctx.measureText(ch).width;
                  return Math.abs(w1 - w2) > 0.25 || Math.abs(w3 - w4) > 0.25;
                } catch {
                  return true;
                }
              };
              const currencies = ['₹', '€', '£', '¥', '$', '%'].map((ch) => ({ ch, ok: checkGlyph(ch) }));
              const accents = [
                { ch: 'é', tag: 'FR' },
                { ch: 'ñ', tag: 'ES' },
                { ch: 'ü', tag: 'DE' },
                { ch: 'ç', tag: 'PT' },
                { ch: 'ö', tag: 'SE' },
                { ch: 'ß', tag: 'DE' },
              ].map((item) => ({ ...item, ok: checkGlyph(item.ch) }));
              const missingCount = [...currencies, ...accents].filter((x) => !x.ok).length;

              return (
                <div className="mt-6 flex flex-col gap-3 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between font-mono-tech text-[10px]">
                    <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                      03 · CURRENCY &amp; LANGUAGE COVERAGE
                    </span>
                    <span
                      className="font-semibold"
                      style={{ color: missingCount > 0 ? '#E63329' : 'var(--green)' }}
                    >
                      {missingCount > 0
                        ? `${missingCount} MISSING GLYPH${missingCount > 1 ? 'S' : ''}`
                        : '12 / 12 SUPPORTED'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="border p-3.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div className="mb-2.5 flex justify-between font-mono-tech text-[9px]" style={{ color: 'var(--muted-2)' }}>
                        <span>CURRENCY SYMBOLS</span>
                        <span>
                          {currencies.filter((c) => c.ok).length} / {currencies.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {currencies.map((c) => (
                          <div
                            key={c.ch}
                            className="flex h-16 flex-col items-center justify-center gap-0.5 border"
                            style={{
                              borderStyle: c.ok ? 'solid' : 'dashed',
                              borderColor: c.ok ? 'var(--border-strong)' : '#E63329',
                              backgroundColor: c.ok ? 'var(--surface)' : '#FEF2F2',
                            }}
                          >
                            <span
                              className="text-[22px] font-semibold"
                              style={{ fontFamily: font.cssFamily, color: c.ok ? 'var(--ink)' : '#E63329' }}
                            >
                              {c.ch}
                            </span>
                            <span
                              className="font-mono-tech text-[7.5px]"
                              style={{ color: c.ok ? 'var(--green)' : '#E63329' }}
                            >
                              {c.ok ? 'OK' : 'MISS'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border p-3.5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div className="mb-2.5 flex justify-between font-mono-tech text-[9px]" style={{ color: 'var(--muted-2)' }}>
                        <span>LATIN EXTENDED &amp; ACCENTS</span>
                        <span>
                          {accents.filter((a) => a.ok).length} / {accents.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {accents.map((a) => (
                          <div
                            key={a.ch}
                            className="flex h-16 flex-col items-center justify-center gap-0.5 border"
                            style={{
                              borderStyle: a.ok ? 'solid' : 'dashed',
                              borderColor: a.ok ? 'var(--border-strong)' : '#E63329',
                              backgroundColor: a.ok ? 'var(--surface)' : '#FEF2F2',
                            }}
                          >
                            <span
                              className="text-[22px] font-semibold"
                              style={{ fontFamily: font.cssFamily, color: a.ok ? 'var(--ink)' : '#E63329' }}
                            >
                              {a.ch}
                            </span>
                            <span
                              className="font-mono-tech text-[7.5px]"
                              style={{ color: a.ok ? 'var(--green)' : '#E63329' }}
                            >
                              {a.ok ? a.tag : 'MISS'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Band 3: 4-Up Simultaneous Color Stack Strip */}
          <div className="border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="flex h-9 items-center justify-between border-b px-6 font-mono-tech text-[9.5px]" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <span style={{ color: 'var(--muted)' }}>SIMULTANEOUS STACK COMPARISON · SAME TYPEFACE</span>
              <span style={{ color: 'var(--muted-2)' }}>CLICK ANY CARD TO APPLY TO HERO</span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {[
                { id: 'sun-yellow', name: 'Sun Yellow', bg: '#F6D82B', fg: '#111110', sample: 'New York Design Studio' },
                { id: 'electric-sky', name: 'Electric Sky', bg: '#5EB5F7', fg: '#FFFFFF', sample: 'Los Angeles Graphics' },
                { id: 'obsidian', name: 'Obsidian', bg: '#0B0C0E', fg: '#F4F4F6', sample: 'Tokyo Type Foundry' },
                { id: 'cool-mist', name: 'Cool Mist', bg: '#F1F2F5', fg: '#0B0C0E', sample: 'Zurich Press Archive' },
              ].map((st, idx) => {
                const c = getContrastInfo(st.fg, st.bg);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => applyColorStack(st)}
                    className={`flex h-[184px] cursor-pointer flex-col justify-between p-5 text-left transition-opacity hover:opacity-95 ${idx < 3 ? 'border-r' : ''}`}
                    style={{ backgroundColor: st.bg, color: st.fg, borderColor: 'var(--border)' }}
                  >
                    <div className="font-mono-tech text-[9px]" style={{ opacity: 0.72 }}>
                      {st.name.toUpperCase()} · {c.ratio}
                    </div>
                    <div
                      className="text-[24px] leading-[1.12]"
                      style={{
                        fontFamily: font.cssFamily,
                        fontWeight: weight,
                        fontVariationSettings: variationCss,
                        fontStyle: italicOn ? 'italic' : 'normal',
                      }}
                    >
                      {st.sample}
                    </div>
                    <div className="font-mono-tech text-[9px]" style={{ opacity: 0.72 }}>
                      {st.fg} / {st.bg}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Band 4: Interactive Glyph Sheet */}
          <div className="border-b p-8" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                04 · INTERACTIVE GLYPH SHEET ({font.glyphCount} CHARACTERS)
              </span>
              <div className="flex">
                {(['ALL', 'AZ', '09', 'SYM'] as const).map((tab, i) => (
                  <button
                    key={tab}
                    onClick={() => setGlyphFilter(tab)}
                    className="cursor-pointer border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                    style={{
                      borderLeftWidth: i === 0 ? 1 : 0,
                      borderColor: glyphFilter === tab ? 'var(--accent)' : 'var(--border-strong)',
                      backgroundColor: glyphFilter === tab ? 'var(--accent)' : 'var(--surface-elevated)',
                      color: glyphFilter === tab ? 'var(--accent-ink)' : 'var(--muted)',
                    }}
                  >
                    {tab === 'AZ' ? 'A–Z' : tab === '09' ? '0–9' : tab}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-6 border-l border-t sm:grid-cols-9 lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
              {filteredGlyphs.map((glyph) => {
                const isSelected = selectedGlyph === glyph;
                return (
                  <button
                    key={glyph}
                    onClick={() => {
                      setSelectedGlyph(glyph);
                      setGlyphPreviewMode('single');
                      setPanelTab('glyph');
                    }}
                    className="flex h-16 cursor-pointer items-center justify-center border-b border-r text-[22px] transition-colors duration-100 hover:bg-[var(--surface-elevated)]"
                    style={{
                      fontFamily: font.cssFamily,
                      fontWeight: weight,
                      fontVariationSettings: variationCss,
                      fontStyle: italicOn ? 'italic' : 'normal',
                      borderColor: 'var(--border)',
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'transparent',
                      color: isSelected ? 'var(--accent-text)' : 'var(--ink)',
                    }}
                  >
                    {glyph}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Band 5: Story, Industries & Lookalikes */}
          <div className="grid grid-cols-1 border-b sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
            <div className="flex flex-col justify-between gap-6 border-r p-8" style={{ borderColor: 'var(--border)' }}>
              <div>
                <div className="mb-3 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  05 · BEST-FIT INDUSTRIES
                </div>
                <div className="flex flex-wrap gap-2">
                  {font.industries.map((ind) => (
                    <span
                      key={ind}
                      className="border px-2.5 py-1 text-[12px]"
                      style={{
                        backgroundColor: 'var(--surface-elevated)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--ink)',
                      }}
                    >
                      {ind}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 border-t pt-4 font-mono-tech text-[10.5px]" style={{ borderColor: 'var(--border)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--muted-2)' }}>DESIGNER</span>
                  <span style={{ color: 'var(--ink)' }}>
                    {font.designer} · {font.year}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--muted-2)' }}>TONE</span>
                  <span style={{ color: 'var(--accent-text)' }}>{font.tone.join(' · ')}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 p-8" style={{ backgroundColor: 'var(--surface)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px]">
                <span style={{ color: 'var(--muted-2)' }}>SIMILAR TYPEFACES</span>
                <div className="flex items-center gap-3">
                  <div className="flex">
                    {(['ALL', 'free', 'commercial'] as const).map((tab, i) => (
                      <button
                        key={tab}
                        onClick={() => setLookalikeFilter(tab)}
                        className="cursor-pointer border px-2 py-0.5 font-mono-tech text-[9.5px] font-semibold"
                        style={{
                          borderLeftWidth: i === 0 ? 1 : 0,
                          borderColor: lookalikeFilter === tab ? 'var(--accent)' : 'var(--border-strong)',
                          backgroundColor: lookalikeFilter === tab ? 'var(--accent)' : 'var(--surface-elevated)',
                          color: lookalikeFilter === tab ? 'var(--accent-ink)' : 'var(--muted)',
                        }}
                      >
                        {tab === 'ALL' ? 'ALL' : tab === 'free' ? 'FREE' : 'PAID'}
                      </button>
                    ))}
                  </div>
                  <a
                    href={`https://fontsinuse.com/search?terms=${encodeURIComponent(font.name)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                    style={{ color: 'var(--ink)' }}
                  >
                    Fonts In Use ↗
                  </a>
                </div>
              </div>
              {font.lookalikes.length === 0 ? (
                <div className="flex flex-col gap-3 py-2">
                  <p className="text-[12.5px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                    No similar typefaces loaded yet for this import. Click below to match free and commercial alternatives.
                  </p>
                  <button
                    onClick={async () => {
                      setFetchingMeta(true);
                      try {
                        await onFetchWebMetadata(font.id);
                      } finally {
                        setFetchingMeta(false);
                      }
                    }}
                    className="satori-btn satori-btn-accent flex h-8 w-fit cursor-pointer items-center gap-1.5 px-3 text-[11.5px]"
                  >
                    {fetchingMeta ? <Loader2 size={12} className="animate-spin" /> : <Globe size={12} />}
                    Find similar typefaces
                  </button>
                </div>
              ) : (() => {
                const visibleLookalikes = font.lookalikes.filter((look) => {
                  const tier = look.tier ?? 'free';
                  return lookalikeFilter === 'ALL' || tier === lookalikeFilter;
                });
                if (visibleLookalikes.length === 0) {
                  return (
                    <div className="py-4 text-[12px]" style={{ color: 'var(--muted)' }}>
                      No {lookalikeFilter === 'commercial' ? 'commercial' : 'free'} matches listed yet — click{' '}
                      <strong style={{ color: 'var(--ink)' }}>Metadata</strong> in the header to refresh.
                    </div>
                  );
                }
                return visibleLookalikes.map((look) => {
                  const exists = allFonts.some((f) => f.id === look.fontId);
                  const isCommercial = look.tier === 'commercial';
                  const externalUrl =
                    look.url || `https://fontsinuse.com/search?terms=${encodeURIComponent(look.name)}`;
                  const content = (
                    <>
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                            {look.name}
                          </span>
                          <span
                            className="shrink-0 border px-1.5 py-0.5 font-mono-tech text-[9px] font-semibold uppercase tracking-[0.04em]"
                            style={{
                              borderColor: isCommercial ? 'var(--accent)' : 'var(--border-strong)',
                              backgroundColor: isCommercial ? 'var(--accent)' : 'var(--surface-elevated)',
                              color: isCommercial ? 'var(--accent-ink)' : 'var(--muted)',
                            }}
                          >
                            {isCommercial ? 'PAID' : 'FREE'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--muted)' }}>
                          {look.foundry ? `${look.foundry} · ` : ''}
                          {look.note}
                        </div>
                      </div>
                      <span
                        className="shrink-0 font-mono-tech text-[10.5px] font-semibold"
                        style={{ color: isCommercial ? 'var(--ink)' : 'var(--green)' }}
                      >
                        {look.score}% {exists ? 'OPEN' : '↗'}
                      </span>
                    </>
                  );

                  if (exists) {
                    return (
                      <button
                        key={look.name}
                        onClick={() => onOpenSpecimen(look.fontId)}
                        className="flex cursor-pointer items-center justify-between border-b py-3 text-left transition-colors hover:bg-[var(--surface-elevated)]"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        {content}
                      </button>
                    );
                  }
                  return (
                    <a
                      key={look.name}
                      href={externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex cursor-pointer items-center justify-between border-b py-3 text-left transition-colors hover:bg-[var(--surface-elevated)]"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {content}
                    </a>
                  );
                });
              })()}
            </div>
          </div>

          {/* Band 6: Live Sightings & Pairings */}
          <div className="p-8">
            <div className="mb-4 flex items-center justify-between font-mono-tech text-[10px]">
              <span style={{ color: 'var(--muted-2)' }}>06 · LIVE WEBSITE SIGHTINGS</span>
              <button
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  onOpenPairing(font.id);
                }}
                className="satori-btn flex cursor-pointer items-center gap-1 font-semibold"
                style={{ color: 'var(--accent-text)' }}
              >
                OPEN IN PAIRING LAB <ArrowRight size={11} />
              </button>
            </div>
            <div className="grid grid-cols-1 border-l border-t sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
              {displaySightings.slice(0, 4).map((sig) => (
                <div
                  key={sig.id}
                  className="flex flex-col justify-between gap-4 border-b border-r p-5"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>
                      {sig.domain}
                    </span>
                    <span
                      className="border px-1.5 py-0.5 font-mono-tech text-[9.5px]"
                      style={{
                        backgroundColor: 'var(--blue-soft)',
                        borderColor: 'var(--blue-border)',
                        color: 'var(--blue)',
                      }}
                    >
                      {sig.source}
                    </span>
                  </div>
                  <div
                    className="border p-4"
                    style={{
                      backgroundColor: sig.surface === 'paper' || sig.surface === 'cream' ? '#FAF8F3' : '#121418',
                      borderColor: 'var(--border)',
                      color: sig.surface === 'paper' || sig.surface === 'cream' ? '#111110' : '#F3F4F6',
                    }}
                  >
                    <div className="font-mono-tech text-[9px] opacity-70">
                      {sig.primarySize}PX · {sig.primaryWeight}
                    </div>
                    <div className="mt-1 text-[19px] font-semibold" style={{ fontFamily: sig.primaryCss }}>
                      {sig.headline}
                    </div>
                  </div>
                  <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                    {sig.industry} · {sig.primaryTracking}
                  </div>
                </div>
              ))}
            </div>
          </div>
          </>
          )}
        </div>

        {/* RIGHT: Sticky / Independently Scrollable Panel — Split into Controls & Glyph Tabs */}
        <aside
          className="flex h-full w-[388px] shrink-0 flex-col overflow-y-auto xl:w-[416px]"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {/* Clean 2-Tab Rail Header */}
          <div className="flex shrink-0 border-b" style={{ borderColor: 'var(--border)' }}>
            {[
              { id: 'controls' as const, label: 'CONTROLS' },
              { id: 'glyph' as const, label: `GLYPH · ${selectedGlyph}` },
            ].map((t, i) => {
              const active = panelTab === t.id;
              return (
                <button
                  key={t.id}
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setPanelTab(t.id);
                  }}
                  className={`flex h-11 flex-1 cursor-pointer items-center justify-center font-mono-tech text-[10.5px] font-semibold tracking-[0.08em] transition-colors ${i === 0 ? 'border-r' : ''}`}
                  style={{
                    borderColor: 'var(--border)',
                    color: active ? 'var(--ink)' : 'var(--muted-2)',
                    backgroundColor: active ? 'var(--surface)' : 'var(--bg)',
                    boxShadow: active ? 'inset 0 -2px 0 #E63329' : 'none',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {panelTab === 'controls' && (
          <div className="flex flex-1 flex-col gap-5 p-6">
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border)' }}>
              <span className="font-mono-tech text-[10.5px] font-semibold tracking-[0.08em]" style={{ color: 'var(--accent-text)' }}>
                TYPE CONTROLLER
              </span>
              <button
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  resetControls();
                }}
                className="satori-btn flex cursor-pointer items-center gap-1 font-mono-tech text-[10px]"
                style={{ color: 'var(--muted)' }}
              >
                <RotateCcw size={11} /> RESET
              </button>
            </div>

            {/* Core Scale Controls */}
            <div className="flex flex-col gap-3.5">
              <label
                onMouseEnter={() => playHoverTick(soundEnabled)}
                className="flex flex-col gap-1.5"
              >
                <div className="flex justify-between font-mono-tech text-[10.5px]">
                  <span style={{ color: 'var(--muted)' }}>SIZE</span>
                  <span style={{ color: 'var(--accent-text)' }}>{size}px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={96}
                  value={size}
                  onMouseDown={() => playClickDetent(soundEnabled)}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (next !== size) playStepTick(soundEnabled);
                    setSize(next);
                  }}
                  className="satori-slider w-full"
                />
              </label>

              <label
                onMouseEnter={() => playHoverTick(soundEnabled)}
                className="flex flex-col gap-1.5"
              >
                <div className="flex justify-between font-mono-tech text-[10.5px]">
                  <span style={{ color: 'var(--muted)' }}>TRACKING</span>
                  <span style={{ color: 'var(--ink)' }}>{tracking.toFixed(2)}em</span>
                </div>
                <input
                  type="range"
                  min={-0.06}
                  max={0.14}
                  step={0.01}
                  value={tracking}
                  onMouseDown={() => playClickDetent(soundEnabled)}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (next !== tracking) playStepTick(soundEnabled);
                    setTracking(next);
                  }}
                  className="satori-slider w-full"
                />
              </label>

              <label
                onMouseEnter={() => playHoverTick(soundEnabled)}
                className="flex flex-col gap-1.5"
              >
                <div className="flex justify-between font-mono-tech text-[10.5px]">
                  <span style={{ color: 'var(--muted)' }}>LEADING</span>
                  <span style={{ color: 'var(--ink)' }}>{leading.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.88}
                  max={1.6}
                  step={0.02}
                  value={leading}
                  onMouseDown={() => playClickDetent(soundEnabled)}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (next !== leading) playStepTick(soundEnabled);
                    setLeading(next);
                  }}
                  className="satori-slider w-full"
                />
              </label>
            </div>

            {/* Live Variable Axes Section */}
            <div className="flex flex-col gap-3.5 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.08em]">
                <span style={{ color: 'var(--muted-2)' }}>VARIABLE AXES</span>
                <span style={{ color: axisConfigs.length > 0 ? 'var(--green)' : 'var(--muted-2)' }}>
                  {axisConfigs.length > 0 ? `${axisConfigs.length} LIVE` : 'STATIC'}
                </span>
              </div>

              {axisConfigs.length > 0 ? (
                axisConfigs.map((cfg) => {
                  const val = axisValues[cfg.tag] ?? cfg.defaultVal;
                  return (
                    <label
                      key={cfg.tag}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      className="flex flex-col gap-1.5"
                    >
                      <div className="flex justify-between font-mono-tech text-[10.5px]">
                        <span style={{ color: 'var(--ink)' }}>
                          {cfg.label}{' '}
                          <span style={{ color: 'var(--muted-2)' }}>({cfg.tag})</span>
                        </span>
                        <span style={{ color: 'var(--accent-text)' }}>
                          {val}
                          {cfg.unit ?? ''}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={cfg.min}
                        max={cfg.max}
                        step={cfg.step}
                        value={val}
                        onMouseDown={() => playClickDetent(soundEnabled)}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          if (next !== val) playStepTick(soundEnabled);
                          handleAxisChange(cfg.tag, next);
                        }}
                        className="satori-slider w-full"
                      />
                    </label>
                  );
                })
              ) : (
                <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  {hasItalicOnly
                    ? 'This cut offers upright and italic optical styles.'
                    : 'Static family — switch discrete weights in the Weight Spectrum.'}
                </div>
              )}

              <button
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  setItalicOn((p) => !p);
                }}
                aria-pressed={italicOn}
                className="satori-btn flex h-8 cursor-pointer items-center justify-between border px-3 font-mono-tech text-[10px] font-semibold"
                style={{
                  backgroundColor: italicOn ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                  borderColor: italicOn ? 'var(--accent)' : 'var(--border-strong)',
                  color: italicOn ? 'var(--accent-text)' : 'var(--muted)',
                }}
              >
                <span>ITALIC STYLE</span>
                <span>{italicOn ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* OpenType Features */}
            <div className="border-t pt-4" style={{ borderColor: 'var(--border)' }}>
              <div className="mb-2.5 font-mono-tech text-[10px] tracking-[0.08em]" style={{ color: 'var(--muted-2)' }}>
                OPENTYPE FEATURES
              </div>
              <div className="flex flex-wrap gap-1.5">
                {OPENTYPE_FEATURES.map((feat) => {
                  const active = activeFeatures.includes(feat.key);
                  return (
                    <button
                      key={feat.key}
                      title={feat.desc}
                      aria-pressed={active}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        toggleFeature(feat.key);
                      }}
                      className="satori-btn cursor-pointer border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface-elevated)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                        color: active ? 'var(--accent-ink)' : 'var(--muted)',
                      }}
                    >
                      {feat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Stacks Picker */}
            <div className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.08em]">
                <span style={{ color: 'var(--muted-2)' }}>COLOR STACKS</span>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={resetColorStack}
                  className="cursor-pointer hover:underline"
                  style={{ color: customStack ? 'var(--brand-red)' : 'var(--muted-2)' }}
                >
                  RESET
                </button>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_STACK_PRESETS.map((preset) => {
                  const isActive = customStack?.bg === preset.bg && customStack?.fg === preset.fg;
                  return (
                    <button
                      key={preset.id}
                      title={`${preset.name} (${preset.fg} on ${preset.bg})`}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => applyColorStack(preset)}
                      className="flex h-8 cursor-pointer items-center justify-center border font-display text-[11px] font-bold transition-transform hover:-translate-y-[1px]"
                      style={{
                        backgroundColor: preset.bg,
                        color: preset.fg,
                        borderColor: isActive ? 'var(--ink)' : 'var(--border-strong)',
                        boxShadow: isActive ? 'inset 0 0 0 1.5px var(--ink)' : 'none',
                      }}
                    >
                      Aa
                    </button>
                  );
                })}
              </div>

              {savedStacks.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedStacks.map((st) => (
                    <button
                      key={st.id}
                      title={`Saved: ${st.fg} / ${st.bg}`}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => applyColorStack(st)}
                      className="flex h-6 w-8 cursor-pointer items-center justify-center border font-display text-[9.5px] font-bold"
                      style={{ backgroundColor: st.bg, color: st.fg, borderColor: 'var(--border-strong)' }}
                    >
                      Aa
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <label className="flex h-9 flex-1 cursor-pointer items-center justify-between border px-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}>
                  <div className="flex flex-col leading-tight">
                    <span className="font-mono-tech text-[8px]" style={{ color: 'var(--muted-2)' }}>TEXT</span>
                    <span className="font-mono-tech text-[10px]" style={{ color: 'var(--ink)' }}>{activeFgHex.toUpperCase()}</span>
                  </div>
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(activeFgHex) ? activeFgHex : '#FFFFFF'}
                    onChange={(e) => setCustomStack({ name: 'Custom', bg: activeBgHex, fg: e.target.value })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>

                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={swapColorStack}
                  title="Swap text & background"
                  className="satori-btn satori-btn-secondary flex h-9 w-8 shrink-0 cursor-pointer items-center justify-center border"
                >
                  <ArrowLeftRight size={12} />
                </button>

                <label className="flex h-9 flex-1 cursor-pointer items-center justify-between border px-2" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)' }}>
                  <div className="flex flex-col leading-tight">
                    <span className="font-mono-tech text-[8px]" style={{ color: 'var(--muted-2)' }}>BG</span>
                    <span className="font-mono-tech text-[10px]" style={{ color: 'var(--ink)' }}>{activeBgHex.toUpperCase()}</span>
                  </div>
                  <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(activeBgHex) ? activeBgHex : '#E63329'}
                    onChange={(e) => setCustomStack({ name: 'Custom', bg: e.target.value, fg: activeFgHex })}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between font-mono-tech text-[9.5px]">
                <span style={{ color: contrastInfo.ok ? 'var(--green)' : 'var(--brand-red)' }}>
                  {contrastInfo.grade} · {contrastInfo.ratio}
                </span>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={saveCurrentStack}
                  className="cursor-pointer hover:underline"
                  style={{ color: 'var(--ink-2)' }}
                >
                  + Save stack
                </button>
              </div>
            </div>
          </div>
          )}

          {/* Dedicated Full-Height Glyph Metrics & Cutting Mat Tab */}
          {panelTab === 'glyph' && (
          <div className="flex flex-1 flex-col justify-between p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                <div className="flex items-center">
                  {([
                    { id: 'word' as const, label: 'WORD' },
                    { id: 'single' as const, label: `U+${(selectedGlyph.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}` },
                  ]).map((m, idx) => (
                    <button
                      key={m.id}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        setGlyphPreviewMode(m.id);
                      }}
                      className="h-6 cursor-pointer border px-2 text-[9.5px] font-semibold"
                      style={{
                        borderLeftWidth: idx === 0 ? 1 : 0,
                        borderColor: glyphPreviewMode === m.id ? 'var(--ink)' : 'var(--border-strong)',
                        backgroundColor: glyphPreviewMode === m.id ? 'var(--ink)' : 'var(--bg)',
                        color: glyphPreviewMode === m.id ? 'var(--bg)' : 'var(--muted)',
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      setShowGlyphGuides((p) => !p);
                    }}
                    className="cursor-pointer font-mono-tech text-[9.5px] font-semibold"
                    style={{ color: showGlyphGuides ? 'var(--ink)' : 'var(--muted-2)' }}
                  >
                    {showGlyphGuides ? 'GUIDES ON' : 'GUIDES OFF'}
                  </button>
                  <button
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      handleCopyGlyph();
                    }}
                    className="satori-btn flex cursor-pointer items-center gap-1 font-semibold"
                    style={{ color: 'var(--brand-red)' }}
                  >
                    {copiedGlyph ? <Check size={11} /> : <Copy size={11} />}
                    {copiedGlyph ? 'COPIED' : 'COPY'}
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      setShowGlyphInfo((v) => !v);
                    }}
                    title="What is the Glyph tab for?"
                    aria-label="What is the Glyph tab for?"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center border transition-colors"
                    style={{
                      borderColor: showGlyphInfo ? 'var(--ink)' : 'var(--border-strong)',
                      backgroundColor: showGlyphInfo ? 'var(--ink)' : 'var(--bg)',
                      color: showGlyphInfo ? 'var(--bg)' : 'var(--muted)',
                    }}
                  >
                    <Info size={11} />
                  </button>
                </div>
              </div>

              {showGlyphInfo && (
                <div
                  className="flex flex-col gap-2 border p-3 text-[11.5px] leading-[17px]"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)', color: 'var(--muted)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[9.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--ink)' }}>
                      WHAT THIS TAB IS FOR
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowGlyphInfo(false)}
                      className="cursor-pointer p-0.5 hover:opacity-70"
                      style={{ color: 'var(--muted)' }}
                      aria-label="Close glyph info"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    <li>
                      <strong style={{ color: 'var(--ink)' }}>Wordmarks:</strong> Zoom into <code className="font-mono-tech text-[10.5px]">R g a f Q &amp;</code> for terminal cuts and personality.
                    </li>
                    <li>
                      <strong style={{ color: 'var(--ink)' }}>Alignment:</strong> Check cap height, x-height, baseline, and descenders before pairing or centering UI text.
                    </li>
                    <li>
                      <strong style={{ color: 'var(--ink)' }}>Stress pairs:</strong> Test <code className="font-mono-tech text-[10.5px]">Il1 O0</code> and <code className="font-mono-tech text-[10.5px]">AV To Wa</code> to catch weak spacing early.
                    </li>
                    <li>
                      <strong style={{ color: 'var(--ink)' }}>Quick copy:</strong> Grab special characters or their <code className="font-mono-tech text-[10.5px]">U+XXXX</code> code fast.
                    </li>
                  </ul>
                </div>
              )}

              {glyphPreviewMode === 'word' && (
                <input
                  value={glyphWord}
                  onChange={(e) => setGlyphWord(e.target.value)}
                  placeholder="Type sample letters (e.g. Hxgp)…"
                  aria-label="Sample word for metric guides"
                  className="satori-input h-8 w-full border px-2.5 text-[12px]"
                />
              )}

              {(() => {
                const matW = 360;
                const matH = 314;
                const upm = Math.max(font.upm || 1000, 1);
                const textVal = glyphPreviewMode === 'word' ? (glyphWord || 'Hxgp') : selectedGlyph;
                const fontPx =
                  glyphPreviewMode === 'word'
                    ? Math.max(44, Math.min(118, Math.round(300 / Math.max(textVal.length * 0.62, 1))))
                    : 196;
                const baseY = glyphPreviewMode === 'word' ? 214 : 230;
                const capY = baseY - (font.capHeight / upm) * fontPx;
                const xY = baseY - (font.xHeight / upm) * fontPx;
                const descY = baseY + 0.24 * fontPx;
                const gridLineColor = 'color-mix(in srgb, var(--ink) 6%, transparent)';

                const handleMatMove = (e: React.MouseEvent<HTMLDivElement>) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const sx = matW / Math.max(rect.width, 1);
                  const sy = matH / Math.max(rect.height, 1);
                  const x = Math.max(0, Math.min(matW, (e.clientX - rect.left) * sx));
                  const y = Math.max(0, Math.min(matH, (e.clientY - rect.top) * sy));
                  const ux = Math.round(((x - matW / 2) / fontPx) * upm);
                  const uy = Math.round(((baseY - y) / fontPx) * upm);
                  setMatCursor({ x, y, ux, uy });
                };

                return (
                  <div
                    onMouseMove={handleMatMove}
                    onMouseLeave={() => setMatCursor(null)}
                    className="relative h-[314px] w-full cursor-crosshair select-none overflow-hidden border"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      backgroundImage: showGlyphGuides
                        ? `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`
                        : 'none',
                      backgroundSize: '20px 20px',
                      backgroundPosition: '-1px -1px',
                    }}
                  >
                    {/* Unified SVG coordinate space so text sits PIXEL-EXACT on Baseline, X-height & Cap height */}
                    <svg
                      width="100%"
                      height="314"
                      viewBox={`0 0 ${matW} ${matH}`}
                      preserveAspectRatio="xMidYMid meet"
                      className="block h-full w-full"
                    >
                      {showGlyphGuides && (
                        <>
                          <line x1="0" y1={capY} x2={matW} y2={capY} stroke="var(--muted-2)" strokeWidth="0.9" strokeDasharray="4 4" opacity="0.6" />
                          <line x1="0" y1={xY} x2={matW} y2={xY} stroke="var(--muted)" strokeWidth="0.9" strokeDasharray="4 4" opacity="0.72" />
                          <line x1="0" y1={baseY} x2={matW} y2={baseY} stroke="#E63329" strokeWidth="1.2" />
                          <line x1="0" y1={descY} x2={matW} y2={descY} stroke="var(--muted-2)" strokeWidth="0.8" strokeDasharray="4 4" opacity="0.5" />
                        </>
                      )}

                      {/* Glyph rendered with alphabetic baseline locked straight to y={baseY} */}
                      <text
                        x={matW / 2}
                        y={baseY}
                        textAnchor="middle"
                        dominantBaseline="alphabetic"
                        fill="var(--ink)"
                        style={{
                          fontFamily: font.cssFamily,
                          fontSize: `${fontPx}px`,
                          fontWeight: weight,
                          fontVariationSettings: variationCss,
                          fontStyle: italicOn ? 'italic' : 'normal',
                        }}
                      >
                        {textVal}
                      </text>

                      {/* Live X/Y Crosshair Lines */}
                      {matCursor && (
                        <>
                          <line
                            x1={matCursor.x}
                            y1="0"
                            x2={matCursor.x}
                            y2={matH}
                            stroke="#E63329"
                            strokeWidth="0.8"
                            strokeDasharray="3 3"
                            opacity="0.55"
                          />
                          <line
                            x1="0"
                            y1={matCursor.y}
                            x2={matW}
                            y2={matCursor.y}
                            stroke="#E63329"
                            strokeWidth="0.8"
                            strokeDasharray="3 3"
                            opacity="0.55"
                          />
                          <circle cx={matCursor.x} cy={matCursor.y} r="2.5" fill="#E63329" />
                        </>
                      )}
                    </svg>

                    {/* Clean non-overlapping metric labels */}
                    {showGlyphGuides && (
                      <>
                        <span
                          className="pointer-events-none absolute left-2 px-1 font-mono-tech text-[8.5px]"
                          style={{ top: Math.max(4, capY - 15), color: 'var(--muted-2)', backgroundColor: 'var(--surface)' }}
                        >
                          CAP {font.capHeight}
                        </span>
                        <span
                          className="pointer-events-none absolute left-2 px-1 font-mono-tech text-[8.5px]"
                          style={{ top: Math.max(20, xY - 15), color: 'var(--muted)', backgroundColor: 'var(--surface)' }}
                        >
                          X-H {font.xHeight}
                        </span>
                        <span
                          className="pointer-events-none absolute left-2 px-1 font-mono-tech text-[8.5px] font-semibold"
                          style={{ top: baseY + 5, color: '#E63329', backgroundColor: 'var(--surface)' }}
                        >
                          BASE 0
                        </span>
                        <span
                          className="pointer-events-none absolute right-2 px-1 font-mono-tech text-[8.5px]"
                          style={{ top: Math.min(matH - 16, descY + 4), color: 'var(--muted-2)', backgroundColor: 'var(--surface)' }}
                        >
                          DESC
                        </span>
                      </>
                    )}

                    {/* Live X/Y Font-Unit Pointer Readout */}
                    {matCursor && (
                      <div
                        className="pointer-events-none absolute bottom-2 right-2 border px-2 py-0.5 font-mono-tech text-[9.5px] tabular-nums"
                        style={{
                          backgroundColor: 'var(--invert-bg)',
                          borderColor: 'var(--invert-bg)',
                          color: 'var(--invert-ink)',
                        }}
                      >
                        x {matCursor.ux} · y {matCursor.uy}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-5 gap-1.5">
                {QUICK_GLYPHS.map((g) => {
                  const active = glyphPreviewMode === 'single' && selectedGlyph === g;
                  return (
                    <button
                      key={g}
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        setSelectedGlyph(g);
                        setGlyphPreviewMode('single');
                      }}
                      className="flex h-9 cursor-pointer items-center justify-center border font-display text-[14px] font-semibold transition-colors"
                      style={{
                        backgroundColor: active ? '#E63329' : 'var(--bg)',
                        borderColor: active ? '#E63329' : 'var(--border-strong)',
                        color: active ? '#FFFFFF' : 'var(--muted)',
                      }}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
              {/* Brand Designer Stress Pairs Bench */}
              <div className="flex flex-col gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between font-mono-tech text-[9px]">
                  <span className="font-semibold tracking-[0.06em]" style={{ color: 'var(--ink)' }}>
                    BRAND STRESS PAIRS
                  </span>
                  <span style={{ color: 'var(--muted-2)' }}>1-CLICK TO MAT</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'CONFUSABLES', text: 'Il1 O0' },
                    { label: 'KERNING', text: 'AV To Wa' },
                    { label: 'LIGATURES', text: 'fi fl LT ry' },
                    { label: 'CURRENCY', text: '₹ € £ ¥' },
                  ].map((pair) => {
                    const active = glyphPreviewMode === 'word' && glyphWord === pair.text;
                    return (
                      <button
                        key={pair.label}
                        type="button"
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          setGlyphPreviewMode('word');
                          setGlyphWord(pair.text);
                        }}
                        className="flex cursor-pointer flex-col items-start gap-0.5 border px-2.5 py-2 text-left transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--brand-red-soft)' : 'var(--bg)',
                          borderColor: active ? '#E63329' : 'var(--border-strong)',
                        }}
                      >
                        <span
                          className="font-mono-tech text-[8px] font-semibold tracking-[0.06em]"
                          style={{ color: active ? '#E63329' : 'var(--muted-2)' }}
                        >
                          {pair.label}
                        </span>
                        <span
                          className="text-[14px] font-semibold"
                          style={{ fontFamily: font.cssFamily, color: 'var(--ink)' }}
                        >
                          {pair.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col border-t pt-2 font-mono-tech text-[10.5px]" style={{ borderColor: 'var(--border)' }}>
              <div className="flex justify-between border-b py-2" style={{ borderColor: 'var(--border)' }}>
                <span style={{ color: 'var(--muted-2)' }}>CAP HEIGHT</span>
                <span style={{ color: 'var(--ink)' }}>{font.capHeight}</span>
              </div>
              <div className="flex justify-between border-b py-2" style={{ borderColor: 'var(--border)' }}>
                <span style={{ color: 'var(--muted-2)' }}>X-HEIGHT</span>
                <span style={{ color: 'var(--ink)' }}>{font.xHeight}</span>
              </div>
              <div className="flex justify-between border-b py-2" style={{ borderColor: 'var(--border)' }}>
                <span style={{ color: 'var(--muted-2)' }}>UNITS PER EM</span>
                <span style={{ color: 'var(--ink)' }}>{font.upm}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span style={{ color: 'var(--muted-2)' }}>TOTAL GLYPHS</span>
                <span style={{ color: 'var(--ink)' }}>{font.glyphCount}</span>
              </div>
            </div>
          </div>
          )}
        </aside>
      </div>
    </div>
  );
};
