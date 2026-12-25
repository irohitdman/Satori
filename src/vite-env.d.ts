/// <reference types="vite/client" />

interface SatoriBridgeAPI {
  isElectron: boolean;
  getSystemInfo: () => Promise<{
    platform: string;
    storeDir: string;
    activationDir: string;
    dbPath: string;
    excludeSystemFonts: boolean;
  }>;
  scanMacFonts: () => Promise<{
    fonts: Array<{
      id: string;
      name: string;
      cssFamily: string;
      category: 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display';
      styles: number;
      path: string;
      source: 'user' | 'shared' | 'system';
      note: string;
    }>;
    counts: { total: number; totalFiles: number; user: number; shared: number; system: number };
  }>;
  toggleMacActivation: (payload: { familySlug: string; activate: boolean }) => Promise<{ ok: boolean; active?: boolean; error?: string }>;
  pickFolder: () => Promise<string | null>;
  pickFontFiles: () => Promise<string[]>;
  downloadFreeFamily: (payload: { familyName: string; familySlug: string }) => Promise<{ ok: boolean; path?: string }>;
  getBridgeStatus: () => Promise<{ online: boolean; port: number; url: string; error?: string }>;
  onCaptureReceived: (callback: (data: Record<string, unknown>) => void) => () => void;
}

interface Window {
  satoriBridge?: SatoriBridgeAPI;
}
