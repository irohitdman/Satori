import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, ArrowRight, Sun, Moon } from 'lucide-react';
import type { FontItem, NavRoute } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  fonts: FontItem[];
  effectiveTheme: 'dark' | 'light';
  onSelectFont: (fontId: string) => void;
  onNavigate: (r: NavRoute) => void;
  onToggleTheme: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  fonts,
  effectiveTheme,
  onSelectFont,
  onNavigate,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const actions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base: { id: string; group: string; label: string; meta: string; onRun: () => void }[] = [
      { id: 'go-lib', group: 'NAVIGATE', label: 'All Typefaces', meta: 'Library Matrix', onRun: () => onNavigate('library') },
      { id: 'go-imp', group: 'NAVIGATE', label: 'Add & Catalog (+ Import)', meta: 'Google + Fontshare + Local', onRun: () => onNavigate('import') },
      { id: 'go-sig', group: 'NAVIGATE', label: 'Web Sightings Archive', meta: 'Extension Captures', onRun: () => onNavigate('sightings') },
      { id: 'go-cmp', group: 'NAVIGATE', label: 'Compare (Optical Overlay)', meta: 'Proportion Metrics', onRun: () => onNavigate('compare') },
      { id: 'go-pair', group: 'NAVIGATE', label: 'Pairing Lab', meta: 'Heading + Body Sandbox', onRun: () => onNavigate('pairing') },
      { id: 'go-set', group: 'NAVIGATE', label: 'Settings & Library Boundary', meta: '⌘,', onRun: () => onNavigate('settings') },
      {
        id: 'tog-theme',
        group: 'THEME',
        label: `Switch to ${effectiveTheme === 'dark' ? 'Cool Mist Light' : 'Obsidian Dark'}`,
        meta: 'Appearance',
        onRun: onToggleTheme,
      },
      ...fonts.map((f) => ({
        id: `font-${f.id}`,
        group: 'TYPEFACES',
        label: f.name,
        meta: `${f.category} · ${f.activeOnMac ? 'Active on Mac' : 'Library'}`,
        onRun: () => onSelectFont(f.id),
      })),
    ];

    if (!q) return base.slice(0, 12);
    return base.filter(
      (a) => a.label.toLowerCase().includes(q) || a.meta.toLowerCase().includes(q) || a.group.toLowerCase().includes(q),
    );
  }, [query, fonts, effectiveTheme, onNavigate, onSelectFont, onToggleTheme]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (actions.length === 0 ? 0 : (prev + 1) % actions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (actions.length === 0 ? 0 : (prev - 1 + actions.length) % actions.length));
    } else if (e.key === 'Enter' && actions[activeIndex]) {
      e.preventDefault();
      actions[activeIndex].onRun();
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[14vh] backdrop-blur-[2px]"
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[560px] border shadow-2xl"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
          >
            <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
              <Search size={15} style={{ color: 'var(--brand-red)' }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Jump to a font, screen, or toggle theme…"
                className="flex-1 border-none bg-transparent text-[14px] outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none"
                style={{ color: 'var(--ink)', outline: 'none', boxShadow: 'none' }}
              />
              <button
                onClick={onClose}
                className="cursor-pointer border px-1.5 py-0.5 font-mono-tech text-[10px] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--muted-2)' }}
              >
                ESC
              </button>
            </div>
            <div className="max-h-[340px] overflow-y-auto py-1">
              {actions.length === 0 ? (
                <div className="px-4 py-8 text-center font-mono-tech text-[12px]" style={{ color: 'var(--muted-2)' }}>
                  No matching commands or typefaces.
                </div>
              ) : (
                actions.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      data-active={isActive ? 'true' : 'false'}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.onRun();
                        onClose();
                      }}
                      className="satori-invert-row flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left"
                      style={{
                        color: isActive ? 'var(--invert-ink)' : 'var(--ink)',
                        boxShadow: isActive ? 'inset 2px 0 0 var(--brand-red)' : 'none',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="satori-row-muted w-[74px] font-mono-tech text-[9.5px] font-semibold"
                          style={{ color: 'var(--muted-2)' }}
                        >
                          {item.group}
                        </span>
                        <span className="flex items-center gap-2 text-[13px] font-medium">
                          {item.id === 'tog-theme' && (effectiveTheme === 'dark' ? <Sun size={13} /> : <Moon size={13} />)}
                          {item.label}
                        </span>
                      </div>
                      <span
                        className="satori-row-muted flex items-center gap-2 font-mono-tech text-[10.5px]"
                        style={{ color: 'var(--muted-2)' }}
                      >
                        {item.meta}
                        <ArrowRight size={11} />
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
