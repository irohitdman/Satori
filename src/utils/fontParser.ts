import * as opentype from 'opentype.js';

export interface ParsedFontMeta {
  familyName: string;
  subfamily: string;
  foundry: string;
  designer: string;
  license: string;
  description: string;
  weight: number;
  style: 'normal' | 'italic';
  upm: number;
  capHeight: number;
  xHeight: number;
  glyphCount: number;
  axes: string[];
  year: number;
  categoryGuess: 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display';
}

function pickLocalized(entry: Record<string, string> | undefined): string {
  if (!entry) return '';
  return entry.en || entry['en-US'] || entry['en-GB'] || Object.values(entry)[0] || '';
}

function cleanLicenseLabel(rawLicense: string, rawCopyright: string): string {
  const combined = `${rawLicense} ${rawCopyright}`.toLowerCase();
  if (combined.includes('sil open font') || combined.includes('ofl')) return 'SIL OFL 1.1';
  if (combined.includes('apache')) return 'Apache 2.0';
  if (combined.includes('gnu') || combined.includes('gpl')) return 'GPL / URW';
  if (combined.includes('mit')) return 'MIT License';
  if (combined.includes('urw')) return 'URW++ / GPL';
  if (rawLicense.trim()) {
    const firstLine = rawLicense.trim().split('\n')[0];
    return firstLine.length > 26 ? `${firstLine.slice(0, 24)}…` : firstLine;
  }
  return 'Local File';
}

export function normalizeFamilyName(raw: string): string {
  let clean = raw
    .replace(/\.(ttf|otf|woff2|woff)$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  // Repeatedly strip trailing weight/width/style tokens (including URW/PostScript short codes like "Mediu", "Bol", "Ita", "Large")
  const suffixRe =
    /\s+(?:xx\s*thin|xxthin|x\s*thin|xthin|extra\s*thin|extrathin|ultra\s*thin|ultrathin|xx\s*light|xxlight|x\s*light|xlight|extra\s*light|extralight|ultra\s*light|ultralight|x\s*bold|xbold|extra\s*bold|extrabold|ultra\s*bold|ultrabold|semi\s*bold|semibold|demi\s*bold|demibold|x\s*black|xblack|extra\s*black|extrablack|ultra\s*black|ultrablack|thin|hairline|light|regular|regul|normal|roman|book|medium|mediu|med|semibold|semib|bold|bol|heavy|black|blk|ultra|italic|itali|ital|ita|oblique|obliq|obl|slanted|condensed|cond|compressed|narrow|extended|expanded|wide|large|small|upright|variablefont|variable|vf|wght|opsz|wdth|slnt|it|bd|lt|reg|\d{2})+$/i;

  let prev = '';
  while (clean !== prev) {
    prev = clean;
    clean = clean.replace(suffixRe, '').trim();
  }

  return clean || raw.replace(/[-_]+/g, ' ').trim();
}

function fallbackFromFilename(fileName: string): {
  familyName: string;
  weight: number;
  style: 'normal' | 'italic';
} {
  const base = fileName.replace(/\.(ttf|otf|woff2|woff)$/i, '');
  const lower = base.toLowerCase();

  const style: 'normal' | 'italic' =
    /italic|oblique|slanted|_it$|-it$/i.test(lower) ? 'italic' : 'normal';

  let weight = 400;
  if (/xx[-_ ]?thin|x[-_ ]?thin|extra[-_ ]?thin|ultra[-_ ]?thin|hairline|thin/i.test(lower)) weight = 100;
  else if (/x[-_ ]?light|extra[-_ ]?light|ultra[-_ ]?light/i.test(lower)) weight = 200;
  else if (/light/i.test(lower)) weight = 300;
  else if (/medium|\bmed\b/i.test(lower)) weight = 500;
  else if (/semi[-_ ]?bold|demi[-_ ]?bold/i.test(lower)) weight = 600;
  else if (/x[-_ ]?bold|extra[-_ ]?bold|ultra[-_ ]?bold/i.test(lower)) weight = 800;
  else if (/x[-_ ]?black|extra[-_ ]?black|ultra[-_ ]?black|black|heavy/i.test(lower)) weight = 900;
  else if (/bold/i.test(lower)) weight = 700;

  return {
    familyName: normalizeFamilyName(base),
    weight,
    style,
  };
}

function guessCategory(
  familyName: string,
  subfamily: string,
  isMonospace: boolean,
): 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display' {
  const txt = `${familyName} ${subfamily}`.toLowerCase();
  if (isMonospace || txt.includes('mono') || txt.includes('code') || txt.includes('console')) {
    return 'Monospace';
  }
  if (txt.includes('display') || txt.includes('poster') || txt.includes('banner')) {
    return 'Display';
  }
  if (txt.includes('sans') || txt.includes('grotesk') || txt.includes('grotesque') || txt.includes('gothic')) {
    return 'Sans-Serif';
  }
  if (txt.includes('serif') || txt.includes('roman') || txt.includes('garamond') || txt.includes('baskerville') || txt.includes('times')) {
    return 'Serif';
  }
  return 'Sans-Serif';
}

export interface CrossCheckItem {
  rawFamily: string;
  normalizedFamily: string;
  subfamily: string;
  weight: number;
  style: 'normal' | 'italic';
}

/**
 * Cross-checks all font files in an upload batch against each other (and optional existing family names)
 * so variants with quirks like "Nimbus Sans L Large Bold" or "New Display X-Thin" fold cleanly into
 * ONE parent family before anything is shown to the user.
 */
export function resolveBatchFamilyName(
  candidate: string,
  allNormalizedNames: string[],
  existingFamilyNames: string[] = [],
): { familyName: string; extraStyleLabel: string } {
  const cleanCandidate = normalizeFamilyName(candidate);
  const candLower = cleanCandidate.toLowerCase();

  // 1. Cross-check against existing families already in Satori (word-boundary prefix match)
  const sortedPool = Array.from(
    new Set(
      [...existingFamilyNames, ...allNormalizedNames]
        .map((n) => normalizeFamilyName(n))
        .filter((n) => n.length >= 4),
    ),
  ).sort((a, b) => a.length - b.length);

  for (const base of sortedPool) {
    const baseLower = base.toLowerCase();
    if (candLower === baseLower) {
      return { familyName: base, extraStyleLabel: '' };
    }
    if (candLower.startsWith(`${baseLower} `)) {
      return {
        familyName: base,
        extraStyleLabel: cleanCandidate.slice(base.length).trim(),
      };
    }
  }

  // 2. If 2+ files in the same batch share at least 2 leading words, fold under their common prefix
  const candWords = cleanCandidate.split(/\s+/);
  if (candWords.length >= 3 && allNormalizedNames.length >= 2) {
    const prefix2 = candWords.slice(0, 2).join(' ');
    const prefix2Lower = prefix2.toLowerCase();
    const peers = allNormalizedNames.filter((n) => n.toLowerCase().startsWith(`${prefix2Lower} `));
    if (peers.length >= 2) {
      return {
        familyName: prefix2,
        extraStyleLabel: candWords.slice(2).join(' '),
      };
    }
  }

  return { familyName: cleanCandidate, extraStyleLabel: '' };
}

export function parseLocalFontMetadata(fileName: string, buffer: ArrayBuffer): ParsedFontMeta {
  const fallback = fallbackFromFilename(fileName);

  try {
    const font = opentype.parse(buffer);
    const names = (font.names ?? {}) as unknown as Record<string, Record<string, string> | undefined>;

    // Prefer Typographic Family (nameID 16 / preferredFamily) AND normalize away legacy weight suffixes
    // (many fonts put "New Display Thin" / "New Display X-Thin" inside nameID 1 instead of nameID 16)
    const preferredFamily = pickLocalized(names.preferredFamily);
    const basicFamily = pickLocalized(names.fontFamily);
    const rawFamily = (preferredFamily || basicFamily || fallback.familyName).trim();
    const familyName = normalizeFamilyName(rawFamily);

    const subfamily = (
      pickLocalized(names.preferredSubfamily) ||
      pickLocalized(names.fontSubfamily) ||
      ''
    ).trim();

    const manufacturer = pickLocalized(names.manufacturer).trim();
    const designer = pickLocalized(names.designer).trim();
    const copyright = pickLocalized(names.copyright).trim();
    const licenseRaw = pickLocalized(names.license).trim();
    const description = pickLocalized(names.description).trim();

    const os2 = font.tables?.os2 as
      | {
          usWeightClass?: number;
          sCapHeight?: number;
          sxHeight?: number;
          fsSelection?: number;
          panose?: number[];
        }
      | undefined;

    const post = font.tables?.post as { isFixedPitch?: number } | undefined;
    const isFixedPitch = !!post?.isFixedPitch;

    const weight = os2?.usWeightClass && os2.usWeightClass >= 100 && os2.usWeightClass <= 900
      ? Math.round(os2.usWeightClass / 100) * 100
      : fallback.weight;

    const isItalicByTable = !!os2?.fsSelection && (os2.fsSelection & 1) !== 0;
    const style: 'normal' | 'italic' =
      isItalicByTable || /italic|oblique/i.test(subfamily) ? 'italic' : fallback.style;

    const upm = font.unitsPerEm || 1000;
    const capHeight = os2?.sCapHeight || Math.round(upm * 0.7);
    const xHeight = os2?.sxHeight || Math.round(upm * 0.5);
    const glyphCount = font.numGlyphs || 0;

    // Detect variable axes from fvar table if present
    const fvar = (font.tables as Record<string, { axes?: { tag?: string }[] } | undefined>)?.fvar;
    const axes: string[] = Array.isArray(fvar?.axes)
      ? fvar.axes
          .map((ax) => (ax.tag ?? '').toUpperCase())
          .filter(Boolean)
      : [];
    if (style === 'italic' && !axes.includes('ITAL')) {
      axes.push('ITAL');
    }

    // Extract release year from copyright string if available
    const yearMatch = copyright.match(/\b(19\d{2}|20\d{2})\b/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

    const foundry = manufacturer || (copyright.match(/\(c\)\s*\d{4}[-,\s]*([A-Za-z0-9+&., ]{2,28})/i)?.[1]?.trim()) || designer || 'Local Import';

    return {
      familyName,
      subfamily: subfamily || `${weight}${style === 'italic' ? ' Italic' : ''}`,
      foundry,
      designer: designer || foundry,
      license: cleanLicenseLabel(licenseRaw, copyright),
      description,
      weight,
      style,
      upm,
      capHeight,
      xHeight,
      glyphCount,
      axes,
      year,
      categoryGuess: guessCategory(familyName, subfamily, isFixedPitch),
    };
  } catch (err) {
    const isWoff2 = /\.woff2$/i.test(fileName);
    if (isWoff2) {
      console.warn(`[Satori] ${fileName} is WOFF2 (compressed); opentype.js parses TTF/OTF/WOFF directly.`);
    } else {
      console.warn(`[Satori] opentype.js failed to parse ${fileName}:`, err);
    }
    // Graceful fallback (e.g., WOFF2 which opentype.js doesn't natively decompress)
    return {
      familyName: fallback.familyName,
      subfamily: `${fallback.weight}${fallback.style === 'italic' ? ' Italic' : ''}`,
      foundry: isWoff2 ? 'WOFF2 (Fetch web info)' : 'Local Import',
      designer: 'Unknown',
      license: isWoff2 ? 'WOFF2 Webfont' : 'Local File',
      description: isWoff2
        ? `${fallback.familyName} loaded as a compressed WOFF2 webfont. Click "Fetch metadata" in the Specimen header to pull foundry, weights, and license details from the web.`
        : '',
      weight: fallback.weight,
      style: fallback.style,
      upm: 1000,
      capHeight: 700,
      xHeight: 500,
      glyphCount: 0,
      axes: fallback.style === 'italic' ? ['ITAL'] : [],
      year: new Date().getFullYear(),
      categoryGuess: guessCategory(fallback.familyName, '', false),
    };
  }
}
