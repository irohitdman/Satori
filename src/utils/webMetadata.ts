import type { FontCategory, FontItem } from '../types';

export interface LookalikeItem {
  name: string;
  fontId: string;
  score: number;
  note: string;
  tier: 'free' | 'commercial';
  foundry: string;
  url?: string;
}

export interface WebFontMetadata {
  name: string;
  foundry: string;
  designer: string;
  category: FontCategory;
  license: string;
  weights: number[];
  axes: string[];
  story: string;
  industries: string[];
  tone: string[];
  lookalikes: LookalikeItem[];
  pairings: { name: string; fontId: string; role: string; desc: string }[];
  sourceUrl: string;
  matchedFrom: 'fontsource' | 'curated' | 'category';
}

function slugifyFamily(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function mapCategory(raw: string): FontCategory {
  const c = (raw || '').toLowerCase();
  if (c === 'serif') return 'Serif';
  if (c === 'monospace') return 'Monospace';
  if (c === 'display' || c === 'handwriting') return 'Display';
  return 'Sans-Serif';
}

function fontsInUseUrl(name: string): string {
  return `https://fontsinuse.com/search?terms=${encodeURIComponent(name)}`;
}

/** Deterministic small hash so different uncurated fonts don't all get the exact same 3 lookalikes. */
function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pickDiverse<T>(pool: T[], count: number, seed: number): T[] {
  if (pool.length <= count) return pool;
  const start = seed % pool.length;
  const out: T[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(pool[(start + i * 2) % pool.length]);
  }
  return out;
}

const SANS_FREE_POOL: LookalikeItem[] = [
  { name: 'Work Sans', fontId: 'work-sans', score: 90, note: 'Grotesque warmth with open counters · OFL', tier: 'free', foundry: 'Wei Huang', url: 'https://fonts.google.com/specimen/Work+Sans' },
  { name: 'Archivo', fontId: 'archivo', score: 89, note: 'Grotesk built for print & tight headlines · OFL', tier: 'free', foundry: 'Omnibus-Type', url: 'https://fonts.google.com/specimen/Archivo' },
  { name: 'Instrument Sans', fontId: 'instrument-sans', score: 91, note: 'Contemporary editorial neo-grotesk · OFL', tier: 'free', foundry: 'Instrument', url: 'https://fonts.google.com/specimen/Instrument+Sans' },
  { name: 'Plus Jakarta Sans', fontId: 'plus-jakarta-sans', score: 88, note: 'Crisp geometric terminals for brand UI · OFL', tier: 'free', foundry: 'Tokotype', url: 'https://fonts.google.com/specimen/Plus+Jakarta+Sans' },
  { name: 'IBM Plex Sans', fontId: 'ibm-plex-sans', score: 90, note: 'Balanced engineered grotesk with sharp italics · OFL', tier: 'free', foundry: 'IBM', url: 'https://fonts.google.com/specimen/IBM+Plex+Sans' },
  { name: 'Switzer', fontId: 'switzer', score: 92, note: 'Classic Swiss neo-grotesk proportions · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/switzer' },
  { name: 'Satoshi', fontId: 'satoshi', score: 89, note: 'Modernist grotesque with geometric bowls · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/satoshi' },
  { name: 'Inter', fontId: 'inter', score: 93, note: 'High x-height neutral screen workhorse · OFL', tier: 'free', foundry: 'Rasmus Andersson', url: 'https://fonts.google.com/specimen/Inter' },
  { name: 'DM Sans', fontId: 'dm-sans', score: 87, note: 'Low-contrast geometric UI sans · OFL', tier: 'free', foundry: 'Colophon', url: 'https://fonts.google.com/specimen/DM+Sans' },
];

const SANS_PAID_POOL: LookalikeItem[] = [
  { name: "Suisse Int'l", fontId: 'suisse-intl', score: 94, note: 'Swiss precision utilitarian grotesk', tier: 'commercial', foundry: 'Swiss Typefaces', url: 'https://www.swisstypefaces.com/fonts/suisse/' },
  { name: 'Söhne', fontId: 'sohne', score: 93, note: 'Analog warmth inspired by Akzidenz-Grotesk', tier: 'commercial', foundry: 'Klim Type Foundry', url: 'https://klim.co.nz/retail-fonts/sohne/' },
  { name: 'PP Neue Montreal', fontId: 'pp-neue-montreal', score: 92, note: 'Tight editorial grotesque with sharp contrast', tier: 'commercial', foundry: 'Pangram Pangram', url: 'https://pangrampangram.com/products/neue-montreal' },
  { name: 'Aktiv Grotesk', fontId: 'aktiv-grotesk', score: 91, note: 'Clean, authoritative Helvetica alternative', tier: 'commercial', foundry: 'Dalton Maag', url: 'https://www.daltonmaag.com/library/aktiv-grotesk' },
  { name: 'Graphik', fontId: 'graphik', score: 90, note: 'Restrained Scandinavian editorial sans', tier: 'commercial', foundry: 'Commercial Type', url: 'https://commercialtype.com/catalog/graphik' },
  { name: 'Favorit', fontId: 'favorit', score: 88, note: 'Quirky geometric Swiss grotesk', tier: 'commercial', foundry: 'Dinamo', url: 'https://abcdinamo.com/typefaces/favorit' },
];

const SERIF_FREE_POOL: LookalikeItem[] = [
  { name: 'Newsreader', fontId: 'newsreader', score: 90, note: 'Optical-size reading serif for screens · OFL', tier: 'free', foundry: 'Production Type', url: 'https://fonts.google.com/specimen/Newsreader' },
  { name: 'EB Garamond', fontId: 'eb-garamond', score: 89, note: 'Faithful Renaissance old-style revival · OFL', tier: 'free', foundry: 'Georg Duffner', url: 'https://fonts.google.com/specimen/EB+Garamond' },
  { name: 'Source Serif 4', fontId: 'source-serif-4', score: 91, note: 'Transitional editorial text workhorse · OFL', tier: 'free', foundry: 'Adobe', url: 'https://fonts.google.com/specimen/Source+Serif+4' },
  { name: 'Instrument Serif', fontId: 'instrument-serif', score: 87, note: 'Tall condensed display serif · OFL', tier: 'free', foundry: 'Instrument', url: 'https://fonts.google.com/specimen/Instrument+Serif' },
  { name: 'Libre Caslon Text', fontId: 'libre-caslon-text', score: 88, note: 'Classic 18th-century book readability · OFL', tier: 'free', foundry: 'Impallari Type', url: 'https://fonts.google.com/specimen/Libre+Caslon+Text' },
  { name: 'Cormorant Garamond', fontId: 'cormorant-garamond', score: 85, note: 'Refined high-contrast display cuts · OFL', tier: 'free', foundry: 'Christian Thalmann', url: 'https://fonts.google.com/specimen/Cormorant+Garamond' },
  { name: 'Lora', fontId: 'lora', score: 86, note: 'Brushed curves for long-form essays · OFL', tier: 'free', foundry: 'Cyreal', url: 'https://fonts.google.com/specimen/Lora' },
];

const SERIF_PAID_POOL: LookalikeItem[] = [
  { name: 'Tiempos Text', fontId: 'tiempos-text', score: 94, note: 'Crisp contemporary editorial reading serif', tier: 'commercial', foundry: 'Klim Type Foundry', url: 'https://klim.co.nz/retail-fonts/tiempos-text/' },
  { name: 'PP Editorial New', fontId: 'pp-editorial-new', score: 92, note: 'Iconic 90s-inspired narrow editorial serif', tier: 'commercial', foundry: 'Pangram Pangram', url: 'https://pangrampangram.com/products/editorial-new' },
  { name: 'Freight Text', fontId: 'freight-text', score: 91, note: 'Warm book serif with generous x-height', tier: 'commercial', foundry: 'GarageFonts', url: fontsInUseUrl('Freight Text') },
  { name: 'Canela', fontId: 'canela', score: 89, note: 'Graceful display serif between Didone & sans', tier: 'commercial', foundry: 'Commercial Type', url: 'https://commercialtype.com/catalog/canela' },
  { name: 'Arnhem', fontId: 'arnhem', score: 90, note: 'Compact Dutch newspaper text serif', tier: 'commercial', foundry: 'OurType', url: fontsInUseUrl('Arnhem') },
  { name: 'GT Super', fontId: 'gt-super', score: 88, note: 'Expressive 1970s calligraphic display serif', tier: 'commercial', foundry: 'Grilli Type', url: 'https://www.grillitype.com/typeface/gt-super' },
];

const MONO_FREE_POOL: LookalikeItem[] = [
  { name: 'JetBrains Mono', fontId: 'jetbrains-mono', score: 93, note: 'Tall x-height with coding ligatures · Apache', tier: 'free', foundry: 'JetBrains', url: 'https://fonts.google.com/specimen/JetBrains+Mono' },
  { name: 'IBM Plex Mono', fontId: 'ibm-plex-mono', score: 91, note: 'Structured industrial mono with crisp italics · OFL', tier: 'free', foundry: 'IBM', url: 'https://fonts.google.com/specimen/IBM+Plex+Mono' },
  { name: 'Geist Mono', fontId: 'geist-mono', score: 90, note: 'Minimal Swiss-inspired tabular mono · OFL', tier: 'free', foundry: 'Vercel', url: 'https://vercel.com/font' },
  { name: 'Space Mono', fontId: 'space-mono', score: 86, note: 'Geometric editorial monospace · OFL', tier: 'free', foundry: 'Colophon', url: 'https://fonts.google.com/specimen/Space+Mono' },
  { name: 'Martian Mono', fontId: 'martian-mono', score: 85, note: 'Wide brutalist technical grid mono · OFL', tier: 'free', foundry: 'Evil Martians', url: 'https://fonts.google.com/specimen/Martian+Mono' },
];

const MONO_PAID_POOL: LookalikeItem[] = [
  { name: 'Berkeley Mono', fontId: 'berkeley-mono', score: 94, note: 'Love-letter to 1980s computing typography', tier: 'commercial', foundry: 'U.S. Graphics Co.', url: 'https://usgraphics.com/products/berkeley-mono' },
  { name: 'Operator Mono', fontId: 'operator-mono', score: 91, note: 'Script-influenced italic coding typeface', tier: 'commercial', foundry: 'Hoefler&Co.', url: fontsInUseUrl('Operator Mono') },
  { name: 'GT America Mono', fontId: 'gt-america-mono', score: 90, note: 'Bridge between American Gothic & Swiss mono', tier: 'commercial', foundry: 'Grilli Type', url: 'https://www.grillitype.com/typeface/gt-america' },
  { name: 'Input Mono', fontId: 'input-mono', score: 89, note: 'Flexible width code & data system', tier: 'commercial', foundry: 'DJR', url: 'https://input.djr.com/' },
];

const DISPLAY_FREE_POOL: LookalikeItem[] = [
  { name: 'Bricolage Grotesque', fontId: 'bricolage-grotesque', score: 90, note: 'Expressive 3-axis optical display · OFL', tier: 'free', foundry: 'Mathieu Triay', url: 'https://fonts.google.com/specimen/Bricolage+Grotesque' },
  { name: 'Syne', fontId: 'syne', score: 87, note: 'Wide avant-garde cultural voice · OFL', tier: 'free', foundry: 'Bonjour Monde', url: 'https://fonts.google.com/specimen/Syne' },
  { name: 'Space Grotesk', fontId: 'space-grotesk', score: 86, note: 'Architectural geometric headlines · OFL', tier: 'free', foundry: 'Florian Karsten', url: 'https://fonts.google.com/specimen/Space+Grotesk' },
  { name: 'Clash Display', fontId: 'clash-display', score: 89, note: 'Sharp neo-grotesque poster presence · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/clash-display' },
  { name: 'Archivo Black', fontId: 'archivo-black', score: 84, note: 'Heavy punchy poster grotesk · OFL', tier: 'free', foundry: 'Omnibus-Type', url: 'https://fonts.google.com/specimen/Archivo+Black' },
];

const DISPLAY_PAID_POOL: LookalikeItem[] = [
  { name: 'Founders Grotesk', fontId: 'founders-grotesk', score: 93, note: 'Modernist reinterpretation of early grotesks', tier: 'commercial', foundry: 'Klim Type Foundry', url: 'https://klim.co.nz/retail-fonts/founders-grotesk/' },
  { name: 'Druk', fontId: 'druk', score: 91, note: 'Ultra-condensed monumental magazine display', tier: 'commercial', foundry: 'Commercial Type', url: 'https://commercialtype.com/catalog/druk' },
  { name: 'PP Right Grotesk', fontId: 'pp-right-grotesk', score: 90, note: 'Tight high-impact editorial display system', tier: 'commercial', foundry: 'Pangram Pangram', url: 'https://pangrampangram.com/products/right-grotesk' },
  { name: 'GT Walsheim', fontId: 'gt-walsheim', score: 88, note: 'Friendly precision Swiss geometric display', tier: 'commercial', foundry: 'Grilli Type', url: 'https://www.grillitype.com/typeface/gt-walsheim' },
];

function getCategoryLookalikes(category: FontCategory, familyName = '') {
  const seed = hashName(familyName || category);
  switch (category) {
    case 'Serif':
      return {
        lookalikes: [
          ...pickDiverse(SERIF_FREE_POOL, 3, seed),
          ...pickDiverse(SERIF_PAID_POOL, 2, seed + 1),
        ],
        pairings: [
          { name: 'Editorial Monograph', fontId: 'inter', role: 'Body UI', desc: 'Clean neutral sans keeps metadata quiet beside serif headlines.' },
          { name: 'Journal Telemetry', fontId: 'jetbrains-mono', role: 'Meta & Dates', desc: 'Crisp tabular captions and issue numbers.' },
        ],
        industries: ['Editorial Press', 'Publishing', 'Hospitality', 'Cultural Studios'],
        tone: ['EDITORIAL', 'REFINED', 'LITERARY'],
      };
    case 'Monospace':
      return {
        lookalikes: [
          ...pickDiverse(MONO_FREE_POOL, 3, seed),
          ...pickDiverse(MONO_PAID_POOL, 2, seed + 1),
        ],
        pairings: [
          { name: 'Technical Spec Sheet', fontId: 'space-grotesk', role: 'Display', desc: 'Strong geometric headlines with tabular body metrics.' },
          { name: 'Docs Interface', fontId: 'inter', role: 'Prose', desc: 'Effortless body readability for long documentation.' },
        ],
        industries: ['Developer Tools', 'Hardware Specs', 'Fintech', 'Design Systems'],
        tone: ['TABULAR', 'TECHNICAL', 'CRISP'],
      };
    case 'Display':
      return {
        lookalikes: [
          ...pickDiverse(DISPLAY_FREE_POOL, 3, seed),
          ...pickDiverse(DISPLAY_PAID_POOL, 2, seed + 1),
        ],
        pairings: [
          { name: 'Campaign Masthead', fontId: 'inter', role: 'UI Body', desc: 'Neutral supporting text lets the display voice command focus.' },
          { name: 'Print Poster', fontId: 'geist-mono', role: 'Index Tags', desc: 'Compact tabular labels for event dates & details.' },
        ],
        industries: ['Brand Identity', 'Creative Studios', 'Music & Art', 'Launches'],
        tone: ['EXPRESSIVE', 'BOLD', 'DISTINCTIVE'],
      };
    default:
      return {
        lookalikes: [
          ...pickDiverse(SANS_FREE_POOL, 3, seed),
          ...pickDiverse(SANS_PAID_POOL, 2, seed + 1),
        ],
        pairings: [
          { name: 'Product Editorial', fontId: 'newsreader', role: 'Serif Contrast', desc: 'Warm literary serif pairs cleanly with geometric sans UI.' },
          { name: 'System Specs', fontId: 'jetbrains-mono', role: 'Data & Code', desc: 'Clean tabular rhythm for technical figures.' },
        ],
        industries: ['Product UI', 'SaaS Platforms', 'Design Systems', 'Modern Web'],
        tone: ['CLEAN', 'VERSATILE', 'NEUTRAL'],
      };
  }
}

interface CuratedProfile {
  match: RegExp;
  foundry: string;
  designer: string;
  category: FontCategory;
  license: string;
  story: string;
  lookalikes: LookalikeItem[];
}

const CURATED_PROFILES: CuratedProfile[] = [
  {
    match: /nimbus|helvetica|neue\s*haas|arial|univers/i,
    foundry: 'URW Type Foundry',
    designer: 'Max Miedinger / URW++',
    category: 'Sans-Serif',
    license: 'URW++ / GPL',
    story: 'Classic Swiss neo-grotesque lineage rooted in Helvetica. Known for tight apertures, uniform stroke weight, and timeless editorial neutrality across print and UI.',
    lookalikes: [
      { name: 'Switzer', fontId: 'switzer', score: 94, note: 'Authentic neo-grotesk proportions · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/switzer' },
      { name: 'Archivo', fontId: 'archivo', score: 89, note: 'Compact grotesque rhythm · OFL', tier: 'free', foundry: 'Omnibus-Type', url: 'https://fonts.google.com/specimen/Archivo' },
      { name: 'Inter', fontId: 'inter', score: 91, note: 'Screen-optimized Swiss fallback · OFL', tier: 'free', foundry: 'Rasmus Andersson', url: 'https://fonts.google.com/specimen/Inter' },
      { name: 'Neue Haas Grotesk', fontId: 'neue-haas-grotesk', score: 97, note: 'Official digital revival of Helvetica', tier: 'commercial', foundry: 'Commercial Type', url: 'https://commercialtype.com/catalog/neue_haas_grotesk' },
      { name: "Suisse Int'l", fontId: 'suisse-intl', score: 93, note: 'Razor-sharp contemporary Swiss cut', tier: 'commercial', foundry: 'Swiss Typefaces', url: 'https://www.swisstypefaces.com/fonts/suisse/' },
    ],
  },
  {
    match: /sohne|söhne|akzidenz|suisse|graphik|aktiv|sf\s*pro|neue\s*montreal/i,
    foundry: 'Commercial Neo-Grotesk',
    designer: 'Matched Equivalent',
    category: 'Sans-Serif',
    license: 'Commercial',
    story: 'Refined contemporary neo-grotesk favored by modern software, editorial, and fintech systems. Paired with both open-source matches and peer commercial releases.',
    lookalikes: [
      { name: 'Instrument Sans', fontId: 'instrument-sans', score: 92, note: 'Crisp editorial neo-grotesk · OFL', tier: 'free', foundry: 'Instrument', url: 'https://fonts.google.com/specimen/Instrument+Sans' },
      { name: 'Switzer', fontId: 'switzer', score: 91, note: 'Tight Swiss text-to-display family · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/switzer' },
      { name: 'IBM Plex Sans', fontId: 'ibm-plex-sans', score: 88, note: 'Balanced engineered warmth · OFL', tier: 'free', foundry: 'IBM', url: 'https://fonts.google.com/specimen/IBM+Plex+Sans' },
      { name: 'Söhne', fontId: 'sohne', score: 95, note: 'Warm Akzidenz-inspired memory', tier: 'commercial', foundry: 'Klim Type Foundry', url: 'https://klim.co.nz/retail-fonts/sohne/' },
      { name: 'PP Neue Montreal', fontId: 'pp-neue-montreal', score: 93, note: 'Tight contemporary editorial grotesk', tier: 'commercial', foundry: 'Pangram Pangram', url: 'https://pangrampangram.com/products/neue-montreal' },
    ],
  },
  {
    match: /futura|avenir|circular|gotham|proxima|poppins|outfit/i,
    foundry: 'Geometric Sans Lineage',
    designer: 'Matched Equivalent',
    category: 'Sans-Serif',
    license: 'Commercial',
    story: 'Circular geometric proportions built for bold headlines, packaging, and friendly consumer interfaces.',
    lookalikes: [
      { name: 'Plus Jakarta Sans', fontId: 'plus-jakarta-sans', score: 93, note: 'Open geometric counters · OFL', tier: 'free', foundry: 'Tokotype', url: 'https://fonts.google.com/specimen/Plus+Jakarta+Sans' },
      { name: 'Satoshi', fontId: 'satoshi', score: 91, note: 'Modernist geometric sans · ITF Free', tier: 'free', foundry: 'Indian Type Foundry', url: 'https://www.fontshare.com/fonts/satoshi' },
      { name: 'Work Sans', fontId: 'work-sans', score: 86, note: 'Accessible grotesk-geometric mix · OFL', tier: 'free', foundry: 'Wei Huang', url: 'https://fonts.google.com/specimen/Work+Sans' },
      { name: 'Circular', fontId: 'circular', score: 95, note: 'Warm Swiss geometric classic', tier: 'commercial', foundry: 'Lineto', url: 'https://lineto.com/typefaces/circular' },
      { name: 'GT Walsheim', fontId: 'gt-walsheim', score: 91, note: 'Friendly precision geometric family', tier: 'commercial', foundry: 'Grilli Type', url: 'https://www.grillitype.com/typeface/gt-walsheim' },
    ],
  },
  {
    match: /garamond|caslon|minion|sabon|baskerville|times/i,
    foundry: 'Old-Style & Transitional Serif',
    designer: 'Matched Equivalent',
    category: 'Serif',
    license: 'Commercial / System',
    story: 'Bookish old-style and transitional serif crafted for essays, literary publishing, luxury print, and long-form reading comfort.',
    lookalikes: [
      { name: 'EB Garamond', fontId: 'eb-garamond', score: 94, note: 'Faithful Renaissance revival · OFL', tier: 'free', foundry: 'Georg Duffner', url: 'https://fonts.google.com/specimen/EB+Garamond' },
      { name: 'Libre Caslon Text', fontId: 'libre-caslon-text', score: 90, note: 'Classic editorial book rhythm · OFL', tier: 'free', foundry: 'Impallari Type', url: 'https://fonts.google.com/specimen/Libre+Caslon+Text' },
      { name: 'Source Serif 4', fontId: 'source-serif-4', score: 89, note: 'Optical-size text workhorse · OFL', tier: 'free', foundry: 'Adobe', url: 'https://fonts.google.com/specimen/Source+Serif+4' },
      { name: 'Tiempos Text', fontId: 'tiempos-text', score: 93, note: 'Crisp modern editorial workhorse', tier: 'commercial', foundry: 'Klim Type Foundry', url: 'https://klim.co.nz/retail-fonts/tiempos-text/' },
      { name: 'Freight Text', fontId: 'freight-text', score: 91, note: 'Warm generous book serif', tier: 'commercial', foundry: 'GarageFonts', url: fontsInUseUrl('Freight Text') },
    ],
  },
  {
    match: /editorial\s*new|canela|didot|bodoni|playfair|instrument\s*serif/i,
    foundry: 'Editorial Display Serif',
    designer: 'Matched Equivalent',
    category: 'Serif',
    license: 'Commercial / Open',
    story: 'High-contrast narrow and display serif shaped for fashion mastheads, cultural monographs, and expressive headlines.',
    lookalikes: [
      { name: 'Instrument Serif', fontId: 'instrument-serif', score: 92, note: 'Tall editorial headline cut · OFL', tier: 'free', foundry: 'Instrument', url: 'https://fonts.google.com/specimen/Instrument+Serif' },
      { name: 'Cormorant Garamond', fontId: 'cormorant-garamond', score: 88, note: 'Refined high-contrast display · OFL', tier: 'free', foundry: 'Christian Thalmann', url: 'https://fonts.google.com/specimen/Cormorant+Garamond' },
      { name: 'Newsreader', fontId: 'newsreader', score: 86, note: 'Optical-size editorial companion · OFL', tier: 'free', foundry: 'Production Type', url: 'https://fonts.google.com/specimen/Newsreader' },
      { name: 'PP Editorial New', fontId: 'pp-editorial-new', score: 96, note: 'Iconic narrow 90s editorial revival', tier: 'commercial', foundry: 'Pangram Pangram', url: 'https://pangrampangram.com/products/editorial-new' },
      { name: 'Canela', fontId: 'canela', score: 92, note: 'Sculptural display serif & sans hybrid', tier: 'commercial', foundry: 'Commercial Type', url: 'https://commercialtype.com/catalog/canela' },
    ],
  },
  {
    match: /consolas|sf\s*mono|source\s*code|monaco|menlo|courier|dank|operator|jetbrains|geist\s*mono/i,
    foundry: 'Technical Monospace Lineage',
    designer: 'Matched Equivalent',
    category: 'Monospace',
    license: 'Open / Commercial',
    story: 'Fixed-width typeface crafted for code editors, tabular telemetry, and technical documentation.',
    lookalikes: [
      { name: 'JetBrains Mono', fontId: 'jetbrains-mono', score: 94, note: 'Enhanced x-height + ligatures · Apache', tier: 'free', foundry: 'JetBrains', url: 'https://fonts.google.com/specimen/JetBrains+Mono' },
      { name: 'IBM Plex Mono', fontId: 'ibm-plex-mono', score: 91, note: 'Engineered mono with crisp italics · OFL', tier: 'free', foundry: 'IBM', url: 'https://fonts.google.com/specimen/IBM+Plex+Mono' },
      { name: 'Geist Mono', fontId: 'geist-mono', score: 90, note: 'Clean Swiss-inspired tabular mono · OFL', tier: 'free', foundry: 'Vercel', url: 'https://vercel.com/font' },
      { name: 'Berkeley Mono', fontId: 'berkeley-mono', score: 95, note: 'Retro-industrial precision monospace', tier: 'commercial', foundry: 'U.S. Graphics Co.', url: 'https://usgraphics.com/products/berkeley-mono' },
      { name: 'Operator Mono', fontId: 'operator-mono', score: 90, note: 'Warm script-italic code classic', tier: 'commercial', foundry: 'Hoefler&Co.', url: fontsInUseUrl('Operator Mono') },
    ],
  },
];

/**
 * Fetches live typeface metadata from Fontsource, falling back cleanly to curated lineage profiles
 * and diverse category-matched FREE + COMMERCIAL alternatives.
 */
export async function fetchWebFontMetadata(font: FontItem): Promise<WebFontMetadata> {
  const familyName = font.name;
  const slug = slugifyFamily(familyName);
  let item: Record<string, unknown> | null = null;

  // 1. Try Fontsource direct & exact normalized search
  try {
    const direct = await fetch(`https://api.fontsource.org/v1/fonts/${encodeURIComponent(slug)}`);
    if (direct.ok) {
      item = (await direct.json()) as Record<string, unknown>;
    }
  } catch {
    // Ignore network error, try curated/category fallback
  }

  if (!item) {
    try {
      const listRes = await fetch('https://api.fontsource.org/v1/fonts');
      if (listRes.ok) {
        const list = (await listRes.json()) as Array<Record<string, unknown>>;
        const q = familyName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const match = list.find((f) => {
          const candidate = String(f.family || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          return candidate.length > 0 && candidate === q;
        });
        if (match && match.id) {
          const detailRes = await fetch(`https://api.fontsource.org/v1/fonts/${encodeURIComponent(String(match.id))}`);
          item = detailRes.ok ? ((await detailRes.json()) as Record<string, unknown>) : match;
        }
      }
    } catch {
      // Ignore network error
    }
  }

  if (item) {
    const displayName = String(item.family || familyName);
    const category = mapCategory(String(item.category || font.category));
    const defaults = getCategoryLookalikes(category, displayName);
    const rawWeights = Array.isArray(item.weights)
      ? item.weights.map(Number).filter((n) => !Number.isNaN(n))
      : font.weights;
    const rawStyles = Array.isArray(item.styles) ? item.styles.map(String) : [];
    const isVariable = Boolean(item.variable);
    const licenseObj = item.license as { type?: string } | string | undefined;
    const licenseType =
      typeof licenseObj === 'string'
        ? licenseObj
        : licenseObj?.type || String(item.license || 'Open Source');
    const sourceType = String(item.type || 'google');
    const foundry =
      sourceType === 'google'
        ? 'Google Fonts'
        : sourceType === 'other'
          ? 'Open Foundry'
          : sourceType.charAt(0).toUpperCase() + sourceType.slice(1);
    const subsets = Array.isArray(item.subsets) ? item.subsets.map(String).join(', ') : 'latin';
    const axes: string[] = [];
    if (isVariable) axes.push('WGHT');
    if (rawStyles.includes('italic')) axes.push('ITAL');

    return {
      name: displayName,
      foundry,
      designer: foundry,
      category,
      license: licenseType.toUpperCase() === 'OFL-1.1' ? 'SIL OFL 1.1' : licenseType,
      weights: rawWeights.sort((a, b) => a - b),
      axes,
      story: `${displayName} fetched live from Fontsource (${foundry}). Category: ${category}. Supports ${rawWeights.length} weights (${rawWeights.join(', ')})${rawStyles.includes('italic') ? ' with italic styles' : ''}. Subsets: ${subsets}.`,
      industries: defaults.industries,
      tone: defaults.tone,
      lookalikes: defaults.lookalikes.filter((l) => l.name.toLowerCase() !== displayName.toLowerCase()),
      pairings: defaults.pairings,
      sourceUrl: `https://fontsource.org/fonts/${slugifyFamily(displayName)}`,
      matchedFrom: 'fontsource',
    };
  }

  // 2. Try curated lineage profiles for commercial / classic / system fonts
  const curated = CURATED_PROFILES.find((p) => p.match.test(familyName));
  if (curated) {
    const defaults = getCategoryLookalikes(curated.category, familyName);
    return {
      name: familyName,
      foundry: font.foundry !== 'Local Import' ? font.foundry : curated.foundry,
      designer: font.designer !== 'Unknown' ? font.designer : curated.designer,
      category: curated.category,
      license: font.license !== 'Local File' ? font.license : curated.license,
      weights: font.weights,
      axes: font.axes,
      story: curated.story,
      industries: defaults.industries,
      tone: defaults.tone,
      lookalikes: curated.lookalikes.filter((l) => l.name.toLowerCase() !== familyName.toLowerCase()),
      pairings: defaults.pairings,
      sourceUrl: fontsInUseUrl(familyName),
      matchedFrom: 'curated',
    };
  }

  // 3. Guaranteed diverse FREE + COMMERCIAL category fallback
  const defaults = getCategoryLookalikes(font.category, familyName);
  return {
    name: familyName,
    foundry: font.foundry,
    designer: font.designer,
    category: font.category,
    license: font.license,
    weights: font.weights,
    axes: font.axes,
    story:
      font.story ||
      `${familyName} was not listed on Fontsource. Showing similar free and commercial ${font.category.toLowerCase()} alternatives matched by classification.`,
    industries: defaults.industries,
    tone: defaults.tone,
    lookalikes: defaults.lookalikes.filter((l) => l.name.toLowerCase() !== familyName.toLowerCase()),
    pairings: defaults.pairings,
    sourceUrl: fontsInUseUrl(familyName),
    matchedFrom: 'category',
  };
}
