import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowLeftRight } from 'lucide-react';
import type { FontItem } from '../types';
import { Dropdown } from './Dropdown';

interface PairingLabViewProps {
  fonts: FontItem[];
  initialFontA?: string;
  onOpenSpecimen: (fontId: string) => void;
  backLabel?: string;
  onBack?: () => void;
}

export const PairingLabView: React.FC<PairingLabViewProps> = ({
  fonts,
  initialFontA,
  onOpenSpecimen,
  backLabel,
  onBack,
}) => {
  const [fontAId, setFontAId] = useState(initialFontA ?? fonts.find((f) => f.id === 'fraunces')?.id ?? fonts[0]?.id ?? '');
  const [fontBId, setFontBId] = useState(fonts.find((f) => f.id === 'dm-sans')?.id ?? fonts[1]?.id ?? fonts[0]?.id ?? '');
  const [pairHeading, setPairHeading] = useState('Design systems built with typographic intent.');
  const [pairBody, setPairBody] = useState(
    'Balancing optical contrast between expressive display headlines and grounded interface body copy makes complex products calm, readable, and memorable.',
  );
  const [headingSize, setHeadingSize] = useState(48);
  const [bodySize, setBodySize] = useState(16);
  const [sandboxSurface, setSandboxSurface] = useState<'dark' | 'paper' | 'chalk'>('dark');

  const fontA = fonts.find((f) => f.id === fontAId) ?? fonts[0];
  const fontB = fonts.find((f) => f.id === fontBId) ?? fonts[1] ?? fonts[0];

  if (!fontA || !fontB) return null;

  const swapFonts = () => {
    setFontAId(fontB.id);
    setFontBId(fontA.id);
  };

  const sandboxColors = {
    dark: { bg: '#0B0B0B', ink: '#E9E9E9', muted: '#9A9A9A', label: '#C9C9C9', border: 'rgba(233,233,233,0.12)' },
    paper: { bg: '#F1F2F5', ink: '#14161A', muted: '#545964', label: '#545964', border: 'rgba(20,22,26,0.12)' },
    chalk: { bg: '#E9E9E9', ink: '#060606', muted: '#404040', label: '#14161A', border: 'rgba(6,6,6,0.14)' },
  }[sandboxSurface];

  const pickByIdOrCat = (preferredIds: string[], preferredCats: FontItem['category'][], excludeId?: string): FontItem | undefined => {
    for (const id of preferredIds) {
      const hit = fonts.find((f) => f.id === id && f.id !== excludeId);
      if (hit) return hit;
    }
    for (const cat of preferredCats) {
      const hit = fonts.find((f) => f.category === cat && f.id !== excludeId);
      if (hit) return hit;
    }
    return fonts.find((f) => f.id !== excludeId) ?? fonts[0];
  };

  const combos = [
    {
      aIds: ['fraunces', 'newsreader', 'playfair-display'],
      aCats: ['Serif', 'Display'] as FontItem['category'][],
      bIds: ['dm-sans', 'plus-jakarta-sans', 'inter', 'geist'],
      bCats: ['Sans-Serif', 'Monospace'] as FontItem['category'][],
      tag: 'COFFEE & HOSPITALITY',
      title: 'Single-Origin Editorial',
    },
    {
      aIds: ['space-grotesk', 'geist', 'bricolage-grotesque'],
      aCats: ['Sans-Serif', 'Display'] as FontItem['category'][],
      bIds: ['jetbrains-mono', 'geist-mono'],
      bCats: ['Monospace', 'Sans-Serif'] as FontItem['category'][],
      tag: 'SAAS & DEVTOOLS',
      title: 'Architectural Telemetry',
    },
    {
      aIds: ['instrument-serif', 'newsreader', 'playfair-display', 'fraunces'],
      aCats: ['Serif', 'Display', 'Sans-Serif'] as FontItem['category'][],
      bIds: ['inter', 'dm-sans', 'geist', 'plus-jakarta-sans'],
      bCats: ['Sans-Serif', 'Monospace', 'Serif'] as FontItem['category'][],
      tag: 'CULTURAL & PRESS',
      title: 'Quiet Monograph',
    },
  ];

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
            PAIRING LAB
          </span>
          <Dropdown
            value={fontA.id}
            options={fonts.map((f) => ({ value: f.id, label: `Heading: ${f.name}` }))}
            onChange={setFontAId}
            maxWidth="220px"
            menuMinWidth="230px"
            title="Select heading font"
          />
          <button
            onClick={swapFonts}
            title="Swap heading and body fonts"
            aria-label="Swap heading and body fonts"
            className="flex h-7 w-7 cursor-pointer items-center justify-center border transition-colors duration-150 hover:border-[var(--ink)]"
            style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
          >
            <ArrowLeftRight size={13} />
          </button>
          <Dropdown
            value={fontB.id}
            options={fonts.map((f) => ({ value: f.id, label: `Body: ${f.name}` }))}
            onChange={setFontBId}
            maxWidth="220px"
            menuMinWidth="230px"
            title="Select body font"
          />
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
            <span>H1 {headingSize}px</span>
            <input type="range" min={28} max={76} value={headingSize} onChange={(e) => setHeadingSize(Number(e.target.value))} className="satori-slider w-16" />
          </label>
          <label className="flex items-center gap-2 font-mono-tech text-[10.5px]" style={{ color: 'var(--muted)' }}>
            <span>Body {bodySize}px</span>
            <input type="range" min={13} max={24} value={bodySize} onChange={(e) => setBodySize(Number(e.target.value))} className="satori-slider w-14" />
          </label>
          <div className="flex items-center gap-1.5">
            {(['dark', 'paper', 'chalk'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSandboxSurface(s)}
                className="cursor-pointer border px-2.5 py-1 font-mono-tech text-[9.5px] font-semibold uppercase transition-colors"
                style={{
                  borderColor: sandboxSurface === s ? 'var(--brand-red)' : 'var(--border-strong)',
                  backgroundColor: sandboxSurface === s ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                  color: sandboxSurface === s ? 'var(--invert-ink)' : 'var(--muted)',
                }}
              >
                {s === 'paper' ? 'Mist' : s}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {/* Live Hierarchy Sandbox */}
        <motion.div
          layout
          className="flex flex-1 flex-col justify-center gap-6 border-b px-12 py-14 transition-colors duration-200"
          style={{ backgroundColor: sandboxColors.bg, borderColor: 'var(--border)' }}
        >
          <div className="font-mono-tech text-[10px] font-semibold tracking-[0.08em]" style={{ color: sandboxColors.label }}>
            LIVE PAIRING SANDBOX · {fontA.name.toUpperCase()} + {fontB.name.toUpperCase()}
          </div>
          <textarea
            value={pairHeading}
            onChange={(e) => setPairHeading(e.target.value)}
            rows={2}
            className="w-full max-w-[920px] resize-none overflow-hidden bg-transparent font-semibold leading-[1.08] tracking-[-0.025em] outline-none"
            style={{
              fontFamily: fontA.cssFamily,
              fontSize: `${headingSize}px`,
              fontStyle: fontA.id === 'instrument-serif' ? 'italic' : 'normal',
              color: sandboxColors.ink,
            }}
          />
          <textarea
            value={pairBody}
            onChange={(e) => setPairBody(e.target.value)}
            rows={3}
            className="w-full max-w-[680px] resize-none bg-transparent leading-[1.65] outline-none"
            style={{
              fontFamily: fontB.cssFamily,
              fontSize: `${bodySize}px`,
              color: sandboxColors.muted,
            }}
          />
          <div className="flex items-center gap-3 border-t pt-5" style={{ borderColor: sandboxColors.border }}>
            <button
              onClick={() => onOpenSpecimen(fontA.id)}
              className="satori-btn cursor-pointer border px-3 py-1.5 font-mono-tech text-[10.5px]"
              style={{ borderColor: sandboxColors.border, color: sandboxColors.ink }}
            >
              Inspect {fontA.name} →
            </button>
            <button
              onClick={() => onOpenSpecimen(fontB.id)}
              className="satori-btn cursor-pointer border px-3 py-1.5 font-mono-tech text-[10.5px]"
              style={{ borderColor: sandboxColors.border, color: sandboxColors.ink }}
            >
              Inspect {fontB.name} →
            </button>
          </div>
        </motion.div>

        {/* Curated Combos Strip */}
        <div className="grid shrink-0 grid-cols-1 border-b lg:grid-cols-3" style={{ borderColor: 'var(--border)' }}>
          {combos.map((combo, idx) => {
            const fa = pickByIdOrCat(combo.aIds, combo.aCats);
            const fb = pickByIdOrCat(combo.bIds, combo.bCats, fa?.id);
            if (!fa || !fb) return null;
            const isLoaded = fontA.id === fa.id && fontB.id === fb.id;
            return (
              <button
                key={combo.title}
                onClick={() => {
                  setFontAId(fa.id);
                  setFontBId(fb.id);
                }}
                className={`satori-card flex h-full cursor-pointer flex-col justify-between gap-3 p-8 text-left ${idx < 2 ? 'border-r' : ''}`}
                style={{
                  backgroundColor: isLoaded ? 'var(--surface-elevated)' : 'var(--surface)',
                  borderColor: 'var(--border)',
                  boxShadow: isLoaded ? 'inset 0 -2px 0 var(--brand-red)' : 'none',
                }}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between font-mono-tech text-[10px]">
                    <span style={{ color: 'var(--muted-2)' }}>{combo.tag}</span>
                    {isLoaded && <span style={{ color: 'var(--brand-red)' }}>ACTIVE</span>}
                  </div>
                  <div className="text-[28px] leading-tight" style={{ fontFamily: fa.cssFamily, color: 'var(--ink)' }}>
                    {combo.title}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 font-mono-tech text-[11px]" style={{ color: isLoaded ? 'var(--ink)' : 'var(--muted)' }}>
                  <span className="truncate">{fa.name} + {fb.name}</span>
                  <span className="shrink-0 whitespace-nowrap">{isLoaded ? '· Loaded' : '→ Load combo'}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Real-World Context Specimens */}
        <div className="flex flex-col gap-8 p-10" style={{ backgroundColor: 'var(--bg)' }}>
          <div className="flex items-center justify-between font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
            <span>REAL-WORLD SPECIMENS · {fontA.name.toUpperCase()} + {fontB.name.toUpperCase()}</span>
            <span>LARGE DISPLAY → MICRO UI SCALES</span>
          </div>

          {/* Row 1: Editorial Article + Mobile App Screen */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* 01 · Editorial Article */}
            <div
              className="flex flex-col justify-between gap-6 border p-8 xl:col-span-2"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                <span>01 · EDITORIAL ARTICLE / WEB ESSAY</span>
                <span>ISSUE 014 · 6 MIN READ</span>
              </div>
              <div className="flex flex-col gap-4">
                <h2
                  className="max-w-[620px] text-[38px] font-semibold leading-[1.08] tracking-[-0.025em]"
                  style={{ fontFamily: fontA.cssFamily, color: 'var(--ink)' }}
                >
                  Why quiet typography outlasts every visual trend.
                </h2>
                <p
                  className="max-w-[600px] text-[17px] leading-[1.55]"
                  style={{ fontFamily: fontB.cssFamily, color: 'var(--ink-2)' }}
                >
                  When optical contrast between display voice and reading body stays disciplined, complex products feel calm without shouting for attention.
                </p>
                <div
                  className="grid grid-cols-1 gap-5 border-t pt-5 text-[14px] leading-[1.7] md:grid-cols-2"
                  style={{ borderColor: 'var(--border)', fontFamily: fontB.cssFamily, color: 'var(--muted)' }}
                >
                  <p>
                    Great typographic pairings rarely rely on spectacle. Instead, they contrast structure — pairing a distinctive headline skeleton with a steady, generous reading cut that disappears over long paragraphs.
                  </p>
                  <p>
                    Test x-height alignment, italic color, and punctuation weight together here before committing the pair to a brand system, publication, or product interface.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t pt-4 font-mono-tech text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--muted-2)' }}>
                <span>BY STUDIO SATORI</span>
                <span>H1 38PX / LEAD 17PX / BODY 14PX</span>
              </div>
            </div>

            {/* 02 · Mobile App Mockup */}
            <div
              className="flex flex-col items-center justify-between gap-4 border p-6"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
            >
              <div className="flex w-full items-center justify-between font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                <span>02 · MOBILE APP</span>
                <span>11–24PX UI</span>
              </div>
              <div
                className="flex w-full max-w-[300px] flex-col gap-4 border p-5"
                style={{ backgroundColor: sandboxColors.bg, borderColor: 'var(--border-strong)', color: sandboxColors.ink }}
              >
                <div className="flex items-center justify-between text-[11px]" style={{ fontFamily: fontB.cssFamily, color: sandboxColors.muted }}>
                  <span>9:41</span>
                  <span className="font-mono-tech text-[9px]">TODAY</span>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="text-[22px] font-semibold leading-tight" style={{ fontFamily: fontA.cssFamily, color: sandboxColors.ink }}>
                    Morning Roast
                  </div>
                  <div className="text-[12px] leading-[1.45]" style={{ fontFamily: fontB.cssFamily, color: sandboxColors.muted }}>
                    3 single-origin lots arriving this Friday.
                  </div>
                </div>
                <div className="flex flex-col border-t" style={{ borderColor: sandboxColors.border }}>
                  {[
                    { title: 'Ethiopia Guji', sub: 'Washed · Jasmine', price: '$19' },
                    { title: 'Colombia Huila', sub: 'Honey · Citrus', price: '$21' },
                    { title: 'Kenya Nyeri', sub: 'Natural · Berry', price: '$23' },
                  ].map((item, idx) => (
                    <div
                      key={item.title}
                      className={`flex items-center justify-between py-2.5 ${idx < 2 ? 'border-b' : ''}`}
                      style={{ borderColor: sandboxColors.border }}
                    >
                      <div>
                        <div className="text-[13px] font-semibold" style={{ fontFamily: fontA.cssFamily, color: sandboxColors.ink }}>
                          {item.title}
                        </div>
                        <div className="text-[11px]" style={{ fontFamily: fontB.cssFamily, color: sandboxColors.muted }}>
                          {item.sub}
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold" style={{ fontFamily: fontB.cssFamily, color: sandboxColors.ink }}>
                        {item.price}
                      </span>
                    </div>
                  ))}
                </div>
                <div
                  className="py-2.5 text-center text-[12px] font-semibold"
                  style={{ backgroundColor: 'var(--brand-red)', color: '#F8F9FA', fontFamily: fontB.cssFamily }}
                >
                  Reserve Bag
                </div>
              </div>
              <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                CHECKS SMALL-SIZE LEGIBILITY
              </span>
            </div>
          </div>

          {/* Row 2: SaaS Landing Card + Scale Ladder */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* 03 · SaaS Landing Card */}
            <div className="flex flex-col justify-between gap-6 border p-8" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                <span>03 · WEB PRODUCT HERO</span>
                <span>LANDING PAGE</span>
              </div>
              <div className="flex flex-col gap-4">
                <h3
                  className="text-[32px] font-semibold leading-[1.1] tracking-[-0.02em]"
                  style={{ fontFamily: fontA.cssFamily, color: 'var(--ink)' }}
                >
                  Ship interfaces with calmer type.
                </h3>
                <p className="max-w-[460px] text-[14.5px] leading-[1.6]" style={{ fontFamily: fontB.cssFamily, color: 'var(--muted)' }}>
                  Pair expressive display headings with neutral body copy tuned for dense dashboards, pricing cards, and product documentation.
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <span
                    className="px-4 py-2 text-[12.5px] font-semibold"
                    style={{ backgroundColor: 'var(--invert-bg)', color: 'var(--invert-ink)', fontFamily: fontB.cssFamily }}
                  >
                    Start free trial
                  </span>
                  <span
                    className="border px-4 py-2 text-[12.5px] font-medium"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)', fontFamily: fontB.cssFamily }}
                  >
                    Read docs
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                {[
                  { t: 'Zero bloat', d: 'Load only the cuts your interface actually renders.' },
                  { t: 'Fast hierarchy', d: 'Clear weight jump keeps scanning effortless.' },
                ].map((f) => (
                  <div key={f.t} className="flex flex-col gap-1">
                    <div className="text-[14px] font-semibold" style={{ fontFamily: fontA.cssFamily, color: 'var(--ink)' }}>
                      {f.t}
                    </div>
                    <div className="text-[12.5px] leading-[1.5]" style={{ fontFamily: fontB.cssFamily, color: 'var(--muted)' }}>
                      {f.d}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 04 · Hierarchy Scale Ladder */}
            <div className="flex flex-col justify-between gap-5 border p-8" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                <span>04 · HIERARCHY SCALE LADDER</span>
                <span>{fontA.name} / {fontB.name}</span>
              </div>
              <div className="flex flex-col">
                {[
                  { role: 'H1 · 42PX', f: fontA, size: 42, weight: 600, sample: 'Type Clarity', color: 'var(--ink)' },
                  { role: 'H2 · 26PX', f: fontA, size: 26, weight: 600, sample: 'Modular Editorial Systems', color: 'var(--ink)' },
                  { role: 'H3 · 18PX', f: fontA, size: 18, weight: 600, sample: 'Section Header & Card Title', color: 'var(--ink)' },
                  { role: 'BODY · 15PX', f: fontB, size: 15, weight: 400, sample: 'Balanced reading copy across light and dark surfaces.', color: 'var(--muted)' },
                  { role: 'MICRO · 12PX', f: fontB, size: 12, weight: 500, sample: 'Caption, metadata label, button text, and helper note.', color: 'var(--muted-2)' },
                ].map((row, idx, arr) => (
                  <div
                    key={row.role}
                    className={`flex items-baseline justify-between gap-4 py-3 ${idx < arr.length - 1 ? 'border-b' : ''}`}
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <span
                      className="truncate leading-[1.15]"
                      style={{ fontFamily: row.f.cssFamily, fontSize: `${row.size}px`, fontWeight: row.weight, color: row.color }}
                    >
                      {row.sample}
                    </span>
                    <span className="shrink-0 font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                      {row.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
