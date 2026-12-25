import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, FolderOpen, Upload } from 'lucide-react';
import { INITIAL_FONTS } from '../data/satoriData';
import type { MacSystemFont, ThemeMode } from '../types';
import { playHoverTick, playClickDetent } from '../utils/sound';

interface OnboardingViewProps {
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  autoLookalike: boolean;
  onToggleLookalike: () => void;
  soundEnabled: boolean;
  onImportLocalFiles: (files: FileList | File[]) => Promise<void>;
  onComplete: (opts: { starterIds: string[]; macFonts: MacSystemFont[]; startEmpty: boolean }) => void;
  onNotify: (msg: string) => void;
}

const STARTER_OPTIONS = [
  { id: 'space-grotesk', name: 'Space Grotesk', sample: "'Space Grotesk', sans-serif", italic: false },
  { id: 'newsreader', name: 'Newsreader', sample: "'Newsreader', serif", italic: false },
  { id: 'jetbrains-mono', name: 'JetBrains Mono', sample: "'JetBrains Mono', monospace", italic: false },
  { id: 'fraunces', name: 'Fraunces', sample: "'Fraunces', serif", italic: false },
  { id: 'instrument-serif', name: 'Instrument Serif', sample: "'Instrument Serif', serif", italic: true },
  { id: 'dm-sans', name: 'DM Sans', sample: "'DM Sans', sans-serif", italic: false },
];

const SatoriMark: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
    <polygon points="0,0 74,0 100,26 100,100 0,100 0,68 7,64 7,56 0,52" fill="#E63329" />
    <text
      x="53"
      y="66"
      textAnchor="middle"
      fontFamily="'Space Grotesk', -apple-system, sans-serif"
      fontWeight="700"
      fontSize="56"
      letterSpacing="-2"
      fill="#F8F9FA"
    >
      s.
    </text>
  </svg>
);

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  theme,
  onSetTheme,
  autoLookalike,
  onToggleLookalike,
  soundEnabled,
  onImportLocalFiles,
  onComplete,
  onNotify,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedStarters, setSelectedStarters] = useState<string[]>([
    'space-grotesk',
    'newsreader',
    'jetbrains-mono',
    'fraunces',
  ]);
  const [pickerTab, setPickerTab] = useState<'mac' | 'classics'>('classics');
  const [macFonts, setMacFonts] = useState<MacSystemFont[]>([]);
  const [macLoading, setMacLoading] = useState(false);
  const [macFilter, setMacFilter] = useState<'user' | 'all' | 'system'>('user');
  const [macSearch, setMacSearch] = useState('');
  const [selectedMacIds, setSelectedMacIds] = useState<string[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const [startEmpty, setStartEmpty] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pingStatus, setPingStatus] = useState<'idle' | 'checking' | 'ok' | 'offline'>('idle');
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!window.satoriBridge?.scanMacFonts) return;
    let cancelled = false;
    setMacLoading(true);
    window.satoriBridge
      .scanMacFonts()
      .then((res) => {
        if (cancelled) return;
        setMacFonts(res.fonts);
        if (res.fonts.length > 0) {
          setPickerTab('mac');
          const userCount = res.fonts.filter((f) => f.source === 'user' || f.source === 'shared').length;
          setMacFilter(userCount > 0 ? 'user' : 'all');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setMacLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredMacFonts = useMemo(() => {
    return macFonts.filter((mf) => {
      if (macFilter === 'user' && mf.source !== 'user' && mf.source !== 'shared') return false;
      if (macFilter === 'system' && mf.source && mf.source !== 'system') return false;
      if (macSearch.trim()) {
        const q = macSearch.toLowerCase();
        return mf.name.toLowerCase().includes(q) || mf.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [macFonts, macFilter, macSearch]);

  const userMacCount = useMemo(
    () => macFonts.filter((f) => f.source === 'user' || f.source === 'shared').length,
    [macFonts],
  );

  const selectedMacFonts = useMemo(
    () => macFonts.filter((f) => selectedMacIds.includes(f.id)),
    [macFonts, selectedMacIds],
  );

  const toggleMacFont = (id: string) => {
    playClickDetent(soundEnabled);
    setStartEmpty(false);
    setSelectedMacIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllVisibleMac = () => {
    playClickDetent(soundEnabled);
    setStartEmpty(false);
    const visIds = filteredMacFonts.map((f) => f.id);
    const allSelected = visIds.length > 0 && visIds.every((id) => selectedMacIds.includes(id));
    if (allSelected) {
      setSelectedMacIds((prev) => prev.filter((id) => !visIds.includes(id)));
    } else {
      setSelectedMacIds((prev) => Array.from(new Set([...prev, ...visIds])));
    }
  };

  const totalPickedCount = selectedStarters.length + selectedMacIds.length + (importedCount > 0 ? 1 : 0);

  const toggleStarter = (id: string) => {
    playClickDetent(soundEnabled);
    setStartEmpty(false);
    setSelectedStarters((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleFiles = async (files: FileList | File[]) => {
    const fontFiles = Array.from(files).filter((f) => /\.(ttf|otf|woff2|woff)$/i.test(f.name));
    if (fontFiles.length === 0) {
      onNotify('No .ttf, .otf, .woff2, or .woff files found');
      return;
    }
    await onImportLocalFiles(fontFiles);
    setImportedCount((prev) => prev + fontFiles.length);
    setStartEmpty(false);
  };

  const handleTestPing = async () => {
    playClickDetent(soundEnabled);
    setPingStatus('checking');
    try {
      const res = await fetch('http://127.0.0.1:41900/api/health');
      setPingStatus(res.ok ? 'ok' : 'offline');
      onNotify(res.ok ? 'Satori is ready to receive fonts from your browser' : 'Could not reach Satori desktop app');
    } catch {
      setPingStatus('offline');
      onNotify('Open the Satori Mac app to connect your browser extension');
    }
  };

  const surfaceLabel =
    theme === 'light' ? 'Cool Mist Light' : theme === 'dark' ? 'Obsidian Dark' : 'Match macOS';

  const seededSummary = startEmpty
    ? '0 families · blank slate'
    : [
        importedCount > 0 ? `${importedCount} imported` : '',
        selectedMacIds.length > 0 ? `${selectedMacIds.length} from your Mac` : '',
        selectedStarters.length > 0 ? `${selectedStarters.length} classics` : '',
      ]
        .filter(Boolean)
        .join(' + ') || '0 families';

  const stepLabels = ['01 WELCOME', '02 LIBRARY', '03 PREFERENCES', '04 READY'];

  const renderTopBar = () => (
    <header
      className="flex h-16 shrink-0 items-center justify-between border-b px-10"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center gap-2.5">
        <SatoriMark size={22} />
        <span className="font-display text-[17px] font-bold tracking-[-0.04em]" style={{ color: 'var(--ink)' }}>
          satori<span style={{ color: 'var(--brand-red)' }}>.</span>
        </span>
      </div>
      <div className="hidden items-center gap-7 font-mono-tech text-[10.5px] md:flex">
        {stepLabels.map((lbl, idx) => {
          const sNum = idx + 1;
          const done = step > sNum;
          const active = step === sNum;
          return (
            <span
              key={lbl}
              style={{
                color: done ? 'var(--green)' : active ? 'var(--brand-red)' : 'var(--muted-2)',
                fontWeight: active ? 700 : 500,
              }}
            >
              {lbl} {done ? '✓' : ''}
            </span>
          );
        })}
      </div>
      <span className="font-mono-tech text-[10px]" style={{ color: step === 4 ? 'var(--green)' : 'var(--muted-2)' }}>
        {step === 4 ? 'ALL SET' : `STEP 0${step} / 04`}
      </span>
    </header>
  );

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="ob-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full w-full flex-col lg:flex-row"
          >
            {/* Left Obsidian Brand Plate */}
            <div className="flex w-full shrink-0 flex-col justify-between bg-[#060606] p-11 lg:w-[44%] lg:border-r" style={{ borderColor: 'rgba(233,233,233,0.12)' }}>
              <div className="flex items-center justify-between">
                <SatoriMark size={28} />
                <span className="font-mono-tech text-[10px] tracking-[0.1em] text-[#6E6E6E]">MACOS · V1.0</span>
              </div>

              <div className="my-10 flex flex-col gap-5">
                <svg width="100%" height="18" viewBox="0 0 420 18" fill="none" className="max-w-[420px]">
                  <line x1="0" y1="16" x2="420" y2="16" stroke="#2D3036" strokeWidth="1" />
                  <line x1="0" y1="4" x2="0" y2="16" stroke="#6E6E6E" strokeWidth="1" />
                  <line x1="52" y1="10" x2="52" y2="16" stroke="#44474E" strokeWidth="1" />
                  <line x1="105" y1="6" x2="105" y2="16" stroke="#5E6168" strokeWidth="1" />
                  <line x1="158" y1="10" x2="158" y2="16" stroke="#44474E" strokeWidth="1" />
                  <line x1="210" y1="4" x2="210" y2="16" stroke="#E63329" strokeWidth="1.5" />
                  <line x1="262" y1="10" x2="262" y2="16" stroke="#44474E" strokeWidth="1" />
                  <line x1="315" y1="6" x2="315" y2="16" stroke="#5E6168" strokeWidth="1" />
                  <line x1="368" y1="10" x2="368" y2="16" stroke="#44474E" strokeWidth="1" />
                  <line x1="420" y1="4" x2="420" y2="16" stroke="#6E6E6E" strokeWidth="1" />
                </svg>
                <div className="font-display text-[76px] font-bold leading-[0.95] tracking-[-0.05em] text-[#E9E9E9] xl:text-[88px]">
                  satori<span style={{ color: '#E63329' }}>.</span>
                </div>
                <span className="font-mono-tech text-[11px] tracking-[0.08em] text-[#8C8C8C]">
                  悟り · &ldquo;sudden clarity&rdquo;
                </span>
                <p className="max-w-[380px] text-[14px] leading-[22px] text-[#9A9A9A]">
                  An opt-in font library, live specimen studio, and typographic dossier built for designers who only keep the typefaces they love.
                </p>
              </div>

              <div className="flex items-center justify-between border-t pt-4 font-mono-tech text-[10px]" style={{ borderColor: '#1E1E1E' }}>
                <span className="text-[#6E6E6E]">ZERO SYSTEM BLOAT</span>
                <span className="text-[#E63329]">STEP 01 / 04</span>
              </div>
            </div>

            {/* Right Setup Column */}
            <div className="flex flex-1 flex-col justify-between p-12 lg:px-16" style={{ backgroundColor: 'var(--bg)' }}>
              <div className="flex items-center gap-6 border-b pb-5 font-mono-tech text-[10.5px]" style={{ borderColor: 'var(--border)' }}>
                {stepLabels.map((lbl, idx) => (
                  <span key={lbl} style={{ color: idx === 0 ? 'var(--brand-red)' : 'var(--muted-2)', fontWeight: idx === 0 ? 700 : 400 }}>
                    {lbl}
                  </span>
                ))}
              </div>

              <div className="my-8 flex flex-col gap-7">
                <div className="flex flex-col gap-2.5">
                  <h1 className="font-display text-[36px] font-bold leading-[1.1] tracking-[-0.03em]" style={{ color: 'var(--ink)' }}>
                    Only the typefaces you choose.
                  </h1>
                  <p className="max-w-[520px] text-[14.5px] leading-[22px]" style={{ color: 'var(--muted)' }}>
                    macOS ships with hundreds of system fonts you never design with. Satori keeps them excluded by default so every font here is intentional.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <span className="font-mono-tech text-[10px] tracking-[0.08em]" style={{ color: 'var(--muted-2)' }}>
                    CHOOSE YOUR STUDIO SURFACE
                  </span>
                  <div className="grid grid-cols-3 gap-3">
                    {([
                      { id: 'light' as ThemeMode, title: 'Cool Mist Light', sub: '#F1F2F5', rail: '#F1F2F5', body: '#FBFBFC', split: false },
                      { id: 'dark' as ThemeMode, title: 'Obsidian Dark', sub: '#060606', rail: '#0B0B0B', body: '#060606', split: false },
                      { id: 'system' as ThemeMode, title: 'Match macOS', sub: 'SYSTEM', rail: '#F1F2F5', body: '#060606', split: true },
                    ]).map((opt) => {
                      const active = theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onMouseEnter={() => playHoverTick(soundEnabled)}
                          onClick={() => {
                            playClickDetent(soundEnabled);
                            onSetTheme(opt.id);
                          }}
                          className="flex cursor-pointer flex-col gap-3 border p-4 text-left transition-colors"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: active ? 'var(--brand-red)' : 'var(--border-strong)',
                            boxShadow: active ? 'inset 0 0 0 1px var(--brand-red)' : 'none',
                          }}
                        >
                          <div className="flex h-11 w-full border" style={{ borderColor: 'var(--border-strong)' }}>
                            <div style={{ width: opt.split ? '50%' : '28%', backgroundColor: opt.rail, borderRight: '1px solid var(--border)' }} />
                            <div style={{ flex: 1, backgroundColor: opt.body }} />
                          </div>
                          <div>
                            <div className="text-[12.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                              {opt.title}
                            </div>
                            <div className="font-mono-tech text-[9.5px]" style={{ color: active ? 'var(--brand-red)' : 'var(--muted-2)' }}>
                              {active ? 'SELECTED' : opt.sub}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 border px-4 py-3 text-[12.5px]" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink-2)' }}>
                  <span className="h-2 w-2 shrink-0" style={{ backgroundColor: 'var(--green)' }} />
                  UI audio feedback (hover, click &amp; slider detents) is ready — toggle anytime in the sidebar.
                </div>
              </div>

              <div className="flex items-center justify-between border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    onComplete({ starterIds: INITIAL_FONTS.map((f) => f.id), macFonts: [], startEmpty: false });
                  }}
                  className="cursor-pointer text-[12.5px] hover:underline"
                  style={{ color: 'var(--muted)' }}
                >
                  Skip setup &amp; open library
                </button>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setStep(2);
                  }}
                  className="satori-btn satori-btn-primary h-10 cursor-pointer border px-6 text-[13px]"
                >
                  Get Started →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="ob-2"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full flex-col"
          >
            {renderTopBar()}
            <div className="flex min-h-0 flex-1 flex-col justify-between p-10 px-12">
              <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-[32px] font-bold tracking-[-0.03em]" style={{ color: 'var(--ink)' }}>
                  How do you want to seed your library?
                </h1>
                <p className="text-[14px]" style={{ color: 'var(--muted)' }}>
                  Pick one now — you can always import folders, browse free foundries, or capture fonts later.
                </p>
              </div>

              <div className="my-6 grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1.2fr_0.75fr]">
                {/* Local Folder Import */}
                <div
                  className="flex flex-col justify-between border p-7"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--brand-red)' }}
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between font-mono-tech text-[10px]">
                      <span className="font-bold" style={{ color: 'var(--brand-red)' }}>01 · RECOMMENDED</span>
                      <span className="px-2 py-0.5" style={{ backgroundColor: 'var(--brand-red-soft)', color: 'var(--brand-red)' }}>AUTO-GROUPS</span>
                    </div>
                    <div>
                      <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                        Import Local Folder
                      </h2>
                      <p className="mt-1.5 text-[13px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                        Drop a folder of fonts. Satori cross-checks OpenType names and merges all cuts into one family automatically.
                      </p>
                    </div>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={async (e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files?.length) {
                          await handleFiles(e.dataTransfer.files);
                        }
                      }}
                      className="flex h-[138px] flex-col items-center justify-center gap-2 border border-dashed px-4 text-center transition-colors"
                      style={{
                        backgroundColor: isDragging ? 'var(--brand-red-soft)' : 'var(--bg)',
                        borderColor: isDragging ? 'var(--brand-red)' : 'var(--border-strong)',
                      }}
                    >
                      <Upload size={16} style={{ color: importedCount > 0 ? 'var(--green)' : 'var(--muted)' }} />
                      <span className="text-[12.5px] font-semibold" style={{ color: 'var(--ink)' }}>
                        {importedCount > 0 ? `${importedCount} font files imported ✓` : 'Drop folder or font files here'}
                      </span>
                      <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                        BEST: .OTF / .TTF · ALSO .WOFF / .WOFF2
                      </span>
                    </div>
                  </div>
                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    webkitdirectory=""
                    className="hidden"
                    onChange={async (e) => {
                      if (e.target.files?.length) await handleFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <button
                    onMouseEnter={() => playHoverTick(soundEnabled)}
                    onClick={() => {
                      playClickDetent(soundEnabled);
                      folderInputRef.current?.click();
                    }}
                    className="satori-btn mt-4 flex h-10 cursor-pointer items-center justify-center gap-2 text-[12.5px] font-semibold"
                    style={{ backgroundColor: 'var(--invert-bg)', color: 'var(--invert-ink)' }}
                  >
                    <FolderOpen size={14} /> Choose Folder…
                  </button>
                </div>

                {/* Real Mac Fonts + Free Starter Pack */}
                <div className="flex min-h-0 flex-col border p-7" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                    <span className="font-semibold" style={{ color: 'var(--ink-2)' }}>02 · CHOOSE FONTS</span>
                    <span style={{ color: 'var(--green)' }}>
                      {selectedMacIds.length + selectedStarters.length} SELECTED
                    </span>
                  </div>

                  {/* Mode Switch: On Your Mac vs Free Classics */}
                  <div className="mt-3 flex shrink-0">
                    <button
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        setPickerTab('mac');
                      }}
                      className="h-8 flex-1 cursor-pointer border font-mono-tech text-[10px] font-semibold transition-colors"
                      style={{
                        borderColor: pickerTab === 'mac' ? 'var(--invert-bg)' : 'var(--border-strong)',
                        backgroundColor: pickerTab === 'mac' ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                        color: pickerTab === 'mac' ? 'var(--invert-ink)' : 'var(--muted)',
                      }}
                    >
                      On Your Mac {macFonts.length > 0 ? `(${macFonts.length})` : ''}
                    </button>
                    <button
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        setPickerTab('classics');
                      }}
                      className="h-8 flex-1 cursor-pointer border border-l-0 font-mono-tech text-[10px] font-semibold transition-colors"
                      style={{
                        borderColor: pickerTab === 'classics' ? 'var(--invert-bg)' : 'var(--border-strong)',
                        backgroundColor: pickerTab === 'classics' ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                        color: pickerTab === 'classics' ? 'var(--invert-ink)' : 'var(--muted)',
                      }}
                    >
                      Free Classics (6)
                    </button>
                  </div>

                  {pickerTab === 'mac' ? (
                    <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5">
                      <div className="flex shrink-0 items-center gap-2">
                        <input
                          value={macSearch}
                          onChange={(e) => setMacSearch(e.target.value)}
                          placeholder="Search Mac fonts…"
                          className="satori-input h-8 min-w-0 flex-1 border px-2.5 text-[12px] outline-none"
                          style={{ color: 'var(--ink)' }}
                        />
                        {filteredMacFonts.length > 0 && (
                          <button
                            onMouseEnter={() => playHoverTick(soundEnabled)}
                            onClick={toggleSelectAllVisibleMac}
                            className="h-8 shrink-0 cursor-pointer border px-2.5 font-mono-tech text-[9.5px] font-semibold"
                            style={{
                              borderColor: 'var(--border-strong)',
                              backgroundColor: 'var(--bg)',
                              color: 'var(--ink-2)',
                            }}
                          >
                            {filteredMacFonts.every((f) => selectedMacIds.includes(f.id)) ? 'CLEAR' : 'SELECT ALL'}
                          </button>
                        )}
                      </div>

                      {macFonts.length > 0 && (
                        <div className="flex shrink-0 items-center gap-3 font-mono-tech text-[9.5px]">
                          {[
                            { id: 'user' as const, label: `YOURS (${userMacCount})` },
                            { id: 'all' as const, label: `ALL (${macFonts.length})` },
                            { id: 'system' as const, label: `MACOS (${macFonts.length - userMacCount})` },
                          ].map((f) => (
                            <button
                              key={f.id}
                              onClick={() => {
                                playClickDetent(soundEnabled);
                                setMacFilter(f.id);
                              }}
                              className="cursor-pointer pb-0.5 transition-colors"
                              style={{
                                color: macFilter === f.id ? 'var(--brand-red)' : 'var(--muted-2)',
                                borderBottom: macFilter === f.id ? '1.5px solid var(--brand-red)' : '1.5px solid transparent',
                                fontWeight: macFilter === f.id ? 700 : 500,
                              }}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="min-h-0 flex-1 overflow-y-auto border-t pr-1" style={{ borderColor: 'var(--border)' }}>
                        {macLoading ? (
                          <div className="flex h-32 items-center justify-center font-mono-tech text-[11px]" style={{ color: 'var(--muted)' }}>
                            Scanning your Mac fonts…
                          </div>
                        ) : macFonts.length === 0 ? (
                          <div className="flex h-36 flex-col items-center justify-center gap-1.5 px-4 text-center">
                            <span className="text-[12.5px] font-medium" style={{ color: 'var(--ink)' }}>
                              Mac font scan runs in the desktop app
                            </span>
                            <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                              Pick from Free Classics for now, or open the Satori Mac app to browse all 300+ installed fonts.
                            </span>
                          </div>
                        ) : filteredMacFonts.length === 0 ? (
                          <div className="flex h-28 items-center justify-center font-mono-tech text-[11px]" style={{ color: 'var(--muted)' }}>
                            No fonts match &ldquo;{macSearch}&rdquo;
                          </div>
                        ) : (
                          filteredMacFonts.map((mf) => {
                            const checked = !startEmpty && selectedMacIds.includes(mf.id);
                            return (
                              <button
                                key={mf.id}
                                onMouseEnter={() => playHoverTick(soundEnabled)}
                                onClick={() => toggleMacFont(mf.id)}
                                className="flex h-[42px] w-full cursor-pointer items-center justify-between gap-2 border-b px-1 text-left transition-colors hover:bg-[var(--surface-elevated)]"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className="truncate text-[14.5px]"
                                    style={{
                                      fontFamily: mf.cssFamily,
                                      fontWeight: 500,
                                      color: checked ? 'var(--ink)' : 'var(--muted)',
                                    }}
                                  >
                                    {mf.name}
                                  </span>
                                  <span className="shrink-0 font-mono-tech text-[9px]" style={{ color: 'var(--muted-2)' }}>
                                    {mf.styles}
                                  </span>
                                </div>
                                <span
                                  className="flex shrink-0 items-center gap-1 font-mono-tech text-[9.5px] font-semibold"
                                  style={{ color: checked ? 'var(--green)' : 'var(--muted-2)' }}
                                >
                                  {checked ? <><Check size={11} /> ADDED</> : '+ ADD'}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex min-h-0 flex-1 flex-col">
                      <p className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                        Cherry-pick open-source classics to explore the Specimen Studio right away.
                      </p>
                      <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t" style={{ borderColor: 'var(--border)' }}>
                        {STARTER_OPTIONS.map((opt) => {
                          const checked = !startEmpty && selectedStarters.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              onMouseEnter={() => playHoverTick(soundEnabled)}
                              onClick={() => toggleStarter(opt.id)}
                              className="flex h-[44px] w-full cursor-pointer items-center justify-between border-b px-1 text-left transition-colors hover:bg-[var(--surface-elevated)]"
                              style={{ borderColor: 'var(--border)' }}
                            >
                              <span
                                className="text-[15px]"
                                style={{
                                  fontFamily: opt.sample,
                                  fontStyle: opt.italic ? 'italic' : 'normal',
                                  fontWeight: 500,
                                  color: checked ? 'var(--ink)' : 'var(--muted)',
                                }}
                              >
                                {opt.name}
                              </span>
                              <span
                                className="flex items-center gap-1 font-mono-tech text-[10px] font-semibold"
                                style={{ color: checked ? 'var(--green)' : 'var(--muted-2)' }}
                              >
                                {checked ? <><Check size={11} /> ADDED</> : '+ ADD'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Blank Slate */}
                <div className="flex flex-col justify-between border p-7" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: startEmpty ? 'var(--brand-red)' : 'var(--border)' }}>
                  <div className="flex flex-col gap-3">
                    <span className="font-mono-tech text-[10px] font-semibold" style={{ color: 'var(--muted)' }}>03 · BLANK SLATE</span>
                    <h2 className="font-display text-[22px] font-bold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                      Start at zero
                    </h2>
                    <p className="text-[13px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                      Enter Satori completely empty and save fonts only as you discover them with the browser extension.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <span className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>0 OF 0 SYSTEM FONTS</span>
                    <button
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={() => {
                        playClickDetent(soundEnabled);
                        setStartEmpty(true);
                        setSelectedStarters([]);
                        setSelectedMacIds([]);
                      }}
                      className="satori-btn satori-btn-secondary h-10 cursor-pointer border text-[12.5px] font-medium"
                      style={startEmpty ? { backgroundColor: 'var(--invert-bg)', color: 'var(--invert-ink)', borderColor: 'var(--invert-bg)' } : { backgroundColor: 'var(--bg)' }}
                    >
                      {startEmpty ? 'Selected ✓' : 'Start Empty'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setStep(1);
                  }}
                  className="cursor-pointer text-[12.5px] hover:underline"
                  style={{ color: 'var(--muted)' }}
                >
                  ← Back
                </button>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setStep(3);
                  }}
                  className="satori-btn satori-btn-primary h-10 cursor-pointer border px-6 text-[13px]"
                >
                  {startEmpty
                    ? 'Continue Empty →'
                    : `Continue with ${totalPickedCount} ${totalPickedCount === 1 ? 'family' : 'families'} →`}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="ob-3"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full flex-col"
          >
            {renderTopBar()}
            <div className="flex min-h-0 flex-1 flex-col justify-between p-10 px-12">
              <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-[32px] font-bold tracking-[-0.03em]" style={{ color: 'var(--ink)' }}>
                  Save fonts from the web &amp; keep your Mac tidy
                </h1>
                <p className="text-[14px]" style={{ color: 'var(--muted)' }}>
                  Two simple defaults — nothing technical to configure.
                </p>
              </div>

              <div className="my-6 grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
                <div className="flex flex-col justify-between border p-8" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center justify-between font-mono-tech text-[10px]">
                      <span className="font-bold" style={{ color: 'var(--ink)' }}>BROWSER EXTENSION (OPTIONAL)</span>
                      <span className="font-semibold" style={{ color: pingStatus === 'offline' ? 'var(--muted-2)' : 'var(--green)' }}>
                        ● {pingStatus === 'checking' ? 'CHECKING…' : pingStatus === 'offline' ? 'APP CLOSED' : 'READY'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                        Spot a font online? Save it in one click.
                      </h2>
                      <p className="text-[13px] leading-[20px]" style={{ color: 'var(--muted)' }}>
                        Install the Satori extension in Chrome, Brave, Arc, Edge, or Aura to collect typefaces directly while you browse.
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 border p-5" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div className="flex w-[30%] flex-col gap-1 border p-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}>
                        <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>STEP 1</span>
                        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>Browse any site</span>
                        <span className="text-[11px]" style={{ color: 'var(--muted)' }}>Click the Satori icon</span>
                      </div>
                      <span className="font-mono-tech text-[14px]" style={{ color: 'var(--muted-2)' }}>→</span>
                      <div className="flex w-[30%] flex-col gap-1 bg-[#060606] p-4">
                        <span className="font-mono-tech text-[9.5px] text-[#E63329]">STEP 2</span>
                        <span className="text-[13px] font-semibold text-[#E9E9E9]">Auto-detected</span>
                        <span className="text-[11px] text-[#8C8C8C]">Fonts, sizes &amp; weights</span>
                      </div>
                      <span className="font-mono-tech text-[14px]" style={{ color: 'var(--muted-2)' }}>→</span>
                      <div className="flex w-[30%] flex-col gap-1 border p-4" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}>
                        <span className="font-mono-tech text-[9.5px]" style={{ color: 'var(--green)' }}>STEP 3</span>
                        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>Saved privately</span>
                        <span className="text-[11px]" style={{ color: 'var(--muted)' }}>Shows up in Sightings</span>
                      </div>
                    </div>

                    <p className="text-[12.5px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                      Everything stays on your Mac — nothing is uploaded to the cloud. You can install the extension anytime from <strong style={{ color: 'var(--ink)' }}>Sightings → Browser Extension</strong>.
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                    <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      {pingStatus === 'ok' ? 'Connected and ready.' : 'Runs automatically when Satori is open.'}
                    </span>
                    <button
                      onMouseEnter={() => playHoverTick(soundEnabled)}
                      onClick={handleTestPing}
                      className="satori-btn satori-btn-secondary h-9 cursor-pointer border px-4 text-[12px] font-medium"
                    >
                      Check Connection
                    </button>
                  </div>
                </div>

                <div className="flex flex-col justify-between border p-8" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                  <div className="flex flex-col gap-5">
                    <span className="font-mono-tech text-[10px] font-bold" style={{ color: 'var(--muted)' }}>YOUR LIBRARY DEFAULTS</span>

                    <div className="flex items-start justify-between gap-4 border p-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div>
                        <div className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>Hide built-in Mac fonts</div>
                        <div className="mt-1 text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                          Apple&apos;s 300+ default fonts stay hidden so your workspace stays uncluttered. You can still browse and add any of them anytime under <strong style={{ color: 'var(--ink-2)' }}>Import → Pick From Mac OS</strong>.
                        </div>
                      </div>
                      <span className="shrink-0 border px-2 py-1 font-mono-tech text-[9.5px] font-bold" style={{ backgroundColor: 'var(--green-soft)', borderColor: 'var(--green-border)', color: 'var(--green)' }}>
                        ON
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-4 border p-4" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div>
                        <div className="text-[13.5px] font-semibold" style={{ color: 'var(--ink)' }}>Suggest similar fonts</div>
                        <div className="mt-1 text-[12px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                          Shows both free and paid lookalikes whenever you inspect or import a typeface.
                        </div>
                      </div>
                      <button
                        onMouseEnter={() => playHoverTick(soundEnabled)}
                        onClick={() => {
                          playClickDetent(soundEnabled);
                          onToggleLookalike();
                        }}
                        className="shrink-0 cursor-pointer px-2.5 py-1 font-mono-tech text-[9.5px] font-bold"
                        style={{
                          backgroundColor: autoLookalike ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                          color: autoLookalike ? 'var(--invert-ink)' : 'var(--muted)',
                        }}
                      >
                        {autoLookalike ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <div className="border-t pt-4 text-[12px] leading-[18px]" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    Fonts stay stored inside Satori. Toggle <strong style={{ color: 'var(--ink-2)' }}>Activate on Mac</strong> whenever you want a font to appear in Figma, Paper, or Adobe.
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t pt-5" style={{ borderColor: 'var(--border)' }}>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setStep(2);
                  }}
                  className="cursor-pointer text-[12.5px] hover:underline"
                  style={{ color: 'var(--muted)' }}
                >
                  ← Back
                </button>
                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    setStep(4);
                  }}
                  className="satori-btn satori-btn-primary h-10 cursor-pointer border px-6 text-[13px]"
                >
                  Finish Setup →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div
            key="ob-4"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full w-full flex-col"
          >
            {renderTopBar()}
            <div className="flex flex-1 items-center justify-center p-10">
              <div
                className="relative flex w-full max-w-[680px] flex-col items-center gap-8 border px-14 py-14"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
              >
                {/* Press Crop Marks */}
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute left-4 top-4">
                  <line x1="0" y1="6" x2="10" y2="6" stroke="var(--muted-2)" strokeWidth="1" />
                  <line x1="6" y1="0" x2="6" y2="10" stroke="var(--muted-2)" strokeWidth="1" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute right-4 top-4">
                  <line x1="6" y1="6" x2="16" y2="6" stroke="var(--muted-2)" strokeWidth="1" />
                  <line x1="10" y1="0" x2="10" y2="10" stroke="var(--muted-2)" strokeWidth="1" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute bottom-4 left-4">
                  <line x1="0" y1="10" x2="10" y2="10" stroke="var(--muted-2)" strokeWidth="1" />
                  <line x1="6" y1="6" x2="6" y2="16" stroke="var(--muted-2)" strokeWidth="1" />
                </svg>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="absolute bottom-4 right-4">
                  <line x1="6" y1="10" x2="16" y2="10" stroke="var(--muted-2)" strokeWidth="1" />
                  <line x1="10" y1="6" x2="10" y2="16" stroke="var(--muted-2)" strokeWidth="1" />
                </svg>

                <SatoriMark size={64} />

                <div className="flex flex-col items-center gap-2 text-center">
                  <h1 className="font-display text-[38px] font-bold tracking-[-0.04em]" style={{ color: 'var(--ink)' }}>
                    Your studio is ready.
                  </h1>
                  <p className="max-w-[430px] text-[14px] leading-[22px]" style={{ color: 'var(--muted)' }}>
                    Everything is saved locally on your Mac. Press <code className="font-mono-tech text-[12px]" style={{ color: 'var(--ink)' }}>⌘K</code> anytime to jump straight to any typeface, specimen, or pairing.
                  </p>
                </div>

                <div className="flex w-full flex-col border-t" style={{ borderColor: 'var(--border)' }}>
                  {[
                    { k: 'LIBRARY SEEDED', v: seededSummary, color: 'var(--ink)' },
                    { k: 'STUDIO SURFACE', v: surfaceLabel, color: 'var(--ink)' },
                    { k: 'BUILT-IN MAC FONTS', v: 'HIDDEN · OPT-IN ANYTIME', color: 'var(--green)' },
                    { k: 'BROWSER EXTENSION', v: 'READY', color: 'var(--blue)' },
                  ].map((r, idx, arr) => (
                    <div
                      key={r.k}
                      className={`flex justify-between py-3 font-mono-tech text-[10.5px] ${idx < arr.length - 1 ? 'border-b' : ''}`}
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <span style={{ color: 'var(--muted-2)' }}>{r.k}</span>
                      <span className="font-semibold" style={{ color: r.color }}>{r.v}</span>
                    </div>
                  ))}
                </div>

                <button
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playClickDetent(soundEnabled);
                    onComplete({ starterIds: selectedStarters, macFonts: selectedMacFonts, startEmpty });
                  }}
                  className="satori-btn satori-btn-primary h-11 w-full cursor-pointer border text-[13.5px]"
                >
                  Open satori. →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
