# satori. — Product Story, Research & Evolution

**Last Updated:** December 25, 2026  
**Platform:** macOS-first desktop app (`Electron + React + TypeScript + Vite`) + universal Manifest V3 Browser Extension  
**Packaging:** `release/Satori-1.0.0-arm64.dmg` · `release/satori-browser-extension-v1.5.2.zip`

---

## 1. What Satori Is

**satori.** is a local-first, opt-in **font library, live specimen studio, and typographic dossier** for macOS.

Most designers juggle 4–5 disconnected tools when discovering and working with type:
1. A browser font inspector to see what a website uses.
2. Download sites to grab open-source files.
3. A Mac font manager to activate/deactivate families for Figma, Paper, or Adobe.
4. Specimen testers to check weights, variable axes, and OpenType features.
5. Typography blogs to research history, pairings, free alternatives, and real-world usage.

**Satori brings all five into one quiet, intentional workspace** — excluding Apple's 300+ built-in system fonts by default so every font inside Satori is one you deliberately chose.

### Name & Brand Mark Story
- **Name:** *Satori* (悟り) — the Japanese word for a sudden moment of clarity.
- **Wordmark:** Lowercase **`satori.`** in **Space Grotesk 700**, with a **Signal Red (`#E63329`)** period acting as the final press impression: quiet, decisive, and unmistakable.
- **App Icon (Option B — Full Red + Nick & Clip):** Inspired by physical movable-type lead blocks (*sorts*):
  - **The Nick (Left-Side Groove):** Every lead type block had a notch on its side so typesetters could recognize a font family and orientation purely by touch. In Satori, it stands for intentional curation and instant recognition.
  - **The Specimen Clip (Top-Right Bevel):** Like a clipped corner on a prized proof sheet or archive index card, it marks a typeface worth keeping and returning to.

---

## 2. How We Started & Evolved

1. **Product Brief & Research (`docs/font-library-brief-and-research.md`):**
   - Started with the goal of building an independent Mac font studio decoupled from Aura Browser, where Aura, Chrome, Brave, Arc, and Edge act simply as capture channels into one local library (`127.0.0.1:41900`).
2. **Early Visual Explorations in Paper:**
   - Tested multiple directions (`Pa7`–`PaC`), including Dispatch Darkroom & Chamfered Tickets (`PaA`), Clean Hairline System (`PaB`), and Editorial Hairline Crossover (`PaC`).
   - Critiqued early drafts for feeling too boxy/technical and simplified them into sharp `0px` architectural hairline grids with zero clutter.
3. **Final Visual & Interaction Pivot (Obsidian Inversion + Signal Red):**
   - Dropped amber/orange accents to avoid repeating colors across other apps.
   - Adopted **Obsidian Dark (`#060606`)** + **Cool Mist Light (`#F1F2F5`)** + **Signal Red (`#E63329`)**.
   - Added real tactile **hover & click audio** (scaled down gently for comfort) and signature **top-down slap inversion** (white → black on hover, solid black when selected) across Sidebar, All Fonts, Dropdowns, and Sightings.
4. **Real Engineering Foundations:**
   - Two-pass upload-time **OpenType family grouping** (`opentype.js`) so multi-file families (*Neue Haas Display*, *Nimbus Sans L*, *Overused Grotesk*) fold into **one family** with all styles in a dropdown (Font Book style).
   - Real **macOS font scanner** (`~/Library/Fonts`, `/Library/Fonts`, `/System/Library/Fonts`) exposing all 330+ installed families inside both Onboarding Step 02 and **Import → Pick From Mac OS**.
   - Honest **canvas pixel-width fallback detection** so Sightings accurately flags missing fonts (`MISSING · FALLBACK`) or optical siblings (`NEAREST CUT`) instead of pretending to render them.
   - Diverse **free + paid/commercial lookalikes**, split **Compare** & **Pairing Lab** (with real-world mobile/web/editorial specimens), transparent **Brand & Story** settings page, 4-step **Onboarding**, and **press-inspired loaders**.
   - Universal **Manifest V3 browser extension** with live CSS blurred overlay, explicit font checkboxes, UUID cleanup, and automatic offline queueing when Satori is closed.

---

## 3. Competitors & Platforms Studied

### Core Font Managers & Tools
| Platform | Category | Key Focus |
|---|---|---|
| **[Fonting](https://www.fonting.co/)** | Mac Manager | Clean Mac library, custom folders, favorites, minimal specimen cards |
| **[Typeface App](https://typefaceapp.com/)** | Mac Manager | Glyph overlay comparison, quick-find, meticulous macOS layout |
| **[FontBase](https://fontba.se/)** | Cross-platform Manager | Watched local folders, Google Fonts cloud toggle, dark UI |
| **[RightFont](https://rightfontapp.com/)** | Pro Mac Manager | Compact inspector density & rapid app activation toggles |
| **[Fontstand](https://fontstand.com/)** | Rental / Trial Manager | Clear activation/trial states & multi-foundry metadata |
| **[Fonts Ninja](https://fonts.ninja/)** | Browser → Mac Bridge | Clean browser capture popover + desktop companion workflow |

### Interactive Specimens & Foundries
| Platform | Category | Key Focus |
|---|---|---|
| **[Fontshare](https://www.fontshare.com/)** | Free Foundry & Specimen Lab | Best-in-class interactive specimen hero, sliders, axes, OT toggles, pairings |
| **[Fontfabric](https://www.fontfabric.com/)** | Commercial Foundry | Technical weight/style matrices, script coverage, OpenType specs |
| **[Open Foundry](https://open-foundry.com/)** | Open-Source Lab | Minimalist split-screen paragraph rhythm & layout testing |
| **[Freefaces](https://www.freefaces.gallery/)** | Curated Gallery | Editorial display gallery cards & discovery |

### Typographic Research, Pairings & Live Web Archive
| Platform | Category | Key Focus |
|---|---|---|
| **[Typewolf](https://www.typewolf.com/)** | Editorial Intel | Closest free alternatives, curated pairings, Sites of the Day |
| **[Fonts In Use](https://fontsinuse.com/)** | Real-World Archive | Industry/era/format taxonomy and real-world usage cards |
| **[Fontpair](https://www.fontpair.co/)** | Pairing Library | Heading + body preview combos |

### Visual & Interaction Taste References
| Reference | What We Studied |
|---|---|
| **[Uncut — Overused Grotesk](https://uncut.wtf/sans-serif/overused-grotesk/)** | Color restraint, bold typographic confidence, brutalist editorial clarity |
| **[aihero.dev/skills](https://www.aihero.dev/skills)** | Sleek simplicity, calm cool-gray light-mode palette |
| **[kyryloorlov.com](https://www.kyryloorlov.com/)** | Subtle hover/click audio feedback, Obsidian Inversion contrast, top-down slap hover fill, content load choreography |

---

## 4. What We Took From Each

- **From Fontshare & Open Foundry:** Interactive specimen hero, custom text testing, size/tracking/leading sliders, variable-axis manipulators, OpenType toggles (`liga`, `ss01`, `tnum`, `zero`, `case`), waterfall, glyph inspector, and clean pairing previews.
- **From Fontfabric:** Structured weight spectrum matrix and crisp technical telemetry (`UPM`, `CAP`, `X-HEIGHT`, `GLYPHS`).
- **From Typeface App:** **Overlay & Split Comparison** (stack two typefaces to inspect proportion differences) + clean macOS **Font Book**-style single-family style dropdowns.
- **From Fonting, FontBase & RightFont:** Favorites, fast `⌘K` jump search, classification filters (`Sans-Serif`, `Serif`, `Mono`, `Display`), project **Collections**, watched Mac folders, and 1-click Mac activation (`~/Library/Fonts/Satori/`).
- **From Typewolf, Fonts In Use & Fontpair:** **Sighting Cards** (domain, industry, exact CSS scale/weight/tracking), **Similar Typefaces** (both free and commercial/paid tiers), and live **Pairing Lab** real-world examples (Editorial Article, Mobile App, Web Hero, Scale Ladder).
- **From Fonts Ninja:** Lightweight browser capture popover connected directly to a local desktop receiver — elevated with offline auto-queueing so Satori doesn't need to stay open.
- **From kyryloorlov.com & aihero.dev:** Obsidian Dark + Cool Mist Light surfaces, real hover/click audio (including slider step detents), and top-down slap row inversion.

---

## 5. What We Intentionally Did Differently

- **Opt-In First (No System Dump):** Unlike traditional managers that immediately dump 300+ Apple fallback fonts into your workspace, Satori keeps them hidden until you explicitly pick from **On Your Mac** (during Onboarding or **Import → Pick From Mac OS**).
- **One Family = One Entry:** Multi-file folders are cross-checked in two passes before rendering so 16 cuts of a font appear as one clean family.
- **Honest Missing-Font Previews:** If a captured web font isn't installed on your Mac, Sightings clearly marks it **`MISSING · FALLBACK`** (or **`NEAREST CUT`** for optical siblings like *Neue Haas Display* vs *Neue Haas Grotesk Text*) using real canvas width probing.
- **No Cloud Lock-In or Jargon:** Local-first storage, simplified human-readable onboarding, and automatic localhost queueing from the browser extension.
- **Unified Color & Motion Identity:** Replaced amber fatigue with **Obsidian / Cool Mist / Signal Red**, sharp `0px` architectural lines, and consistent hover/audio feedback across every surface.

---

## 6. Related Docs & Next Steps
- **Original Research Brief:** [font-library-brief-and-research.md](docs/font-library-brief-and-research.md)
- **Product Schema:** [PRODUCT.md](PRODUCT.md)
- **Parked Extension & Aura Follow-Up:** [TODO_AURA_EXTENSION_FIX.md](TODO_AURA_EXTENSION_FIX.md)
