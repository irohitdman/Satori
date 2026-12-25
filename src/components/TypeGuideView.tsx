import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface TypeGuideViewProps {
  onBack: () => void;
}

export const TypeGuideView: React.FC<TypeGuideViewProps> = ({ onBack }) => {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="satori-btn flex h-8 w-8 cursor-pointer items-center justify-center border"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
            aria-label="Back to library"
          >
            <ArrowLeft size={14} />
          </button>
          <span className="font-mono-tech text-[11px] font-semibold tracking-[0.06em]" style={{ color: 'var(--ink)' }}>
            TYPE GUIDE
          </span>
          <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
            · HOW TO SELECT A TYPEFACE
          </span>
        </div>
        <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
          5 PRACTICAL CHECKS
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Intro band */}
        <div className="border-b px-8 py-10" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
          <div className="max-w-[760px]">
            <div className="mb-3 font-mono-tech text-[10px] font-semibold tracking-[0.12em]" style={{ color: 'var(--brand-red)' }}>
              SATORI FIELD MANUAL
            </div>
            <h1
              className="font-display text-[36px] font-bold leading-[1.08] tracking-[-0.03em]"
              style={{ color: 'var(--ink)' }}
            >
              Pick fonts that hold up in real work, not just on a poster.
            </h1>
            <p className="mt-3 text-[14px] leading-[22px]" style={{ color: 'var(--muted)' }}>
              A calm, five-step checklist you can run inside Satori before committing a typeface to a brand identity, website, or client deck.
            </p>
          </div>
        </div>

        {/* 01 · Mood & Role */}
        <section className="grid grid-cols-1 border-b lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col gap-2 border-b p-8 lg:col-span-4 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.1em]" style={{ color: 'var(--brand-red)' }}>
              01 · ROLE
            </span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Choose by job first, vibe second.
            </h2>
            <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              One family rarely excels at everything. Assign clear roles early so headings, reading copy, and specs each have breathing room.
            </p>
          </div>
          <div className="grid grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0 lg:col-span-8" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
            {[
              { role: 'DISPLAY / WORDMARK', sample: 'Aa', font: "'Space Grotesk', sans-serif", note: 'Strong personality, tight tracking, distinctive terminals (R, g, Q, &).' },
              { role: 'BODY / UI TEXT', sample: 'Read', font: "'Inter', sans-serif", note: 'Open counters, comfortable x-height, stays crisp at 13px–16px.' },
              { role: 'MONO / DATA', sample: '01:42', font: "'JetBrains Mono', monospace", note: 'Aligned tabular numerals for prices, specs, code, and labels.' },
            ].map((item) => (
              <div key={item.role} className="flex flex-col justify-between gap-4 p-7" style={{ borderColor: 'var(--border)' }}>
                <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                  {item.role}
                </span>
                <div className="text-[44px] font-bold leading-none tracking-[-0.03em]" style={{ fontFamily: item.font, color: 'var(--ink)' }}>
                  {item.sample}
                </div>
                <p className="text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 02 · Reading Metrics */}
        <section className="grid grid-cols-1 border-b lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col gap-2 border-b p-8 lg:col-span-4 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.1em]" style={{ color: 'var(--brand-red)' }}>
              02 · METRICS
            </span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Read the vertical proportions.
            </h2>
            <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Open the <strong style={{ color: 'var(--ink)' }}>GLYPH</strong> tab on any typeface to see where its lines actually sit. Higher x-height reads larger and feels modern; lower x-height feels classic and editorial.
            </p>
          </div>
          <div className="flex flex-col justify-center p-8 lg:col-span-8" style={{ backgroundColor: 'var(--surface)' }}>
            <div className="border p-5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
              <svg width="100%" height="150" viewBox="0 0 640 150" preserveAspectRatio="xMidYMid meet">
                <line x1="20" y1="36" x2="620" y2="36" stroke="var(--muted-2)" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                <line x1="20" y1="62" x2="620" y2="62" stroke="var(--muted)" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />
                <line x1="20" y1="112" x2="620" y2="112" stroke="#E63329" strokeWidth="1.5" />
                <line x1="20" y1="136" x2="620" y2="136" stroke="var(--muted-2)" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />

                <text x="24" y="30" fontFamily="'JetBrains Mono', monospace" fontSize="9.5" fill="var(--muted-2)">CAP HEIGHT</text>
                <text x="24" y="56" fontFamily="'JetBrains Mono', monospace" fontSize="9.5" fill="var(--muted)">X-HEIGHT</text>
                <text x="24" y="106" fontFamily="'JetBrains Mono', monospace" fontSize="9.5" fontWeight="600" fill="#E63329">BASELINE · 0</text>
                <text x="546" y="131" fontFamily="'JetBrains Mono', monospace" fontSize="9.5" fill="var(--muted-2)">DESCENDER</text>

                <text
                  x="330"
                  y="112"
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                  fontFamily="'Space Grotesk', sans-serif"
                  fontWeight="700"
                  fontSize="98"
                  fill="var(--ink)"
                >
                  Hxgp
                </text>
              </svg>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[12px] md:grid-cols-4">
              {[
                { k: 'CAP HEIGHT', v: 'Top of flat uppercase letters (H, E, T).' },
                { k: 'X-HEIGHT', v: 'Height of lowercase core (x, a, e). Drives readability.' },
                { k: 'BASELINE', v: 'Invisible shelf letters rest on. Match this when pairing.' },
                { k: 'DESCENDER', v: 'Lowest tail (g, p, y). Watch for clipping in tight UI.' },
              ].map((m) => (
                <div key={m.k} className="border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                  <div className="mb-1 font-mono-tech text-[9px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {m.k}
                  </div>
                  <div className="text-[11.5px] leading-[16px]" style={{ color: 'var(--muted)' }}>
                    {m.v}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 03 · Stress Testing */}
        <section className="grid grid-cols-1 border-b lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col gap-2 border-b p-8 lg:col-span-4 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.1em]" style={{ color: 'var(--brand-red)' }}>
              03 · STRESS TEST
            </span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Catch weak fonts in 10 seconds.
            </h2>
            <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Use the <strong style={{ color: 'var(--ink)' }}>Brand Stress Pairs</strong> bench in the GLYPH tab and the <strong style={{ color: 'var(--ink)' }}>Wordmark Scale Check</strong> in Specimen before falling in love with a headline.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 p-8 md:grid-cols-3 lg:col-span-8" style={{ backgroundColor: 'var(--surface)' }}>
            {[
              { tag: 'CONFUSABLES', ex: 'Il1  O0', desc: 'Can users tell uppercase I, lowercase l, and 1 apart? Crucial for UI, IDs, and packaging.' },
              { tag: 'KERNING PAIRS', ex: 'AV To Wa', desc: 'Awkward gaps between diagonals and crossbars immediately reveal rushed spacing.' },
              { tag: 'SCALE RANGE', ex: '16 → 96px', desc: 'Thin strokes that look graceful at 96px can vanish completely at favicon or mobile size.' },
            ].map((c) => (
              <div key={c.tag} className="flex flex-col justify-between gap-4 border p-5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                  {c.tag}
                </span>
                <div className="font-display text-[28px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                  {c.ex}
                </div>
                <p className="text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                  {c.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 04 · Currency & Language */}
        <section className="grid grid-cols-1 border-b lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col gap-2 border-b p-8 lg:col-span-4 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.1em]" style={{ color: 'var(--brand-red)' }}>
              04 · COVERAGE
            </span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Check symbols &amp; diacritics early.
            </h2>
            <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Many trendy display fonts skip currencies like <strong style={{ color: 'var(--ink)' }}>₹</strong> or accented letters. Satori flags missing glyphs with a dashed Signal Red box inside Specimen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 p-8 lg:col-span-8" style={{ backgroundColor: 'var(--surface)' }}>
            {['₹', '€', '£', '¥', '$', '%', 'é', 'ñ', 'ü', 'ç', 'ö', 'ß'].map((g) => (
              <div
                key={g}
                className="flex h-16 w-16 items-center justify-center border font-display text-[26px] font-semibold"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
              >
                {g}
              </div>
            ))}
          </div>
        </section>

        {/* 05 · License Safety */}
        <section className="grid grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col gap-2 border-b p-8 lg:col-span-4 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
            <span className="font-mono-tech text-[10px] font-semibold tracking-[0.1em]" style={{ color: 'var(--brand-red)' }}>
              05 · LICENSING
            </span>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Know what can ship to a client.
            </h2>
            <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Use the <strong style={{ color: 'var(--ink)' }}>All Lic | Free | Trial | Paid</strong> filter in your Library so a trial cut never sneaks into a final client delivery.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 p-8 md:grid-cols-3 lg:col-span-8" style={{ backgroundColor: 'var(--surface)' }}>
            <div className="flex flex-col gap-2 border p-5" style={{ borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' }}>
              <span className="font-mono-tech text-[10px] font-semibold" style={{ color: '#1A7F55' }}>
                FREE COMMERCIAL
              </span>
              <p className="text-[12px] leading-[18px]" style={{ color: '#14532D' }}>
                SIL OFL, Apache, MIT, or open-source. Safe for logos, apps, websites, and client work.
              </p>
            </div>
            <div className="flex flex-col gap-2 border p-5" style={{ borderColor: '#FECACA', backgroundColor: '#FEF2F2' }}>
              <span className="font-mono-tech text-[10px] font-semibold" style={{ color: '#E63329' }}>
                TRIAL · NOT FOR CLIENT
              </span>
              <p className="text-[12px] leading-[18px]" style={{ color: '#7F1D1D' }}>
                For internal mockups and testing only. Purchase a full license before publishing.
              </p>
            </div>
            <div className="flex flex-col gap-2 border p-5" style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg)' }}>
              <span className="font-mono-tech text-[10px] font-semibold" style={{ color: 'var(--ink)' }}>
                PAID / SYSTEM
              </span>
              <p className="text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                Verify seat count, webfont embedding, or macOS bundling rights with the foundry.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
