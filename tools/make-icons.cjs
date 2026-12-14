// Génère les icônes Android (montgolfière) à partir d'un SVG, avec le Chromium de Playwright.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RES = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const balloon = `
  <defs><clipPath id="e"><path d="M50 14 C74 14 84 30 84 46 C84 62 66 72 60 82 L40 82 C34 72 16 62 16 46 C16 30 26 14 50 14Z"/></clipPath></defs>
  <g clip-path="url(#e)">
    <rect x="0" y="0" width="100" height="100" fill="#f4ecdc"/>
    <rect x="23" y="0" width="12" height="100" fill="#14284b"/><rect x="44" y="0" width="12" height="100" fill="#14284b"/><rect x="65" y="0" width="12" height="100" fill="#14284b"/>
    <rect x="0" y="0" width="100" height="22" fill="#0b1a33"/>
    <path d="M0 52 L8 44 L16 52 L24 44 L32 52 L40 44 L48 52 L56 44 L64 52 L72 44 L80 52 L88 44 L96 52 L100 48 L100 58 L0 58Z" fill="#c1121f"/>
    <rect x="0" y="40" width="100" height="3" fill="#e8b04a"/><rect x="0" y="58" width="100" height="3" fill="#e8b04a"/>
  </g>
  <path d="M50 14 C74 14 84 30 84 46 C84 62 66 72 60 82 L40 82 C34 72 16 62 16 46 C16 30 26 14 50 14Z" fill="none" stroke="#0b1a33" stroke-width="1.2"/>
  <path d="M41 82 L44 89 M59 82 L56 89" stroke="#3b2415" stroke-width="1.2"/>
  <rect x="42" y="88" width="16" height="9" rx="1.5" fill="#9a6232" stroke="#3b2415" stroke-width="1.2"/>
  <path d="M46 84 Q50 76 54 84" fill="#ffa53d"/>`;
const svg = (full, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">
  ${full ? '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fd0"/><stop offset="1" stop-color="#ffc98a"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><ellipse cx="22" cy="78" rx="18" ry="6" fill="#fff" opacity=".85"/><ellipse cx="80" cy="70" rx="16" ry="5" fill="#fff" opacity=".85"/>' : ''}
  <g transform="${full ? 'translate(5 2) scale(.9)' : 'translate(15 11) scale(.7)'}">${balloon}</g></svg>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const sizes = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
  const shot = async (markup, s, out, round) => {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:transparent"><div style="width:${s}px;height:${s}px;overflow:hidden;${round ? 'border-radius:50%' : ''}">${markup}</div></body>`);
    await p.screenshot({ path: out, omitBackground: true });
  };
  for (const [d, [s, f]] of Object.entries(sizes)) {
    const dir = path.join(RES, 'mipmap-' + d);
    await shot(svg(true, s), s, path.join(dir, 'ic_launcher.png'));
    await shot(svg(true, s), s, path.join(dir, 'ic_launcher_round.png'), true);
    await shot(svg(false, f), f, path.join(dir, 'ic_launcher_foreground.png'));
  }
  await shot(svg(true, 512), 512, path.join(__dirname, '..', 'store', 'icon-512.png'));
  await b.close();
  fs.writeFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#4a86d8</color>\n</resources>\n');
  console.log('icônes générées');
})();
