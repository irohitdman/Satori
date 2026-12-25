import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import type { FontCollection, FontItem } from '../types';

interface CollectionsViewProps {
  collections: FontCollection[];
  fonts: FontItem[];
  selectedCollectionId: string;
  onSelectCollection: (id: string) => void;
  onCreateCollection: (name: string) => void;
  onDeleteSwatch: (collectionId: string, swatchName: string) => void;
  onToggleCollectionMac: (collectionId: string, active: boolean) => void;
  onOpenSpecimen: (fontId: string) => void;
  onToggleActiveMac: (fontId: string) => void;
}

export const CollectionsView: React.FC<CollectionsViewProps> = ({
  collections,
  fonts,
  selectedCollectionId,
  onSelectCollection,
  onCreateCollection,
  onDeleteSwatch,
  onToggleCollectionMac,
  onOpenSpecimen,
  onToggleActiveMac,
}) => {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const activeCollection = collections.find((c) => c.id === selectedCollectionId) ?? collections[0];
  if (!activeCollection) return null;

  const members = fonts.filter((f) => f.collectionIds.includes(activeCollection.id));
  const allActive = members.length > 0 && members.every((m) => m.activeOnMac);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-2">
          {collections.map((c) => {
            const active = c.id === activeCollection.id;
            return (
              <button
                key={c.id}
                onClick={() => onSelectCollection(c.id)}
                className="satori-btn flex h-8 shrink-0 cursor-pointer items-center gap-2 border px-3 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--surface-elevated)' : 'transparent',
                  borderColor: active ? 'var(--border-strong)' : 'var(--border)',
                  color: active ? 'var(--ink)' : 'var(--muted)',
                }}
              >
                <svg
                  width="15"
                  height="12"
                  viewBox="0 0 24 19"
                  fill="none"
                  className="shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M1 4.5C1 3.67 1.67 3 2.5 3H12L14 1H21.5C22.33 1 23 1.67 23 2.5V16.5C23 17.33 22.33 18 21.5 18H2.5C1.67 18 1 17.33 1 16.5V4.5Z"
                    fill={active ? c.color : 'transparent'}
                    stroke={c.color}
                    strokeWidth="1.8"
                  />
                  <path
                    d="M1 6.5H11.5L13.5 4.5H23"
                    stroke={active ? 'rgba(255,255,255,0.45)' : c.color}
                    strokeWidth="1.3"
                  />
                </svg>
                <span>{c.name}</span>
              </button>
            );
          })}
          {creating ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newName.trim()) {
                  onCreateCollection(newName.trim());
                  setNewName('');
                  setCreating(false);
                }
              }}
              className="ml-1 flex shrink-0 items-center gap-1.5"
            >
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setNewName('');
                    setCreating(false);
                  }
                }}
                placeholder="Collection name…"
                className="satori-input h-8 w-[160px] border px-2.5 text-[12px] outline-none"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
              />
              <button type="submit" className="satori-btn satori-btn-primary h-8 cursor-pointer border px-3 text-[11px]">
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewName('');
                  setCreating(false);
                }}
                className="satori-btn satori-btn-secondary h-8 cursor-pointer border px-2.5 text-[11px]"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="satori-btn ml-1 flex h-8 shrink-0 cursor-pointer items-center gap-1 border px-2.5 font-mono-tech text-[10.5px]"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--muted)' }}
            >
              <Plus size={12} /> NEW
            </button>
          )}
        </div>

        <button
          onClick={() => onToggleCollectionMac(activeCollection.id, !allActive)}
          className="satori-btn ml-4 shrink-0 cursor-pointer border px-3.5 py-1.5 font-mono-tech text-[10.5px] font-semibold"
          style={{
            backgroundColor: allActive ? 'var(--green-soft)' : 'var(--accent)',
            borderColor: allActive ? 'var(--green-border)' : 'var(--accent)',
            color: allActive ? 'var(--green)' : 'var(--accent-ink)',
          }}
        >
          {allActive ? 'DEACTIVATE COLLECTION' : 'ACTIVATE ALL ON MAC'}
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Swatch Brand Surface Tester */}
        {activeCollection.swatches.length > 0 && (
          <div
            className="grid border-b"
            style={{
              borderColor: 'var(--border)',
              gridTemplateColumns: `repeat(${Math.min(activeCollection.swatches.length, 4)}, minmax(0, 1fr))`,
            }}
          >
            {activeCollection.swatches.map((sw, i) => {
              const leadFont = members[i % Math.max(members.length, 1)] ?? fonts[0];
              return (
                <motion.div
                  key={sw.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.22 }}
                  className="group relative flex h-[228px] flex-col justify-between border-r p-6 last:border-r-0"
                  style={{ backgroundColor: sw.bg, color: sw.ink, borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center justify-between font-mono-tech text-[10px]">
                    <span className="opacity-80">{sw.name.toUpperCase()}</span>
                    <div className="flex items-center gap-2">
                      <span className="opacity-70">{sw.bg}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteSwatch(activeCollection.id, sw.name)}
                        title={`Remove ${sw.name} swatch`}
                        aria-label={`Remove ${sw.name} swatch`}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center border opacity-0 transition-opacity hover:opacity-100 group-hover:opacity-85"
                        style={{ color: sw.ink, borderColor: sw.ink }}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="font-display text-[32px] font-bold leading-[1.05] tracking-[-0.03em]"
                    style={{ fontFamily: leadFont?.cssFamily ?? "'Space Grotesk', sans-serif" }}
                  >
                    {activeCollection.name}
                  </div>
                  <div className="font-mono-tech text-[10px] font-semibold tracking-[0.04em]" style={{ color: sw.accent }}>
                    {leadFont?.name ?? 'Add font'}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Active Font Role Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {members.length === 0 ? (
            <div className="col-span-2 flex h-[220px] flex-col items-center justify-center gap-2 border-b" style={{ borderColor: 'var(--border)' }}>
              <div className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                No fonts in {activeCollection.name} yet
              </div>
              <div className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                Open any typeface Specimen or download from + Import to group fonts here.
              </div>
            </div>
          ) : (
            members.map((font) => (
              <div
                key={font.id}
                onClick={() => onOpenSpecimen(font.id)}
                className="satori-card flex h-[180px] cursor-pointer flex-col justify-between border-b border-r p-6"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between font-mono-tech text-[10px]">
                  <span style={{ color: 'var(--muted-2)' }}>
                    {font.category.toUpperCase()} · {font.weights.length} WTS
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleActiveMac(font.id);
                    }}
                    className="satori-btn cursor-pointer border px-2 py-0.5 font-semibold"
                    style={{
                      backgroundColor: font.activeOnMac ? 'var(--green-soft)' : 'var(--surface-elevated)',
                      borderColor: font.activeOnMac ? 'var(--green-border)' : 'var(--border-strong)',
                      color: font.activeOnMac ? 'var(--green)' : 'var(--muted)',
                    }}
                  >
                    {font.activeOnMac ? 'ACTIVE ON MAC' : 'ACTIVATE'}
                  </button>
                </div>
                <div className="text-[36px]" style={{ fontFamily: font.cssFamily, color: 'var(--ink)' }}>
                  {font.name}
                </div>
                <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--muted)' }}>
                  <span className="truncate">{font.tagline}</span>
                  <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--accent-text)' }}>
                    SPECIMEN <span className="satori-arrow">→</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
