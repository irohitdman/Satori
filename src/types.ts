export type ThemeMode = 'dark' | 'light' | 'system';

export type NavRoute =
  | 'library'
  | 'favorites'
  | 'active'
  | 'sightings'
  | 'specimen'
  | 'compare'
  | 'pairing'
  | 'capture'
  | 'collections'
  | 'import'
  | 'guide'
  | 'settings'
  | 'empty';

export type FontCategory = 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display';

export type FontOrigin =
  | 'Google Fonts'
  | 'Fontshare'
  | 'Aura Capture'
  | 'Chrome Capture'
  | 'Local Disk'
  | 'Mac Opt-In';

export type TileSurface = 'default' | 'vermilion' | 'paper' | 'espresso' | 'cobalt';

export interface FontSightingRef {
  domain: string;
  source: 'AURA' | 'CHROME' | 'BRAVE' | 'ARC' | 'EDGE' | 'EXT';
  role: string;
  sizePx: number;
  weight: number;
  tracking: string;
  headline: string;
  note: string;
  surface: 'dark' | 'paper';
  industry: string;
}

export interface FontItem {
  id: string;
  name: string;
  cssFamily: string;
  foundry: string;
  designer: string;
  year: number;
  category: FontCategory;
  origin: FontOrigin;
  license: string;
  weights: number[];
  styles?: { label: string; weight: number; style: 'normal' | 'italic' }[];
  axes: string[];
  glyphCount: number;
  upm: number;
  capHeight: number;
  xHeight: number;
  sizeMb: string;
  activeOnMac: boolean;
  favorite: boolean;
  isLookalikeFor?: string;
  matchScore?: number;
  collectionIds: string[];
  tileSurface?: TileSurface;
  tagline: string;
  story: string;
  industries: string[];
  tone: string[];
  pairings: { name: string; fontId: string; role: string; desc: string }[];
  lookalikes: {
    name: string;
    fontId: string;
    score: number;
    note: string;
    tier?: 'free' | 'commercial';
    foundry?: string;
    url?: string;
  }[];
  isCustomLocal?: boolean;
}

export interface SightingCard {
  id: string;
  domain: string;
  url: string;
  source: 'AURA' | 'CHROME' | 'BRAVE' | 'ARC' | 'EDGE' | 'EXT';
  industry: string;
  capturedAt: string;
  primaryFontId: string;
  primaryName: string;
  primaryCss: string;
  primaryWeight: number;
  primarySize: number;
  primaryTracking: string;
  secondaryName: string;
  secondaryCss: string;
  headline: string;
  snippet: string;
  statusLabel: string;
  statusTone: 'green' | 'accent' | 'blue' | 'muted';
  surface: 'dark' | 'paper' | 'cream';
  lookalikeFor?: string;
  collectionName?: string;
}

export interface FontCollection {
  id: string;
  name: string;
  color: string;
  description: string;
  swatches: { name: string; bg: string; ink: string; accent: string }[];
}

export interface CatalogEntry {
  id: string;
  name: string;
  cssFamily: string;
  source: 'Fontshare' | 'Google Fonts';
  foundry: string;
  category: FontCategory;
  weightsCount: number;
  weightRange: string;
  variable: boolean;
  formats: string;
  license: string;
  sizeMb: string;
  description: string;
}

export interface MacSystemFont {
  id: string;
  name: string;
  cssFamily: string;
  category: FontCategory;
  styles: number;
  path: string;
  source?: 'user' | 'shared' | 'system';
  note: string;
}

export interface WatchedFolder {
  id: string;
  path: string;
  familyCount: number;
  mode: 'AUTO' | 'MANUAL' | 'EXCLUDED';
  status: string;
}
