import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Plus } from 'lucide-react';
import type { SightingCard } from '../types';

interface CaptureViewProps {
  sightings: SightingCard[];
  onSimulateCapture: (domain: string, primaryFontName: string, secondaryFontName: string) => void;
  onOpenSpecimen: (fontId: string) => void;
}

export const CaptureView: React.FC<CaptureViewProps> = ({
  sightings,
  onSimulateCapture,
  onOpenSpecimen,
}) => {
  const [urlInput, setUrlInput] = useState('https://studio-archive.example');
  const [selectedPrimary, setSelectedPrimary] = useState('Fraunces');
  const [selectedSecondary, setSelectedSecondary] = useState('DM Sans');

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 font-mono-tech text-[11px] font-semibold" style={{ color: 'var(--blue)' }}>
            <Radio size={13} /> AURA &amp; CHROME CAPTURE BRIDGE
          </span>
          <span
            className="border px-2 py-0.5 font-mono-tech text-[10px]"
            style={{ backgroundColor: 'var(--green-soft)', borderColor: 'var(--green-border)', color: 'var(--green)' }}
          >
            127.0.0.1:41900 READY
          </span>
        </div>
        <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
          POST /api/capture · READ_LOOK + PICK_TYPE
        </span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-2">
        {/* Left: Aura Popover Simulator */}
        <div className="flex flex-col gap-6 border-r p-8" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
          <div className="flex flex-col gap-5">
            <div className="font-mono-tech text-[10.5px] font-semibold" style={{ color: 'var(--accent-text)' }}>
              AURA BROWSER POPOVER PREVIEW
            </div>
            <p className="max-w-[480px] text-[13.5px] leading-[20px]" style={{ color: 'var(--muted)' }}>
              When you open a webpage in Aura Browser or Chrome and click the Satori icon, you get a calm page-font list with 1-click Save. Try pushing a simulated web sighting below:
            </p>

            {/* Popover Mock Card */}
            <div className="border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}>
              <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                <input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="flex-1 bg-transparent font-mono-tech text-[12px] font-semibold outline-none"
                  style={{ color: 'var(--ink)' }}
                />
                <span className="border px-2 py-0.5 font-mono-tech text-[9.5px]" style={{ backgroundColor: 'var(--blue-soft)', borderColor: 'var(--blue-border)', color: 'var(--blue)' }}>
                  DETECTED 2
                </span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b px-4 py-4" style={{ borderColor: 'var(--border)' }}>
                  <div>
                    <div className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                      H1 DISPLAY · 54PX · 600
                    </div>
                    <select
                      value={selectedPrimary}
                      onChange={(e) => setSelectedPrimary(e.target.value)}
                      className="mt-1 bg-transparent text-[22px] font-semibold outline-none"
                      style={{ color: 'var(--ink)', fontFamily: `'${selectedPrimary}', serif` }}
                    >
                      <option value="Fraunces">Fraunces</option>
                      <option value="Space Grotesk">Space Grotesk</option>
                      <option value="Instrument Serif">Instrument Serif</option>
                      <option value="Syne">Syne</option>
                    </select>
                  </div>
                  <span className="font-mono-tech text-[10px]" style={{ color: 'var(--green)' }}>
                    OFL FREE
                  </span>
                </div>
                <div className="flex items-center justify-between px-4 py-4">
                  <div>
                    <div className="font-mono-tech text-[9.5px]" style={{ color: 'var(--muted-2)' }}>
                      BODY UI · 16PX · 400
                    </div>
                    <select
                      value={selectedSecondary}
                      onChange={(e) => setSelectedSecondary(e.target.value)}
                      className="mt-1 bg-transparent text-[18px] font-medium outline-none"
                      style={{ color: 'var(--ink)', fontFamily: `'${selectedSecondary}', sans-serif` }}
                    >
                      <option value="DM Sans">DM Sans</option>
                      <option value="Inter">Inter</option>
                      <option value="JetBrains Mono">JetBrains Mono</option>
                    </select>
                  </div>
                  <span className="font-mono-tech text-[10px]" style={{ color: 'var(--green)' }}>
                    READY
                  </span>
                </div>
              </div>
              <div className="border-t p-3" style={{ borderColor: 'var(--border)' }}>
                <button
                  onClick={() => {
                    const cleanDomain = urlInput.replace(/^https?:\/\//, '').split('/')[0] || 'captured-site.example';
                    onSimulateCapture(cleanDomain, selectedPrimary, selectedSecondary);
                  }}
                  className="satori-btn satori-btn-accent flex h-10 w-full cursor-pointer items-center justify-center gap-2 text-[12.5px]"
                >
                  <Plus size={14} strokeWidth={2.5} /> Save Stack to Satori Sightings
                </button>
              </div>
            </div>
          </div>

          <div className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
            TIP: Running inside Electron starts the live localhost bridge automatically for Aura Browser.
          </div>
        </div>

        {/* Right: Recent Captures Queue */}
        <div className="flex min-h-0 flex-col overflow-y-auto p-8" style={{ backgroundColor: 'var(--surface)' }}>
          <div className="mb-4 font-mono-tech text-[10.5px] font-semibold" style={{ color: 'var(--muted-2)' }}>
            RECENTLY CAPTURED TO MAC ({sightings.length})
          </div>
          <div className="flex flex-col border-t" style={{ borderColor: 'var(--border)' }}>
            {sightings.map((sig, i) => (
              <motion.button
                key={sig.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.025 }}
                onClick={() => onOpenSpecimen(sig.primaryFontId)}
                className="satori-card flex cursor-pointer items-center justify-between border-b py-4 text-left"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <div className="font-mono-tech text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {sig.domain}
                  </div>
                  <div className="mt-1 text-[12.5px]" style={{ color: 'var(--muted)' }}>
                    {sig.primaryName} + {sig.secondaryName} · {sig.capturedAt}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="font-mono-tech text-[10px] font-semibold"
                    style={{ color: sig.statusTone === 'green' ? 'var(--green)' : sig.statusTone === 'accent' ? 'var(--accent-text)' : 'var(--blue)' }}
                  >
                    {sig.source}
                  </span>
                  <span className="satori-arrow font-mono-tech text-[11px]" style={{ color: 'var(--accent-text)' }}>
                    →
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
