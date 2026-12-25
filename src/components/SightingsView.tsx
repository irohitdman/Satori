import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Plus, Puzzle, Trash2, X } from 'lucide-react';
import type { FontItem, SightingCard } from '../types';
import { playHoverTick, playClickDetent } from '../utils/sound';

interface SightingsViewProps {
  sightings: SightingCard[];
  fonts: FontItem[];
  onOpenSpecimen: (fontId: string) => void;
  onOpenPairing: (fontId: string) => void;
  onActivateFont: (fontId: string) => void;
  onOpenImport?: () => void;
  onTrackFont?: (sig: SightingCard, displayName: string) => void;
  onDeleteSighting?: (id: string) => void;
  onSimulateCapture: (domain: string, primaryName: string, secondaryName: string) => void;
  soundEnabled: boolean;
}

const UPPER_ACRONYMS = new Set(['itc', 'ibm', 'ui', 'ux', 'sf', 'bt', 'lt', 'mt', 'pt', 'ff', 'gt', 'abc', 'pp', 'fk']);

function prettifySlug(raw: string): string {
  let cleaned = (raw || '').replace(/['"]/g, '').trim();
  if (!cleaned) return 'Unknown';
  cleaned = cleaned.replace(/[_\s-]?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}.*$/i, '').trim();
  cleaned = cleaned.replace(/__[0-9a-f]{6,}.*$/i, '').trim();
  cleaned = cleaned.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Unknown';
  if (cleaned === cleaned.toLowerCase()) {
    return cleaned
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => (UPPER_ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
  }
  return cleaned
    .split(/\s+/)
    .map((w) => (UPPER_ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w))
    .join(' ');
}

function normalizeCoreFamily(name: string): string {
  return name
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\b(grotesk|grotesque|text|display|pro|std|vf|variable|regular|medium|bold|sans|serif|mono|italic|neue)\b/g, (m) =>
      m === 'neue' || m === 'grotesk' || m === 'grotesque' ? m : '',
    )
    .replace(/\bgrotesque\b/g, 'grotesk')
    .replace(/\s+/g, ' ')
    .trim();
}

// Reliable canvas glyph-width check — unlike document.fonts.check(), this does NOT return false positives for missing fonts!
const _fontProbeCache = new Map<string, boolean>();
function isFontReallyInstalledOnSystem(name: string): boolean {
  const key = (name || '').replace(/['"]/g, '').trim().toLowerCase();
  if (!key) return false;
  if (_fontProbeCache.has(key)) return _fontProbeCache.get(key)!;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    const sample = 'mmmmmmmmmmlli1234567890gQ';
    const baselines = ['monospace', 'sans-serif', 'serif'];
    const baseWidths = baselines.map((b) => {
      ctx.font = `72px ${b}`;
      return ctx.measureText(sample).width;
    });
    const found = baselines.some((b, i) => {
      ctx.font = `72px "${name}", ${b}`;
      return Math.abs(ctx.measureText(sample).width - baseWidths[i]) > 0.5;
    });
    _fontProbeCache.set(key, found);
    return found;
  } catch {
    return false;
  }
}

export const SightingsView: React.FC<SightingsViewProps> = ({
  sightings,
  fonts,
  onOpenSpecimen,
  onOpenPairing,
  onActivateFont,
  onOpenImport,
  onTrackFont,
  onDeleteSighting,
  onSimulateCapture,
  soundEnabled,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'LOOKALIKES' | 'CHROME' | 'AURA'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(sightings[0]?.id ?? '');
  const [extOpen, setExtOpen] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);
  const [previewMode, setPreviewMode] = useState<'sample' | 'site'>('sample');
  const [sampleHeading, setSampleHeading] = useState('Form follows feeling.');
  const [sampleSubheading, setSampleSubheading] = useState(
    'Twelve typographers walked into a kerning table and argued about the letter g until midnight.',
  );

  // Quick test-capture fields inside the Extension modal
  const [testUrl, setTestUrl] = useState('https://studio-archive.example');
  const [testPrimary, setTestPrimary] = useState('Fraunces');
  const [testSecondary, setTestSecondary] = useState('DM Sans');

  const filtered = useMemo(() => {
    return sightings.filter((s) => {
      if (filter === 'AURA' && s.source !== 'AURA') return false;
      if (filter === 'CHROME' && s.source !== 'CHROME' && s.source !== 'BRAVE') return false;
      if (filter === 'LOOKALIKES' && !s.lookalikeFor) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.domain.toLowerCase().includes(q) ||
          s.primaryName.toLowerCase().includes(q) ||
          s.secondaryName.toLowerCase().includes(q) ||
          s.industry.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sightings, filter, search]);

  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? sightings[0];

  const resolveFontByName = (rawName: string) => {
    const clean = prettifySlug(rawName);
    const exact = fonts.find((f) => f.name.toLowerCase() === clean.toLowerCase());
    if (exact) {
      return {
        status: 'exact' as const,
        font: exact,
        displayName: clean,
        previewCss: exact.cssFamily,
        note: `Installed in Satori (${exact.name})`,
      };
    }

    // Real canvas pixel-width check (never lies about missing fonts!)
    if (isFontReallyInstalledOnSystem(rawName) || isFontReallyInstalledOnSystem(clean)) {
      return {
        status: 'system' as const,
        font: null,
        displayName: clean,
        previewCss: `'${rawName}', '${clean}', sans-serif`,
        note: 'Installed on your Mac (not added to Satori yet)',
      };
    }

    // Check optical-sibling match (e.g. "Neue Haas Grotesk Text" <-> "Neue Haas Display")
    const core = normalizeCoreFamily(clean);
    const sibling =
      core.length >= 4
        ? fonts.find((f) => {
            const fc = normalizeCoreFamily(f.name);
            return fc && (fc === core || fc.includes(core) || core.includes(fc));
          })
        : undefined;

    if (sibling) {
      return {
        status: 'sibling' as const,
        font: sibling,
        displayName: clean,
        previewCss: sibling.cssFamily,
        note: `Exact cut missing — showing nearest installed: ${sibling.name}`,
      };
    }

    const words = core.split(' ').filter((w) => w.length >= 4 && w !== 'grotesk' && w !== 'neue');
    const looseSibling = words.length
      ? fonts.find((f) => words.every((w) => f.name.toLowerCase().includes(w)))
      : undefined;

    if (looseSibling) {
      return {
        status: 'sibling' as const,
        font: looseSibling,
        displayName: clean,
        previewCss: looseSibling.cssFamily,
        note: `Exact cut missing — showing nearest installed: ${looseSibling.name}`,
      };
    }

    return {
      status: 'fallback' as const,
      font: null,
      displayName: clean,
      previewCss: `-apple-system, BlinkMacSystemFont, 'Inter', sans-serif`,
      note: 'Not installed locally — previewing in system fallback',
    };
  };

  const resolveMatch = (sig: SightingCard) => {
    const primary = resolveFontByName(sig.primaryName);
    const secondary = resolveFontByName(sig.secondaryName);
    const hasDistinctBody =
      !!secondary.displayName && secondary.displayName.toLowerCase() !== primary.displayName.toLowerCase();
    return {
      ...primary,
      displayPrimary: primary.displayName,
      displaySecondary: secondary.displayName,
      primary,
      secondary,
      hasDistinctBody,
    };
  };

  const handleCopyExt = () => {
    navigator.clipboard?.writeText('http://127.0.0.1:41900/api/capture').catch(() => {});
    playClickDetent(soundEnabled);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1600);
  };

  const getPlateStyle = (_surface: SightingCard['surface']) => ({
    bg: 'var(--bg)',
    ink: 'var(--ink)',
    muted: 'var(--muted)',
    rule: 'var(--border)',
  });

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Compact Header */}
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
            placeholder="Filter domain, font, or industry…"
            className="satori-input h-8 w-[240px] border px-3 text-[12px]"
          />
          <div className="flex items-center">
            {[
              { id: 'ALL' as const, label: `All ${sightings.length}` },
              { id: 'LOOKALIKES' as const, label: 'Matches' },
              { id: 'CHROME' as const, label: 'Chrome / Brave' },
              { id: 'AURA' as const, label: 'Aura' },
            ].map((tab, i) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  data-active={active ? 'true' : 'false'}
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setFilter(tab.id);
                  }}
                  className="satori-seg h-8 cursor-pointer border px-3 font-mono-tech text-[10.5px] font-medium"
                  style={{ borderLeftWidth: i === 0 ? 1 : 0 }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onMouseEnter={() => playHoverTick(soundEnabled)}
          onClick={() => {
            playClickDetent(soundEnabled);
            setExtOpen(true);
          }}
          className="satori-btn satori-btn-secondary flex h-8 cursor-pointer items-center gap-2 border px-3 font-mono-tech text-[10.5px] font-semibold"
        >
          <span className="satori-dot-round h-1.5 w-1.5" style={{ backgroundColor: 'var(--green)' }} />
          <Puzzle size={12} />
          Browser Extension
        </button>
      </header>

      {/* Constant Specimen Copy Bar — compare every sighting with identical heading + subheading */}
      <div
        className="flex shrink-0 flex-wrap items-center gap-3 border-b px-6 py-2.5"
        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
      >
        <div className="flex shrink-0 items-center">
          {[
            { id: 'sample' as const, label: 'Sample Copy' },
            { id: 'site' as const, label: 'Site Copy' },
          ].map((m, i) => (
            <button
              key={m.id}
              data-active={previewMode === m.id ? 'true' : 'false'}
              onMouseEnter={() => playHoverTick(soundEnabled)}
              onClick={() => {
                playClickDetent(soundEnabled);
                setPreviewMode(m.id);
              }}
              className="satori-seg h-7 cursor-pointer border px-2.5 font-mono-tech text-[10px] font-medium"
              style={{ borderLeftWidth: i === 0 ? 1 : 0 }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {previewMode === 'sample' ? (
          <>
            <input
              value={sampleHeading}
              onChange={(e) => setSampleHeading(e.target.value)}
              placeholder="Custom heading…"
              aria-label="Custom sighting heading"
              className="satori-input h-7 w-[220px] border px-2.5 text-[12px]"
            />
            <input
              value={sampleSubheading}
              onChange={(e) => setSampleSubheading(e.target.value)}
              placeholder="Custom subheading…"
              aria-label="Custom sighting subheading"
              className="satori-input h-7 min-w-[240px] flex-1 border px-2.5 text-[12px]"
            />
          </>
        ) : (
          <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
            Showing the original headline and copy scraped from each website.
          </span>
        )}
      </div>

      {/* Main 2-Pane Editorial Gallery + Sticky Inspector */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left: Equal-Height Borderless Poster Plates */}
        <div className="min-h-0 flex-1 overflow-y-auto border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
          {filtered.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-12 text-center">
              <div className="font-display text-[22px] font-semibold" style={{ color: 'var(--ink)' }}>
                No sightings match that filter.
              </div>
              <p className="max-w-[360px] text-[13px]" style={{ color: 'var(--muted)' }}>
                Install the universal Satori extension in Chrome, Brave, or Aura to save live sites straight into this gallery.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2">
              {filtered.map((sig, idx) => {
                const isSelected = selected?.id === sig.id;
                const plate = getPlateStyle(sig.surface);
                const match = resolveMatch(sig);
                const isFallback = match.status === 'fallback';
                const isSibling = match.status === 'sibling';
                return (
                  <motion.button
                    key={sig.id}
                    type="button"
                    data-active={isSelected ? 'true' : 'false'}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: Math.min(idx * 0.03, 0.24), ease: [0.22, 1, 0.36, 1] }}
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      setSelectedId(sig.id);
                    }}
                    className="satori-invert-row group relative flex h-[324px] cursor-pointer flex-col justify-between border-b border-r p-7 text-left"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    {/* Top Meta Line */}
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="satori-row-muted min-w-0 truncate font-mono-tech text-[10.5px] font-medium" style={{ color: plate.muted }}>
                          {sig.domain}
                        </span>
                        <span
                          className={isSelected ? 'shrink-0 font-mono-tech text-[9.5px] font-semibold tracking-[0.06em]' : 'satori-row-muted shrink-0 font-mono-tech text-[9.5px] font-semibold tracking-[0.06em]'}
                          style={{ color: isSelected ? '#FF6B63' : plate.muted }}
                        >
                          {sig.source}
                        </span>
                      </div>
                      {(isFallback || isSibling) && (
                        <div className="flex w-full items-center">
                          <span
                            className={`flex items-center gap-1 border px-1.5 py-0.5 font-mono-tech text-[9.5px] font-bold tracking-[0.05em] ${isSibling ? 'satori-row-blue' : ''}`}
                            style={{
                              borderColor: isSelected && isFallback ? '#FF6B63' : isFallback ? 'var(--brand-red-border)' : 'var(--blue-border)',
                              color: isSelected && isFallback ? '#FF8B84' : isFallback ? 'var(--brand-red)' : 'var(--blue)',
                              backgroundColor: isSelected && isFallback ? 'rgba(255,107,99,0.12)' : isFallback ? 'var(--brand-red-soft)' : 'var(--blue-soft)',
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: isSelected && isFallback ? '#FF8B84' : isFallback ? 'var(--brand-red)' : 'var(--blue)' }}
                            />
                            {isFallback ? 'MISSING · FALLBACK' : 'NEAREST CUT'}
                          </span>
                        </div>
                      )}

                    {/* Monumental Live Poster Headline — generous leading so descenders (g, y, p, q) never clip */}
                    <div
                      className={`flex w-full flex-col gap-2 py-2 ${isFallback ? 'satori-row-box border border-dashed px-3.5 py-3' : ''}`}
                      style={isFallback ? { borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface)' } : undefined}
                    >
                      <div
                        className={`line-clamp-2 pb-1 text-[31px] font-semibold leading-[1.24] tracking-[-0.025em] ${isFallback ? 'satori-row-muted' : 'satori-row-ink'}`}
                        style={{
                          fontFamily: match.previewCss,
                          fontStyle: sig.primaryFontId === 'instrument-serif' && !isFallback ? 'italic' : 'normal',
                          color: isFallback ? 'var(--muted)' : plate.ink,
                        }}
                      >
                        {previewMode === 'sample' ? (sampleHeading || 'Form follows feeling.') : sig.headline}
                      </div>
                      <p
                        className="satori-row-muted line-clamp-2 text-[12.5px] leading-[1.5]"
                        style={{ fontFamily: isFallback ? `-apple-system, BlinkMacSystemFont, 'Inter', sans-serif` : sig.secondaryCss, color: plate.muted }}
                      >
                        {previewMode === 'sample' ? (sampleSubheading || 'Sample subheading text for optical comparison.') : sig.snippet}
                      </p>
                      {(isFallback || isSibling) && (
                        <div
                          className={`mt-1 font-mono-tech text-[9.5px] ${isSibling ? 'satori-row-muted' : ''}`}
                          style={{ color: isFallback ? 'var(--brand-red)' : 'var(--blue)' }}
                        >
                          {isFallback
                            ? `Not on your Mac — previewing in system font`
                            : `Showing ${match.font?.name} (closest installed cut)`}
                        </div>
                      )}
                    </div>

                    {/* Bottom Hairline Footer */}
                    <div
                      className="satori-row-rule flex w-full items-center justify-between gap-3 border-t pt-3.5 font-mono-tech text-[10px]"
                      style={{ borderColor: plate.rule }}
                    >
                      <span className="satori-row-ink truncate" style={{ color: plate.ink }}>
                        {match.displayPrimary}
                        {match.displaySecondary && match.displaySecondary.toLowerCase() !== match.displayPrimary.toLowerCase()
                          ? ` + ${match.displaySecondary}`
                          : ''}
                      </span>
                      <span
                        className={sig.lookalikeFor ? 'shrink-0' : 'satori-row-muted shrink-0'}
                        style={{ color: sig.lookalikeFor ? '#E63329' : isFallback ? 'var(--muted-2)' : plate.muted }}
                      >
                        {sig.lookalikeFor ? 'MATCH 94%' : isFallback ? 'NOT LOCAL' : `${sig.primarySize}px`}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sticky Sighting Dossier Inspector */}
        {selected && (() => {
          const plate = getPlateStyle(selected.surface);
          const match = resolveMatch(selected);
          const isFallback = match.status === 'fallback';
          const isSibling = match.status === 'sibling';
          return (
            <aside
              className="flex w-[360px] shrink-0 flex-col justify-between overflow-y-auto p-7 xl:w-[400px]"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col gap-6"
              >
                <div className="flex items-center justify-between font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  <span>SIGHTING DOSSIER</span>
                  <span>{selected.capturedAt.toUpperCase()}</span>
                </div>

                {/* Live Website Header Preview */}
                <div className="flex flex-col gap-1.5">
                  <a
                    href={selected.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 font-display text-[20px] font-bold tracking-[-0.02em] hover:underline"
                    style={{ color: 'var(--ink)' }}
                  >
                    {selected.domain}
                    <ArrowUpRight size={15} style={{ color: 'var(--brand-red)' }} />
                  </a>
                  <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
                    {selected.industry} · Captured via {selected.source}
                  </span>
                </div>

                {/* Clean Contrast Specimen Strip */}
                <div
                  className={`border p-5 ${isFallback ? 'border-dashed' : ''}`}
                  style={{ backgroundColor: plate.bg, borderColor: 'var(--border-strong)', color: plate.ink }}
                >
                  {(isFallback || isSibling) && (
                    <div
                      className="mb-3 flex items-center justify-between border-b pb-2 font-mono-tech text-[9.5px]"
                      style={{ borderColor: 'var(--border)', color: isFallback ? 'var(--muted)' : 'var(--blue)' }}
                    >
                      <span>{isFallback ? 'FALLBACK PREVIEW' : 'NEAREST LOCAL CUT'}</span>
                      <span>{isFallback ? 'NOT INSTALLED' : match.font?.name.toUpperCase()}</span>
                    </div>
                  )}
                  <div
                    className="pb-1 text-[24px] font-semibold leading-[1.28]"
                    style={{
                      fontFamily: match.previewCss,
                      fontStyle: selected.primaryFontId === 'instrument-serif' && !isFallback ? 'italic' : 'normal',
                      letterSpacing: selected.primaryTracking,
                      color: isFallback ? 'var(--muted)' : plate.ink,
                    }}
                  >
                    {previewMode === 'sample' ? (sampleHeading || 'Form follows feeling.') : selected.headline}
                  </div>
                  <div
                    className="mt-2 text-[12.5px] leading-[1.55]"
                    style={{
                      fontFamily: match.secondary.previewCss,
                      color: plate.muted,
                    }}
                  >
                    {previewMode === 'sample' ? (sampleSubheading || 'Sample subheading text for optical comparison.') : selected.snippet}
                  </div>
                  {(isFallback || isSibling) && (
                    <div className="mt-3 pt-2 text-[11px] leading-[16px]" style={{ color: 'var(--muted-2)' }}>
                      {match.note}
                    </div>
                  )}
                  {match.hasDistinctBody && (match.secondary.status === 'fallback' || match.secondary.status === 'sibling') && (
                    <div className="mt-2 text-[11px] leading-[16px]" style={{ color: match.secondary.status === 'fallback' ? 'var(--brand-red)' : 'var(--blue)' }}>
                      Body: {match.secondary.displayName}{' '}
                      {match.secondary.status === 'fallback'
                        ? 'is not on your Mac — previewing in system font.'
                        : `missing — showing nearest cut (${match.secondary.font?.name}).`}
                    </div>
                  )}
                </div>

                {/* Per-Typeface Status Cards (acknowledges BOTH Heading & Body UI!) */}
                <div className="flex flex-col gap-2">
                  <div className="font-mono-tech text-[9.5px] tracking-[0.06em]" style={{ color: 'var(--muted-2)' }}>
                    {match.hasDistinctBody ? 'TYPEFACES IN THIS PAIRING (2)' : 'CAPTURED TYPEFACE (1)'}
                  </div>

                  {([
                    {
                      role: `HEADING · ${selected.primaryWeight} · ${selected.primarySize}px`,
                      info: match.primary,
                    },
                    ...(match.hasDistinctBody
                      ? [
                          {
                            role: 'BODY UI',
                            info: match.secondary,
                          },
                        ]
                      : []),
                  ]).map((entry) => {
                    const st = entry.info.status;
                    const badgeColor =
                      st === 'exact'
                        ? 'var(--green)'
                        : st === 'system' || st === 'sibling'
                          ? 'var(--blue)'
                          : 'var(--brand-red)';
                    const badgeLabel =
                      st === 'exact'
                        ? 'IN SATORI'
                        : st === 'system'
                          ? 'ON MAC'
                          : st === 'sibling'
                            ? 'NEAREST CUT'
                            : 'MISSING';
                    return (
                      <div
                        key={entry.role}
                        className="flex items-center justify-between gap-3 border p-3.5"
                        style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 font-mono-tech text-[9px]">
                            <span style={{ color: 'var(--muted-2)' }}>{entry.role}</span>
                            <span className="font-bold" style={{ color: badgeColor }}>
                              · {badgeLabel}
                            </span>
                          </div>
                          <div className="mt-1 truncate text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                            {entry.info.displayName}
                          </div>
                          {st === 'sibling' && entry.info.font && (
                            <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--muted)' }}>
                              Nearest installed: {entry.info.font.name}
                            </div>
                          )}
                        </div>
                        {entry.info.font ? (
                          <button
                            onMouseEnter={() => playHoverTick(soundEnabled)}
                            onClick={() => {
                              playClickDetent(soundEnabled);
                              onOpenSpecimen(entry.info.font!.id);
                            }}
                            className="satori-btn satori-btn-secondary shrink-0 cursor-pointer border px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold"
                          >
                            {st === 'sibling' ? 'Open Nearest' : 'Open ↗'}
                          </button>
                        ) : (
                          onTrackFont && (
                            <button
                              onMouseEnter={() => playHoverTick(soundEnabled)}
                              onClick={() => {
                                playClickDetent(soundEnabled);
                                onTrackFont(selected, entry.info.displayName);
                              }}
                              className="satori-btn satori-btn-secondary shrink-0 cursor-pointer border px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold"
                              style={{ color: st === 'fallback' ? 'var(--brand-red)' : 'var(--blue)' }}
                            >
                              + Add
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between border-t pt-2.5 font-mono-tech text-[10px]" style={{ borderColor: 'var(--border)' }}>
                    <span style={{ color: 'var(--muted-2)' }}>TRACKING / SCALE</span>
                    <span style={{ color: 'var(--ink)' }}>
                      {selected.primarySize}px / {selected.primaryTracking}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Actions — crisp 2-row stack */}
              <div className="flex flex-col gap-2 pt-6">
                {match.font ? (
                  <>
                    <button
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        onOpenSpecimen(match.font!.id);
                      }}
                      className="satori-btn satori-btn-primary flex h-9 cursor-pointer items-center justify-center gap-1.5 border text-[12px]"
                    >
                      {match.status === 'sibling'
                        ? `Open Nearest: ${match.font.name}`
                        : `Open ${match.font.name} Specimen`}{' '}
                      <ArrowUpRight size={13} />
                    </button>
                    <div className="flex gap-2">
                      <button
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          onOpenPairing(match.font!.id);
                        }}
                        className="satori-btn satori-btn-secondary h-9 flex-1 cursor-pointer border text-[11.5px] font-medium"
                      >
                        Pairing Lab
                      </button>
                      <button
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          onActivateFont(match.font!.id);
                        }}
                        className="satori-btn satori-btn-secondary h-9 flex-1 cursor-pointer border text-[11.5px] font-medium"
                      >
                        Activate Mac
                      </button>
                      {onDeleteSighting && (
                        <button
                          onMouseEnter={() => playHoverTick(soundEnabled)}
                          onClick={() => {
                            playClickDetent(soundEnabled);
                            onDeleteSighting(selected.id);
                          }}
                          aria-label="Remove sighting"
                          title="Remove sighting"
                          className="satori-btn satori-btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border"
                          style={{ color: 'var(--muted)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    {onTrackFont && (
                      <button
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          onTrackFont(selected, match.displayPrimary);
                        }}
                        className="satori-btn satori-btn-primary flex h-9 cursor-pointer items-center justify-center gap-1.5 border text-[12px]"
                      >
                        <Plus size={13} /> Move {match.displayPrimary} to All Fonts
                      </button>
                    )}
                    <div className="flex gap-2">
                      <button
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          onOpenImport?.();
                        }}
                        className="satori-btn satori-btn-secondary flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 border text-[11.5px] font-medium"
                      >
                        Import Font File / Mac OS <ArrowUpRight size={12} />
                      </button>
                      {onDeleteSighting && (
                        <button
                          onMouseEnter={() => playHoverTick(soundEnabled)}
                          onClick={() => {
                            playClickDetent(soundEnabled);
                            onDeleteSighting(selected.id);
                          }}
                          aria-label="Remove sighting"
                          title="Remove sighting"
                          className="satori-btn satori-btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border"
                          style={{ color: 'var(--muted)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </aside>
          );
        })()}
      </div>

      {/* Universal Browser Extension Modal (Chrome / Brave / Arc / Aura) */}
      <AnimatePresence>
        {extOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setExtOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.985 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-[560px] flex-col gap-5 border p-7 shadow-2xl"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <div className="flex items-center gap-2 font-mono-tech text-[10px] font-semibold" style={{ color: 'var(--green)' }}>
                    <span className="satori-dot-round h-1.5 w-1.5" style={{ backgroundColor: 'var(--green)' }} />
                    LOCAL BRIDGE READY · 127.0.0.1:41900
                  </div>
                  <h2 className="mt-1.5 font-display text-[20px] font-bold" style={{ color: 'var(--ink)' }}>
                    Satori Browser Extension
                  </h2>
                </div>
                <button
                  onClick={() => setExtOpen(false)}
                  aria-label="Close extension modal"
                  className="cursor-pointer p-1 hover:opacity-70"
                  style={{ color: 'var(--muted)' }}
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-[13px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                One lightweight <strong style={{ color: 'var(--ink)' }}>Manifest V3</strong> extension works independently across <strong style={{ color: 'var(--ink)' }}>Chrome, Brave, Arc, Edge, and Aura</strong>. Click the red <strong style={{ color: 'var(--brand-red)' }}>s.</strong> icon on any webpage to capture its heading and body typefaces straight into Sightings.
              </p>

              <div className="flex flex-col gap-2 border p-4 font-mono-tech text-[11px]" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                <div style={{ color: 'var(--muted-2)' }}>INSTALL (30 SECONDS)</div>
                <div style={{ color: 'var(--ink)' }}>1. Open <span style={{ color: 'var(--brand-red)' }}>chrome://extensions</span> (or <span style={{ color: 'var(--brand-red)' }}>brave://extensions</span>)</div>
                <div style={{ color: 'var(--ink)' }}>2. Toggle <strong>Developer mode</strong> → <strong>Load unpacked</strong></div>
                <div style={{ color: 'var(--ink)' }}>3. Select folder: <strong>browser-extension/</strong> inside Font Library</div>
                <button
                  onClick={handleCopyExt}
                  className="mt-2 flex w-fit cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-[10px] hover:border-[var(--ink)]"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
                >
                  {copiedPath ? <Check size={11} /> : <Copy size={11} />}
                  {copiedPath ? 'COPIED ENDPOINT' : 'COPY ENDPOINT URL'}
                </button>
              </div>

              {/* Quick Test Capture Form */}
              <div className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  SIMULATE A CAPTURE (QUICK TEST)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={testUrl}
                    onChange={(e) => setTestUrl(e.target.value)}
                    placeholder="domain.com"
                    className="satori-input col-span-3 h-8 border px-3 font-mono-tech text-[11.5px]"
                  />
                  <input
                    value={testPrimary}
                    onChange={(e) => setTestPrimary(e.target.value)}
                    placeholder="Heading font"
                    className="satori-input h-8 border px-3 text-[12px]"
                  />
                  <input
                    value={testSecondary}
                    onChange={(e) => setTestSecondary(e.target.value)}
                    placeholder="Body font"
                    className="satori-input h-8 border px-3 text-[12px]"
                  />
                  <button
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      const cleanDomain = testUrl.replace(/^https?:\/\//, '').split('/')[0] || 'example.com';
                      onSimulateCapture(cleanDomain, testPrimary, testSecondary);
                      setExtOpen(false);
                    }}
                    className="satori-btn satori-btn-primary flex h-8 cursor-pointer items-center justify-center gap-1 border text-[11.5px]"
                  >
                    <Plus size={12} /> Save Test
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
