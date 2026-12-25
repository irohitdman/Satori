export type LicenseTier = 'free' | 'trial' | 'paid';

export interface LicenseBadgeInfo {
  tier: LicenseTier;
  label: string;
  shortLabel: string;
  bg: string;
  border: string;
  color: string;
}

export function classifyLicense(rawLicense: string | undefined): LicenseBadgeInfo {
  const s = (rawLicense || '').toLowerCase();

  if (
    s.includes('trial') ||
    s.includes('demo') ||
    s.includes('personal') ||
    s.includes('non-commercial') ||
    s.includes('eval')
  ) {
    return {
      tier: 'trial',
      label: 'TRIAL · NOT FOR CLIENT',
      shortLabel: 'TRIAL',
      bg: '#FEF2F2',
      border: '#FECACA',
      color: '#E63329',
    };
  }

  if (
    s.includes('ofl') ||
    s.includes('apache') ||
    s.includes('mit') ||
    s.includes('free') ||
    s.includes('open') ||
    s.includes('cc0') ||
    s.includes('public domain') ||
    s.includes('gpl')
  ) {
    return {
      tier: 'free',
      label: 'FREE COMMERCIAL',
      shortLabel: 'FREE',
      bg: '#ECFDF5',
      border: '#A7F3D0',
      color: '#1A7F55',
    };
  }

  return {
    tier: 'paid',
    label: s.includes('system') || s.includes('macos') ? 'MACOS SYSTEM' : 'PAID LICENSE',
    shortLabel: s.includes('system') || s.includes('macos') ? 'SYSTEM' : 'PAID',
    bg: 'var(--surface-elevated)',
    border: 'var(--border-strong)',
    color: 'var(--muted)',
  };
}
