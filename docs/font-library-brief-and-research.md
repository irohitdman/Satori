# Satori (Font Library) — Product Brief, Competitive Research & Architecture Notes

**Date:** 2026-12-15  
**Working App Name:** **Satori** *(Setaway)*  
**Status:** Visual Language Selected & 6-Screen System Designed in Paper (`PaA`) → Ready for Implementation Plan  
**Workspace:** `./satori`

---

## 1. Product Vision & Why

When you spot a typeface you like while browsing the web, existing workflows force you across 4–5 disconnected tools: a browser font inspector, a download site, a Mac font activator, an interactive specimen tester, and typography blogs for history/pairings/live site examples.

**Goal:** Build an independent, Mac-first **Font Library, Specimen Lab & Typographic Research Platform** that unifies:
1. **Effortless Web Capture** from **Aura Browser** and a **Chrome Extension** (page-font-list popover).
2. **Smart Font Resolution** that fetches clean free/open-source font files first, falls back to page-served font files for personal preview when needed, or saves a Reference card with downloadable lookalike alternatives.
3. **Fonting-Style Mac Font Management** (managed library + watched local Mac folders + 1-click Activate/Deactivate for Figma, Paper, Adobe, etc. + export).
4. **Fontshare / Fontfabric-Grade Specimen Testing** (live custom text, size/weight/line-height/letter-spacing manipulators, variable axes, OpenType toggles, waterfall, glyph inspector, light/dark preview).
5. **Deep Typographic Dossier** (history, designer/foundry, classification, similar lookalikes, recommended pairings, best-fit industries, and **Sighting Cards** of real live websites using the font).

### Non-Goals & Anti-Goals (v1)
- **Not** coupled to Aura Browser's brand or visual identity — this is its own standalone product; Aura and Chrome are simply capture channels into it.
- **Not** a multi-user cloud SaaS or team workspace in v1 (local-first on your Mac; portable architecture for web/Windows later).
- **Not** an inline browser eyedropper in v1 — browser capture uses a clean **page-font-list popover** without interrupting page browsing.

---

## 2. Competitive Analysis & Feature Matrix

| Platform | Category | Web Capture / Extension | Free Font Download | Local Mac Activation | Interactive Specimen Lab | Compare / Pairings | History, Industries & Live Sites |
|---|---|---|---|---|---|---|---|
| **[Fonting](https://www.fonting.co/)** | Mac Manager | ✗ | ✗ | ✓ (On-demand + folders) | Basic cards | ✗ | ✗ |
| **[Typeface App](https://typefaceapp.com/)** | Mac Manager | ✗ | Google Fonts sync | ✓ (Temp / permanent) | Good (sliders, quick-find) | ✓ **Overlay compare** | ✗ |
| **[FontBase](https://fontba.se/)** | Cross-platform Manager | ✗ | Google Fonts cloud | ✓ (Watched folders) | Basic multi-line | ✗ | ✗ |
| **[RightFont](https://rightfontapp.com/)** | Pro Mac Manager | ✗ | Google Fonts | ✓ (Auto-activate Adobe/Figma) | Compact | ✗ | ✗ |
| **[Fonts Ninja](https://fonts.ninja/)** | Browser → Mac Bridge | ✓ Chrome/Safari/Firefox | Paid trials + Google | ✓ (Trial activation) | Basic custom string | Lookalikes only | Foundry & price only |
| **[Fontshare](https://www.fontshare.com/)** | Specimen & Free Foundry | ✗ | ✓ (100% free catalog) | ✗ | ✓ **Best-in-class** (axes, glyphs, OpenType) | Curated pairings | Short bio only |
| **[Fontfabric](https://www.fontfabric.com/)** | Commercial Foundry Lab | ✗ | Trial subsets | ✗ | ✓ **Technical** (weight matrix, scripts, OT) | ✗ | Foundry story |
| **[Open Foundry](https://open-foundry.com/)** | Open-Source Specimen Lab | ✗ | ✓ (Open-source) | ✗ | ✓ Split-screen layout test | ✗ | ✗ |
| **[Typewolf](https://www.typewolf.com/)** | Editorial Intel | ✗ | Links to free alts | ✗ | Static images | ✓ **Curated pairings + free alts** | ✓ **Sites of the Day + breakdowns** |
| **[Fonts In Use](https://fontsinuse.com/)** | Real-World Archive | ✗ | ✗ | ✗ | Real artifacts only | Shows real combos | ✓ **Industry, era, format index** |
| **[Fontpair](https://www.fontpair.co/)** | Pairing Tool | Chrome ext (limited) | Google/Fontshare | ✗ | Heading + Body preview | ✓ **Combo library** | ✗ |
| **Our Product** | **All-in-One Font OS** | **✓ Aura + Chrome page-list** | **✓ Auto-fetch free + personal fallback** | **✓ Watched folders + Figma/Paper/Adobe** | **✓ Fontshare/Fontfabric-grade** | **✓ Overlay compare + Pairing Lab** | **✓ Hybrid Dossier + Sighting Cards** |

### What to Borrow from Each
- **Fontshare & Open Foundry:** Interactive specimen hero, custom text testing, size/weight/leading/tracking sliders, variable-axis manipulators, OpenType feature toggles (`liga`, `ss01`, `tnum`, `smcp`), waterfall, glyph inspector, pairing cards.
- **Fontfabric:** Structured weight/style matrix, script support viewer, crisp technical telemetry panel.
- **Typeface App:** **Glyph Overlay Comparison** (stack two fonts at matched cap-height/x-height to inspect proportion differences) + nested collections/tags.
- **Fonting & FontBase & RightFont:** **Favorites**, fast search, **global custom preview text bar**, **specimen background/foreground color tester**, classification filters (`Sans-Serif`, `Serif`, `Mono`, `Display`, etc.), **custom project Collections** (e.g., *"Coffee Brand"*), **watched local folders**, and **1-click macOS activation**.
- **Typewolf & Fonts In Use & Fontpair:** **Sighting Cards** (concise visual cards instead of long-form articles—website preview, industry tag, exact CSS specs like `64px · 600 · -0.03em`), **Closest Free Lookalikes**, and **Fontpair-style Combo Cards** elevated with a cleaner visual design.
- **Fonts Ninja:** Clean browser **page-font-list popover** with 1-click "Save to Mac App".

---

## 3. Curated Platforms to Explore

### Mac Font Managers
- [Fonting](https://www.fonting.co/) — Clean Mac + iOS library, custom folders, favorites/notes, clean specimen cards.
- [Typeface App](https://typefaceapp.com/) — Overlay comparison, quick-find, meticulous macOS layout.
- [FontBase](https://fontba.se/) — Electron-based dark UI, watched folders, cloud Google Fonts.
- [RightFont](https://rightfontapp.com/) — Compact inspector density and rapid activation toggles.
- [Fontstand](https://fontstand.com/) — Trial/activation states and multi-foundry metadata presentation.

### Interactive Specimens & Visual Language
- [Fontshare](https://www.fontshare.com/) — Editorial light specimen pages, sliders, pairing cards, generous whitespace.
- [Fontfabric](https://www.fontfabric.com/) — Bold technical specimen testers, weight grids, OpenType feature toggles.
- [Open Foundry](https://open-foundry.com/) — Minimalist split-screen paragraph rhythm testing.
- [Freefaces](https://www.freefaces.gallery/) — Curated visual gallery cards for display/editorial typefaces.

### Dossier, Pairings & Live Website Examples
- [Typewolf](https://www.typewolf.com/) — Closest free alternatives, curated pairings, Sites of the Day.
- [Fonts In Use](https://fontsinuse.com/) — Industry/era/format taxonomy and real-world artifact cards.
- [Fontpair](https://www.fontpair.co/) — Heading + body pairing preview cards and filters.
- [Fonts Ninja](https://fonts.ninja/) — Browser extension page-summary popover + desktop companion workflow.

---

## 4. Resolved Design & Architecture Decisions

### 4.1 Platform & Tech Stack
- **Chosen Approach:** **Electron + React + TypeScript + Vite** desktop app on macOS.
  - **Why:** Gives unrestricted CSS control for Fontshare/Fontfabric-grade interactive typography (variable axes, OpenType `font-feature-settings`, exact web rendering), shares web technology easily if expanded later to a website or Windows app, and runs cleanly on macOS with Node/native hooks for CoreText font activation.
  - **Alternatives considered:**
    - *Native SwiftUI:* Ultra-native Mac feel, but restricts CSS-level web specimen parity and cross-platform reuse.
    - *Local web app only:* Lacks macOS system font activation, watched local filesystem folders, and native app presence.

### 4.2 Browser Capture & Integration (Aura Browser + Chrome Extension)
- **Capture UX:** Page-list-only popover (no inline eyedropper). Clicking the font icon in Aura Browser or Chrome displays all typefaces detected on the active page with role/weight/source preview and a 1-click **Save to Font Library** button.
- **Decoupled Bridge:** The Mac Font Library exposes a local localhost HTTP/WebSocket bridge (`127.0.0.1`) plus a shared local store/protocol (`fontlibrary://`), allowing both Aura Browser and a standalone Chrome Extension to push captured fonts and site metadata independently.
- **Existing Aura Browser Findings (`./aura-browser`):**
  - `src/main/extract.js` already implements `READ_LOOK` (scanning DOM `faces` with `family`, `stack`, `role`, `weight`, `size`, and basic Google Fonts vs Web font vs System classification) and `PICK_TYPE`.
  - `src/main/library.js` stores saves (`kind: 'type'`) in `library.json` via `src/main/store.js` (`app.getPath('userData')`).
  - **Integration plan:** Keep Aura's existing Library intact; extend Aura's font action later to send detected page fonts (including stylesheet/@font-face URLs and page CSS specs) to the Mac Font Library bridge.

### 4.3 Font Resolution & Download Waterfall
1. **Free / Open-Source Platforms (Priority 1):** Resolve family name against free catalogs (Google Fonts, Fontshare, Fontsource/GitHub, Open Foundry) and download clean `.ttf` / `.otf` / `.woff2` files into the managed library.
2. **Page-Served Font Fallback (Priority 2):** If not on a free catalog, capture/download the `@font-face` font files served for the page (or open mirror) for local personal preview and testing, clearly tagging source and license status.
3. **Reference + Lookalike Fallback (Priority 3):** If no font file can be obtained, save a Reference card preserving the site sighting, metadata, and **1-click downloadable similar/lookalike fonts**.

### 4.4 Mac Storage & System Font Activation
- **Managed Library + Watched Folders:** Store captured/downloaded fonts in a managed library directory, and allow linking external local Mac folders (e.g., studio font folders) without duplicating or moving original files.
- **1-Click macOS Activation:** Toggle any family between *Library Only* (zero OS clutter) and *Activated on Mac* (registered via macOS CoreText / managed `~/Library/Fonts` link so Figma, Paper, Adobe, and Keynote see it immediately, with 1-click deactivation).
- **Export:** Support exporting font packages (ZIP) and CSS `@font-face` / token snippets when needed.

### 4.5 Hybrid Typographic Intelligence Engine
For every typeface in the library, populate the dossier using three layers cached locally:
1. **File Metadata Parsing:** Read OpenType `name`, `OS/2`, `fvar`, and `GSUB` tables (`fontkit` / `opentype.js`) for designer, foundry, version, copyright, weights, variable axes, OpenType features, and glyph coverage.
2. **Bundled Curated Dataset:** Offline baseline for popular web & classic typefaces (history summary, classification, curated pairings, closest free lookalikes, and best-fit industries).
3. **Optional Live Web / AI Enrichment (Cached):** On-demand lookup to fill in rich history, industry guidance, pairings, and live website examples for less common fonts, cached locally alongside user notes.

### 4.6 Live Website Examples ("Sighting Cards")
- Combine curated web examples with **Your Sightings** (every webpage you captured the font from in Aura or Chrome).
- Each **Sighting Card** displays: website preview thumbnail, domain + industry tag, exact typographic usage specs (e.g., role, font size, weight, tracking), and a 1-click button to open the live website.

---

## 5. Core v1 Screens (6-Screen System Designed in Paper `PaA`)

**Selected Visual Language:** Direction 3 — **Dispatch Darkroom & Chamfered Ticket Matrix** (`#222222` matte charcoal ground, `#1A1A19` dark well, `#F1E7DC` warm bone ticket plates, `#E4D9CB` stub footers, `#F7622D` vermilion hero & active states, `#BCAE92` warm sand CTAs, `#4ADE80` Mac-active indicators, paired with `Space Grotesk`, `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono`).

1. **Screen 1 — Library Manager (Compact 9-Font 3×3 Matrix):** Numbered dark left rail (`01 All Fonts`–`07 Sightings`, watched folder status `~/Fonts/Studio`), global custom preview strip + category filters, and a dense 3×3 ticket matrix displaying 9 fonts cleanly in one `1440×900` viewport.
2. **Screen 2 — Deep Specimen Playground (`Space Grotesk`):** Vermilion live specimen canvas with size/tracking/OpenType toggles, warm bone weight spectrum (`300`–`700`), and dark glyph/metrics telemetry inspector (`642 Glyphs`, `UPM 1000`, `CAP 700`, `X-H 514`).
3. **Screen 3 — Typeface Dossier & Live Sightings (`Fraunces`):** Warm bone origin story, foundry provenance & best-fit industries plate, dark similar lookalikes matrix (`Newsreader`, `Playfair Display`, `Instrument Serif`), and 3 Sighting Cards from real-world style references.
4. **Screen 4 — Compare & Pairing Lab:** Dual-layer glyph overlay proportion comparator (`Space Grotesk` vs `DM Sans` with matched Cap/X-height/Width metrics), vermilion live Heading + Body pairing sandbox, and 3 curated combo plates.
5. **Screen 5 — Aura & Chrome Capture Bridge + Mac Inbox:** Live local bridge (`127.0.0.1:48210 LIVE`), page-list-only Aura/Chrome extension popover with DOM sighting snapshot, and Mac Capture Inbox waterfall resolver (Google Fonts OFL, Fontshare Free, and commercial fallback with personal WOFF2 preview or 1-click free lookalike).
6. **Screen 6 — Collections & Mac Font Activation Manager (`Coffee Brand`):** Vermilion collection tester with multi-swatch palette strips (`Espresso Dark`, `Oat Cream`, `Kraft Bag`, `Roast Slate`), active collection font roster (`Paper & Adobe` activation toggles), and watched Mac folders + CoreText Font Book check (`0 duplicates`).

---

## 6. Visual Direction & Next Steps

1. **Explore Reference Platforms:** Reviewed Section 3 references for specimen feel, density, and editorial hierarchy. ✅ **Done**
2. **Prototype Initial Directions (`Pa7`), 3 Impeccable Iterations (`Pa8`), & 4 Taste Directions (`Pa9`):** ✅ **Done**
3. **Lock Direction 3 & Design 6-Screen Satori System in Paper (`PaA` — "Satori — Design System (6 Screens)"):** ✅ **Done**
4. **Next:** Address user critique (`PaA`) → **Done** in **Clean Hairline System (`PaB` — "Satori — Clean Hairline System (6 Screens)")**, evolving `Pa7`'s Editorial Light (`a9YW`) + Technical Dark (`aA8T`/`aA8U`) layouts:
   - **Screen 1 — Library Manager (Zero-Gap Fontshare Flush 9-Font Matrix):** Flush `3×3` matrix (`0px` card gap, `1px solid #1E222B` hairline dividers) displaying 9 typefaces (`Space Grotesk`, `Syne`, `Fraunces` Paper Test cell, `Bricolage Grotesque`, `Instrument Serif`, `JetBrains Mono`, `Newsreader`, `DM Sans`, `Playfair Display`) in one `1440×900` viewport.
   - **Screen 2 — Specimen & Dossier (`Space Grotesk` Dark Iteration):** Open hairline-divided hero with display + editorial paragraph preview, live Type Settings & OpenType chips, Weight Spectrum (`300`–`700`), Story & Provenance, Best-Fit Industries, Similar Typefaces, and clean Sightings rows.
   - **Screen 3 — Light Surface Specimen & Dossier (`Fraunces` Warm Paper Iteration):** Warm `#FAF8F3` Paper mode specimen with `SOFT`/`WONK`/`OPSZ` axes, Optical & Italic waterfall, pairing preview, industries, and coffee/hospitality live sightings.
   - **Screen 4 — Compare & Pairing Lab:** `Rg` proportion & x-height comparison (`Space Grotesk` vs `DM Sans`, 94% match), Live Pairing Sandbox (`Fraunces + DM Sans`), and flush zero-gap 3-column curated combos strip.
   - **Screen 5 — Aura & Chrome Capture (Calm Flow):** Clean browser popover (`bluebottlecoffee.com`) paired with plain-English Recently Captured to Mac rows (`Ready to use`, `Commercial font matched` with `Söhne → DM Sans`, `Free download`).
   - **Screen 6 — Collections & Mac Activation (`Coffee Brand`):** Edge-to-edge 4-swatch brand surface tester (`Espresso`, `Oat Cream`, `Kraft Bag`, `Dark Slate`), flush `2×2` active font role grid (`Fraunces`, `Instrument Serif`, `DM Sans`, `JetBrains Mono`), and quiet Linked Mac Folder bar (`~/Fonts/Studio`).

### User Critique Verdict on Previous `PaA` Draft (2026-12-15)
- **Overall feel:** Currently feels **too boxy** and **too technical** in several places.
- **Screen 1 (Library Manager 9-font grid):** Works fine — seeing 9 different font types at once is good.
- **Screen 2 (Specimen Playground):** **Too boxy** — lots of boxes without showing enough typography/specimen substance. Needs a more expansive, less boxed-in specimen presentation.
- **Screen 4 (Compare & Pairing Lab):** Still fine.
- **Screen 5 (Aura & Chrome Bridge):** **Too much happening / overwhelming** — unclear at a glance what is going on; needs much simpler visual storytelling and less technical noise.
- **Screen 6 (Collections & Mac Font Activation):** **Looking too technical** (CoreText/engine jargon, nested technical panels) — needs simpler, warmer, more creator-friendly framing.
5. **Editorial Hairline Crossover (`PaC` — "Satori — Editorial Hairline Crossover (6 Screens)"):** ✅ **Done** — Combines `PaA`'s matte charcoal (`#222222` / `#1A1A19`), warm bone (`#F1E7DC` / `#E4D9CB`), vermilion (`#F7622D`), and editorial serif typography (`Instrument Serif` + `Newsreader` + `Space Grotesk`) with `PaB`'s zero-gap flush hairline grids and calm, uncluttered hierarchy across all 6 screens.
6. **Final Design Lock (`PaB` Core + `satori final` / `PaH` Complete v1 Screens — 2026-12-25):** ✅ **Done**
   - **Locked Design System (`PaB` Dark & Light):** Sharp `0px` architectural corners, flush `1px` hairline grids, unbroken `480px` vertical grid alignment on multi-band Specimen & Dossier screens, and `#F7622C` vermilion accent across both Dark Studio (`#0B0C0E` / `#0E1014`) and Light Editorial Paper (`#FAF8F3` / `#FFFFFF`) themes.
   - **New Page `satori final` (`PaH`, 6 Additional v1 Screens):**
     1. **Empty State & Opt-In Onboarding (Dark):** Proves zero system font dump (`0 OF 0 SYSTEM FONTS AUTO-ADDED`) with 3 intake cards (Free Foundry Catalogs, Aura Bridge, Local Drop/Folder Link) + optional 6-starter download.
     2. **`+ Import` & Free Catalog Picker (Dark):** Live search across Google Fonts & Fontshare (`1,700+`), specimen preview cards, and a single-family installer drawer downloading only picked weights into `~/Library/Application Support/Satori/fonts/`.
     3. **Local Import, Watched Folders & Mac System Opt-In (Light):** Drop `.ttf/.otf/.woff2/.zip`, link dedicated Mac folders (`~/Fonts/Studio`), keep `/System/Library/Fonts` marked `EXCLUDED`, and selectively check individual installed Mac fonts only if wanted.
     4. **Web Sightings Archive (Dark):** 3×2 flush gallery of real captured websites (`bluebottlecoffee.com`, `linear-archive.example`, `cereal-press.example`, `stripe-press.example`, `raycast-docs.example`, `nothing-tech.example`) with mini specimen previews and direct Specimen / Lookalike links.
     5. **Web Sightings Archive + Telemetry Bar (Light):** Light editorial sightings grid with live Aura `READ_LOOK` CSS payload inspector bar along the bottom.
     6. **Settings, Library Boundary & Aura Bridge (Dark):** Theme switcher (`Studio Dark`, `Editorial Paper`, `System Match`), locked-ON `Exclude macOS System Fonts`, Managed Font Store path (`~/Library/Application Support/Satori/fonts/`), `~/Library/Fonts/Satori/` symlink activation toggle, and `http://127.0.0.1:41900` Aura/Chrome bridge status + recent handshakes.

### Opt-In Typeface Sourcing & Storage Policy (How Satori Avoids System Font Bloat)
- **Rule 1 — No OS Font Auto-Scan:** Satori **never** sweeps `/System/Library/Fonts` or `/Library/Fonts` automatically into the user's library grid (`Helsinki`, `Arial`, `Times`, etc. stay hidden).
- **Rule 2 — 4 Deliberate Ways a Font Enters Satori:**
  1. **Aura Browser / Chrome Capture:** User clicks **Save** on a webpage sighting -> resolves free download (Google Fonts / Fontshare / Fontsource) OR caches the page `@font-face` `.woff2` privately OR links a free lookalike.
  2. **In-App Free Catalog Picker (`+ Import -> Free Catalogs`):** Browse Google Fonts & Fontshare live inside Satori (index JSON + specimen preview font CSS without downloading files yet); clicking **+ Download** pulls only that single family's `.ttf`/`.otf`/`.woff2` files locally.
  3. **Drag-and-Drop / Specific Studio Folder Watch:** Drop font files directly or explicitly link a dedicated folder (e.g. `~/Fonts/Studio`).
  4. **Manual Mac Checklist (`Pick From Mac OS`, Optional):** Unchecked by default; lets the user cherry-pick individual pre-installed macOS classics (e.g. `Baskerville`, `Georgia`) into Satori.
- **Rule 3 — Two-Stage Storage vs Activation:** Downloaded/dropped fonts live in `~/Library/Application Support/Satori/fonts/<family>/` and appear inside Satori immediately, **without** cluttering macOS Font Book or Paper/Adobe menus until the user toggles **Active on Mac** (managed symlinks in `~/Library/Fonts/Satori/`).
