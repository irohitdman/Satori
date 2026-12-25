# Follow-Up Notes: Satori Extension & Aura Version 2

**Date:** December 25, 2026  
**Status:** Parked for later

## Current Verified State
- **Satori Mac App:** `release/Satori-1.0.0-arm64.dmg` (Option B full-bleed Dock icon, real macOS font scanner, simplified Onboarding Step 03, live Mac font picker in Onboarding Step 02, Sightings top-down invert hover/selection, dual Heading + Body UI status cards, real canvas fallback detection, editable Sample Copy / Site Copy bar, Fontshare UUID cleanup).
- **Satori Browser Extension (`v1.5.2`):** `release/satori-browser-extension-v1.5.2.zip` (and `browser-extension/`).
  - Smooth centered Shadow DOM overlay with live CSS `backdrop-filter: blur(6px)`.
  - Explicit font checkboxes + short CTA (`Save 1 font` / `Save 2 fonts`).
  - Automatic offline queueing (`chrome.storage.local`) with auto-sync when Satori opens.
  - Works smoothly inside **Aura Version 2** via **`⌘⇧Y`** (`⌥⇧S` on non-Mac) with zero Space swipe or flash.

---

## To-Do Later

### 1. Aura Version 2 — Wire `chrome.action.onClicked`
- **Problem:** Aura's sidebar extension button currently only opens extensions that declare `default_popup` (and opens them in a separate native macOS popup window, triggering a fullscreen Space swipe). When an extension omits `default_popup`, clicking the icon in Aura's sidebar does not fire `chrome.action.onClicked`.
- **Fix inside Aura Version 2:**
  - In Aura's extension toolbar/sidebar click handler, check whether the extension has a `default_popup`.
  - If it has **no** `default_popup`, dispatch `chrome.action.onClicked(activeTab)` (standard Manifest V3 behavior matching Chrome, Brave, Arc, and Edge).
- **Result:** Clicking **`s.`** in Aura's sidebar will open Satori's smooth centered overlay directly over the live page with zero Space swipe — **no changes needed to the Satori extension**.

### 2. Satori App — Document Shortcut Hint
- Add a clean one-line shortcut note inside **Sightings → Browser Extension** (`src/components/SightingsView.tsx`) and `browser-extension/README.md`:
  - `Click s. (or press ⌘⇧Y in Aura / ⌥⇧S on Windows/Linux)`
- Keep `default_popup` removed in `browser-extension/manifest.json` (`v1.5.2` is already standard Manifest V3).
