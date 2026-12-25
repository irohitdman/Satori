import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ThemeMode } from '../types';

interface SettingsViewProps {
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  totalFonts: number;
  activeMacCount: number;
  autoLookalike: boolean;
  onToggleLookalike: () => void;
  onDeactivateAll: () => void;
  onNotify: (msg: string) => void;
  onReplayOnboarding: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onSetTheme,
  totalFonts,
  activeMacCount,
  autoLookalike,
  onToggleLookalike,
  onDeactivateAll,
  onNotify,
  onReplayOnboarding,
}) => {
  const [copiedToken, setCopiedToken] = useState(false);
  const [tab, setTab] = useState<'general' | 'brand'>('general');
  const [activeAnatomy, setActiveAnatomy] = useState<'nick' | 'clip' | 'dot' | null>(null);

  const handleCopyToken = () => {
    navigator.clipboard?.writeText('satori-local-bridge:http://127.0.0.1:41900').catch(() => {});
    setCopiedToken(true);
    onNotify('Copied local Aura Bridge endpoint & ping OK');
    setTimeout(() => setCopiedToken(false), 1800);
  };

  const copyHex = (hex: string, name: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    onNotify(`Copied ${name} (${hex})`);
  };

  const anatomyNotes = {
    nick: {
      title: '01 · The Nick (Left Cut)',
      history: 'Every lead movable type block (called a sort) had a small groove cut into its side so typesetters could identify the family and confirm it was right-side up purely by touch — without guessing.',
      meaning: 'Intentional curation and instant orientation — keeping only the typefaces you deliberately choose, knowing each family’s history, lineage, and pairings at a glance.',
    },
    clip: {
      title: '02 · The Specimen Clip (Top-Right Cut)',
      history: 'A single clipped corner marks a saved proof sheet, index card, or prized folder — like a folded page corner in a specimen book saying “keep this one.” It also shows alignment before you even read it.',
      meaning: 'Saving what resonates — capturing a typeface from the web via Aura Browser, clipping it into your personal archive, and returning to it when the right project calls.',
    },
    dot: {
      title: '03 · Lowercase s. & The Signal Dot',
      history: 'Satori (悟り) is the Japanese term for a sudden moment of clarity — seeing what matters without noise.',
      meaning: 'Paired with the quiet lowercase wordmark, the single Signal Red (#E63329) period acts as the final press impression: quiet, decisive, and unmistakable.',
    },
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-4">
          <div className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
            Settings
          </div>
          <div className="flex border" style={{ borderColor: 'var(--border)' }}>
            {[
              { id: 'general' as const, label: 'General' },
              { id: 'brand' as const, label: 'Brand & Story' },
            ].map((item, idx) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className="cursor-pointer px-3 py-1.5 text-[11.5px] font-medium transition-colors"
                  style={{
                    borderLeft: idx === 0 ? 'none' : '1px solid var(--border)',
                    backgroundColor: active ? 'var(--invert-bg)' : 'transparent',
                    color: active ? 'var(--invert-ink)' : 'var(--muted)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
        {tab === 'general' && (
          <div className="flex items-center gap-2">
            <button
              onClick={onReplayOnboarding}
              className="satori-btn satori-btn-secondary h-8 cursor-pointer border px-3 text-[12px]"
            >
              Re-run Onboarding
            </button>
            <button
              onClick={() => onNotify('Preferences saved cleanly')}
              className="satori-btn satori-btn-accent h-8 cursor-pointer px-4 text-[12px]"
            >
              Save Changes
            </button>
          </div>
        )}
      </header>

      {tab === 'brand' ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Hero Name Story */}
          <div className="grid grid-cols-1 border-b lg:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
            <div
              className="flex flex-col justify-between gap-6 border-b p-10 lg:border-b-0 lg:border-r"
              style={{ backgroundColor: '#060606', borderColor: 'var(--border)' }}
            >
              <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[#7A7A7A]">
                01 // NAME &amp; MEANING
              </span>
              <div className="flex flex-col gap-3">
                <div className="font-display text-[72px] font-bold leading-none tracking-[-0.05em] text-[#E9E9E9]">
                  satori<span style={{ color: '#E63329' }}>.</span>
                </div>
                <div className="font-mono-tech text-[12px] tracking-[0.06em] text-[#9A9A9A]">
                  悟り · /səˈtɔːri/ · &ldquo;sudden clarity&rdquo;
                </div>
              </div>
              <div className="flex flex-col gap-4">
                <p className="max-w-[440px] text-[13.5px] leading-[21px] text-[#A6A6A6]">
                  A font manager shouldn&rsquo;t feel like a warehouse of 1,000 forgotten system files.
                  We named it <strong className="text-[#E9E9E9]">Satori</strong> for that moment when you spot
                  a typeface on a site, inspect its proportions, history, and pairings, and instantly know
                  why it works.
                </p>
                <p className="max-w-[440px] border-t border-white/10 pt-3.5 text-[12px] leading-[18px] text-[#8E8E8E]">
                  <span className="text-[#E63329]">Mark —</span> A movable type sort with a clipped corner: the left <strong className="text-[#D4D4D4]">nick</strong> echoes how typesetters recognized fonts by touch, while the clipped top-right corner marks a saved specimen worth returning to.
                </p>
              </div>
            </div>

            {/* Interactive Mark Anatomy */}
            <div
              className="flex flex-col justify-between gap-6 p-10"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.12em]">
                <span style={{ color: 'var(--muted-2)' }}>02 // ANATOMY OF THE MARK</span>
                {activeAnatomy ? (
                  <button
                    onClick={() => setActiveAnatomy(null)}
                    className="cursor-pointer transition-opacity hover:opacity-70"
                    style={{ color: 'var(--muted)' }}
                  >
                    CLEAR ×
                  </button>
                ) : (
                  <span style={{ color: 'var(--brand-red)' }}>SELECT TO INSPECT</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-8">
                <div className="relative flex h-[160px] w-[160px] shrink-0 items-center justify-center">
                  <svg width="160" height="160" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <g transform="translate(10,10)">
                      <polygon points="0,0 74,0 100,26 100,100 0,100 0,68 7,64 7,56 0,52" fill="#E63329" />
                      <text
                        x="53"
                        y="66"
                        textAnchor="middle"
                        fontFamily="'Space Grotesk', sans-serif"
                        fontWeight="700"
                        fontSize="56"
                        letterSpacing="-2"
                        fill="#F8F9FA"
                      >
                        s.
                      </text>
                    </g>

                    {/* Unified drafting callouts — identical 1px hairline + outer tick + target dot */}
                    {activeAnatomy === 'nick' && (
                      <g>
                        <line x1="2" y1="66" x2="2" y2="74" stroke="var(--ink)" strokeWidth="1" />
                        <line x1="2" y1="70" x2="15" y2="70" stroke="var(--ink)" strokeWidth="1" />
                        <circle cx="15" cy="70" r="2.2" fill="var(--ink)" />
                      </g>
                    )}
                    {activeAnatomy === 'clip' && (
                      <g>
                        <line x1="110" y1="5" x2="115" y2="10" stroke="var(--ink)" strokeWidth="1" />
                        <line x1="112.5" y1="7.5" x2="99" y2="21" stroke="var(--ink)" strokeWidth="1" />
                        <circle cx="99" cy="21" r="2.2" fill="var(--ink)" />
                      </g>
                    )}
                    {activeAnatomy === 'dot' && (
                      <g>
                        <line x1="76" y1="116" x2="84" y2="116" stroke="var(--ink)" strokeWidth="1" />
                        <line x1="80" y1="116" x2="80" y2="83" stroke="var(--ink)" strokeWidth="1" />
                        <circle cx="80" cy="83" r="2.2" fill="var(--ink)" />
                      </g>
                    )}
                  </svg>
                </div>

                <div className="flex min-w-[220px] flex-1 flex-col gap-2">
                  {([
                    { id: 'nick', label: 'The Nick (Left cut)' },
                    { id: 'clip', label: 'The Specimen Clip (Top-right)' },
                    { id: 'dot', label: 'Lowercase s. & Period' },
                  ] as const).map((part) => {
                    const selected = activeAnatomy === part.id;
                    return (
                      <button
                        key={part.id}
                        onClick={() => setActiveAnatomy(selected ? null : part.id)}
                        className="cursor-pointer border px-3.5 py-2.5 text-left text-[12.5px] font-medium transition-colors"
                        style={{
                          borderColor: selected ? 'var(--brand-red)' : 'var(--border)',
                          backgroundColor: selected ? 'var(--brand-red-soft)' : 'var(--bg)',
                          color: selected ? 'var(--ink)' : 'var(--muted)',
                        }}
                      >
                        {part.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                {activeAnatomy ? (
                  <>
                    <div className="font-mono-tech text-[10.5px] font-semibold" style={{ color: 'var(--brand-red)' }}>
                      {anatomyNotes[activeAnatomy].title}
                    </div>
                    <p className="text-[12.5px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                      <strong style={{ color: 'var(--ink)' }}>Print origin:</strong> {anatomyNotes[activeAnatomy].history}
                    </p>
                    <p className="text-[12.5px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                      <strong style={{ color: 'var(--ink)' }}>In Satori:</strong> {anatomyNotes[activeAnatomy].meaning}
                    </p>
                  </>
                ) : (
                  <p className="text-[12.5px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                    A plain <strong style={{ color: 'var(--ink)' }}>Signal Red (#E63329)</strong> movable-type sort with a left-side <strong style={{ color: 'var(--ink)' }}>nick</strong>, a clipped <strong style={{ color: 'var(--ink)' }}>top-right corner</strong>, and lowercase <strong style={{ color: 'var(--ink)' }}>s.</strong> Select any part above to reveal its printing-press origin.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Colors & Type Tokens */}
          <div className="grid grid-cols-1 border-b lg:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
            <div
              className="flex flex-col gap-5 border-b p-10 lg:border-b-0 lg:border-r"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
            >
              <div className="font-mono-tech text-[10px] tracking-[0.12em]" style={{ color: 'var(--muted-2)' }}>
                03 // BRAND &amp; INTERFACE PALETTE (CLICK TO COPY)
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { name: 'Signal Red', hex: '#E63329', note: 'Brand dot & mark' },
                  { name: 'Obsidian', hex: '#060606', note: 'Dark ground' },
                  { name: 'Cool Mist', hex: '#F1F2F5', note: 'Light rail' },
                  { name: 'Ink', hex: '#14161A', note: 'Light typography' },
                  { name: 'Active Green', hex: '#007E46', note: 'Installed on Mac' },
                  { name: 'Aura Blue', hex: '#1D4ED8', note: 'Web capture' },
                ].map((sw) => (
                  <button
                    key={sw.hex}
                    onClick={() => copyHex(sw.hex, sw.name)}
                    className="flex cursor-pointer flex-col border text-left transition-opacity hover:opacity-85"
                    style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface)' }}
                  >
                    <div className="h-12 w-full border-b" style={{ backgroundColor: sw.hex, borderColor: 'var(--border)' }} />
                    <div className="p-2.5">
                      <div className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                        {sw.name}
                      </div>
                      <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted)' }}>
                        {sw.hex}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-5 p-10" style={{ backgroundColor: 'var(--surface)' }}>
              <div className="font-mono-tech text-[10px] tracking-[0.12em]" style={{ color: 'var(--muted-2)' }}>
                04 // TYPOGRAPHY SYSTEM
              </div>
              <div className="flex flex-col border" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                {[
                  { role: 'Wordmark & Display', family: 'Space Grotesk', sample: 'satori.', style: "'Space Grotesk', sans-serif", weight: 700 },
                  { role: 'Interface & Body', family: 'Inter', sample: 'Quiet precision for type research.', style: "'Inter', sans-serif", weight: 500 },
                  { role: 'Metrics & Specs', family: 'Geist Mono', sample: 'UPM 1000 · x-h 514 · #E63329', style: "'Geist Mono', monospace", weight: 500 },
                ].map((t, idx, arr) => (
                  <div
                    key={t.role}
                    className={`flex flex-col gap-1 p-4 ${idx < arr.length - 1 ? 'border-b' : ''}`}
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex justify-between font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                      <span>{t.role}</span>
                      <span>{t.family}</span>
                    </div>
                    <div
                      className="text-[20px]"
                      style={{ fontFamily: t.style, fontWeight: t.weight, color: 'var(--ink)' }}
                    >
                      {t.sample}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                The <strong style={{ color: 'var(--ink)' }}>s.</strong> movable-type mark anchors the sidebar header, browser tab favicon, and app icon alongside the lowercase <strong style={{ color: 'var(--ink)' }}>satori.</strong> wordmark.
              </p>
            </div>
          </div>
        </div>
      ) : (
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-2">
        {/* Left Column */}
        <div className="flex flex-col border-r" style={{ borderColor: 'var(--border)' }}>
          {/* Band 1 */}
          <div className="flex flex-col gap-5 border-b p-7" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="font-mono-tech text-[10.5px] font-semibold tracking-[0.08em]" style={{ color: 'var(--accent-text)' }}>
              01 // APPEARANCE &amp; SPECIMEN SURFACE
            </div>
            <div className="flex">
              {[
                { id: 'dark' as ThemeMode, title: 'Studio Dark', sub: '#0B0C0E · DARK' },
                { id: 'light' as ThemeMode, title: 'Editorial Paper', sub: '#FAF8F3 · LIGHT' },
                { id: 'system' as ThemeMode, title: 'System Match', sub: 'FOLLOW MACOS' },
              ].map((opt, idx) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onSetTheme(opt.id)}
                    className="satori-btn flex flex-1 cursor-pointer flex-col gap-1 border p-4 text-left"
                    style={{
                      borderLeftWidth: idx === 0 ? 1 : 0,
                      borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                      backgroundColor: active ? 'var(--accent)' : 'var(--surface-elevated)',
                    }}
                  >
                    <span className="text-[13px] font-bold" style={{ color: active ? 'var(--accent-ink)' : 'var(--ink)' }}>
                      {opt.title} {active ? '✓' : ''}
                    </span>
                    <span className="font-mono-tech text-[10px]" style={{ color: active ? 'var(--accent-ink)' : 'var(--muted-2)' }}>
                      {opt.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Band 2 */}
          <div className="flex flex-1 flex-col gap-5 p-7" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="flex flex-col gap-4">
              <div className="font-mono-tech text-[10.5px] font-semibold tracking-[0.08em]" style={{ color: 'var(--accent-text)' }}>
                02 // OPT-IN LIBRARY BOUNDARY
              </div>

              <div className="flex items-center justify-between border p-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="max-w-[380px]">
                  <div className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                    Exclude macOS System Fonts (/System/Library/Fonts)
                  </div>
                  <div className="mt-1 text-[12px] leading-[17px]" style={{ color: 'var(--muted)' }}>
                    Keep built-in Apple fonts out of Satori unless you individually import one from the Mac checklist.
                  </div>
                </div>
                <span
                  className="shrink-0 whitespace-nowrap border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                  style={{ backgroundColor: 'var(--green-soft)', borderColor: 'var(--green-border)', color: 'var(--green)' }}
                >
                  LOCKED ON
                </span>
              </div>

              <div className="flex items-center justify-between border p-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="max-w-[380px]">
                  <div className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                    Auto-resolve free lookalike for commercial web fonts
                  </div>
                  <div className="mt-1 text-[12px] leading-[17px]" style={{ color: 'var(--muted)' }}>
                    Suggests open-source equivalents (e.g. Söhne → DM Sans) whenever you capture a proprietary web font.
                  </div>
                </div>
                <button
                  onClick={onToggleLookalike}
                  className="satori-btn cursor-pointer border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                  style={{
                    backgroundColor: autoLookalike ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                    borderColor: autoLookalike ? 'var(--accent-border)' : 'var(--border-strong)',
                    color: autoLookalike ? 'var(--accent-text)' : 'var(--muted)',
                  }}
                >
                  {autoLookalike ? 'ENABLED' : 'OFF'}
                </button>
              </div>

              <div className="border p-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                  MANAGED FONT STORE
                </div>
                <div className="mt-1 font-mono-tech text-[12px]" style={{ color: 'var(--ink)' }}>
                  ~/Library/Application Support/Satori/fonts/
                </div>
                <div className="mt-1 font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
                  {totalFonts} OPT-IN FAMILIES · ZERO SYSTEM DUMP
                </div>
              </div>
            </div>

            <div className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
              INDEX STORE: LOCAL-FIRST (~/Library/Application Support/Satori/)
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col">
          {/* Band 3 */}
          <div className="flex flex-col gap-5 border-b p-7" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="font-mono-tech text-[10.5px] font-semibold tracking-[0.08em]" style={{ color: 'var(--green)' }}>
              03 // MACOS ACTIVATION ENGINE
            </div>
            <div className="border" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
              {[
                { k: 'ACTIVATION TARGET', v: '~/Library/Fonts/Satori/ (safe link)', color: 'var(--green)' },
                { k: 'CURRENTLY ACTIVE', v: `${activeMacCount} Families · Visible in Figma, Adobe & Mac apps` },
                { k: 'CLEAN UNINSTALL', v: 'Removes only Satori links — originals untouched' },
              ].map((row, idx, arr) => (
                <div
                  key={row.k}
                  className={`flex justify-between px-4 py-3 font-mono-tech text-[11px] ${idx < arr.length - 1 ? 'border-b' : ''}`}
                  style={{ borderColor: 'var(--border)' }}
                >
                  <span style={{ color: 'var(--muted-2)' }}>{row.k}</span>
                  <span style={{ color: row.color ?? 'var(--ink)' }}>{row.v}</span>
                </div>
              ))}
            </div>
            <button
              onClick={onDeactivateAll}
              className="satori-btn h-9 cursor-pointer border font-mono-tech text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
            >
              DEACTIVATE ALL NON-PINNED FONTS
            </button>
          </div>

          {/* Band 4 */}
          <div className="flex flex-1 flex-col gap-5 p-7" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-[10.5px] font-semibold tracking-[0.08em]" style={{ color: 'var(--blue)' }}>
                  04 // AURA BROWSER &amp; CHROME BRIDGE
                </span>
                <span className="flex items-center gap-1.5 font-mono-tech text-[10px] font-semibold" style={{ color: 'var(--green)' }}>
                  <span className="satori-dot-round h-1.5 w-1.5" style={{ backgroundColor: 'var(--green)' }} />
                  ONLINE
                </span>
              </div>

              <div className="border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                {[
                  { k: 'LOCAL BRIDGE', v: 'Listening on this Mac', color: 'var(--blue)' },
                  { k: 'EXTENSION SHORTCUT', v: '⌘⇧Y · Ready in Chrome, Brave & Aura', color: 'var(--green)' },
                  { k: 'CHROME EXTENSION', v: 'Connected · Last capture 18m ago' },
                ].map((row, idx, arr) => (
                  <div
                    key={row.k}
                    className={`flex justify-between px-4 py-3 font-mono-tech text-[11px] ${idx < arr.length - 1 ? 'border-b' : ''}`}
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <span style={{ color: 'var(--muted-2)' }}>{row.k}</span>
                    <span style={{ color: row.color ?? 'var(--ink)' }}>{row.v}</span>
                  </div>
                ))}
              </div>

              <div className="border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                <div className="flex justify-between border-b px-4 py-2.5 font-mono-tech text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--muted-2)' }}>
                  <span>RECENT BRIDGE HANDSHAKES</span>
                  <span>STATUS</span>
                </div>
                <div className="flex justify-between border-b px-4 py-2.5 font-mono-tech text-[11px]" style={{ borderColor: 'var(--border)' }}>
                  <span style={{ color: 'var(--ink)' }}>Aura Desktop · bluebottlecoffee.com</span>
                  <span style={{ color: 'var(--green)' }}>201 SAVED</span>
                </div>
                <div className="flex justify-between border-b px-4 py-2.5 font-mono-tech text-[11px]" style={{ borderColor: 'var(--border)' }}>
                  <span style={{ color: 'var(--ink)' }}>Chrome Ext · editorial-studio.com</span>
                  <span style={{ color: 'var(--accent-text)' }}>MATCHED 94%</span>
                </div>
                <div className="flex justify-between px-4 py-2.5 font-mono-tech text-[11px]">
                  <span style={{ color: 'var(--muted)' }}>Aura Desktop · type-archive.org</span>
                  <span style={{ color: 'var(--green)' }}>200 OK</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleCopyToken}
              className="satori-btn flex h-9 cursor-pointer items-center justify-center gap-2 border font-mono-tech text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--blue)' }}
            >
              {copiedToken ? <Check size={13} /> : <Copy size={13} />}
              {copiedToken ? 'COPIED & VERIFIED' : 'COPY LOCAL BRIDGE TOKEN & TEST PING'}
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
