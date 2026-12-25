import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface EmptyStateViewProps {
  onBrowseCatalog: () => void;
  onConfigureAura: () => void;
  onImportLocal: () => void;
  onLoadStarters: () => void;
}

export const EmptyStateView: React.FC<EmptyStateViewProps> = ({
  onBrowseCatalog,
  onConfigureAura,
  onImportLocal,
  onLoadStarters,
}) => {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Top Bar */}
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="font-mono-tech text-[11px] font-semibold tracking-[0.06em]" style={{ color: 'var(--ink)' }}>
          CURATED LIBRARY // 0 OF 0 SYSTEM FONTS AUTO-ADDED
        </div>
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 items-center gap-2 border px-3 font-mono-tech text-[10.5px]"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--muted)',
            }}
          >
            <span className="satori-dot-round h-1.5 w-1.5" style={{ backgroundColor: 'var(--blue)' }} />
            AURA LISTENING :41900
          </div>
          <button
            onClick={onBrowseCatalog}
            className="satori-btn satori-btn-accent flex h-8 cursor-pointer items-center px-3.5 text-[12px]"
          >
            + Import / Browse
          </button>
        </div>
      </header>

      {/* Scanline CRT Terminal Hero Band */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-center justify-between gap-8 border-b px-10 py-10"
        style={{
          backgroundColor: '#0A0A0B',
          borderColor: 'var(--border)',
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
        }}
      >
        <div className="flex max-w-[540px] flex-col gap-3.5">
          <div className="flex items-center gap-3">
            <div className="border border-[#E63329]/50 bg-[#E63329]/15 px-2.5 py-1 font-mono-tech text-[10px] font-semibold tracking-[0.06em] text-[#E63329]">
              ZERO SYSTEM BLOAT
            </div>
            <span className="font-mono-tech text-[10.5px] text-[#71717A]">
              SATORI · OPT-IN ONLY
            </span>
          </div>
          <h1
            className="text-[48px] leading-[1.05] tracking-[-0.02em] text-[#F4F4F6]"
            style={{ fontFamily: "'Instrument Serif', serif" }}
          >
            Only the typefaces you choose.
          </h1>
          <p className="text-[14px] leading-[22px] text-[#A1A1AA]">
            macOS ships with 300+ system fonts you never design with. Satori keeps them excluded by default until you deliberately add one from your Mac, a local folder, or free foundries.
          </p>
        </div>

        {/* Retro CRT Fragment Card */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="w-[340px] border border-[#3F3F46] bg-[#060606]">
            <div className="flex justify-between border-b border-[#27272A] px-3 py-1.5 font-mono-tech text-[9.5px] text-[#8A8A93]">
              <span>/ 0 FONTS // EMPTY ARCHIVE</span>
              <span>SATORI 1.0</span>
            </div>
            <div className="flex h-[138px] flex-col justify-between bg-[#1D4ED8] p-4">
              <div className="font-mono-tech text-[9.5px] leading-[15px] text-white/90">
                &gt; ZERO FONTS ADDED YET
                <br />
                &gt; SYSTEM FONTS KEPT HIDDEN
              </div>
              <div className="flex items-end justify-between">
                <button
                  onClick={onImportLocal}
                  className="cursor-pointer bg-white px-2.5 py-1.5 font-mono-tech text-[9.5px] font-bold text-[#060606] hover:bg-white/90"
                >
                  + IMPORT FOLDER
                </button>
                <svg width="52" height="38" viewBox="0 0 8 6" fill="#FFFFFF">
                  <rect x="2" y="0" width="1" height="1" />
                  <rect x="5" y="0" width="1" height="1" />
                  <rect x="2" y="3" width="4" height="1" />
                  <rect x="1" y="4" width="1" height="1" />
                  <rect x="6" y="4" width="1" height="1" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Three Intake Paths */}
      <div className="grid min-h-0 flex-1 grid-cols-1 border-b lg:grid-cols-3" style={{ borderColor: 'var(--border)' }}>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between border-r border-t-2 p-7"
          style={{
            backgroundColor: 'var(--surface)',
            borderRightColor: 'var(--border)',
            borderTopColor: 'var(--accent)',
          }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between font-mono-tech text-[10.5px]">
              <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                01 // FREE FOUNDRY CATALOGS
              </span>
              <span style={{ color: 'var(--muted-2)' }}>GOOGLE + FONTSHARE</span>
            </div>
            <h2 className="font-display text-[25px] font-semibold leading-[1.2] tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Cherry-pick individual families
            </h2>
            <p className="text-[13.5px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Search Google Fonts and Fontshare inside Satori without downloading the whole index. Clicking Add pulls only that family’s TTF/WOFF2 weights into Satori’s managed store.
            </p>
            <div className="border px-3.5 py-3" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
              <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                MANAGED DOWNLOAD TARGET
              </div>
              <div className="mt-1 font-mono-tech text-[11.5px]" style={{ color: 'var(--ink-2)' }}>
                ~/Application Support/Satori/fonts/
              </div>
            </div>
          </div>
          <button
            onClick={onBrowseCatalog}
            className="satori-btn satori-btn-accent mt-6 flex h-10 cursor-pointer items-center justify-center gap-2 text-[13px]"
          >
            Browse &amp; Download Single Fonts <ArrowRight size={14} />
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between border-r p-7"
          style={{ backgroundColor: 'var(--bg)', borderRightColor: 'var(--border)' }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between font-mono-tech text-[10.5px]">
              <span className="font-semibold" style={{ color: 'var(--blue)' }}>
                02 // AURA BROWSER BRIDGE
              </span>
              <span style={{ color: 'var(--blue)' }}>LIVE :41900</span>
            </div>
            <h2 className="font-display text-[25px] font-semibold leading-[1.2] tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Save fonts straight from the web
            </h2>
            <p className="text-[13.5px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Inspect any webpage in Aura Browser, pick the headline or body font you like, and click Save. Satori resolves the open-source download or caches a preview + closest free match.
            </p>
            <div className="border px-3.5 py-3" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
              <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                CAPTURED METADATA
              </div>
              <div className="mt-1 font-mono-tech text-[11.5px]" style={{ color: 'var(--ink-2)' }}>
                URL + Font Stack + Size + Tracking
              </div>
            </div>
          </div>
          <button
            onClick={onConfigureAura}
            className="satori-btn mt-6 flex h-10 cursor-pointer items-center justify-center border text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            Open Aura &amp; Chrome Capture
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between p-7"
          style={{ backgroundColor: 'var(--bg)' }}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between font-mono-tech text-[10.5px]">
              <span className="font-semibold" style={{ color: 'var(--green)' }}>
                03 // LOCAL FILES &amp; FOLDERS
              </span>
              <span style={{ color: 'var(--muted-2)' }}>OPT-IN DISK</span>
            </div>
            <h2 className="font-display text-[25px] font-semibold leading-[1.2] tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
              Drop files or link one folder
            </h2>
            <p className="text-[13.5px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              Drag TTF, OTF, WOFF2, or ZIP archives anywhere in Satori, or link a dedicated studio folder. Activate individual families on Mac only when a project needs them.
            </p>
            <div className="border px-3.5 py-3" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
              <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                SYSTEM DIRECTORY RULE
              </div>
              <div className="mt-1 font-mono-tech text-[11.5px]" style={{ color: 'var(--green)' }}>
                /System/Library/Fonts · Ignored
              </div>
            </div>
          </div>
          <button
            onClick={onImportLocal}
            className="satori-btn mt-6 flex h-10 cursor-pointer items-center justify-center border text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            Import Files or Pick Mac Fonts
          </button>
        </motion.div>
      </div>

      {/* Starter Strip */}
      <div
        className="flex h-[68px] shrink-0 items-center justify-between px-7"
        style={{ backgroundColor: 'var(--surface)' }}
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>
            Want to test the specimen &amp; pairing engine first?
          </span>
          <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
            PULLS 6 OPEN-SOURCE STARTERS (FRAUNCES, SPACE GROTESK, DM SANS, INSTRUMENT SERIF, JETBRAINS MONO, SYNE)
          </span>
        </div>
        <button
          onClick={onLoadStarters}
          className="satori-btn cursor-pointer border px-3.5 py-2 font-mono-tech text-[11px] font-semibold"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border-strong)',
            color: 'var(--accent-text)',
          }}
        >
          LOAD 6 STARTER FAMILIES
        </button>
      </div>
    </div>
  );
};
