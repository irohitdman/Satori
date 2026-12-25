import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  variant?: 'inverted' | 'surface';
  title?: string;
  maxWidth?: string;
  menuMinWidth?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  value,
  options,
  onChange,
  variant = 'surface',
  title,
  maxWidth = '180px',
  menuMinWidth = '180px',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];
  const isInverted = variant === 'inverted';

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        title={title}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="flex h-8 cursor-pointer items-center justify-between gap-2.5 border pl-3 pr-2.5 font-mono-tech text-[10px] font-medium outline-none transition-colors duration-150 hover:border-[var(--ink)]"
        style={{
          maxWidth,
          backgroundColor: isInverted ? 'var(--invert-bg)' : 'var(--surface-elevated)',
          borderColor: open ? 'var(--ink)' : isInverted ? 'var(--invert-bg)' : 'var(--border-strong)',
          color: isInverted ? 'var(--invert-ink)' : 'var(--ink)',
        }}
      >
        <span className="truncate">{current?.label ?? value}</span>
        <ChevronDown
          size={12}
          strokeWidth={2}
          className="shrink-0 transition-transform duration-150"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-[calc(100%+6px)] z-50 max-h-[320px] overflow-y-auto border py-1 shadow-xl"
            style={{
              minWidth: menuMinWidth,
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  data-active={selected ? 'true' : 'false'}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="satori-invert-row flex w-full cursor-pointer items-center justify-between gap-4 px-3 py-2 text-left font-mono-tech text-[11px]"
                  style={{
                    color: selected ? 'var(--invert-ink)' : 'var(--muted)',
                    fontWeight: selected ? 600 : 400,
                  }}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && <Check size={12} strokeWidth={2.5} className="shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
