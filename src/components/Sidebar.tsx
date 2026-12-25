import React from 'react';
import { Sun, Moon, Search, Settings2, Volume2, VolumeX, BookOpen } from 'lucide-react';
import type { FontCollection, NavRoute, ThemeMode } from '../types';
import { playHoverTick, playClickDetent } from '../utils/sound';

interface SidebarProps {
  route: NavRoute;
  onNavigate: (r: NavRoute, collectionId?: string) => void;
  totalFonts: number;
  favoritesCount: number;
  activeMacCount: number;
  sightingsCount: number;
  classCounts: {
    sans: number;
    serif: number;
    mono: number;
    display: number;
  };
  collections: FontCollection[];
  collectionCounts: Record<string, number>;
  selectedCollectionId: string | null;
  activeClassFilter: string;
  onClassSelect: (cls: string) => void;
  theme: ThemeMode;
  effectiveTheme: 'dark' | 'light';
  onToggleTheme: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenCommand: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  route,
  onNavigate,
  totalFonts,
  favoritesCount,
  activeMacCount,
  sightingsCount,
  classCounts,
  collections,
  collectionCounts,
  selectedCollectionId,
  activeClassFilter,
  onClassSelect,
  effectiveTheme,
  onToggleTheme,
  soundEnabled,
  onToggleSound,
  onOpenCommand,
}) => {
  const indexItems: {
    id: NavRoute;
    label: string;
    count: number | string;
    countColor?: string;
    dot?: string;
  }[] = [
    { id: 'library', label: 'All fonts', count: totalFonts },
    { id: 'favorites', label: 'Favorites', count: favoritesCount },
    {
      id: 'active',
      label: 'Active on Mac',
      count: activeMacCount,
      dot: 'var(--green)',
      countColor: activeMacCount > 0 ? 'var(--green)' : undefined,
    },
    { id: 'sightings', label: 'Sightings', count: sightingsCount },
    { id: 'compare', label: 'Compare', count: 'CMP' },
    { id: 'pairing', label: 'Pairing lab', count: 'LAB' },
  ];

  const classes = [
    { label: 'Sans-serif', key: 'Sans-Serif', count: classCounts.sans },
    { label: 'Serif', key: 'Serif', count: classCounts.serif },
    { label: 'Monospace', key: 'Monospace', count: classCounts.mono },
    { label: 'Display', key: 'Display', count: classCounts.display },
  ];

  return (
    <aside
      className="flex h-full w-[228px] shrink-0 flex-col justify-between border-r select-none"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="flex flex-col gap-5 overflow-y-auto px-3 py-5">
        {/* Brand Row */}
        <div className="flex items-center justify-between px-2">
          <button
            onClick={() => {
              playClickDetent(soundEnabled);
              onNavigate(totalFonts === 0 ? 'empty' : 'library');
            }}
            className="flex cursor-pointer items-center gap-2.5 text-left transition-opacity duration-150 hover:opacity-80 active:opacity-65"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden="true"
            >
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
            </svg>
            <span
              className="font-display text-[18px] font-bold leading-none tracking-[-0.05em]"
              style={{ color: 'var(--ink)' }}
            >
              satori<span style={{ color: 'var(--brand-red)' }}>.</span>
            </span>
          </button>

          <button
            onClick={() => {
              playClickDetent(soundEnabled);
              onToggleTheme();
            }}
            title={`Switch to ${effectiveTheme === 'dark' ? 'Cool Mist Light' : 'Obsidian Dark'} theme`}
            className="flex h-6 w-6 cursor-pointer items-center justify-center border transition-colors duration-150 hover:border-[var(--ink)]"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--ink)',
            }}
          >
            {effectiveTheme === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
          </button>
        </div>

        {/* Quick Command Search */}
        <button
          onMouseEnter={() => playHoverTick(soundEnabled)}
          onClick={() => {
            playClickDetent(soundEnabled);
            onOpenCommand();
          }}
          className="satori-input mx-1 flex h-8 cursor-pointer items-center justify-between border px-2.5 text-[12px]"
          style={{ color: 'var(--muted)' }}
        >
          <span className="flex items-center gap-2">
            <Search size={12} />
            Jump…
          </span>
          <span className="font-mono-tech text-[10px]">⌘K</span>
        </button>

        {/* Library */}
        <div className="flex flex-col gap-0.5">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium" style={{ color: 'var(--muted-2)' }}>
            Library
          </div>
          {indexItems.map((item) => {
            const isActive =
              route === item.id && !(item.id === 'library' && activeClassFilter !== '');
            return (
              <button
                key={item.id}
                data-active={isActive ? 'true' : 'false'}
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  onClassSelect('');
                  onNavigate(item.id);
                }}
                className="satori-invert-row flex h-8 cursor-pointer items-center justify-between px-3 text-[12.5px]"
                style={{ color: isActive ? 'var(--invert-ink)' : 'var(--muted)' }}
              >
                <span className={`flex items-center gap-2 ${isActive ? 'font-semibold' : 'font-normal'}`}>
                  {item.dot && (
                    <span
                      className="satori-dot-round satori-row-dot h-1.5 w-1.5 shrink-0"
                      style={{ backgroundColor: isActive ? 'var(--invert-ink)' : item.dot }}
                    />
                  )}
                  {item.label}
                </span>
                <span
                  className="satori-row-muted font-mono-tech text-[10.5px]"
                  style={{ color: isActive ? 'var(--invert-ink)' : item.countColor ?? 'var(--muted-2)' }}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Classification */}
        <div className="flex flex-col gap-0.5">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium" style={{ color: 'var(--muted-2)' }}>
            Classification
          </div>
          {classes.map((cls) => {
            const isSelected = route === 'library' && activeClassFilter === cls.key;
            return (
              <button
                key={cls.key}
                data-active={isSelected ? 'true' : 'false'}
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  onClassSelect(isSelected ? '' : cls.key);
                  onNavigate('library');
                }}
                className="satori-invert-row flex h-7 cursor-pointer items-center justify-between px-3 text-[12.5px]"
                style={{ color: isSelected ? 'var(--invert-ink)' : 'var(--muted)' }}
              >
                <span className={isSelected ? 'font-semibold' : 'font-normal'}>{cls.label}</span>
                <span
                  className="satori-row-muted font-mono-tech text-[10.5px]"
                  style={{ color: isSelected ? 'var(--invert-ink)' : 'var(--muted-2)' }}
                >
                  {cls.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Collections */}
        <div className="flex flex-col gap-0.5">
          <div className="px-2.5 pb-1.5 text-[11px] font-medium" style={{ color: 'var(--muted-2)' }}>
            Collections
          </div>
          {collections.map((col) => {
            const isActive = route === 'collections' && selectedCollectionId === col.id;
            return (
              <button
                key={col.id}
                data-active={isActive ? 'true' : 'false'}
                onMouseEnter={() => playHoverTick(soundEnabled)}
                onClick={() => {
                  playClickDetent(soundEnabled);
                  onNavigate('collections', col.id);
                }}
                className="satori-invert-row flex h-[30px] cursor-pointer items-center justify-between px-3 text-[12.5px]"
                style={{ color: isActive ? 'var(--invert-ink)' : 'var(--muted)' }}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="satori-row-dot h-[6px] w-[6px] shrink-0"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--invert-ink)'
                        : col.id === 'coffee-brand'
                          ? '#9A6B42'
                          : col.id === 'saas-telemetry'
                            ? 'var(--blue)'
                            : 'var(--brand-red)',
                    }}
                  />
                  <span className={`truncate ${isActive ? 'font-semibold' : 'font-normal'}`}>{col.name}</span>
                </span>
                <span
                  className="satori-row-muted font-mono-tech text-[10.5px]"
                  style={{ color: isActive ? 'var(--invert-ink)' : 'var(--muted-2)' }}
                >
                  {collectionCounts[col.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Bottom Controls: Guide + Sound + Settings */}
      <div className="flex flex-col gap-1 border-t px-3 py-3" style={{ borderColor: 'var(--border)' }}>
        <button
          data-active={route === 'guide' ? 'true' : 'false'}
          onMouseEnter={() => playHoverTick(soundEnabled)}
          onClick={() => {
            playClickDetent(soundEnabled);
            onNavigate('guide');
          }}
          className="satori-invert-row flex h-8 cursor-pointer items-center justify-between px-3 text-[12px]"
          style={{ color: route === 'guide' ? 'var(--invert-ink)' : 'var(--muted)' }}
        >
          <span className="flex items-center gap-2">
            <BookOpen size={13} />
            Type guide
          </span>
          <span className="satori-row-muted font-mono-tech text-[10px]">5</span>
        </button>

        <button
          onMouseEnter={() => playHoverTick(soundEnabled)}
          onClick={onToggleSound}
          className="satori-invert-row flex h-8 cursor-pointer items-center justify-between px-3 text-[12px]"
          style={{ color: soundEnabled ? 'var(--ink)' : 'var(--muted-2)' }}
        >
          <span className="flex items-center gap-2">
            {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            Audio
          </span>
          <span className="satori-row-muted font-mono-tech text-[10px]">
            {soundEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          data-active={route === 'settings' ? 'true' : 'false'}
          onMouseEnter={() => playHoverTick(soundEnabled)}
          onClick={() => {
            playClickDetent(soundEnabled);
            onNavigate('settings');
          }}
          className="satori-invert-row flex h-8 cursor-pointer items-center justify-between px-3 text-[12px]"
          style={{ color: route === 'settings' ? 'var(--invert-ink)' : 'var(--muted)' }}
        >
          <span className="flex items-center gap-2">
            <Settings2 size={13} />
            Settings
          </span>
          <span className="satori-row-muted font-mono-tech text-[10px]">⌘,</span>
        </button>
      </div>
    </aside>
  );
};
