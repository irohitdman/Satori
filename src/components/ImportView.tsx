import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Upload, FolderPlus } from 'lucide-react';
import { FREE_CATALOG, MAC_SYSTEM_FONTS } from '../data/satoriData';
import type { CatalogEntry, FontCategory, FontItem, MacSystemFont, WatchedFolder } from '../types';

interface ImportViewProps {
  existingFonts: FontItem[];
  watchedFolders: WatchedFolder[];
  initialTab?: 'catalog' | 'local' | 'mac';
  onBack: () => void;
  onAddFontFromCatalog: (entry: CatalogEntry, activateOnMac: boolean) => void;
  onImportLocalFiles: (files: FileList | File[]) => void;
  onImportMacFonts: (fonts: MacSystemFont[]) => void;
  onAddWatchedFolder: (path: string) => void;
  onOpenSpecimen: (fontId: string) => void;
}

export const ImportView: React.FC<ImportViewProps> = ({
  existingFonts,
  watchedFolders,
  initialTab = 'catalog',
  onBack,
  onAddFontFromCatalog,
  onImportLocalFiles,
  onImportMacFonts,
  onAddWatchedFolder,
  onOpenSpecimen,
}) => {
  const [tab, setTab] = useState<'catalog' | 'local' | 'mac'>(initialTab);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | FontCategory>('ALL');
  const [selectedCatalogId, setSelectedCatalogId] = useState('satoshi');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const [activateAfter, setActivateAfter] = useState(false);
  const [macFonts, setMacFonts] = useState<MacSystemFont[]>(MAC_SYSTEM_FONTS);
  const [macCounts, setMacCounts] = useState<{ total: number; totalFiles: number; user: number; shared: number; system: number } | null>(null);
  const [macLoading, setMacLoading] = useState(false);
  const [macIsLive, setMacIsLive] = useState(false);
  const [macSearch, setMacSearch] = useState('');
  const [macSourceFilter, setMacSourceFilter] = useState<'all' | 'user' | 'system'>('all');
  const [checkedMacIds, setCheckedMacIds] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [newFolderInput, setNewFolderInput] = useState('~/Fonts/Client-Archive');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab !== 'mac') return;
    if (!window.satoriBridge?.scanMacFonts) return;
    let cancelled = false;
    setMacLoading(true);
    window.satoriBridge
      .scanMacFonts()
      .then((res) => {
        if (cancelled) return;
        setMacFonts(res.fonts);
        setMacCounts(res.counts);
        setMacIsLive(true);
      })
      .catch(() => {
        if (!cancelled) setMacIsLive(false);
      })
      .finally(() => {
        if (!cancelled) setMacLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const filteredMacFonts = useMemo(() => {
    return macFonts.filter((mf) => {
      if (macSourceFilter === 'user' && mf.source !== 'user' && mf.source !== 'shared') return false;
      if (macSourceFilter === 'system' && mf.source && mf.source !== 'system') return false;
      if (macSearch.trim()) {
        const q = macSearch.toLowerCase();
        return mf.name.toLowerCase().includes(q) || mf.category.toLowerCase().includes(q) || mf.path.toLowerCase().includes(q);
      }
      return true;
    });
  }, [macFonts, macSourceFilter, macSearch]);

  const collectDroppedFiles = async (dataTransfer: DataTransfer): Promise<File[]> => {
    const items = Array.from(dataTransfer.items ?? []);
    const collected: File[] = [];

    const readEntry = async (entry: FileSystemEntry): Promise<void> => {
      if (entry.isFile) {
        const fileEntry = entry as FileSystemFileEntry;
        await new Promise<void>((resolve) => {
          fileEntry.file(
            (file) => {
              if (/\.(ttf|otf|woff2|woff)$/i.test(file.name)) collected.push(file);
              resolve();
            },
            () => resolve(),
          );
        });
      } else if (entry.isDirectory) {
        const dirReader = (entry as FileSystemDirectoryEntry).createReader();
        const readAll = async (): Promise<FileSystemEntry[]> => {
          const all: FileSystemEntry[] = [];
          while (true) {
            const batch = await new Promise<FileSystemEntry[]>((resolve) =>
              dirReader.readEntries(resolve, () => resolve([])),
            );
            if (!batch.length) break;
            all.push(...batch);
          }
          return all;
        };
        const entries = await readAll();
        for (const child of entries) await readEntry(child);
      }
    };

    const entries = items
      .map((item) => (item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }).webkitGetAsEntry?.())
      .filter((e): e is FileSystemEntry => !!e);

    if (entries.length > 0) {
      for (const entry of entries) await readEntry(entry);
      return collected;
    }
    return Array.from(dataTransfer.files ?? []);
  };

  const filteredCatalog = useMemo(() => {
    return FREE_CATALOG.filter((c) => {
      if (catFilter !== 'ALL' && c.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.foundry.toLowerCase().includes(q) || c.source.toLowerCase().includes(q);
      }
      return true;
    });
  }, [catFilter, search]);

  const selectedEntry = FREE_CATALOG.find((c) => c.id === selectedCatalogId) ?? filteredCatalog[0] ?? FREE_CATALOG[0];

  const isInLibrary = (name: string) => existingFonts.some((f) => f.name.toLowerCase() === name.toLowerCase());

  const handleDownload = (entry: CatalogEntry) => {
    if (isInLibrary(entry.name)) {
      const match = existingFonts.find((f) => f.name.toLowerCase() === entry.name.toLowerCase());
      if (match) onOpenSpecimen(match.id);
      return;
    }
    setDownloadingId(entry.id);
    setDownloadPct(18);
    const t1 = setTimeout(() => setDownloadPct(58), 220);
    const t2 = setTimeout(() => setDownloadPct(92), 480);
    const t3 = setTimeout(() => {
      setDownloadPct(100);
      onAddFontFromCatalog(entry, activateAfter);
      setTimeout(() => {
        setDownloadingId(null);
        setDownloadPct(0);
      }, 280);
    }, 760);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  };

  const toggleMacCheck = (id: string) => {
    setCheckedMacIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Top Bar */}
      <header
        className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-6"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="satori-btn flex cursor-pointer items-center gap-1.5 font-mono-tech text-[11px]" style={{ color: 'var(--muted)' }}>
            <ArrowLeft size={13} /> LIBRARY
          </button>
          <span className="font-mono-tech text-[11px]" style={{ color: 'var(--border-strong)' }}>
            /
          </span>
          <span className="text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
            Add Typefaces to Satori
          </span>
          <span
            className="hidden border px-2 py-0.5 font-mono-tech text-[9.5px] font-semibold xl:inline-block"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-text)',
            }}
          >
            OPT-IN ONLY
          </span>
        </div>

        <div className="flex">
          {[
            { id: 'catalog' as const, label: 'Free Catalogs (Google + Fontshare)' },
            { id: 'local' as const, label: 'Local Files & Folders' },
            { id: 'mac' as const, label: 'Pick From Mac OS' },
          ].map((t, idx) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="h-8 cursor-pointer border px-3.5 text-[12px] font-semibold transition-colors"
                style={{
                  borderLeftWidth: idx === 0 ? 1 : 0,
                  borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                  backgroundColor: active ? 'var(--accent)' : 'var(--surface-elevated)',
                  color: active ? 'var(--accent-ink)' : 'var(--muted)',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: FREE CATALOG PICKER */}
      {tab === 'catalog' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className="flex h-[52px] shrink-0 items-center justify-between border-b px-6"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-center gap-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Google & Fontshare…"
                className="h-8 w-[320px] border px-3 text-[12px] outline-none focus:border-[var(--accent)]"
                style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
              />
              <div className="flex">
                {(['ALL', 'Sans-Serif', 'Serif', 'Monospace', 'Display'] as const).map((cat, idx) => {
                  const active = catFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCatFilter(cat)}
                      className="h-8 cursor-pointer border px-2.5 font-mono-tech text-[10px] font-semibold"
                      style={{
                        borderLeftWidth: idx === 0 ? 1 : 0,
                        borderColor: active ? 'var(--accent-border)' : 'var(--border-strong)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                        color: active ? 'var(--accent-text)' : 'var(--muted)',
                      }}
                    >
                      {cat === 'Sans-Serif' ? 'SANS' : cat === 'Monospace' ? 'MONO' : cat.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>
            <span className="font-mono-tech text-[10.5px]" style={{ color: 'var(--muted-2)' }}>
              PREVIEW: "0123 — Clarity"
            </span>
          </div>

          <div className="flex min-h-0 flex-1">
            {/* Catalog Grid */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2">
                {filteredCatalog.map((entry) => {
                  const selected = selectedEntry?.id === entry.id;
                  const saved = isInLibrary(entry.name);
                  return (
                    <div
                      key={entry.id}
                      onClick={() => setSelectedCatalogId(entry.id)}
                      className={`satori-card ${selected ? 'satori-card-accent' : ''} flex h-[212px] cursor-pointer flex-col justify-between border-b border-r p-6`}
                      style={{
                        backgroundColor: selected ? 'var(--invert-bg)' : 'var(--surface)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <div className="flex items-center justify-between font-mono-tech text-[10px] font-semibold">
                        <span style={{ color: selected ? 'var(--invert-ink)' : saved ? 'var(--green)' : 'var(--muted-2)' }}>
                          {selected ? 'SELECTED · ' : ''}
                          {entry.source.toUpperCase()} · {entry.category.toUpperCase()}
                        </span>
                        <span
                          className={selected ? 'px-2 py-0.5' : ''}
                          style={{
                            backgroundColor: selected ? 'var(--invert-ink)' : 'transparent',
                            color: selected ? 'var(--invert-bg)' : saved ? 'var(--green)' : 'var(--muted-2)',
                          }}
                        >
                          {saved ? 'IN LIBRARY ✓' : selected ? 'PREVIEWING' : entry.sizeMb}
                        </span>
                      </div>

                      <div
                        className="satori-specimen-word text-[34px] font-semibold leading-tight tracking-[-0.02em]"
                        style={{ fontFamily: entry.cssFamily, color: selected ? 'var(--invert-ink)' : 'var(--ink)' }}
                      >
                        0123 — Clarity
                      </div>

                      <div className="flex items-end justify-between">
                        <div>
                          <div className="text-[14px] font-bold" style={{ color: selected ? 'var(--invert-ink)' : 'var(--ink)' }}>
                            {entry.name}
                          </div>
                          <div className="font-mono-tech text-[10px]" style={{ color: selected ? 'var(--invert-ink)' : 'var(--muted-2)', opacity: selected ? 0.72 : 1 }}>
                            {entry.weightsCount} WTS · {entry.foundry.toUpperCase()}
                          </div>
                        </div>
                        <span
                          className="font-mono-tech text-[10px] font-bold"
                          style={{ color: selected ? 'var(--invert-ink)' : saved ? 'var(--muted)' : 'var(--accent-text)' }}
                        >
                          {saved ? 'OPEN →' : '+ PICK'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Single-Family Installer Drawer */}
            {selectedEntry && (
              <div
                className="flex w-[380px] shrink-0 flex-col justify-between border-l p-6"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between border-b pb-3.5 font-mono-tech text-[10.5px]" style={{ borderColor: 'var(--border)' }}>
                    <span className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                      SINGLE-FAMILY INSTALLER
                    </span>
                    <span style={{ color: 'var(--muted-2)' }}>{selectedEntry.license}</span>
                  </div>

                  <div>
                    <h2 className="text-[30px] font-bold leading-tight" style={{ fontFamily: selectedEntry.cssFamily, color: 'var(--ink)' }}>
                      {selectedEntry.name}
                    </h2>
                    <p className="mt-2 text-[13px] leading-[19px]" style={{ color: 'var(--muted)' }}>
                      {selectedEntry.description}
                    </p>
                  </div>

                  <div className="border" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
                    {[
                      { k: 'WEIGHTS', v: `${selectedEntry.weightRange} (${selectedEntry.weightsCount})` },
                      { k: 'FORMATS', v: selectedEntry.formats },
                      { k: 'FOOTPRINT', v: `${selectedEntry.sizeMb} Local Only`, accent: 'var(--green)' },
                    ].map((row, idx, arr) => (
                      <div
                        key={row.k}
                        className={`flex justify-between px-3.5 py-2.5 font-mono-tech text-[11px] ${idx < arr.length - 1 ? 'border-b' : ''}`}
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span style={{ color: 'var(--muted-2)' }}>{row.k}</span>
                        <span style={{ color: row.accent ?? 'var(--ink)' }}>{row.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border p-3.5" style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}>
                    <div className="font-mono-tech text-[10px]" style={{ color: 'var(--muted-2)' }}>
                      DESTINATION FOLDER
                    </div>
                    <div className="mt-1 break-words font-mono-tech text-[10.5px] leading-[16px]" style={{ color: 'var(--ink-2)' }}>
                      ~/Library/Application Support/<wbr />Satori/fonts/<wbr />{selectedEntry.name.replace(/\s+/g, '')}/
                    </div>
                    <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px]" style={{ color: 'var(--muted)' }}>
                      <input
                        type="checkbox"
                        checked={activateAfter}
                        onChange={(e) => setActivateAfter(e.target.checked)}
                        className="accent-current"
                      />
                      Also activate on Mac (~/Library/Fonts/Satori)
                    </label>
                  </div>

                  {downloadingId === selectedEntry.id && (
                    <div className="flex flex-col gap-1.5 border p-3" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)' }}>
                      <div className="flex justify-between font-mono-tech text-[10px]">
                        <span style={{ color: 'var(--ink)' }}>INSTALLING {selectedEntry.name.toUpperCase()}…</span>
                        <span className="font-bold" style={{ color: 'var(--brand-red)' }}>{downloadPct}%</span>
                      </div>
                      <svg width="100%" height="10" viewBox="0 0 280 10" preserveAspectRatio="none" fill="none">
                        <line x1="0" y1="9" x2="280" y2="9" stroke="var(--border-strong)" strokeWidth="1" />
                        {[0, 35, 70, 105, 140, 175, 210, 245, 280].map((x, idx) => (
                          <line
                            key={x}
                            x1={x}
                            y1={idx % 2 === 0 ? 2 : 5}
                            x2={x}
                            y2={9}
                            stroke="var(--muted-2)"
                            strokeWidth="1"
                          />
                        ))}
                      </svg>
                      <div className="h-1.5 w-full overflow-hidden" style={{ backgroundColor: 'var(--surface-elevated)' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${downloadPct}%` }}
                          transition={{ duration: 0.22 }}
                          className="h-full"
                          style={{ backgroundColor: 'var(--brand-red)' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => handleDownload(selectedEntry)}
                    disabled={downloadingId !== null}
                    className="satori-btn satori-btn-accent flex h-11 w-full cursor-pointer items-center justify-center gap-2 text-[13px] disabled:opacity-60"
                  >
                    {isInLibrary(selectedEntry.name) ? (
                      <>
                        <Check size={14} /> Open {selectedEntry.name} in Specimen
                      </>
                    ) : (
                      `+ Download ${selectedEntry.name} Into Satori`
                    )}
                  </button>
                  <p className="text-[11.5px] leading-[16px]" style={{ color: 'var(--muted-2)' }}>
                    Only picked families are downloaded and indexed. Unrelated catalog fonts never touch your disk.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LOCAL FILES & CUSTOM FOLDERS */}
      {tab === 'local' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-3">
          <div className="flex flex-col justify-between gap-6 border-r p-7" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
            <div className="flex flex-col gap-5">
              <div className="font-mono-tech text-[10.5px] font-semibold" style={{ color: 'var(--accent-text)' }}>
                01 // DRAG &amp; DROP FONT FILES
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
                  const files = await collectDroppedFiles(e.dataTransfer);
                  if (files.length) onImportLocalFiles(files);
                }}
                className="flex flex-col items-start gap-3 border border-dashed p-7 transition-colors duration-150"
                style={{
                  backgroundColor: isDragging ? 'var(--accent-soft)' : 'var(--bg)',
                  borderColor: isDragging ? 'var(--accent)' : 'var(--border-strong)',
                }}
              >
                <Upload size={20} style={{ color: isDragging ? 'var(--accent-text)' : 'var(--muted)' }} />
                <div className="font-display text-[19px] font-semibold" style={{ color: 'var(--ink)' }}>
                  Drop a folder or font files
                </div>
                <p className="text-[12.5px] leading-[18px]" style={{ color: 'var(--muted)' }}>
                  All weights &amp; italics are grouped automatically into one family (e.g., 15 Inter files → 1 Inter entry).
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".ttf,.otf,.woff2,.woff"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) onImportLocalFiles(e.target.files);
                  }}
                />
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  webkitdirectory=""
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) onImportLocalFiles(e.target.files);
                  }}
                />
                <div className="mt-1 flex flex-wrap gap-2">
                  <button
                    onClick={() => folderInputRef.current?.click()}
                    className="satori-btn satori-btn-accent flex cursor-pointer items-center gap-1.5 px-4 py-2 text-[12px]"
                  >
                    <FolderPlus size={13} /> Choose Folder…
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="satori-btn cursor-pointer border px-3.5 py-2 text-[12px]"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
                  >
                    Choose Files…
                  </button>
                </div>
                <div
                  className="mt-2 w-full border-t pt-3 font-mono-tech text-[10.5px] leading-[17px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
                >
                  <div>
                    <span className="font-semibold" style={{ color: 'var(--green)' }}>
                      BEST: .OTF / .TTF
                    </span>{' '}
                    — full embedded metadata, metrics, axes &amp; glyph count
                  </div>
                  <div style={{ color: 'var(--muted-2)' }}>
                    ALSO OK: .WOFF (with metadata) · .WOFF2 (preview only; use Fetch metadata)
                  </div>
                </div>
              </div>
            </div>
            <div className="text-[12px] leading-[17px]" style={{ color: 'var(--muted-2)' }}>
              Unlinking a folder removes its Satori index entries cleanly without deleting files from your Mac.
            </div>
          </div>

          <div className="flex flex-col gap-5 p-7 lg:col-span-2" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[10.5px] font-semibold" style={{ color: 'var(--muted-2)' }}>
                02 // WATCHED CUSTOM FOLDERS
              </span>
              <div className="flex gap-2">
                <input
                  value={newFolderInput}
                  onChange={(e) => setNewFolderInput(e.target.value)}
                  className="h-8 w-[210px] border px-2.5 font-mono-tech text-[11px] outline-none"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', color: 'var(--ink)' }}
                />
                <button
                  onClick={() => {
                    if (newFolderInput.trim()) onAddWatchedFolder(newFolderInput.trim());
                  }}
                  className="satori-btn flex h-8 cursor-pointer items-center gap-1.5 border px-3 font-mono-tech text-[10.5px] font-semibold"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border-strong)', color: 'var(--accent-text)' }}
                >
                  <FolderPlus size={12} /> LINK FOLDER
                </button>
              </div>
            </div>

            <div className="border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
              {watchedFolders.map((wf, idx) => (
                <div
                  key={wf.id}
                  className={`flex items-center justify-between px-5 py-4 ${idx < watchedFolders.length - 1 ? 'border-b' : ''}`}
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div>
                    <div className="font-mono-tech text-[13px] font-semibold" style={{ color: 'var(--ink)' }}>
                      {wf.path}
                    </div>
                    <div className="mt-0.5 text-[12px]" style={{ color: 'var(--muted)' }}>
                      {wf.familyCount} families · {wf.status}
                    </div>
                  </div>
                  <span
                    className="border px-2.5 py-1 font-mono-tech text-[10px] font-semibold"
                    style={{
                      backgroundColor:
                        wf.mode === 'AUTO'
                          ? 'var(--green-soft)'
                          : wf.mode === 'EXCLUDED'
                            ? 'var(--accent-soft)'
                            : 'var(--surface-elevated)',
                      borderColor:
                        wf.mode === 'AUTO'
                          ? 'var(--green-border)'
                          : wf.mode === 'EXCLUDED'
                            ? 'var(--accent-border)'
                            : 'var(--border-strong)',
                      color: wf.mode === 'AUTO' ? 'var(--green)' : wf.mode === 'EXCLUDED' ? 'var(--accent-text)' : 'var(--muted)',
                    }}
                  >
                    {wf.mode === 'AUTO' ? 'LINKED' : wf.mode}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MAC SYSTEM OPT-IN CHECKLIST */}
      {tab === 'mac' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b px-6 py-4"
            style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
          >
            <div>
              <div className="font-display text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                Pick From Installed Mac Fonts
              </div>
              <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                {macLoading
                  ? 'Scanning your Mac font folders…'
                  : macIsLive && macCounts
                    ? `${macCounts.total} font families found (${macCounts.user + macCounts.shared} installed by you · ${macCounts.system} built-in macOS). Hidden until you check them.`
                    : 'Preview list (6 examples) — open the Satori desktop app to scan all 300+ fonts installed on your Mac.'}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              {checkedMacIds.length > 0 && (
                <button
                  onClick={() => setCheckedMacIds([])}
                  className="satori-btn satori-btn-secondary h-9 cursor-pointer border px-3 font-mono-tech text-[10.5px]"
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => {
                  const picked = macFonts.filter((m) => checkedMacIds.includes(m.id));
                  onImportMacFonts(picked);
                }}
                disabled={checkedMacIds.length === 0}
                className="satori-btn satori-btn-accent h-9 cursor-pointer px-4 text-[12.5px] disabled:opacity-50"
              >
                Import {checkedMacIds.length} Checked →
              </button>
            </div>
          </div>

          <div
            className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b px-6"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <input
              value={macSearch}
              onChange={(e) => setMacSearch(e.target.value)}
              placeholder="Search installed Mac fonts…"
              className="satori-input h-8 w-[320px] border px-3 text-[12px] outline-none"
              style={{ color: 'var(--ink)' }}
            />
            <div className="flex">
              {[
                { id: 'all' as const, label: `All (${macFonts.length})` },
                { id: 'user' as const, label: `Installed by You (${macFonts.filter((f) => f.source === 'user' || f.source === 'shared').length})` },
                { id: 'system' as const, label: `Built-in Mac (${macFonts.filter((f) => !f.source || f.source === 'system').length})` },
              ].map((opt, idx) => {
                const active = macSourceFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setMacSourceFilter(opt.id)}
                    className="h-8 cursor-pointer border px-3 font-mono-tech text-[10px] font-semibold"
                    style={{
                      borderLeftWidth: idx === 0 ? 1 : 0,
                      borderColor: active ? 'var(--invert-bg)' : 'var(--border-strong)',
                      backgroundColor: active ? 'var(--invert-bg)' : 'var(--surface-elevated)',
                      color: active ? 'var(--invert-ink)' : 'var(--muted)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredMacFonts.length === 0 ? (
              <div className="flex h-48 items-center justify-center font-mono-tech text-[12px]" style={{ color: 'var(--muted)' }}>
                No Mac fonts match &ldquo;{macSearch}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {filteredMacFonts.map((mf) => {
                  const checked = checkedMacIds.includes(mf.id);
                  const alreadyAdded = isInLibrary(mf.name);
                  const isUser = mf.source === 'user' || mf.source === 'shared';
                  return (
                    <button
                      key={mf.id}
                      onClick={() => toggleMacCheck(mf.id)}
                      className="satori-card flex h-[152px] cursor-pointer flex-col justify-between border-b border-r p-5 text-left"
                      style={{
                        backgroundColor: checked ? 'var(--accent-soft)' : 'var(--surface)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-mono-tech text-[10px] font-semibold" style={{ color: checked ? 'var(--accent-text)' : alreadyAdded ? 'var(--green)' : 'var(--muted-2)' }}>
                          <span
                            className="flex h-4 w-4 items-center justify-center border"
                            style={{
                              backgroundColor: checked ? 'var(--accent)' : 'transparent',
                              borderColor: checked ? 'var(--accent)' : 'var(--border-strong)',
                              color: 'var(--accent-ink)',
                            }}
                          >
                            {checked && <Check size={11} strokeWidth={3} />}
                          </span>
                          {checked ? 'SELECTED' : alreadyAdded ? 'IN LIBRARY' : 'HIDDEN'}
                        </span>
                        <span className="font-mono-tech text-[9.5px]" style={{ color: isUser ? 'var(--blue)' : 'var(--muted-2)' }}>
                          {isUser ? 'YOUR FONT' : 'MACOS'}
                        </span>
                      </div>

                      <div className="truncate text-[26px] leading-tight" style={{ fontFamily: mf.cssFamily, color: 'var(--ink)' }}>
                        {mf.name}
                      </div>

                      <div className="flex items-center justify-between font-mono-tech text-[10px]" style={{ color: 'var(--muted)' }}>
                        <span>{mf.styles} {mf.styles === 1 ? 'FILE' : 'FILES'} · {mf.category.toUpperCase()}</span>
                        <span className="truncate pl-2" style={{ color: 'var(--muted-2)' }}>{mf.path}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
