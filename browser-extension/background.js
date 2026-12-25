const BRIDGE_BASE = 'http://127.0.0.1:41900';
const QUEUE_KEY = 'satori_offline_queue';

async function getQueue() {
  try {
    const res = await chrome.storage.local.get(QUEUE_KEY);
    return Array.isArray(res[QUEUE_KEY]) ? res[QUEUE_KEY] : [];
  } catch {
    return [];
  }
}

async function setQueue(items) {
  try {
    await chrome.storage.local.set({ [QUEUE_KEY]: items });
    updateBadge(items.length);
  } catch {
    // ignore storage errors
  }
}

function updateBadge(count) {
  try {
    if (count > 0) {
      chrome.action.setBadgeText({ text: String(count) });
      chrome.action.setBadgeBackgroundColor({ color: '#E63329' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  } catch {
    // ignore
  }
}

async function checkBridgeHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const res = await fetch(`${BRIDGE_BASE}/api/health`, { method: 'GET', signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function postCapture(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(`${BRIDGE_BASE}/api/capture`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const MAX_QUEUE_LENGTH = 100;
let queueMutex = Promise.resolve();

function withQueueLock(fn) {
  const run = queueMutex.then(fn, fn);
  queueMutex = run.catch(() => {});
  return run;
}

function flushQueue() {
  return withQueueLock(async () => {
    const queue = await getQueue();
    if (queue.length === 0) {
      updateBadge(0);
      return { synced: 0, remaining: 0 };
    }
    const online = await checkBridgeHealth();
    if (!online) return { synced: 0, remaining: queue.length };

    const remaining = [];
    let synced = 0;
    for (const item of queue) {
      const ok = await postCapture(item);
      if (ok) synced += 1;
      else remaining.push(item);
    }
    await setQueue(remaining);
    return { synced, remaining: remaining.length };
  });
}

function enqueueCapture(item) {
  return withQueueLock(async () => {
    const queue = await getQueue();
    queue.push({ ...(item || {}), queuedAt: new Date().toISOString() });
    const capped = queue.length > MAX_QUEUE_LENGTH ? queue.slice(queue.length - MAX_QUEUE_LENGTH) : queue;
    await setQueue(capped);
    return capped.length;
  });
}

async function toggleOverlayOnActiveTab(passedTab) {
  let tab = passedTab;
  if (!tab?.id) {
    const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = active;
  }
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'satori:toggle-overlay' });
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['overlay.js'] });
      await chrome.tabs.sendMessage(tab.id, { type: 'satori:toggle-overlay' });
    } catch {
      // restricted page (e.g. chrome:// or aura://) — safely ignore
    }
  }
}

// Toolbar click opens the centered in-page overlay directly (zero popup window / zero Space swipe!)
if (chrome.action?.onClicked) {
  chrome.action.onClicked.addListener((tab) => {
    toggleOverlayOnActiveTab(tab);
  });
}

if (chrome.commands) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === 'toggle-satori-overlay') {
      toggleOverlayOnActiveTab();
    }
  });
}

if (chrome.alarms) {
  chrome.alarms.create('satori-sync-queue', { periodInMinutes: 1 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'satori-sync-queue') flushQueue();
  });
}

chrome.runtime.onStartup?.addListener(() => flushQueue());
chrome.runtime.onInstalled?.addListener(() => flushQueue());

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'satori:health') {
    Promise.all([checkBridgeHealth(), getQueue()]).then(async ([online, queue]) => {
      if (online && queue.length > 0) {
        const result = await flushQueue();
        sendResponse({ ok: true, queueCount: result.remaining, syncedCount: result.synced });
      } else {
        updateBadge(queue.length);
        sendResponse({ ok: online, queueCount: queue.length, syncedCount: 0 });
      }
    });
    return true;
  }

  if (msg?.type === 'satori:capture') {
    postCapture(msg.payload).then(async (sent) => {
      if (sent) {
        const flush = await flushQueue();
        sendResponse({ ok: true, queued: false, queueCount: flush.remaining });
      } else {
        const queueCount = await enqueueCapture(msg.payload);
        sendResponse({ ok: true, queued: true, queueCount });
      }
    });
    return true;
  }

  if (msg?.type === 'satori:flush') {
    flushQueue().then((res) => sendResponse({ ok: true, ...res }));
    return true;
  }

  return false;
});
