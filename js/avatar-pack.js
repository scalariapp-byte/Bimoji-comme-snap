// Transforme un avatar en "pack" : 16 vignettes + calques de décor calés sur SA tête.
// Le moteur de suggestion n'a pas besoin de savoir d'où vient le pack.

import { renderPose, hatAnchor } from './avatar.js';
import { DECOS, tileById } from './pack.js';

const HEAD_DECOS = ['santa', 'partyhat', 'witch'];

function rasterize(svg, size, transparent) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      if (!transparent) { g.fillStyle = '#000'; g.fillRect(0, 0, size, size); }
      g.drawImage(img, 0, 0, size, size);
      let url = c.toDataURL('image/webp', 0.9);
      if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
      resolve(url);
    };
    img.onerror = () => reject(new Error('rendu SVG impossible'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

/**
 * @returns {Promise<{tiles: string[], overlays: Record<string,string>}>} data URLs
 */
export async function buildPack(av, { size = 512, onProgress = () => {} } = {}) {
  const jobs = [];
  for (let id = 1; id <= 16; id++) jobs.push({ kind: 'tile', id });
  for (const d of DECOS) for (const tid of d.compat) {
    const anchor = hatAnchor(av, tid);
    if (HEAD_DECOS.includes(d.id) && !anchor) continue;
    jobs.push({ kind: 'deco', d, tid, anchor });
  }
  const tiles = [], overlays = {};
  for (let i = 0; i < jobs.length; i++) {
    const j = jobs[i];
    if (j.kind === 'tile') tiles[j.id - 1] = await rasterize(renderPose(av, j.id, { size }), size, false);
    else {
      const tile = { ...tileById(j.tid), hat: j.anchor || [150, 40, 0] };
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 300 300">${j.d.draw(tile)}</svg>`;
      overlays[`${j.d.id}_${j.tid}`] = await rasterize(svg, size, true);
    }
    onProgress((i + 1) / jobs.length);
  }
  return { tiles, overlays };
}
