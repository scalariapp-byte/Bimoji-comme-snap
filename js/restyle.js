// Personnalisation DANS LE STYLE DE LA PLANCHE PEINTE.
// On ne redessine rien : on recolore les 16 vignettes peintes, zone par zone, avec des masques
// calculés une fois (tools/build-masks.py). Chaque pixel garde sa luminosité relative, donc
// les ombres, reflets, mèches et traits du dessin restent intacts.

const HAIR = ['#0F0D0C', '#2B1D14', '#4A2D1C', '#704527', '#8A5A2E', '#A56B37', '#BF8A4C', '#D7A64E', '#E6C27A', '#F0DCA8', '#F6EBD0', '#A8392A', '#C4532E', '#7E2A1C', '#9EA3A8', '#D6D6D6', '#FAFAFA', '#6A4BD6', '#2E7BD6', '#E0457B', '#23A86A', '#F28C28', '#111C4E', '#FF6FB5', '#3FD0C9'];
const SKIN = ['#FFE9DA', '#FDDCC4', '#F8D0B0', '#F3C6A0', '#EDB98A', '#E3A878', '#D9996A', '#C98A55', '#B87845', '#A4683A', '#905A31', '#7C4B28', '#6A3F22', '#58341C', '#472A17'];
const CLOTH = ['#2B2F3A', '#4B5563', '#9CA3AF', '#F3F4F6', '#EF4444', '#B91C1C', '#F97316', '#F59E0B', '#FACC15', '#84CC16', '#22C55E', '#15803D', '#14B8A6', '#06B6D4', '#3B82F6', '#1D4ED8', '#1E3A8A', '#8B5CF6', '#6D28D9', '#EC4899', '#BE185D', '#A16207', '#7C2D12', '#D6C3A5', '#556B2F'];
const ACCENT = ['#8B5CF6', '#3B82F6', '#06B6D4', '#22C55E', '#FACC15', '#F97316', '#EF4444', '#EC4899', '#FFFFFF'];
const BG = ['#0D0B14', '#1B1726', '#2A2340', '#3B1F4F', '#12263A', '#0F3B33', '#3A1A1A', '#1F2937', '#312E81', '#4C0519',
  'g:#0D0B14:#3B1F4F', 'g:#0B1026:#12263A', 'g:#1A0B14:#4C0519', 'g:#06140F:#0F3B33', 'g:#120B26:#312E81'];

/** null = couleur d'origine de la planche */
export const PAINT_OPTIONS = [
  { key: 'skin', label: 'Teint', values: [null, ...SKIN] },
  { key: 'hair', label: 'Cheveux et sourcils', values: [null, ...HAIR] },
  { key: 'cloth', label: 'Sweat', values: [null, ...CLOTH] },
  { key: 'accent', label: 'Néons et effets violets', values: [null, ...ACCENT] },
  { key: 'bg', label: 'Fond', values: [null, ...BG] },
];
export const PAINT_DEFAULT = { style: 'paint', skin: null, hair: null, cloth: null, accent: null, bg: null };
export const paintCombinations = () => PAINT_OPTIONS.reduce((p, o) => p * o.values.length, 1);

export function randomPaint(rand = Math.random) {
  const pick = (a) => a[Math.floor(rand() * a.length)];
  return { style: 'paint', skin: pick(SKIN), hair: pick(HAIR), cloth: pick(CLOTH), accent: rand() < 0.5 ? null : pick(ACCENT), bg: rand() < 0.4 ? null : pick(BG) };
}

// Luminosité moyenne de chaque zone sur la planche (référence du rapport de tons).
const REF = { hair: 0.22, skin: 0.82, cloth: 0.08 };
const GAMMA = { hair: 1, skin: 1, cloth: 0.7 }; // le sweat noir a peu de nuances : on les étire moins

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function img(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('image manquante : ' + src)); i.src = src; });
}

function pixels(image, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, size, size);
  return g.getImageData(0, 0, size, size);
}

function bgPixels(bg, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (bg.startsWith('g:')) {
    const [, a, b] = bg.split(':');
    const gr = g.createLinearGradient(0, 0, 0, size);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr;
  } else g.fillStyle = bg;
  g.fillRect(0, 0, size, size);
  return g.getImageData(0, 0, size, size).data;
}

function hueOf(hex) {
  const [r, g, b] = rgb(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 1e-6) return { h: 0, s: 0 };
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: d / mx };
}

function hsvToRgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5), f(3), f(1)];
}

/** Recolore une vignette (ImageData de la base + du masque), en place. */
export function restyleTile(base, mask, style, bgData) {
  const d = base.data, m = mask.data;
  const T = { hair: style.hair && rgb(style.hair), skin: style.skin && rgb(style.skin), cloth: style.cloth && rgb(style.cloth) };
  const acc = style.accent && hueOf(style.accent);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
    const v = Math.max(r, g, b), mn = Math.min(r, g, b);
    // néons violets -> couleur d'accent (teinte seulement : l'éclat est gardé)
    if (acc && v > 0.2 && v - mn > 0.3 * v) {
      const dd = v - mn;
      let h = v === r ? ((g - b) / dd) % 6 : v === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      h = (h * 60 + 360) % 360;
      if (h > 235 && h < 310) [r, g, b] = hsvToRgb(acc.h, acc.s * (dd / v), v);
    }
    const zones = [['hair', m[i]], ['skin', m[i + 1]], ['cloth', m[i + 2]]];
    for (const [z, w8] of zones) {
      if (!w8 || !T[z]) continue;
      const w = w8 / 255, t = T[z];
      const k = Math.pow(v / REF[z], GAMMA[z]);
      for (let c = 0; c < 3; c++) {
        const nv = k <= 1 ? t[c] * k : t[c] + (1 - t[c]) * Math.min(k - 1, 1) * 0.6;
        const o = c === 0 ? r : c === 1 ? g : b;
        const mix = o * (1 - w) + nv * w;
        if (c === 0) r = mix; else if (c === 1) g = mix; else b = mix;
      }
    }
    // fond : le noir de la planche devient la couleur choisie ; lueurs et symboles restent par-dessus (mode « écran »)
    if (bgData) {
      const a = m[i + 3] / 255;
      if (a < 1) {
        const br = bgData[i] / 255, bgc = bgData[i + 1] / 255, bb = bgData[i + 2] / 255;
        r = r * a + (1 - (1 - r) * (1 - br)) * (1 - a);
        g = g * a + (1 - (1 - g) * (1 - bgc)) * (1 - a);
        b = b * a + (1 - (1 - b) * (1 - bb)) * (1 - a);
      }
    }
    d[i] = r * 255; d[i + 1] = g * 255; d[i + 2] = b * 255;
  }
  return base;
}

const cache = new Map();
async function sources(root, id) {
  const k = root + id;
  if (!cache.has(k)) {
    const n = String(id).padStart(2, '0');
    cache.set(k, Promise.all([img(`${root}base/${n}.webp`), img(`${root}masks/${n}.png`)]));
  }
  return cache.get(k);
}

/** Une vignette recolorée, dans un canvas. */
export async function renderPaintTile(style, id, { size = 300, root = 'assets/pack/' } = {}) {
  const [b, m] = await sources(root, id);
  const base = pixels(b, size), mask = pixels(m, size);
  restyleTile(base, mask, style, style.bg ? bgPixels(style.bg, size) : null);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').putImageData(base, 0, 0);
  return c;
}

/** Les 16 vignettes (data URL WebP, PNG en repli). Mêmes poses et même cadrage que la planche :
 *  les décors (bonnet, chapeau…) de la planche s'y posent tels quels. */
export async function buildPaintPack(style, { size = 300, root, onProgress } = {}) {
  const tiles = [];
  for (let id = 1; id <= 16; id++) {
    const c = await renderPaintTile(style, id, { size, root });
    let url = c.toDataURL('image/webp', 0.9);
    if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
    tiles.push(url);
    onProgress?.(id / 16);
    await new Promise((r) => setTimeout(r));
  }
  return { tiles, overlays: {} };
}
