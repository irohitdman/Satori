import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Star, Plus, Layers, LayoutGrid, List, ArrowUpRight, Trash2, CheckSquare, Check, Combine } from 'lucide-react';
import type { FontCollection, FontItem, TileSurface } from '../types';
import { playHoverTick, playClickDetent } from '../utils/sound';
import { classifyLicense, type LicenseTier } from '../utils/license';

interface LibraryViewProps {
  fonts: FontItem[];
  collections: FontCollection[];
  titleMode: 'all' | 'favorites' | 'active';
  activeClassFilter: string;
  onClassFilterChange: (cls: string) => void;
  onOpenSpecimen: (fontId: string) => void;
  onToggleFavorite: (fontId: string) => void;
  onToggleActiveMac: (fontId: string) => void;
  onRemoveFont: (fontId: string) => void;
  onBulkRemoveFonts: (fontIds: string[]) => void;
  onMergeFonts: (fontIds: string[]) => void;
  onOpenImport: () => void;
  onOpenCompare: () => void;
  onOpenCollection: (colId: string) => void;
  onOpenSightings: () => void;
  onPreviewEmpty: () => void;
  soundEnabled: boolean;
}

const SURFACE_SWATCHES: { id: TileSurface; label: string; bg: string }[] = [
  { id: 'default', label: 'Default', bg: 'var(--surface)' },
  { id: 'paper', label: 'Cool Mist', bg: '#F1F2F5' },
  { id: 'cobalt', label: 'Midnight', bg: '#0F172A' },
  { id: 'espresso', label: 'Obsidian', bg: '#060606' },
];

const CATEGORIES = ['ALL', 'SANS', 'SERIF', 'MONO', 'DISPLAY'];

export const LibraryView: React.FC<LibraryViewProps> = ({
  fonts,
  titleMode,
  activeClassFilter,
  onClassFilterChange,
  onOpenSpecimen,
  onToggleFavorite,
  onToggleActiveMac,
  onRemoveFont,
  onBulkRemoveFonts,
  onMergeFonts,
  onOpenImport,
  onOpenCompare,
  onOpenSightings,
  soundEnabled,
}) => {
  const [search, setSearch] = useState('');
  const [licenseFilter, setLicenseFilter] = useState<'all' | LicenseTier>('all');
  const [sampleText, setSampleText] = useState('0123 — Precision');
  const [sampleSize, setSampleSize] = useState(32);
  const [tracking, setTracking] = useState(-0.02);
  const [globalSurface, setGlobalSurface] = useState<TileSurface>('default');
  const [viewMode, setViewMode] = useState<'index' | 'grid'>('index');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hoveredFontId, setHoveredFontId] = useState<string>(fonts[1]?.id ?? fonts[0]?.id ?? 'fraunces');

  const toggleSelected = (fontId: string) => {
    setSelectedIds((prev) => (prev.includes(fontId) ? prev.filter((id) => id !== fontId) : [...prev, fontId]));
  };

  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds([]);
  };

  const activeCategoryPill = useMemo(() => {
    if (activeClassFilter === 'Sans-Serif') return 'SANS';
    if (activeClassFilter === 'Serif') return 'SERIF';
    if (activeClassFilter === 'Monospace') return 'MONO';
    if (activeClassFilter === 'Display') return 'DISPLAY';
    return 'ALL';
  }, [activeClassFilter]);

  const filtered = useMemo(() => {
    return fonts.filter((f) => {
      if (titleMode === 'favorites' && !f.favorite) return false;
      if (titleMode === 'active' && !f.activeOnMac) return false;
      if (activeClassFilter && f.category !== activeClassFilter) return false;
      if (licenseFilter !== 'all' && classifyLicense(f.license).tier !== licenseFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.foundry.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.industries.some((i) => i.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [fonts, titleMode, activeClassFilter, licenseFilter, search]);

  const previewFont = filtered.find((f) => f.id === hoveredFontId) ?? filtered[0] ?? fonts[0];

  const handleCatClick = (pill: string) => {
    playClickDetent(soundEnabled);
    const map: Record<string, string> = {
      ALL: '',
      SANS: 'Sans-Serif',
      SERIF: 'Serif',
      MONO: 'Monospace',
      DISPLAY: 'Display',
    };
    onClassFilterChange(map[pill] ?? '');
  };

  const getGridCardColors = (font: FontItem) => {
    if (globalSurface === 'paper') {
      return { bg: '#F1F2F5', ink: '#14161A', meta: '#545964' };
    }
    if (globalSurface === 'cobalt') {
      return { bg: '#0F172A', ink: '#E9E9E9', meta: '#94A3B8' };
    }
    if (globalSurface === 'espresso') {
      return { bg: '#060606', ink: '#E9E9E9', meta: '#7A7A7A' };
    }
    return {
      bg: font.tileSurface === 'espresso' ? 'var(--surface-elevated)' : 'var(--bg)',
      ink: 'var(--ink)',
      meta: 'var(--muted)',
    };
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Top Bar */}
      <header
        className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <input
            value={search}
            onMouseEnter={() => playHoverTick(soundEnabled)}
            onFocus={() => playClickDetent(soundEnabled)}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by family, foundry, industry…"
            className="satori-input h-8 w-[240px] border px-3 text-[12px]"
          />
          <div className="flex items-center">
            {CATEGORIES.map((pill, idx) => {
              const active = activeCategoryPill === pill;
              return (
                <button
                  key={pill}
                  data-active={active ? 'true' : 'false'}
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => handleCatClick(pill)}
                  className="satori-seg h-8 cursor-pointer border px-3 font-mono-tech text-[10.5px] font-medium"
                  style={{ borderLeftWidth: idx === 0 ? 1 : 0 }}
                >
                  {pill === 'ALL' ? `All ${fonts.length}` : pill.charAt(0) + pill.slice(1).toLowerCase()}
                </button>
              );
            })}
          </div>
          <div className="flex items-center">
            {(
              [
                { id: 'all', label: 'All Lic' },
                { id: 'free', label: 'Free' },
                { id: 'trial', label: 'Trial' },
                { id: 'paid', label: 'Paid' },
              ] as const
            ).map((opt, idx) => {
              const active = licenseFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  data-active={active ? 'true' : 'false'}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setLicenseFilter(opt.id);
                  }}
                  className="satori-seg h-8 cursor-pointer border px-2.5 font-mono-tech text-[10px] font-medium"
                  style={{
                    borderLeftWidth: idx === 0 ? 1 : 0,
                    color:
                      !active && opt.id === 'free'
                        ? '#1A7F55'
                        : !active && opt.id === 'trial'
                          ? '#E63329'
                          : undefined,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Index vs Grid toggle */}
          <div className="flex border" style={{ borderColor: 'var(--border)' }}>
            <button
              data-active={viewMode === 'index' ? 'true' : 'false'}
              onMouseEnter={() => playHoverTick(soundEnabled)}
              onClick={() => {
                playClickDetent(soundEnabled);
                setViewMode('index');
              }}
              title="Index list + live hover specimen"
              aria-label="Index list view"
              className="satori-seg flex h-8 w-8 cursor-pointer items-center justify-center"
            >
              <List size={13} />
            </button>
            <button
              data-active={viewMode === 'grid' ? 'true' : 'false'}
              onMouseEnter={() => playHoverTick(soundEnabled)}
              onClick={() => {
                playClickDetent(soundEnabled);
                setViewMode('grid');
              }}
              title="Specimen grid view"
              aria-label="Specimen grid view"
              className="satori-seg flex h-8 w-8 cursor-pointer items-center justify-center border-l"
              style={{ borderLeftColor: 'var(--border)' }}
            >
              <LayoutGrid size={13} />
            </button>
          </div>

          <button
            onMouseEnter={() => playHoverTick(soundEnabled)}
            onClick={() => {
              playClickDetent(soundEnabled);
              if (selectMode) exitSelectMode();
              else setSelectMode(true);
            }}
            className={`satori-btn flex h-8 cursor-pointer items-center gap-1.5 border px-3 text-[12px] ${selectMode ? '' : 'satori-btn-secondary'}`}
            style={
              selectMode
                ? {
                    backgroundColor: 'var(--invert-bg)',
                    borderColor: 'var(--invert-bg)',
                    color: 'var(--invert-ink)',
                  }
                : undefined
            }
          >
            <CheckSquare size={12} />
            {selectMode ? 'Done' : 'Select'}
          </button>

          <button
            onMouseEnter={() => playHoverTick(soundEnabled)}
            onClick={() => {
              playClickDetent(soundEnabled);
              onOpenCompare();
            }}
            className="satori-btn satori-btn-secondary flex h-8 cursor-pointer items-center gap-1.5 border px-3 text-[12px]"
          >
            <Layers size={12} />
            Compare
          </button>
          <button
            onMouseEnter={() => playHoverTick(soundEnabled)}
            onClick={() => {
              playClickDetent(soundEnabled);
              onOpenImport();
            }}
            className="satori-btn satori-btn-primary flex h-8 cursor-pointer items-center gap-1.5 border px-3.5 text-[12px]"
          >
            <Plus size={13} strokeWidth={2.5} />
            Import
          </button>
        </div>
      </header>

      {/* Bulk Selection Bar */}
      <AnimatePresence>
        {selectMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 44 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="flex shrink-0 items-center justify-between overflow-hidden border-b px-6"
            style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-4 text-[12px]">
              <span className="font-mono-tech font-semibold" style={{ color: 'var(--ink)' }}>
                {selectedIds.length} selected
              </span>
              <button
                onClick={() => setSelectedIds(filtered.map((f) => f.id))}
                className="cursor-pointer font-mono-tech text-[11px] hover:underline"
                style={{ color: 'var(--muted)' }}
              >
                Select all ({filtered.length})
              </button>
              {selectedIds.length > 0 && (
                <button
                  onClick={() => setSelectedIds([])}
                  className="cursor-pointer font-mono-tech text-[11px] hover:underline"
                  style={{ color: 'var(--muted)' }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {selectedIds.length >= 2 && (
                <button
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    onMergeFonts(selectedIds);
                    exitSelectMode();
                  }}
                  className="satori-btn satori-btn-accent flex h-7 cursor-pointer items-center gap-1.5 px-3 text-[11.5px]"
                >
                  <Combine size={12} />
                  Merge into 1 family ({selectedIds.length})
                </button>
              )}
              <button
                disabled={selectedIds.length === 0}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  onBulkRemoveFonts(selectedIds);
                }}
                className="satori-btn flex h-7 cursor-pointer items-center gap-1.5 bg-[#dc2626] px-3 text-[11.5px] font-semibold text-white disabled:opacity-40"
              >
                <Trash2 size={12} />
                Remove ({selectedIds.length})
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VIEW 1: D3 OBSIDIAN INVERSION INDEX + MONUMENTAL HOVER SPECIMEN */}
      {viewMode === 'index' && (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left Index Table */}
          <div className="flex min-h-0 w-[56%] shrink-0 flex-col border-r" style={{ borderColor: 'var(--border)' }}>
            {/* Table Column Header */}
            <div
              className="flex h-10 shrink-0 items-center border-b px-6 text-[11px]"
              style={{ borderColor: 'var(--border)', color: 'var(--muted-2)' }}
            >
              <span className="w-[34%]">Typeface</span>
              <span className="w-[28%]">Foundry</span>
              <span className="w-[20%]">Class</span>
              <span className="flex-1 text-right">Status</span>
            </div>

            {/* Masked Row Reveal Scroll List */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              {filtered.map((font, idx) => {
                const isActive = previewFont?.id === font.id;
                return (
                  <div key={font.id} className="satori-mask border-b" style={{ borderColor: 'var(--border)' }}>
                    <motion.div
                      initial={{ y: '100%' }}
                      animate={{ y: '0%' }}
                      transition={{
                        duration: 0.42,
                        delay: Math.min(idx * 0.032, 0.34),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <div
                        data-active={isActive ? 'true' : 'false'}
                        onMouseEnter={() => {
                          setHoveredFontId(font.id);
                          playHoverTick(soundEnabled);
                        }}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          if (selectMode) {
                            toggleSelected(font.id);
                          } else {
                            onOpenSpecimen(font.id);
                          }
                        }}
                        className="satori-invert-row flex h-[54px] cursor-pointer items-center px-6"
                        style={{
                          color: 'var(--ink)',
                          boxShadow: isActive ? 'inset 2px 0 0 var(--brand-red)' : 'none',
                        }}
                      >
                        <span className="flex w-[34%] items-center gap-2.5 truncate pr-2 text-[13.5px] font-medium">
                          {selectMode ? (
                            <span
                              className="flex h-4 w-4 shrink-0 items-center justify-center border"
                              style={{
                                backgroundColor: selectedIds.includes(font.id) ? 'var(--invert-bg)' : 'transparent',
                                borderColor: selectedIds.includes(font.id) ? 'var(--invert-bg)' : 'currentColor',
                                color: 'var(--invert-ink)',
                              }}
                            >
                              {selectedIds.includes(font.id) && <Check size={11} strokeWidth={3} />}
                            </span>
                          ) : (
                            font.favorite && (
                              <Star
                                size={11}
                                fill="var(--brand-red)"
                                stroke="var(--brand-red)"
                                strokeWidth={1.5}
                                className="shrink-0"
                              />
                            )
                          )}
                          <span className="truncate">{font.name}</span>
                        </span>
                        <span className="satori-row-muted w-[28%] truncate pr-4 text-[13px]" style={{ color: 'var(--muted)' }}>
                          {font.foundry}
                        </span>
                        <span className="satori-row-muted flex w-[20%] items-center gap-1.5 truncate text-[12.5px]" style={{ color: 'var(--muted)' }}>
                          <span className="truncate">{font.category}</span>
                          {(() => {
                            const lic = classifyLicense(font.license);
                            return (
                              <span
                                className="shrink-0 border px-1.5 py-0.5 font-mono-tech text-[8.5px] font-semibold leading-none"
                                style={{
                                  backgroundColor: lic.bg,
                                  borderColor: lic.border,
                                  color: lic.color,
                                }}
                              >
                                {lic.shortLabel}
                              </span>
                            );
                          })()}
                        </span>
                        <span className="flex flex-1 items-center justify-end gap-2 font-mono-tech text-[10.5px]">
                          {isActive ? (
                            <span className="flex items-center gap-1 font-semibold" style={{ color: 'var(--brand-red)' }}>
                              Open <ArrowUpRight size={12} />
                            </span>
                          ) : (
                            <span
                              className="satori-row-muted flex items-center gap-1.5"
                              style={{
                                color: font.activeOnMac
                                  ? 'var(--green)'
                                  : font.origin === 'Aura Capture'
                                    ? 'var(--blue)'
                                    : 'var(--muted-2)',
                              }}
                            >
                              {font.activeOnMac && (
                                <span
                                  className="satori-dot-round h-1.5 w-1.5"
                                  style={{ backgroundColor: 'var(--green)' }}
                                />
                              )}
                              {font.activeOnMac ? 'Active' : font.origin === 'Aura Capture' ? 'Aura' : 'Library'}
                            </span>
                          )}
                        </span>
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </div>

            {/* Subtle Bottom Bar */}
            <div
              className="flex h-11 shrink-0 items-center justify-between border-t px-6 text-[11px]"
              style={{ borderColor: 'var(--border)', color: 'var(--muted-2)' }}
            >
              <span>{filtered.length} opt-in families · system fonts excluded</span>
              <button
                onClick={onOpenSightings}
                className="cursor-pointer transition-colors hover:text-[var(--ink)]"
              >
                View sightings →
              </button>
            </div>
          </div>

          {/* Right Monumental Live Hover Specimen Pane */}
          {previewFont && (
            <div
              className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-10"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="flex items-center justify-between font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
                <span>Live hover specimen</span>
                <span>
                  {previewFont.axes.length > 0 ? `${previewFont.axes.length} variable ${previewFont.axes.length === 1 ? 'axis' : 'axes'} · ` : ''}
                  {previewFont.license}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={previewFont.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col gap-5 py-8"
                >
                  <div
                    className="break-words text-[72px] leading-[0.98] tracking-[-0.03em]"
                    style={{
                      fontFamily: previewFont.cssFamily,
                      fontWeight: previewFont.weights.includes(500) ? 500 : previewFont.weights[0] ?? 400,
                      fontStyle: previewFont.id === 'instrument-serif' ? 'italic' : 'normal',
                      color: 'var(--ink)',
                    }}
                  >
                    {previewFont.name}
                  </div>
                  <div
                    className="text-[28px] italic leading-[1.28]"
                    style={{
                      fontFamily: previewFont.cssFamily,
                      color: 'var(--ink-2)',
                    }}
                  >
                    {previewFont.tagline}
                  </div>
                  <p className="max-w-[440px] text-[13.5px] leading-[21px]" style={{ color: 'var(--muted)' }}>
                    {previewFont.story}
                  </p>

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        onOpenSpecimen(previewFont.id);
                      }}
                      className="satori-btn satori-btn-accent flex h-9 cursor-pointer items-center gap-1.5 px-4 text-[12px]"
                    >
                      Open specimen <ArrowUpRight size={13} />
                    </button>
                    <button
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        onToggleActiveMac(previewFont.id);
                      }}
                      className="satori-btn flex h-9 cursor-pointer items-center border px-3.5 font-mono-tech text-[10.5px]"
                      style={{
                        borderColor: previewFont.activeOnMac ? 'var(--green-border)' : 'var(--border-strong)',
                        backgroundColor: previewFont.activeOnMac ? 'var(--green-soft)' : 'transparent',
                        color: previewFont.activeOnMac ? 'var(--green)' : 'var(--ink)',
                      }}
                    >
                      {previewFont.activeOnMac ? 'Active on Mac' : 'Activate on Mac'}
                    </button>
                    <button
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        onRemoveFont(previewFont.id);
                      }}
                      title={`Remove ${previewFont.name} from Satori`}
                      aria-label={`Remove ${previewFont.name} from Satori`}
                      className="satori-btn flex h-9 w-9 cursor-pointer items-center justify-center border hover:border-[#ef4444] hover:text-[#ef4444]"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--muted)',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="grid grid-cols-3 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--muted-2)' }}>
                    Metrics
                  </div>
                  <div className="mt-1 font-mono-tech text-[12px]" style={{ color: 'var(--ink)' }}>
                    UPM {previewFont.upm} · x-h {previewFont.xHeight}
                  </div>
                </div>
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--muted-2)' }}>
                    Weights
                  </div>
                  <div className="mt-1 font-mono-tech text-[12px]" style={{ color: 'var(--ink)' }}>
                    {previewFont.weights.length} styles
                  </div>
                </div>
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--muted-2)' }}>
                    Glyphs
                  </div>
                  <div className="mt-1 font-mono-tech text-[12px]" style={{ color: 'var(--ink)' }}>
                    {previewFont.glyphCount}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: FLUSH MONOCHROME SPECIMEN GRID */}
      {viewMode === 'grid' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className="flex h-11 shrink-0 items-center justify-between gap-4 border-b px-6"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
          >
            <input
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder="Type to preview all fonts live…"
              className="w-full max-w-[380px] bg-transparent text-[13px] outline-none"
              style={{ color: 'var(--ink)' }}
            />
            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
                <span>{sampleSize}px</span>
                <input
                  type="range"
                  min={22}
                  max={52}
                  value={sampleSize}
                  onChange={(e) => setSampleSize(Number(e.target.value))}
                  className="satori-slider w-16"
                />
              </label>
              <label className="flex items-center gap-2 font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
                <span>{tracking.toFixed(2)}em</span>
                <input
                  type="range"
                  min={-0.06}
                  max={0.08}
                  step={0.01}
                  value={tracking}
                  onChange={(e) => setTracking(Number(e.target.value))}
                  className="satori-slider w-16"
                />
              </label>
              <div className="flex items-center gap-1.5">
                {SURFACE_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    title={sw.label}
                    aria-label={`${sw.label} card surface`}
                    onClick={() => setGlobalSurface(sw.id)}
                    className="satori-swatch-round h-3.5 w-3.5 cursor-pointer border transition-transform hover:scale-125"
                    style={{
                      backgroundColor: sw.bg,
                      borderColor: globalSurface === sw.id ? 'var(--ink)' : 'var(--border-strong)',
                      boxShadow: globalSurface === sw.id ? '0 0 0 1.5px var(--brand-red)' : 'none',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((font, idx) => {
                const colors = getGridCardColors(font);
                return (
                  <motion.div
                    key={font.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.024, 0.24), ease: [0.22, 1, 0.36, 1] }}
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      if (selectMode) {
                        toggleSelected(font.id);
                      } else {
                        onOpenSpecimen(font.id);
                      }
                    }}
                    className="satori-card flex h-[220px] cursor-pointer flex-col justify-between border-b border-r p-6"
                    style={{
                      backgroundColor: selectMode && selectedIds.includes(font.id) ? 'var(--surface-elevated)' : colors.bg,
                      borderColor: selectMode && selectedIds.includes(font.id) ? 'var(--ink)' : 'var(--border)',
                    }}
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2 font-medium" style={{ color: colors.ink }}>
                        {selectMode && (
                          <span
                            className="flex h-4 w-4 shrink-0 items-center justify-center border"
                            style={{
                              backgroundColor: selectedIds.includes(font.id) ? 'var(--invert-bg)' : 'transparent',
                              borderColor: selectedIds.includes(font.id) ? 'var(--invert-bg)' : colors.meta,
                              color: 'var(--invert-ink)',
                            }}
                          >
                            {selectedIds.includes(font.id) && <Check size={11} strokeWidth={3} />}
                          </span>
                        )}
                        {font.name}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(font.id);
                        }}
                        className="cursor-pointer p-1 transition-transform hover:scale-125"
                      >
                        <Star size={12} fill={font.favorite ? colors.ink : 'none'} color={font.favorite ? colors.ink : colors.meta} />
                      </button>
                    </div>
                    <div
                      className="satori-specimen-word truncate"
                      style={{
                        fontFamily: font.cssFamily,
                        fontSize: `${font.category === 'Monospace' ? Math.round(sampleSize * 0.8) : sampleSize}px`,
                        letterSpacing: `${tracking}em`,
                        fontStyle: font.id === 'instrument-serif' ? 'italic' : 'normal',
                        color: colors.ink,
                      }}
                    >
                      {sampleText || font.name}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11.5px]" style={{ color: colors.meta }}>
                      <span className="truncate">{font.foundry}</span>
                      {(() => {
                        const lic = classifyLicense(font.license);
                        return (
                          <span
                            className="shrink-0 border px-1.5 py-0.5 font-mono-tech text-[8.5px] font-semibold leading-none"
                            style={{
                              backgroundColor: font.activeOnMac ? 'var(--green-soft)' : lic.bg,
                              borderColor: font.activeOnMac ? 'var(--green-border)' : lic.border,
                              color: font.activeOnMac ? 'var(--green)' : lic.color,
                            }}
                          >
                            {font.activeOnMac ? 'ACTIVE' : lic.shortLabel}
                          </span>
                        );
                      })()}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
