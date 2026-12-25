const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const http = require('node:http');

const BRIDGE_PORT = 41900;
const SATORI_DIR = path.join(os.homedir(), 'Library', 'Application Support', 'Satori');
const FONTS_STORE_DIR = path.join(SATORI_DIR, 'fonts');
const MAC_ACTIVATION_DIR = path.join(os.homedir(), 'Library', 'Fonts', 'Satori');

let mainWindow = null;
let bridgeServer = null;
let bridgeStatus = { online: false, port: BRIDGE_PORT, url: `http://127.0.0.1:${BRIDGE_PORT}` };

function ensureDirs() {
  fs.mkdirSync(FONTS_STORE_DIR, { recursive: true });
  fs.mkdirSync(MAC_ACTIVATION_DIR, { recursive: true });
}

const MAX_BRIDGE_BODY_BYTES = 64 * 1024;
const SAFE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function resolveSafeChild(baseDir, slug) {
  if (typeof slug !== 'string' || !SAFE_SLUG_RE.test(slug)) return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedChild = path.resolve(resolvedBase, slug);
  if (!resolvedChild.startsWith(resolvedBase + path.sep)) return null;
  return resolvedChild;
}

function pathExistsOrSymlink(targetPath) {
  try {
    fs.lstatSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function isAllowedBridgeOrigin(origin) {
  if (!origin) return true;
  return (
    origin.startsWith('chrome-extension://') ||
    origin.startsWith('moz-extension://') ||
    origin.startsWith('safari-web-extension://') ||
    origin.startsWith('http://127.0.0.1:') ||
    origin === 'http://127.0.0.1'
  );
}

function startBridgeServer() {
  bridgeServer = http.createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && isAllowedBridgeOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else if (!origin) {
      res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Satori-Token');

    if (origin && !isAllowedBridgeOrigin(origin)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Forbidden origin' }));
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    let pathname = '/';
    try {
      pathname = new URL(req.url || '/', `http://127.0.0.1:${BRIDGE_PORT}`).pathname;
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Malformed URL' }));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, app: 'Satori', port: BRIDGE_PORT, store: FONTS_STORE_DIR }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/capture') {
      const chunks = [];
      let totalBytes = 0;
      let aborted = false;

      req.on('data', (chunk) => {
        if (aborted) return;
        totalBytes += chunk.length;
        if (totalBytes > MAX_BRIDGE_BODY_BYTES) {
          aborted = true;
          res.writeHead(413, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Payload too large' }));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });

      req.on('end', () => {
        if (aborted) return;
        try {
          const body = Buffer.concat(chunks).toString('utf8');
          const payload = JSON.parse(body || '{}');
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'Payload must be a JSON object' }));
            return;
          }
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('satori:capture-received', payload);
          }
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, received: String(payload.domain || 'capture').slice(0, 120) }));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Invalid JSON payload' }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Not Found' }));
  });

  bridgeServer.on('error', (err) => {
    bridgeStatus = {
      online: false,
      port: BRIDGE_PORT,
      url: `http://127.0.0.1:${BRIDGE_PORT}`,
      error: err.code === 'EADDRINUSE' ? 'Port already in use' : err.message,
    };
  });

  bridgeServer.listen(BRIDGE_PORT, '127.0.0.1', () => {
    bridgeStatus = { online: true, port: BRIDGE_PORT, url: `http://127.0.0.1:${BRIDGE_PORT}` };
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#0B0C0E',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 18 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  if (process.env.ELECTRON_DEV) {
    mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

const SYSTEM_FONT_SKIP_RE = /^(LastResort|Keyboard|Apple Braille|CJKSymbolsFallback|DecoType|STHeiti|AquaKana|ThonburiUI|SFIndia|SFCamera|ADTNumeric|ArialHB)/i;
const FONT_EXT_RE = /\.(ttf|otf|ttc|woff2?|dfont)$/i;

function guessCategory(name) {
  if (/\b(mono|code|courier|menlo|monaco|consolas|hack|fira|terminal)\b/i.test(name)) return 'Monospace';
  if (/\b(serif|times|georgia|baskerville|palatino|garamond|didot|bodoni|caslon|hoefler|new york|cochin|iowan|athelas|charter|marion|superclarendon|rockwell|big caslon|snell|zapfino)\b/i.test(name)) return 'Serif';
  if (/\b(display|poster|impact|copperplate|chalkduster|marker|brush|script|zapf|hand|party|phosphate|herculanum|luminari|papyrus|trattatello)\b/i.test(name)) return 'Display';
  return 'Sans-Serif';
}

function cleanFontFamilyName(file) {
  let base = file.replace(FONT_EXT_RE, '');
  base = base.replace(/-BF[0-9a-f]{10,}.*$/i, '');
  base = base.replace(/-[a-zA-Z0-9]{5}$/g, '');
  base = base.replace(/[_-]?VariableFont.*$/i, '');
  base = base.replace(/([a-z])([A-Z])/g, '$1 $2');
  base = base.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  base = base.replace(/[_-]+/g, ' ');
  base = base.replace(
    /\b(Trial|Personal Use Only|PersonalUseOnly|Variable|Static|ProN|W[0-9]|Italic|Oblique|Regular|Roman|Normal|Medium|Mediu|Semibold|Semi Bold|Demibold|Demi Bold|Bold|ExtraBold|Extra Bold|XBold|UltraBold|Ultra Bold|Black|Heavy|Hairline|XXThin|XThin|Thin|ExtraLight|Extra Light|UltraLight|Ultra Light|Light|Book|Outline|Pinpoint|VF|Ita|Obl)\b/gi,
    '',
  );
  return base.replace(/\s+/g, ' ').trim();
}

function scanMacFonts() {
  const dirs = [
    { dir: path.join(os.homedir(), 'Library', 'Fonts'), label: '~/Library/Fonts', source: 'user' },
    { dir: '/Library/Fonts', label: '/Library/Fonts', source: 'shared' },
    { dir: '/System/Library/Fonts', label: '/System/Library/Fonts', source: 'system' },
    { dir: '/System/Library/Fonts/Supplemental', label: '/System/Library/Fonts/Supplemental', source: 'system' },
  ];

  const familyMap = new Map();
  let totalFiles = 0;

  for (const { dir, label, source } of dirs) {
    if (!fs.existsSync(dir)) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!FONT_EXT_RE.test(entry)) continue;
      if (SYSTEM_FONT_SKIP_RE.test(entry)) continue;
      totalFiles += 1;
      const name = cleanFontFamilyName(entry);
      if (!name || name.length < 2 || /^\d+$/.test(name)) continue;
      const key = name.toLowerCase();
      if (!familyMap.has(key)) {
        const slug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        familyMap.set(key, {
          id: `mac-${slug || 'font'}-${familyMap.size}`,
          name,
          cssFamily: `'${name}', sans-serif`,
          category: guessCategory(name),
          styles: 0,
          path: label,
          source,
          note: source === 'user' ? 'Installed in your Fonts folder' : source === 'shared' ? 'Installed for all Mac users' : 'Built-in macOS system font',
        });
      }
      familyMap.get(key).styles += 1;
    }
  }

  const order = { user: 0, shared: 1, system: 2 };
  const fonts = [...familyMap.values()].sort((a, b) => {
    const srcDiff = (order[a.source] ?? 9) - (order[b.source] ?? 9);
    if (srcDiff !== 0) return srcDiff;
    return a.name.localeCompare(b.name);
  });

  const counts = {
    total: fonts.length,
    totalFiles,
    user: fonts.filter((f) => f.source === 'user').length,
    shared: fonts.filter((f) => f.source === 'shared').length,
    system: fonts.filter((f) => f.source === 'system').length,
  };

  return { fonts, counts };
}

ipcMain.handle('satori:scan-mac-fonts', () => scanMacFonts());

ipcMain.handle('satori:system-info', () => ({
  platform: process.platform,
  storeDir: FONTS_STORE_DIR,
  activationDir: MAC_ACTIVATION_DIR,
  dbPath: path.join(SATORI_DIR, 'satori.db'),
  excludeSystemFonts: true,
}));

ipcMain.handle('satori:bridge-status', () => bridgeStatus);

ipcMain.handle('satori:toggle-mac-activation', async (_event, { familySlug, activate }) => {
  ensureDirs();
  const sourceDir = resolveSafeChild(FONTS_STORE_DIR, familySlug);
  const linkPath = resolveSafeChild(MAC_ACTIVATION_DIR, familySlug);
  if (!sourceDir || !linkPath) {
    return { ok: false, error: 'Invalid family identifier' };
  }
  try {
    if (activate) {
      if (fs.existsSync(sourceDir)) {
        if (pathExistsOrSymlink(linkPath) && !fs.existsSync(linkPath)) {
          fs.unlinkSync(linkPath);
        }
        if (!pathExistsOrSymlink(linkPath)) {
          fs.symlinkSync(sourceDir, linkPath, 'dir');
        }
      }
      return { ok: true, active: true, linkPath };
    }
    if (pathExistsOrSymlink(linkPath)) {
      fs.unlinkSync(linkPath);
    }
    return { ok: true, active: false, linkPath };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('satori:pick-folder', async () => {
  const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory'],
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

ipcMain.handle('satori:pick-font-files', async () => {
  const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Font Files', extensions: ['ttf', 'otf', 'woff2', 'woff', 'zip'] }],
  });
  if (result.canceled) return [];
  return result.filePaths;
});

ipcMain.handle('satori:download-free-family', async (_event, { familyName, familySlug }) => {
  ensureDirs();
  const targetDir = resolveSafeChild(FONTS_STORE_DIR, familySlug);
  if (!targetDir) {
    return { ok: false, error: 'Invalid family identifier' };
  }
  fs.mkdirSync(targetDir, { recursive: true });
  const manifestPath = path.join(targetDir, 'satori-manifest.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify({ familyName: String(familyName || '').slice(0, 120), familySlug, downloadedAt: new Date().toISOString() }, null, 2),
  );
  return { ok: true, path: targetDir };
});

app.whenReady().then(() => {
  ensureDirs();
  startBridgeServer();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (bridgeServer) bridgeServer.close();
  if (process.platform !== 'darwin') app.quit();
});
