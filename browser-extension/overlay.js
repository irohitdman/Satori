(() => {
  // Prevent duplicate listeners if injected twice
  if (window.__satoriOverlayInstalled) return;
  window.__satoriOverlayInstalled = true;

  const HOST_ID = 'satori-capture-overlay-host';

  function detectBrowserSource() {
    const ua = navigator.userAgent || '';
    if (navigator.brave) return 'BRAVE';
    if (/Edg\//i.test(ua)) return 'EDGE';
    if (/Aura/i.test(ua)) return 'AURA';
    if (/Arc/i.test(ua)) return 'ARC';
    if (/Chrome/i.test(ua)) return 'CHROME';
    return 'EXT';
  }

  function rawFirstFamily(stack) {
    return ((stack || '').split(',')[0] || '').replace(/['"]/g, '').trim();
  }

  function prettifyFamilyName(raw) {
    let cleaned = (raw || '').replace(/['"]/g, '').trim();
    if (!cleaned) return 'Unknown';
    // Strip Fontshare / Next.js scoped UUIDs and hashes (e.g. "Clash Displaya46ee282-9a3f-4261-...")
    cleaned = cleaned.replace(/[_\s-]?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}.*$/i, '').trim();
    cleaned = cleaned.replace(/__[0-9a-f]{6,}.*$/i, '').trim();
    cleaned = cleaned.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned) return 'Unknown';
    if (cleaned === cleaned.toLowerCase()) {
      return cleaned
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
    return cleaned;
  }

  function isGenericFamily(name) {
    return /^(sans-serif|serif|monospace|system-ui|-apple-system|blinkmacsystemfont|ui-sans-serif|ui-serif|ui-monospace|inherit|initial|unset|cursive|fantasy)$/i.test(
      (name || '').trim(),
    );
  }

  function isVisible(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 12) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity || '1') > 0.05;
  }

  function isLikelyNavDump(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return true;
    if (trimmed.length > 40 && !/[.!?]/.test(trimmed) && trimmed.split(/\s+/).length > 8) return true;
    return false;
  }

  function scanPageFonts() {
    const familyMap = new Map();

    const record = (el, role) => {
      if (!isVisible(el)) return;
      const text = (el.innerText || '').trim();
      if (text.length < 2) return;
      const cs = getComputedStyle(el);
      const raw = rawFirstFamily(cs.fontFamily);
      if (!raw || isGenericFamily(raw)) return;
      const displayName = prettifyFamilyName(raw);
      const key = displayName.toLowerCase();
      const size = Math.round(parseFloat(cs.fontSize) || 16);
      const weight = parseInt(cs.fontWeight, 10) || 400;
      const tracking =
        cs.letterSpacing === 'normal'
          ? '0em'
          : `${(parseFloat(cs.letterSpacing) / Math.max(size, 1)).toFixed(2)}em`;

      if (!familyMap.has(key)) {
        familyMap.set(key, {
          key,
          rawName: raw,
          name: displayName,
          stack: cs.fontFamily,
          roles: new Set([role]),
          maxSize: size,
          sampleWeight: weight,
          sampleTracking: tracking,
          count: 1,
        });
      } else {
        const entry = familyMap.get(key);
        entry.roles.add(role);
        entry.count += 1;
        if (size > entry.maxSize) {
          entry.maxSize = size;
          entry.sampleWeight = weight;
          entry.sampleTracking = tracking;
        }
      }
    };

    document.querySelectorAll('h1, h2, h3, [role="heading"]').forEach((el) => record(el, 'HEADING'));
    document.querySelectorAll('p, article p, main p, blockquote').forEach((el) => record(el, 'BODY'));
    document.querySelectorAll('button, nav a, header a, label').forEach((el) => record(el, 'UI'));

    const families = [...familyMap.values()]
      .map((f) => ({ ...f, roles: [...f.roles] }))
      .sort((a, b) => {
        const aHead = a.roles.includes('HEADING') ? 1 : 0;
        const bHead = b.roles.includes('HEADING') ? 1 : 0;
        if (aHead !== bHead) return bHead - aHead;
        return b.count - a.count;
      })
      .slice(0, 8);

    let headline = '';
    for (const el of document.querySelectorAll('h1, h2, [role="heading"]')) {
      if (!isVisible(el)) continue;
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (t.length >= 4 && t.length <= 100 && !isLikelyNavDump(t)) {
        headline = t;
        break;
      }
    }
    if (!headline) headline = (document.title || location.hostname).slice(0, 80);

    let snippet = '';
    for (const el of document.querySelectorAll('main p, article p, p')) {
      if (!isVisible(el)) continue;
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (t.length >= 45 && !isLikelyNavDump(t)) {
        snippet = t.slice(0, 150);
        break;
      }
    }
    if (!snippet) {
      snippet = `Captured from ${location.hostname.replace(/^www\./, '')} via Satori Extension.`;
    }

    return {
      url: location.href,
      domain: location.hostname.replace(/^www\./, ''),
      families,
      headline,
      snippet,
    };
  }

  function openOverlay() {
    const existing = document.getElementById(HOST_ID);
    if (existing) {
      existing.remove();
      return;
    }

    const scan = scanPageFonts();
    const source = detectBrowserSource();
    // Explicit single-font default — NEVER auto-bundles a second font unless user checks it!
    const selectedKeys = new Set(scan.families[0] ? [scan.families[0].key] : []);
    let bridgeOnline = true;
    let bridgeChecked = false;

    const host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:block;pointer-events:auto;';
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      .backdrop {
        position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
        padding: 24px; background: rgba(6, 6, 6, 0.36);
        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
        -webkit-font-smoothing: antialiased;
        opacity: 0;
        transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity;
      }
      .backdrop.open { opacity: 1; }
      .backdrop.closing { opacity: 0; transition-duration: 140ms; }
      .card {
        width: 100%; max-width: 400px; background: #0B0B0C; color: #F4F4F6;
        border: 1px solid rgba(255,255,255,0.16);
        box-shadow: 0 32px 80px rgba(0,0,0,0.55); overflow: hidden;
        opacity: 0;
        transform: translateY(8px) scale(0.985);
        transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
        will-change: opacity, transform;
      }
      .backdrop.open .card { opacity: 1; transform: translateY(0) scale(1); }
      .backdrop.closing .card { opacity: 0; transform: translateY(4px) scale(0.99); transition-duration: 140ms; }
      .header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 13px 16px; border-bottom: 1px solid rgba(255,255,255,0.1); background: #060606;
      }
      .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; letter-spacing: -0.04em; }
      .dot { color: #E63329; }
      .header-right { display: flex; align-items: center; gap: 8px; }
      .status {
        display: flex; align-items: center; gap: 5px; font-family: ui-monospace, Menlo, monospace;
        font-size: 9.5px; color: #A1A1AA; padding: 3px 7px; border: 1px solid rgba(255,255,255,0.14);
      }
      .status-dot { width: 6px; height: 6px; border-radius: 99px; background: #71717A; }
      .status.online { color: #4ADE80; border-color: rgba(74,222,128,0.32); }
      .status.online .status-dot { background: #4ADE80; }
      .status.queued { color: #93C5FD; border-color: rgba(147,197,253,0.3); }
      .status.queued .status-dot { background: #93C5FD; }
      .close-btn {
        width: 26px; height: 26px; border: 1px solid rgba(255,255,255,0.12);
        background: transparent; color: #A1A1AA; font-size: 15px; line-height: 1;
        cursor: pointer; display: flex; align-items: center; justify-content: center;
      }
      .close-btn:hover { background: rgba(255,255,255,0.08); color: #FFF; }
      .body { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
      .site-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .domain { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; font-weight: 600; color: #E4E4E7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .badge { font-family: ui-monospace, Menlo, monospace; font-size: 9px; font-weight: 700; color: #93C5FD; border: 1px solid rgba(147,197,253,0.3); padding: 2px 6px; letter-spacing: 0.06em; }
      .list-label { font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; letter-spacing: 0.08em; color: #71717A; margin-bottom: 6px; }
      .family-list { border: 1px solid rgba(255,255,255,0.12); background: #060606; max-height: 240px; overflow-y: auto; }
      .fam-row {
        width: 100%; padding: 11px 13px; background: transparent; border: none;
        border-bottom: 1px solid rgba(255,255,255,0.08); text-align: left; cursor: pointer;
        display: flex; align-items: center; gap: 11px; color: inherit;
      }
      .fam-row:last-child { border-bottom: none; }
      .fam-row:hover { background: rgba(255,255,255,0.04); }
      .fam-row.selected { background: rgba(230, 51, 41, 0.14); box-shadow: inset 2px 0 0 #E63329; }
      .chk {
        width: 15px; height: 15px; flex-shrink: 0; border: 1px solid rgba(255,255,255,0.28);
        display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: #FFF;
      }
      .fam-row.selected .chk { background: #E63329; border-color: #E63329; }
      .fam-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .fam-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .fam-name { font-size: 15px; font-weight: 600; letter-spacing: -0.015em; color: #F8F9FA; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .fam-roles { font-family: ui-monospace, Menlo, monospace; font-size: 8.5px; color: #A1A1AA; border: 1px solid rgba(255,255,255,0.16); padding: 2px 5px; white-space: nowrap; }
      .fam-spec { font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: #71717A; }
      .empty { padding: 20px; text-align: center; font-size: 12.5px; color: #71717A; }
      .sample { border: 1px solid rgba(255,255,255,0.1); background: #111113; padding: 10px 12px; }
      .sample-text { font-size: 12.5px; line-height: 1.45; color: #D4D4D8; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .feedback { font-family: ui-monospace, Menlo, monospace; font-size: 10px; padding: 8px 10px; border: 1px solid rgba(255,255,255,0.15); }
      .feedback.ok { color: #4ADE80; border-color: rgba(74,222,128,0.35); background: rgba(74,222,128,0.08); }
      .feedback.queue { color: #93C5FD; border-color: rgba(147,197,253,0.32); background: rgba(147,197,253,0.08); }
      .feedback.err { color: #FCA5A5; border-color: rgba(230,51,41,0.45); background: rgba(230,51,41,0.1); }
      .hidden { display: none; }
      .save-btn {
        width: 100%; height: 39px; background: #E63329; color: #FFFFFF; border: none;
        font-size: 12.5px; font-weight: 600; cursor: pointer; padding: 0 12px;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .save-btn:hover:not(:disabled) { filter: brightness(0.92); }
      .save-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .hint { font-size: 11px; color: #71717A; text-align: center; }
    `;

    const backdrop = document.createElement('div');
    function escHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    backdrop.className = 'backdrop';
    backdrop.innerHTML = `
      <div class="card" role="dialog" aria-label="satori. font capture">
        <div class="header">
          <div class="brand">
            <svg width="20" height="20" viewBox="0 0 100 100" fill="none">
              <rect width="100" height="100" rx="22" fill="#E63329"/>
              <polygon points="71,0 100,0 100,29" fill="#9E1A13" fill-opacity="0.48"/>
              <polygon points="0,57 7,61 7,72 0,76" fill="#8C140E" fill-opacity="0.62"/>
              <text x="53" y="68" text-anchor="middle" font-family="Space Grotesk, -apple-system, sans-serif" font-weight="700" font-size="60" letter-spacing="-2" fill="#FFFFFF">s.</text>
            </svg>
            <span>satori<span class="dot">.</span></span>
          </div>
          <div class="header-right">
            <div id="status" class="status"><span class="status-dot"></span><span id="status-text">Checking…</span></div>
            <button id="close-btn" class="close-btn" aria-label="Close">×</button>
          </div>
        </div>
        <div class="body">
          <div class="site-row">
            <div class="domain">${escHtml(scan.domain)}</div>
            <div class="badge">${escHtml(source)}</div>
          </div>
          <div>
            <div class="list-label">${scan.families.length} FONT ${scan.families.length === 1 ? 'FAMILY' : 'FAMILIES'} FOUND · PICK EXACTLY WHAT TO SAVE</div>
            <div id="family-list" class="family-list"></div>
          </div>
          <div class="sample">
            <div class="list-label">PAGE SAMPLE</div>
            <div class="sample-text">${escHtml(scan.headline)}</div>
          </div>
          <div id="feedback" class="feedback hidden"></div>
          <button id="save-btn" class="save-btn" disabled>Save</button>
          <div id="hint" class="hint hidden">Satori isn&apos;t open — saves queue locally and sync automatically.</div>
        </div>
      </div>
    `;

    shadow.appendChild(style);
    shadow.appendChild(backdrop);
    document.documentElement.appendChild(host);
    // Double rAF guarantees the compositor paints initial opacity:0 before easing in smoothly
    requestAnimationFrame(() => requestAnimationFrame(() => backdrop.classList.add('open')));

    const listEl = shadow.getElementById('family-list');
    const saveBtn = shadow.getElementById('save-btn');
    const statusEl = shadow.getElementById('status');
    const statusText = shadow.getElementById('status-text');
    const feedbackEl = shadow.getElementById('feedback');
    const hintEl = shadow.getElementById('hint');

    function getPickedFamilies() {
      return scan.families.filter((f) => selectedKeys.has(f.key));
    }

    function updateButtonLabel() {
      const picked = getPickedFamilies();
      const verb = !bridgeChecked || bridgeOnline ? 'Save' : 'Queue';
      if (picked.length === 0) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Select a font';
      } else if (picked.length === 1) {
        saveBtn.disabled = false;
        saveBtn.textContent = `${verb} 1 font`;
      } else {
        saveBtn.disabled = false;
        saveBtn.textContent = `${verb} ${picked.length} fonts`;
      }
    }

    function renderFamilies() {
      if (!scan.families.length) {
        listEl.innerHTML = `<div class="empty">No custom web fonts detected on this page.</div>`;
        updateButtonLabel();
        return;
      }
      listEl.innerHTML = scan.families
        .map((f) => {
          const sel = selectedKeys.has(f.key);
          return `
            <button class="fam-row ${sel ? 'selected' : ''}" data-key="${escHtml(f.key)}">
              <span class="chk">${sel ? '✓' : ''}</span>
              <div class="fam-info">
                <div class="fam-top">
                  <span class="fam-name">${escHtml(f.name)}</span>
                  <span class="fam-roles">${escHtml(f.roles.join(' · '))}</span>
                </div>
                <div class="fam-spec">${escHtml(f.maxSize)}px · w${escHtml(f.sampleWeight)} · ${escHtml(f.sampleTracking)}</div>
              </div>
            </button>
          `;
        })
        .join('');

      listEl.querySelectorAll('.fam-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-key');
          if (selectedKeys.has(key)) selectedKeys.delete(key);
          else selectedKeys.add(key);
          renderFamilies();
        });
      });

      updateButtonLabel();
    }

    function showFeedback(text, kind) {
      feedbackEl.textContent = text;
      feedbackEl.className = `feedback ${kind}`;
    }

    let isClosing = false;
    function close() {
      if (isClosing) return;
      isClosing = true;
      document.removeEventListener('keydown', onKeyDown);
      backdrop.classList.remove('open');
      backdrop.classList.add('closing');
      setTimeout(() => host.remove(), 150);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') close();
    }

    document.addEventListener('keydown', onKeyDown);
    shadow.getElementById('close-btn').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    renderFamilies();

    chrome.runtime.sendMessage({ type: 'satori:health' }, (resp) => {
      bridgeChecked = true;
      if (resp?.ok) {
        bridgeOnline = true;
        statusEl.className = 'status online';
        statusText.textContent = resp.syncedCount > 0 ? `SYNCED ${resp.syncedCount}` : 'SYNCED LIVE';
        hintEl.className = 'hint hidden';
      } else {
        bridgeOnline = false;
        const q = resp?.queueCount || 0;
        statusEl.className = 'status queued';
        statusText.textContent = q > 0 ? `QUEUED · ${q}` : 'AUTO-QUEUE';
        hintEl.className = 'hint';
      }
      updateButtonLabel();
    });

    saveBtn.addEventListener('click', () => {
      const picked = getPickedFamilies();
      if (!picked.length) return;
      const primary = picked[0];
      // Explicitly save ONLY what the user selected — never auto-bundle another font!
      const secondary = picked.length >= 2 ? picked[1] : primary;

      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving…';

      const payload = {
        url: scan.url,
        domain: scan.domain,
        source,
        primaryName: primary.name,
        primaryRawName: primary.rawName,
        primaryStack: primary.stack,
        primarySize: primary.maxSize,
        primaryWeight: primary.sampleWeight,
        primaryTracking: primary.sampleTracking,
        secondaryName: secondary.name,
        secondaryRawName: secondary.rawName,
        secondaryStack: secondary.stack,
        headline: scan.headline,
        snippet: scan.snippet,
      };

      chrome.runtime.sendMessage({ type: 'satori:capture', payload }, (resp) => {
        const label = picked.length >= 2 ? `${primary.name} + ${secondary.name}` : primary.name;
        if (resp?.ok && !resp?.queued) {
          saveBtn.textContent = 'Saved ✓';
          showFeedback(`Saved ${label} straight into Sightings.`, 'ok');
          setTimeout(close, 1000);
        } else if (resp?.ok && resp?.queued) {
          saveBtn.textContent = 'Queued ✓';
          statusEl.className = 'status queued';
          statusText.textContent = `QUEUED · ${resp.queueCount}`;
          showFeedback(`Queued ${label} (${resp.queueCount} waiting). Auto-syncs when Satori opens.`, 'queue');
          setTimeout(close, 1400);
        } else {
          updateButtonLabel();
          showFeedback('Could not save right now — try reloading the page.', 'err');
        }
      });
    });
  }

  // Direct in-page hotkey fallback (works even in browsers that don't forward chrome.commands or action.onClicked)
  document.addEventListener(
    'keydown',
    (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      const isCmdShiftY = (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'y';
      const isAltShiftS = e.altKey && e.shiftKey && e.key.toLowerCase() === 's';
      if (isCmdShiftY || isAltShiftS) {
        e.preventDefault();
        openOverlay();
      }
    },
    true,
  );

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'satori:toggle-overlay') {
      openOverlay();
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });
})();
