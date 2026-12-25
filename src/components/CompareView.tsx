import React, { useState } from 'react';
import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import type { FontItem } from '../types';
import { Dropdown } from './Dropdown';

interface CompareViewProps {
  fonts: FontItem[];
  initialFontA?: string;
  onOpenSpecimen: (fontId: string) => void;
  backLabel?: string;
  onBack?: () => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  fonts,
  initialFontA,
  onOpenSpecimen,
  backLabel,
  onBack,
}) => {
  const [fontAId, setFontAId] = useState(initialFontA ?? fonts[0]?.id ?? 'space-grotesk');
  const [fontBId, setFontBId] = useState(fonts.find((f) => f.id === 'dm-sans')?.id ?? fonts[1]?.id ?? fonts[0]?.id ?? 'fraunces');
  const [mode, setMode] = useState<'overlay' | 'split'>('overlay');
  const [glyphPair, setGlyphPair] = useState('Rg');

  const fontA = fonts.find((f) => f.id === fontAId) ?? fonts[0];
  const fontB = fonts.find((f) => f.id === fontBId) ?? fonts[1] ?? fonts[0];

  if (!fontA || !fontB) return null;

  const swapFonts = () => {
    setFontAId(fontB.id);
    setFontBId(fontA.id);
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              title={backLabel ? `Back to ${backLabel}` : 'Back'}
              aria-label={backLabel ? `Back to ${backLabel}` : 'Back'}
              className="satori-btn flex h-7 shrink-0 cursor-pointer items-center gap-1.5 border px-2 font-mono-tech text-[10px] font-semibold"
              style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
            >
              <ArrowLeft size={12} />
              {backLabel && <span className="max-w-[120px] truncate">{backLabel}</span>}
            </button>
          )}
          <span className="font-mono-tech text-[11px] font-semibold tracking-[0.06em]" style={{ color: 'var(--ink)' }}>
            COMPARE
          </span>
          <Dropdown
            value={fontA.id}
            options={fonts.map((f) => ({ value: f.id, label: `A: ${f.name}` }))}
            onChange={setFontAId}
            maxWidth="210px"
            menuMinWidth="220px"
            title="Select Font A"
          />
          <button
            onClick={swapFonts}
            title="Swap fonts"
            aria-label="Swap fonts"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border transition-colors duration-150 hover:border-[var(--ink)]"
            style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
          >
            <ArrowLeftRight size={13} />
          </button>
          <Dropdown
            value={fontB.id}
            options={fonts.map((f) => ({ value: f.id, label: `B: ${f.name}` }))}
            onChange={setFontBId}
            maxWidth="210px"
            menuMinWidth="220px"
            title="Select Font B"
          />
        </div>

        <div className="flex">
          {(['overlay', 'split'] as const).map((m, i) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className="cursor-pointer border px-3 py-1.5 font-mono-tech text-[10.5px] font-semibold uppercase"
              style={{
                borderLeftWidth: i === 0 ? 1 : 0,
                borderColor: mode === m ? 'var(--invert-bg)' : 'var(--border-strong)',
                backgroundColor: mode === m ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                color: mode === m ? 'var(--invert-ink)' : 'var(--muted)',
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-3">
        <div className="min-h-0 overflow-y-auto border-r lg:col-span-2" style={{ borderColor: 'var(--border)' }}>
          {/* Band 1: Optical Proportion Inspector */}
          <div className="flex flex-col gap-6 border-b p-10" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                01 · OPTICAL PROPORTION INSPECTOR
              </span>
              <input
                value={glyphPair}
                onChange={(e) => setGlyphPair(e.target.value.slice(0, 5))}
                className="satori-input w-28 border px-2 py-1 text-center font-mono-tech text-[12px]"
              />
            </div>

            {mode === 'overlay' ? (
              <div className="relative flex min-h-[300px] items-center justify-center overflow-hidden">
                <div className="pointer-events-none absolute inset-x-0 top-[22%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                <div className="pointer-events-none absolute inset-x-0 top-[76%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                <span
                  className="select-none text-[200px] leading-none opacity-85"
                  style={{ fontFamily: fontA.cssFamily, color: 'var(--ink)' }}
                >
                  {glyphPair}
                </span>
                <span
                  className="pointer-events-none absolute select-none text-[200px] leading-none opacity-65"
                  style={{ fontFamily: fontB.cssFamily, color: 'var(--blue)' }}
                >
                  {glyphPair}
                </span>
              </div>
            ) : (
              <div className="grid min-h-[300px] grid-cols-2 items-center border" style={{ borderColor: 'var(--border)' }}>
                <div className="relative flex h-full flex-col items-center justify-center gap-3 border-r py-10" style={{ borderColor: 'var(--border)' }}>
                  <div className="pointer-events-none absolute inset-x-0 top-[26%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                  <div className="pointer-events-none absolute inset-x-0 top-[74%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                  <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--ink)' }}>
                    {fontA.name.toUpperCase()}
                  </span>
                  <span className="text-[136px] leading-none" style={{ fontFamily: fontA.cssFamily, color: 'var(--ink)' }}>
                    {glyphPair}
                  </span>
                </div>
                <div className="relative flex h-full flex-col items-center justify-center gap-3 py-10">
                  <div className="pointer-events-none absolute inset-x-0 top-[26%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                  <div className="pointer-events-none absolute inset-x-0 top-[74%] border-t border-dashed" style={{ borderColor: 'var(--border-strong)' }} />
                  <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--blue)' }}>
                    {fontB.name.toUpperCase()}
                  </span>
                  <span className="text-[136px] leading-none" style={{ fontFamily: fontB.cssFamily, color: 'var(--ink)' }}>
                    {glyphPair}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-6 font-mono-tech text-[10.5px]">
              <span className="flex items-center gap-2" style={{ color: 'var(--ink)' }}>
                <span className="h-2 w-2" style={{ backgroundColor: 'var(--ink)' }} /> {fontA.name} (x-h {fontA.xHeight} · {fontA.category})
              </span>
              <span className="flex items-center gap-2" style={{ color: 'var(--blue)' }}>
                <span className="h-2 w-2" style={{ backgroundColor: 'var(--blue)' }} /> {fontB.name} (x-h {fontB.xHeight} · {fontB.category})
              </span>
            </div>
          </div>

          {/* Band 2: Same-Size Reading Comparison */}
          <div className="border-b p-10" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-5 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
              02 · HEADLINE &amp; BODY DENSITY (IDENTICAL SCALE)
            </div>
            <div className="grid grid-cols-1 border md:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
              {[
                { f: fontA, color: 'var(--ink)', tag: 'A' },
                { f: fontB, color: 'var(--blue)', tag: 'B' },
              ].map(({ f, color, tag }, idx) => (
                <div
                  key={`${tag}-${f.id}`}
                  className={`flex flex-col gap-4 p-6 ${idx === 0 ? 'border-b md:border-b-0 md:border-r' : ''}`}
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                >
                  <div className="flex items-center justify-between font-mono-tech text-[10px]">
                    <span className="font-semibold" style={{ color }}>
                      {tag} · {f.name.toUpperCase()}
                    </span>
                    <span style={{ color: 'var(--muted-2)' }}>{f.category.toUpperCase()}</span>
                  </div>
                  <div
                    className="text-[30px] font-semibold leading-[1.12] tracking-[-0.02em]"
                    style={{ fontFamily: f.cssFamily, color: 'var(--ink)' }}
                  >
                    Precision across print and screen.
                  </div>
                  <p className="text-[14px] leading-[1.65]" style={{ fontFamily: f.cssFamily, color: 'var(--muted)' }}>
                    Hamburgefonstiv 0123456789 — optical aperture, stroke contrast, and horizontal rhythm determine how calm long paragraphs feel at small sizes.
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Band 3: Full Dossier Comparison Matrix */}
          <div className="p-10">
            <div className="mb-5 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
              03 · CLASSIFICATION, USAGE &amp; ALTERNATIVES
            </div>
            <div className="border" style={{ borderColor: 'var(--border)' }}>
              {/* Header row */}
              <div className="grid grid-cols-[140px_1fr_1fr] border-b font-mono-tech text-[10px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
                <div className="p-3.5" style={{ color: 'var(--muted-2)' }}>FIELD</div>
                <div className="border-l p-3.5 font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}>
                  A · {fontA.name}
                </div>
                <div className="border-l p-3.5 font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--blue)' }}>
                  B · {fontB.name}
                </div>
              </div>

              {/* Classification & Foundry */}
              {[
                {
                  label: 'CLASS',
                  a: <span className="font-semibold" style={{ color: 'var(--ink)' }}>{fontA.category}</span>,
                  b: <span className="font-semibold" style={{ color: 'var(--ink)' }}>{fontB.category}</span>,
                },
                {
                  label: 'FOUNDRY',
                  a: `${fontA.foundry} · ${fontA.year}`,
                  b: `${fontB.foundry} · ${fontB.year}`,
                },
                {
                  label: 'LICENSE',
                  a: fontA.license,
                  b: fontB.license,
                },
                {
                  label: 'BEST FOR',
                  a: fontA.tagline,
                  b: fontB.tagline,
                },
                {
                  label: 'VOICE / TONE',
                  a: (
                    <div className="flex flex-wrap gap-1.5">
                      {fontA.tone.map((t) => (
                        <span key={t} className="border px-2 py-0.5 font-mono-tech text-[9.5px]" style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)' }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ),
                  b: (
                    <div className="flex flex-wrap gap-1.5">
                      {fontB.tone.map((t) => (
                        <span key={t} className="border px-2 py-0.5 font-mono-tech text-[9.5px]" style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)' }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ),
                },
                {
                  label: 'INDUSTRIES',
                  a: (
                    <div className="flex flex-wrap gap-1.5">
                      {fontA.industries.map((ind) => (
                        <span key={ind} className="border px-2 py-0.5 text-[11px]" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}>
                          {ind}
                        </span>
                      ))}
                    </div>
                  ),
                  b: (
                    <div className="flex flex-wrap gap-1.5">
                      {fontB.industries.map((ind) => (
                        <span key={ind} className="border px-2 py-0.5 text-[11px]" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)', color: 'var(--ink)' }}>
                          {ind}
                        </span>
                      ))}
                    </div>
                  ),
                },
                {
                  label: 'ALTERNATIVES',
                  a: fontA.lookalikes.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      {fontA.lookalikes.slice(0, 4).map((lk) => (
                        <div key={lk.name} className="flex items-center justify-between gap-2 text-[12px]">
                          <span style={{ color: 'var(--ink)' }}>
                            {lk.name}{' '}
                            <span className="font-mono-tech text-[9px] uppercase" style={{ color: lk.tier === 'commercial' ? 'var(--brand-red)' : 'var(--green)' }}>
                              {lk.tier === 'commercial' ? 'PAID' : 'FREE'}
                            </span>
                          </span>
                          <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>{lk.score}%</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[12px]" style={{ color: 'var(--muted-2)' }}>Open specimen → Metadata to fetch</span>
                  ),
                  b: fontB.lookalikes.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      {fontB.lookalikes.slice(0, 4).map((lk) => (
                        <div key={lk.name} className="flex items-center justify-between gap-2 text-[12px]">
                          <span style={{ color: 'var(--ink)' }}>
                            {lk.name}{' '}
                            <span className="font-mono-tech text-[9px] uppercase" style={{ color: lk.tier === 'commercial' ? 'var(--brand-red)' : 'var(--green)' }}>
                              {lk.tier === 'commercial' ? 'PAID' : 'FREE'}
                            </span>
                          </span>
                          <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>{lk.score}%</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[12px]" style={{ color: 'var(--muted-2)' }}>Open specimen → Metadata to fetch</span>
                  ),
                },
              ].map((row, idx, arr) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-[140px_1fr_1fr] ${idx < arr.length - 1 ? 'border-b' : ''}`}
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="p-3.5 font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                    {row.label}
                  </div>
                  <div className="border-l p-3.5 text-[12.5px] leading-[18px]" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    {row.a}
                  </div>
                  <div className="border-l p-3.5 text-[12.5px] leading-[18px]" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    {row.b}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Metric & Verdict Panel */}
        <aside className="flex min-h-0 flex-col justify-between overflow-y-auto p-8" style={{ backgroundColor: 'var(--surface)' }}>
          <div className="flex flex-col gap-6">
            <div>
              <div className="mb-3 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                QUICK VERDICT
              </div>
              <div className="border p-4 text-[12.5px] leading-[19px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--muted)' }}>
                <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                  {fontA.category === fontB.category
                    ? `Same class (${fontA.category})`
                    : `${fontA.category} vs ${fontB.category}`}
                </span>
                {' — '}
                {fontA.category === fontB.category
                  ? 'Strong for choosing a direct substitute; compare x-height and stroke warmth carefully.'
                  : 'Natural pairing contrast! One anchors headlines while the other keeps prose distinct.'}
              </div>
            </div>

            <div>
              <div className="mb-4 font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                METRIC COMPARISON
              </div>
              <div className="flex flex-col">
                {[
                  { label: 'CAP HEIGHT', a: fontA.capHeight, b: fontB.capHeight },
                  { label: 'X-HEIGHT', a: fontA.xHeight, b: fontB.xHeight },
                  { label: 'X-H / UPM', a: `${Math.round((fontA.xHeight / fontA.upm) * 100)}%`, b: `${Math.round((fontB.xHeight / fontB.upm) * 100)}%` },
                  { label: 'CAP / UPM', a: `${Math.round((fontA.capHeight / fontA.upm) * 100)}%`, b: `${Math.round((fontB.capHeight / fontB.upm) * 100)}%` },
                  { label: 'GLYPHS', a: fontA.glyphCount, b: fontB.glyphCount },
                  { label: 'WEIGHTS', a: fontA.weights.length, b: fontB.weights.length },
                ].map((m) => (
                  <div key={m.label} className="flex items-center justify-between border-b py-3 font-mono-tech text-[11px]" style={{ borderColor: 'var(--border)' }}>
                    <span style={{ color: 'var(--muted-2)' }}>{m.label}</span>
                    <span className="flex gap-5">
                      <span style={{ color: 'var(--ink)' }}>{m.a}</span>
                      <span style={{ color: 'var(--blue)' }}>{m.b}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-6">
            <button
              onClick={() => onOpenSpecimen(fontA.id)}
              className="satori-btn satori-btn-secondary cursor-pointer border py-2.5 font-mono-tech text-[10.5px]"
            >
              OPEN {fontA.name.toUpperCase()} SPECIMEN →
            </button>
            <button
              onClick={() => onOpenSpecimen(fontB.id)}
              className="satori-btn satori-btn-secondary cursor-pointer border py-2.5 font-mono-tech text-[10.5px]"
            >
              OPEN {fontB.name.toUpperCase()} SPECIMEN →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
