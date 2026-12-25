let selectedKeys = new Set();
let scanResult = null;
let browserSource = 'EXT';
let bridgeOnline = false;

function detectBrowserSource() {
  const ua = navigator.userAgent || '';
  if (navigator.brave) return 'BRAVE';
  if (/Edg\//i.test(ua)) return 'EDGE';
  if (/Aura/i.test(ua)) return 'AURA';
  if (/Arc/i.test(ua)) return 'ARC';
  if (/Chrome/i.test(ua)) return 'CHROME';
  return 'EXT';
}

function showFeedback(text, kind) {
  const el = document.getElementById('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

function inspectFamilies() {
  const rawFirst = (stack) => ((stack || '').split(',')[0] || '').replace(/['"]/g, '').trim();
  const prettify = (raw) => {
    let c = (raw || '').replace(/['"]/g, '').trim();
    if (!c) return 'Unknown';
    c = c.replace(/[_\s-]?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}.*$/i, '').trim();
    c = c.replace(/__[0-9a-f]{6,}.*$/i, '').trim();
    c = c.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!c) return 'Unknown';
    if (c === c.toLowerCase()) {
      return c.split(/\s+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    return c;
  };
  const isGeneric = (n) => /^(sans-serif|serif|monospace|system-ui|-apple-system|blinkmacsystemfont|ui-sans-serif|ui-serif|ui-monospace|inherit|initial|unset)$/i.test(n);
  const map = new Map();

  const record = (el, role) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 12) return;
    const text = (el.innerText || '').trim();
    if (text.length < 2) return;
    const cs = getComputedStyle(el);
    const raw = rawFirst(cs.fontFamily);
    if (!raw || isGeneric(raw)) return;
    const name = prettify(raw);
    const key = name.toLowerCase();
    const size = Math.round(parseFloat(cs.fontSize) || 16);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const tracking = cs.letterSpacing === 'normal' ? '0em' : `${(parseFloat(cs.letterSpacing) / Math.max(size, 1)).toFixed(2)}em`;
    if (!map.has(key)) {
      map.set(key, { key, rawName: raw, name, stack: cs.fontFamily, roles: [role], maxSize: size, sampleWeight: weight, sampleTracking: tracking, count: 1 });
    } else {
      const e = map.get(key);
      if (!e.roles.includes(role)) e.roles.push(role);
      e.count += 1;
      if (size > e.maxSize) {
        e.maxSize = size;
        e.sampleWeight = weight;
        e.sampleTracking = tracking;
      }
    }
  };

  document.querySelectorAll('h1, h2, h3, [role="heading"]').forEach((el) => record(el, 'HEADING'));
  document.querySelectorAll('p, article p, main p').forEach((el) => record(el, 'BODY'));
  document.querySelectorAll('button, nav a, header a').forEach((el) => record(el, 'UI'));

  const families = [...map.values()].sort((a, b) => {
    const ah = a.roles.includes('HEADING') ? 1 : 0;
    const bh = b.roles.includes('HEADING') ? 1 : 0;
    if (ah !== bh) return bh - ah;
    return b.count - a.count;
  }).slice(0, 8);

  const isNavDump = (t) => t.length > 40 && !/[.!?]/.test(t) && t.split(/\s+/).length > 8;
  let headline = '';
  for (const el of document.querySelectorAll('h1, h2, [role="heading"]')) {
    const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (t.length >= 4 && t.length <= 100 && !isNavDump(t)) { headline = t; break; }
  }
  if (!headline) headline = (document.title || location.hostname).slice(0, 80);

  let snippet = '';
  for (const el of document.querySelectorAll('main p, article p, p')) {
    const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (t.length >= 45 && !isNavDump(t)) { snippet = t.slice(0, 150); break; }
  }
  if (!snippet) snippet = `Captured from ${location.hostname.replace(/^www\./, '')} via Satori Extension.`;

  return { url: location.href, domain: location.hostname.replace(/^www\./, ''), families, headline, snippet };
}

function getPickedFamilies() {
  return (scanResult?.families || []).filter((f) => selectedKeys.has(f.key));
}

function updateSaveLabel() {
  const btn = document.getElementById('save-btn');
  const picked = getPickedFamilies();
  const verb = bridgeOnline ? 'Save' : 'Queue';
  if (picked.length === 0) {
    btn.disabled = true;
    btn.textContent = 'Select a font';
  } else if (picked.length === 1) {
    btn.disabled = false;
    btn.textContent = `${verb} 1 font`;
  } else {
    btn.disabled = false;
    btn.textContent = `${verb} ${picked.length} fonts`;
  }
}

function renderList() {
  const el = document.getElementById('detected-list');
  const families = scanResult?.families || [];
  document.getElementById('list-label').textContent = `${families.length} FONT ${families.length === 1 ? 'FAMILY' : 'FAMILIES'} FOUND · PICK EXACTLY WHAT TO SAVE`;
  if (!families.length) {
    el.innerHTML = `<div class="row"><div class="spec">No custom web fonts detected.</div></div>`;
    updateSaveLabel();
    return;
  }
  el.innerHTML = families
    .map((f) => {
      const sel = selectedKeys.has(f.key);
      return `
        <button class="row fam-btn ${sel ? 'selected' : ''}" data-key="${f.key.replace(/"/g, '&quot;')}">
          <span class="chk">${sel ? '✓' : ''}</span>
          <div class="fam-info">
            <div class="fam-top">
              <span class="font-name">${f.name}</span>
              <span class="roles">${f.roles.join(' · ')}</span>
            </div>
            <div class="spec">${f.maxSize}px · w${f.sampleWeight} · ${f.sampleTracking}</div>
          </div>
        </button>
      `;
    })
    .join('');

  el.querySelectorAll('.fam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-key');
      if (selectedKeys.has(key)) selectedKeys.delete(key);
      else selectedKeys.add(key);
      renderList();
    });
  });

  updateSaveLabel();
}

async function init() {
  browserSource = detectBrowserSource();
  document.getElementById('browser-badge').textContent = browserSource;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Try sending a toggle message straight to our content_script overlay first!
  if (tab?.id && /^https?:/i.test(tab.url || '')) {
    try {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'satori:toggle-overlay' });
      if (resp?.ok) {
        window.close();
        return;
      }
    } catch {
      // Tab might have been opened before extension install — try injecting once
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['overlay.js'] });
        const resp = await chrome.tabs.sendMessage(tab.id, { type: 'satori:toggle-overlay' });
        if (resp?.ok) {
          window.close();
          return;
        }
      } catch {
        // Fallback: stay open cleanly inside popup card
      }
    }
  }

  // Only reveal fallback popup UI if overlay injection is not available (restricted pages)
  document.body.classList.add('ready');

  chrome.runtime.sendMessage({ type: 'satori:health' }, (resp) => {
    const pill = document.getElementById('status-pill');
    const txt = document.getElementById('status-text');
    if (resp?.ok) {
      bridgeOnline = true;
      pill.className = 'status-pill online';
      txt.textContent = resp.syncedCount > 0 ? `SYNCED ${resp.syncedCount}` : 'SYNCED LIVE';
    } else {
      bridgeOnline = false;
      const q = resp?.queueCount || 0;
      pill.className = 'status-pill offline';
      txt.textContent = q > 0 ? `QUEUED · ${q}` : 'AUTO-QUEUE';
    }
    updateSaveLabel();
  });

  if (!tab?.id || !/^https?:/i.test(tab.url || '')) {
    document.getElementById('domain').textContent = 'Open any website';
    document.getElementById('headline-preview').textContent = 'Click s. on any webpage to detect its fonts.';
    return;
  }

  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: inspectFamilies });
    scanResult = result;
    selectedKeys = new Set(result.families[0] ? [result.families[0].key] : []);
    document.getElementById('domain').textContent = result.domain;
    document.getElementById('headline-preview').textContent = result.headline;
    renderList();
  } catch {
    document.getElementById('domain').textContent = 'Cannot inspect page';
    showFeedback('Reload the page and click s. again.', 'err');
  }
}

document.getElementById('save-btn').addEventListener('click', () => {
  const picked = getPickedFamilies();
  if (!picked.length) return;
  const primary = picked[0];
  // Save ONLY what the user selected!
  const secondary = picked.length >= 2 ? picked[1] : primary;
  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  chrome.runtime.sendMessage(
    {
      type: 'satori:capture',
      payload: {
        url: scanResult.url,
        domain: scanResult.domain,
        source: browserSource,
        primaryName: primary.name,
        primaryRawName: primary.rawName,
        primaryStack: primary.stack,
        primarySize: primary.maxSize,
        primaryWeight: primary.sampleWeight,
        primaryTracking: primary.sampleTracking,
        secondaryName: secondary.name,
        secondaryRawName: secondary.rawName,
        secondaryStack: secondary.stack,
        headline: scanResult.headline,
        snippet: scanResult.snippet,
      },
    },
    (resp) => {
      const label = picked.length >= 2 ? `${primary.name} + ${secondary.name}` : primary.name;
      if (resp?.ok && !resp?.queued) {
        btn.textContent = 'Saved ✓';
        showFeedback(`Saved ${label} straight into Sightings.`, 'ok');
      } else if (resp?.ok && resp?.queued) {
        btn.textContent = 'Queued ✓';
        showFeedback(`Queued ${label} (${resp.queueCount} waiting). Auto-syncs when Satori opens.`, 'ok');
      } else {
        updateSaveLabel();
        showFeedback('Could not save right now.', 'err');
      }
    },
  );
});

init();
