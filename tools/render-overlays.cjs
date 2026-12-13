// Rend chaque décor compatible (par pose) et chaque effet de duo en PNG transparent 512 px.
// Usage : node tools/render-overlays.cjs <dossier-sortie>   (serveur http sur :8765 requis)
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1100, height: 600 } });
  await p.goto('http://localhost:8765/tools/blank.html');
  const jobs = await p.evaluate(async () => {
    const { TILES, DECOS, DUOS, FX } = await import('/js/pack.js');
    const list = [];
    for (const d of DECOS) for (const id of d.compat) {
      const t = TILES.find((x) => x.id === id);
      if (!t.hat && ['santa', 'partyhat', 'witch'].includes(d.id)) continue;
      list.push({ name: `overlays/${d.id}_${id}.png`, w: 512, h: 512, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 300 300">${d.draw(t)}</svg>` });
    }
    for (const fx of new Set(DUOS.map((d) => d.fx).filter(Boolean)))
      list.push({ name: `fx/${fx}.png`, w: 1024, h: 512, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" viewBox="0 0 600 300">${FX[fx]()}</svg>` });
    return list;
  });
  const fs = require('fs'), path = require('path');
  for (const j of jobs) {
    await p.setContent(`<html><body style="margin:0;background:transparent">${j.svg}</body></html>`);
    const file = path.join(out, j.name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.locator('svg').screenshot({ path: file, omitBackground: true });
  }
  console.log('rendus :', jobs.length);
  await b.close();
})();
