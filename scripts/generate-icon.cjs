// Renders Satori's full-bleed Signal Red macOS Dock icon (native Tahoe/Sequoia squircle safe)
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const OUT_DIR = path.join(__dirname, '..', 'build');
const OUT_PNG = path.join(OUT_DIR, 'icon-1024.png');

fs.mkdirSync(OUT_DIR, { recursive: true });

const HTML = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&display=swap" rel="stylesheet" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 1024px;
      height: 1024px;
      background: linear-gradient(180deg, #EE3E34 0%, #E63329 52%, #D4261D 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
    }
    svg.overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 1024px;
      height: 1024px;
      display: block;
      pointer-events: none;
    }
    .glyph {
      position: relative;
      display: flex;
      flex-direction: row;
      align-items: baseline;
      justify-content: center;
      padding-left: 53px;
      padding-bottom: 75px;
      font-family: 'Space Grotesk', -apple-system, sans-serif;
      font-size: 650px;
      font-weight: 700;
      letter-spacing: -0.055em;
      line-height: 1;
      color: #FFFFFF;
    }
  </style>
</head>
<body>
  <!-- Option B: Full-bleed Signal Red tile + embossed left typesetter's nick & top-right specimen bevel -->
  <svg class="overlay" viewBox="0 0 1024 1024" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polygon points="725,0 1024,0 1024,299" fill="#9E1A13" fill-opacity="0.48" />
    <line x1="725" y1="0" x2="1024" y2="299" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="6.4" />
    <polygon points="0,587 75,629 75,736 0,779" fill="#8C140E" fill-opacity="0.62" />
    <polyline points="0,779 75,736 75,629" fill="none" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="5.3" />
  </svg>
  <div class="glyph"><span>s</span><span>.</span></div>
</body>
</html>`;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1024,
    height: 1024,
    show: false,
    frame: false,
    backgroundColor: '#E63329',
    webPreferences: { offscreen: false },
  });

  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(HTML));
  await win.webContents.executeJavaScript('document.fonts.ready');
  await new Promise((r) => setTimeout(r, 400));

  const image = await win.webContents.capturePage({ x: 0, y: 0, width: 1024, height: 1024 });
  fs.writeFileSync(OUT_PNG, image.toPNG());
  console.log('WROTE', OUT_PNG, fs.statSync(OUT_PNG).size, 'bytes');
  app.quit();
});
