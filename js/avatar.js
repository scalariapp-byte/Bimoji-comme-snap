// Avatar vectoriel paramétrique : chaque trait est une option, les 16 poses sont générées
// depuis la même "recette". Repère 300x300 (même cadre que les vignettes du pack).
// Aucune image : tout est du SVG calculé, donc chaque combinaison est possible.

// ------------------------------------------------------------------ palettes
const SKIN = ['#FFE9DA', '#FDDCC4', '#F8D0B0', '#F3C6A0', '#EDB98A', '#E3A878', '#D9996A', '#C98A55', '#B87845', '#A4683A', '#905A31', '#7C4B28', '#6A3F22', '#58341C', '#472A17', '#3A2213'];
const HAIR = ['#0F0D0C', '#1E1916', '#2B1D14', '#3A2417', '#4A2D1C', '#5D3922', '#704527', '#8A5A2E', '#A56B37', '#BF8A4C', '#D7A64E', '#E6C27A', '#F0DCA8', '#F6EBD0', '#A8392A', '#C4532E', '#7E2A1C', '#9EA3A8', '#D6D6D6', '#FAFAFA', '#6A4BD6', '#2E7BD6', '#E0457B', '#23A86A', '#F28C28', '#111C4E'];
const EYES = ['#3B2314', '#5C3A1E', '#7A4B2A', '#8E6B3A', '#2E5E8C', '#4F86C6', '#7DB3E0', '#3E7A4A', '#6B8E23', '#7D8B8F', '#A0A7AD', '#C08A2E', '#7B3FA0', '#B0303A', '#1A1A1A'];
const CLOTH = ['#16141C', '#2B2F3A', '#4B5563', '#9CA3AF', '#F3F4F6', '#FFFFFF', '#EF4444', '#B91C1C', '#F97316', '#F59E0B', '#FACC15', '#84CC16', '#22C55E', '#15803D', '#14B8A6', '#06B6D4', '#3B82F6', '#1D4ED8', '#1E3A8A', '#8B5CF6', '#6D28D9', '#EC4899', '#BE185D', '#A16207', '#7C2D12', '#D6C3A5', '#C4A484', '#556B2F'];
const LIPS = ['naturel', '#D9837D', '#D84A5A', '#B0233C', '#8E2A4E', '#C9917F', '#8A4F3D', '#6B3FA0', '#2A2A2A'];
const ACC = ['#111111', '#F5F5F5', '#C9A227', '#B8BCC2', '#8B5A2B', '#EF4444', '#3B82F6', '#EC4899', '#8B5CF6', '#22C55E'];
const BG = ['#0D0B14', '#1B1726', '#2A2340', '#3B1F4F', '#12263A', '#0F3B33', '#3A1A1A', '#FFFFFF', '#F3F0FA', '#FFE4E1', '#FFF3C4', '#DFF7E8', '#DCEBFF', '#EDE4FF', '#FFD6E7', '#FFB4A2', '#B8E0D2', '#95B8D1', '#CDB4DB', '#F4A261',
  'grad:#8B5CF6:#EC4899', 'grad:#06B6D4:#3B82F6', 'grad:#F59E0B:#EF4444', 'grad:#22C55E:#14B8A6', 'grad:#111827:#4C1D95'];

// ------------------------------------------------------------------ options (éditeur + comptage)
export const OPTIONS = [
  { id: 'skin', group: 'Visage', label: 'Teint', kind: 'color', values: SKIN },
  { id: 'face', group: 'Visage', label: 'Forme', values: ['ovale', 'rond', 'carré', 'long', 'cœur', 'diamant', 'triangle'] },
  { id: 'faceW', group: 'Visage', label: 'Largeur', kind: 'range', values: [-2, -1, 0, 1, 2] },
  { id: 'ears', group: 'Visage', label: 'Oreilles', values: ['petites', 'moyennes', 'grandes', 'décollées', 'pointues'] },
  { id: 'cheeks', group: 'Visage', label: 'Joues', values: ['aucune', 'rosées', 'très rosées'] },
  { id: 'freckles', group: 'Visage', label: 'Taches de rousseur', values: ['aucune', 'légères', 'beaucoup'] },
  { id: 'mole', group: 'Visage', label: 'Grain de beauté', values: ['aucun', 'joue', 'lèvre', 'œil'] },
  { id: 'dimples', group: 'Visage', label: 'Fossettes', values: ['non', 'oui'] },
  { id: 'eyeShape', group: 'Yeux', label: 'Forme des yeux', values: ['rond', 'amande', 'grand', 'étroit', 'tombant', 'relevé', 'paupière', 'point'] },
  { id: 'eyeColor', group: 'Yeux', label: 'Couleur des yeux', kind: 'color', values: EYES },
  { id: 'eyeSize', group: 'Yeux', label: 'Taille', kind: 'range', values: [-2, -1, 0, 1, 2] },
  { id: 'eyeGap', group: 'Yeux', label: 'Écart', kind: 'range', values: [-2, -1, 0, 1, 2] },
  { id: 'lashes', group: 'Yeux', label: 'Cils', values: ['aucun', 'fins', 'longs'] },
  { id: 'brows', group: 'Yeux', label: 'Sourcils', values: ['droits', 'arqués', 'épais', 'fins', 'anguleux', 'doux', 'broussailleux', 'relevés'] },
  { id: 'nose', group: 'Nez & bouche', label: 'Nez', values: ['bouton', 'droit', 'large', 'pointu', 'retroussé', 'rond', 'fin', 'aquilin'] },
  { id: 'noseSize', group: 'Nez & bouche', label: 'Taille du nez', kind: 'range', values: [-2, -1, 0, 1, 2] },
  { id: 'lips', group: 'Nez & bouche', label: 'Lèvres', values: ['fines', 'moyennes', 'pulpeuses'] },
  { id: 'lipColor', group: 'Nez & bouche', label: 'Couleur des lèvres', kind: 'color', values: LIPS },
  { id: 'mouthW', group: 'Nez & bouche', label: 'Largeur de bouche', kind: 'range', values: [-2, -1, 0, 1, 2] },
  { id: 'hairTop', group: 'Cheveux', label: 'Coupe (dessus)', values: ['court', 'raie', 'frange', 'rideau', 'mèche', 'banane', 'piques', 'arrière', 'iroquoise', 'rasé', 'dégradé', 'boucles', 'décoiffé', 'afro', 'chauve'] },
  { id: 'hairBack', group: 'Cheveux', label: 'Longueur', values: ['aucune', 'nuque', 'carré', 'épaules', 'long', 'très long', 'queue', 'chignon', 'deux chignons', 'couettes', 'tresses', 'locks'] },
  { id: 'hairTex', group: 'Cheveux', label: 'Texture', values: ['lisse', 'ondulé', 'bouclé', 'crépu'] },
  { id: 'hairVol', group: 'Cheveux', label: 'Volume', values: ['plat', 'normal', 'volumineux'] },
  { id: 'hairColor', group: 'Cheveux', label: 'Couleur', kind: 'color', values: HAIR },
  { id: 'highlights', group: 'Cheveux', label: 'Mèches', kind: 'color', values: ['aucune', '#E6C27A', '#F6EBD0', '#C4532E', '#E0457B', '#6A4BD6', '#2E7BD6', '#23A86A', '#FAFAFA'] },
  { id: 'beard', group: 'Pilosité', label: 'Barbe', values: ['aucune', '3 jours', 'courte', 'pleine', 'longue', 'bouc', 'collier', 'favoris'] },
  { id: 'mustache', group: 'Pilosité', label: 'Moustache', values: ['aucune', 'fine', 'épaisse', 'guidon', 'chevron', 'crayon'] },
  { id: 'glasses', group: 'Accessoires', label: 'Lunettes', values: ['aucune', 'rondes', 'carrées', 'rectangulaires', 'aviateur', 'papillon', 'demi-cerclées', 'grandes', 'sport'] },
  { id: 'glassesColor', group: 'Accessoires', label: 'Couleur des lunettes', kind: 'color', values: ACC },
  { id: 'headwear', group: 'Accessoires', label: 'Couvre-chef', values: ['aucun', 'casquette', 'casquette inversée', 'bonnet', 'bob', 'bandeau', 'bandana', 'béret', 'durag', 'hijab', 'turban', 'fleurs'] },
  { id: 'headwearColor', group: 'Accessoires', label: 'Couleur du couvre-chef', kind: 'color', values: CLOTH },
  { id: 'earrings', group: 'Accessoires', label: "Boucles d'oreilles", values: ['aucune', 'puces', 'anneaux', 'pendantes', 'perles'] },
  { id: 'piercing', group: 'Accessoires', label: 'Piercing', values: ['aucun', 'nez', 'sourcil', 'lèvre'] },
  { id: 'jewelColor', group: 'Accessoires', label: 'Métal', kind: 'color', values: ['#C9A227', '#C0C4CA', '#111111', '#E8A0B4'] },
  { id: 'necklace', group: 'Accessoires', label: 'Collier', values: ['aucun', 'chaîne', 'perles', 'cœur', 'ras-du-cou'] },
  { id: 'top', group: 'Tenue', label: 'Haut', values: ['sweat capuche', 't-shirt', 'chemise', 'polo', 'veste jean', 'col roulé', 'débardeur', 'pull', 'blazer', 'maillot', 'salopette', 'doudoune'] },
  { id: 'topColor', group: 'Tenue', label: 'Couleur principale', kind: 'color', values: CLOTH },
  { id: 'top2Color', group: 'Tenue', label: 'Couleur secondaire', kind: 'color', values: CLOTH },
  { id: 'motif', group: 'Tenue', label: 'Motif', values: ['aucun', 'rayures', 'cœur', 'étoile', 'éclair', 'smiley', 'virgule'] },
  { id: 'bg', group: 'Fond', label: 'Fond', kind: 'color', values: BG },
];

export const DEFAULT = {
  skin: '#C98A55', face: 'ovale', faceW: 0, ears: 'moyennes', cheeks: 'aucune', freckles: 'aucune', mole: 'aucun', dimples: 'non',
  eyeShape: 'amande', eyeColor: '#3B2314', eyeSize: 1, eyeGap: 0, lashes: 'fins', brows: 'épais',
  nose: 'droit', noseSize: 0, lips: 'moyennes', lipColor: 'naturel', mouthW: 0,
  hairTop: 'décoiffé', hairBack: 'nuque', hairTex: 'bouclé', hairVol: 'volumineux', hairColor: '#2B1D14', highlights: 'aucune',
  beard: 'aucune', mustache: 'aucune', glasses: 'aucune', glassesColor: '#111111', headwear: 'aucun', headwearColor: '#16141C',
  earrings: 'aucune', piercing: 'aucun', jewelColor: '#C9A227', necklace: 'aucun',
  top: 'sweat capuche', topColor: '#16141C', top2Color: '#F3F4F6', motif: 'virgule', bg: '#0D0B14',
};

export function countOptions() { return OPTIONS.reduce((s, o) => s + o.values.length, 0); }
export function countCombinations() { return OPTIONS.reduce((p, o) => p * BigInt(o.values.length), 1n); }
/** "3,5 × 10^34" lisible. */
export function combinationsLabel() {
  const s = countCombinations().toString();
  return `${s[0]},${s[1]} × 10^${s.length - 1}`.replace(/\^(\d+)/, (_, e) => [...e].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''));
}

export function randomAvatar(seed = Date.now()) {
  let r = seed % 2147483647 || 1;
  const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const av = {};
  for (const o of OPTIONS) av[o.id] = o.values[Math.floor(rnd() * o.values.length)];
  // Garde-fous de vraisemblance : moins d'accessoires empilés par défaut.
  if (rnd() < 0.6) av.headwear = 'aucun';
  if (rnd() < 0.6) av.glasses = 'aucune';
  if (rnd() < 0.5) { av.beard = 'aucune'; av.mustache = 'aucune'; }
  if (rnd() < 0.6) av.piercing = 'aucun';
  if (rnd() < 0.5) av.highlights = 'aucune';
  if (rnd() < 0.5) av.lipColor = 'naturel';
  return av;
}

export const normalizeAvatar = (a) => ({ ...DEFAULT, ...(a || {}) });

// ------------------------------------------------------------------ outils
let uid = 0;
const nid = (p) => `${p}${(++uid).toString(36)}`;
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
const f1 = (n) => Math.round(n * 10) / 10;

// Catmull-Rom fermé -> points denses
function densify(pts, step = 3) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const k = Math.max(2, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((c) => 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  return out;
}
function resample(dense, spacing) {
  const out = [dense[0]];
  let acc = 0;
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc >= spacing) { out.push(b); acc = 0; }
  }
  return out;
}
const area = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Contour texturé : lisse, ondulé, bouclé (festons), crépu (petits festons), pointes. */
function texturedPath(pts, tex) {
  const dense = densify(pts);
  if (tex === 'lisse') return 'M' + dense.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
  const cx = dense.reduce((s, p) => s + p[0], 0) / dense.length, cy = dense.reduce((s, p) => s + p[1], 0) / dense.length;
  if (tex === 'ondulé' || tex === 'pointes') {
    const sp = tex === 'pointes' ? 9 : 4;
    const rs = resample(dense, sp);
    return 'M' + rs.map((p, i) => {
      const a = rs[(i - 1 + rs.length) % rs.length], b = rs[(i + 1) % rs.length];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * (p[0] - cx) + ny * (p[1] - cy) < 0) { nx = -nx; ny = -ny; }
      const amp = tex === 'pointes' ? (i % 2 ? 12 : -2) : Math.sin(i * 0.9) * 2.6;
      return `${f1(p[0] + nx * amp)} ${f1(p[1] + ny * amp)}`;
    }).join('L') + 'Z';
  }
  const sp = tex === 'bouclé' ? 13 : 7.5, r = sp * 0.62;
  const rs = resample(dense, sp);
  const sweep = area(rs) > 0 ? 1 : 0;
  let d = `M${f1(rs[0][0])} ${f1(rs[0][1])}`;
  for (let i = 1; i <= rs.length; i++) { const p = rs[i % rs.length]; d += `A${r} ${r} 0 0 ${sweep} ${f1(p[0])} ${f1(p[1])}`; }
  return d + 'Z';
}

// ------------------------------------------------------------------ géométrie du visage
const CX = 150, CY = 138, PIVOT = [150, 212];
const FACES = {
  ovale: { w: 60, h: 74, jaw: 40, chin: 22 }, rond: { w: 64, h: 70, jaw: 48, chin: 30 }, carré: { w: 62, h: 72, jaw: 54, chin: 34 },
  long: { w: 56, h: 80, jaw: 38, chin: 20 }, cœur: { w: 64, h: 74, jaw: 34, chin: 12 }, diamant: { w: 62, h: 76, jaw: 36, chin: 16 },
  triangle: { w: 56, h: 74, jaw: 52, chin: 30 },
};
function geom(av) {
  const f = FACES[av.face] || FACES.ovale, k = 1 + av.faceW * 0.045;
  return { w: f.w * k, h: f.h, jaw: f.jaw * k, chin: f.chin * k };
}
function facePath({ w, h, jaw, chin }) {
  const x = CX, y = CY;
  return `M${x} ${y - h}C${x + w * 0.78} ${y - h} ${x + w} ${y - h * 0.55} ${x + w} ${y - h * 0.05}C${x + w} ${y + h * 0.35} ${x + jaw + 8} ${y + h * 0.55} ${x + jaw} ${y + h * 0.72}Q${x + chin} ${y + h} ${x} ${y + h}Q${x - chin} ${y + h} ${x - jaw} ${y + h * 0.72}C${x - jaw - 8} ${y + h * 0.55} ${x - w} ${y + h * 0.35} ${x - w} ${y - h * 0.05}C${x - w} ${y - h * 0.55} ${x - w * 0.78} ${y - h} ${x} ${y - h}Z`;
}

// ------------------------------------------------------------------ cheveux
const VOL = { plat: 4, normal: 14, volumineux: 26 };
function hairTopPoints(av, g) {
  const { w, h } = g, x = CX, y = CY;
  let V = VOL[av.hairVol] ?? 14;
  const style = av.hairTop;
  if (style === 'chauve') return null;
  if (style === 'banane') V += 16;
  if (style === 'boucles') V += 14;
  if (style === 'décoiffé') V += 10;
  if (style === 'arrière' || style === 'rasé' || style === 'dégradé') V = Math.min(V, style === 'rasé' ? 2 : 8);
  let outer;
  if (style === 'afro') {
    const R = w + 26 + V, oy = y - h * 0.3;
    outer = [];
    for (let a = 200; a >= -20; a -= 12) outer.push([x + Math.cos(a * Math.PI / 180) * R, oy - Math.sin(a * Math.PI / 180) * R * 0.92]);
  } else if (style === 'iroquoise') {
    outer = [[x - 16, y - h * 0.62], [x - 14, y - h - V - 14], [x, y - h - V - 28], [x + 14, y - h - V - 14], [x + 16, y - h * 0.62]];
    return [...outer, [x + 8, y - h * 0.72], [x - 8, y - h * 0.72]];
  } else {
    const sw = style === 'rasé' ? 1 : 8;
    outer = [[x - w - 3, y + 4], [x - w - sw, y - h * 0.45], [x - w * 0.72, y - h - V * 0.72], [x + (style === 'banane' ? 12 : 0), y - h - V], [x + w * 0.72, y - h - V * 0.72], [x + w + sw, y - h * 0.45], [x + w + 3, y + 4]];
  }
  const L = {
    court: [[x + w - 2, y - 6], [x + w - 8, y - h * 0.5], [x + w * 0.45, y - h * 0.68], [x, y - h * 0.6], [x - w * 0.45, y - h * 0.68], [x - w + 8, y - h * 0.5], [x - w + 2, y - 6]],
    raie: [[x + w - 2, y - 8], [x + w - 6, y - h * 0.45], [x + w * 0.3, y - h * 0.58], [x - w * 0.25, y - h * 0.78], [x - w * 0.42, y - h * 0.62], [x - w + 6, y - h * 0.5], [x - w + 2, y - 6]],
    frange: [[x + w - 1, y - 4], [x + w - 4, y - h * 0.26], [x, y - h * 0.3], [x - w + 4, y - h * 0.26], [x - w + 1, y - 4]],
    rideau: [[x + w - 1, y - 2], [x + w - 6, y - h * 0.24], [x + w * 0.35, y - h * 0.42], [x, y - h * 0.64], [x - w * 0.35, y - h * 0.42], [x - w + 6, y - h * 0.24], [x - w + 1, y - 2]],
    mèche: [[x + w - 1, y - 2], [x + w - 4, y - h * 0.22], [x + w * 0.3, y - h * 0.36], [x - w * 0.3, y - h * 0.56], [x - w + 4, y - h * 0.5], [x - w + 2, y - 6]],
    // frange bouclée qui tombe sur le front, comme sur la planche peinte
    décoiffé: [[x + w + 2, y - 2], [x + w - 6, y - h * 0.3], [x + w * 0.55, y - h * 0.42], [x + w * 0.35, y - h * 0.22], [x + w * 0.1, y - h * 0.4], [x - w * 0.12, y - h * 0.18], [x - w * 0.35, y - h * 0.38], [x - w * 0.6, y - h * 0.24], [x - w + 4, y - h * 0.32], [x - w - 2, y - 2]],
    boucles: [[x + w - 1, y - 6], [x + w - 6, y - h * 0.38], [x + w * 0.3, y - h * 0.5], [x, y - h * 0.44], [x - w * 0.35, y - h * 0.52], [x - w + 6, y - h * 0.36], [x - w + 1, y - 6]],
  };
  const high = [[x + w - 2, y - 10], [x + w - 8, y - h * 0.55], [x + w * 0.45, y - h * 0.76], [x, y - h * 0.72], [x - w * 0.45, y - h * 0.76], [x - w + 8, y - h * 0.55], [x - w + 2, y - 10]];
  const line = L[style] || (['banane', 'arrière'].includes(style) ? high : L.court);
  return [...outer, ...line];
}
function hairBackShapes(av, g) {
  const { w, h } = g, x = CX, y = CY, V = VOL[av.hairVol] ?? 14, top = y - h - V;
  const sym = (half) => [...half, ...half.slice().reverse().map(([px, py]) => [2 * x - px, py])];
  switch (av.hairBack) {
    case 'nuque': return [sym([[x, top], [x - w - 6, y - h * 0.3], [x - w - 8, y + 26], [x - w + 8, y + 46]])];
    case 'carré': return [sym([[x, top], [x - w - 10, y - h * 0.4], [x - w - 16, y + h * 0.45], [x - w - 10, y + h * 0.86], [x - w + 22, y + h * 0.8]])];
    case 'épaules': return [sym([[x, top], [x - w - 10, y - h * 0.4], [x - w - 18, y + 40], [x - w - 24, 252], [x - w + 12, 262]])];
    case 'long': case 'locks': return [sym([[x, top], [x - w - 12, y - h * 0.4], [x - w - 22, y + 50], [x - w - 26, 304], [x - w + 14, 304]])];
    case 'très long': return [sym([[x, top], [x - w - 14, y - h * 0.4], [x - w - 30, y + 60], [x - w - 38, 304], [x - w + 18, 304]])];
    case 'queue': return [[[x + w - 14, y - h * 0.7], [x + w + 26, y - h * 0.3], [x + w + 40, y + 40], [x + w + 30, y + 120], [x + w + 12, y + 70], [x + w, y - h * 0.15]]];
    case 'chignon': return [circle(x, top - 14, 26 + V * 0.2)];
    case 'deux chignons': return [circle(x - w * 0.72, top + 10, 21), circle(x + w * 0.72, top + 10, 21)];
    case 'couettes': return [drop(x - w - 20, y + 4, 22, 70, -1), drop(x + w + 20, y + 4, 22, 70, 1)];
    default: return [];
  }
}
const circle = (cx, cy, r) => Array.from({ length: 12 }, (_, i) => [cx + Math.cos(i * Math.PI / 6) * r, cy + Math.sin(i * Math.PI / 6) * r]);
const drop = (cx, cy, r, len, s) => [[cx - s * 6, cy - r], [cx + r, cy - 4], [cx + r * 0.8, cy + len * 0.6], [cx + s * 8, cy + len], [cx - r * 0.7, cy + len * 0.5], [cx - r, cy]];

function braids(av, g, color) {
  if (av.hairBack !== 'tresses') return '';
  let s = '';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const bx = CX + side * (g.w + 4) + side * (i % 2 ? 2 : -2), by = CY + 6 + i * 18;
      s += `<ellipse cx="${bx}" cy="${by}" rx="11" ry="11" fill="${color}" stroke="${shade(color, -0.35)}" stroke-width="2"/>`;
    }
    s += `<circle cx="${CX + side * (g.w + 4)}" cy="${CY + 6 + 9 * 18}" r="5" fill="${av.top2Color}"/>`;
  }
  return s;
}
function locks(av, g, color) {
  if (av.hairBack !== 'locks') return '';
  let s = '';
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const bx = CX + side * (g.w + 2 + i * 7), x2 = bx + side * (6 + i * 3);
    s += `<path d="M${bx} ${CY - 20}Q${bx + side * 4} ${CY + 60} ${x2} 300" stroke="${color}" stroke-width="11" stroke-linecap="round" fill="none"/>
      <path d="M${bx} ${CY - 20}Q${bx + side * 4} ${CY + 60} ${x2} 300" stroke="${shade(color, -0.35)}" stroke-width="11" stroke-dasharray="2 7" fill="none" opacity=".6"/>`;
  }
  return s;
}

// ------------------------------------------------------------------ traits du visage
function eyePositions(av, g) {
  const gap = 23 + av.eyeGap * 2.2 + (g.w - 60) * 0.2;
  return { y: CY - 2, xs: [CX - gap, CX + gap] };
}
function eyeWhite(shape, s) {
  const k = (v) => f1(v * s);
  switch (shape) {
    case 'rond': return `M${k(-10)} 0a${k(10)} ${k(10)} 0 1 0 ${k(20)} 0a${k(10)} ${k(10)} 0 1 0 ${k(-20)} 0Z`;
    case 'grand': return `M${k(-12)} 0a${k(12)} ${k(13)} 0 1 0 ${k(24)} 0a${k(12)} ${k(13)} 0 1 0 ${k(-24)} 0Z`;
    case 'étroit': return `M${k(-12)} 0Q0 ${k(-7)} ${k(12)} 0Q0 ${k(5)} ${k(-12)} 0Z`;
    case 'tombant': return `M${k(-12)} ${k(-2)}Q${k(-2)} ${k(-11)} ${k(12)} ${k(3)}Q0 ${k(9)} ${k(-12)} ${k(-2)}Z`;
    case 'relevé': return `M${k(-12)} ${k(2)}Q${k(-2)} ${k(-10)} ${k(13)} ${k(-4)}Q${k(2)} ${k(8)} ${k(-12)} ${k(2)}Z`;
    case 'paupière': return `M${k(-12)} ${k(-1)}Q0 ${k(-6)} ${k(12)} ${k(-1)}Q0 ${k(9)} ${k(-12)} ${k(-1)}Z`;
    default: return `M${k(-12)} 0Q0 ${k(-15)} ${k(12)} 0Q0 ${k(11)} ${k(-12)} 0Z`; // amande
  }
}
function eye(av, x, y, side, mode) {
  const s = 1 + av.eyeSize * 0.07, ink = '#1b1416', skin = av.skin;
  const T = (body) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${side} 1)">${body}</g>`;
  if (mode === 'happy') return T(`<path d="M-10 4Q0 -9 10 4" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
  if (mode === 'closed') return T(`<path d="M-10 0Q0 7 10 0" stroke="${ink}" stroke-width="3.2" fill="none" stroke-linecap="round"/>${av.lashes !== 'aucun' ? '<path d="M9 0l5 3M5 3l3 4" stroke="#1b1416" stroke-width="2" stroke-linecap="round"/>' : ''}`);
  if (mode === 'squeeze') return T(`<path d="M-9 -6L7 0L-9 6" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  if (mode === 'heart') return T(`<path transform="scale(${1.35 * s})" d="M0 9C-15 -3 -10 -15 0 -7C10 -15 15 -3 0 9Z" fill="#ff2d55" stroke="#9b0f2c" stroke-width="1.5"/><ellipse cx="-4" cy="-6" rx="2.5" ry="1.6" fill="#fff" opacity=".8"/>`);
  if (av.eyeShape === 'point' && !['wide'].includes(mode)) {
    let lid = '';
    if (mode === 'halfLid') lid = `<path d="M-7 -2H7" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
    if (mode === 'angry') lid = `<path d="M-8 -9L8 -3" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`;
    return T(`<ellipse cx="0" cy="${mode === 'halfLid' ? 2 : 0}" rx="${f1(4.6 * s)}" ry="${f1((mode === 'halfLid' ? 3.5 : 6) * s)}" fill="${ink}"/><circle cx="-1.5" cy="-2" r="1.4" fill="#fff"/>${lid}`);
  }
  const shape = mode === 'wide' ? 'rond' : av.eyeShape === 'point' ? 'amande' : av.eyeShape;
  const sc = mode === 'wide' ? s * 1.25 : s;
  const id = nid('e'), white = eyeWhite(shape, sc);
  const ir = (shape === 'grand' ? 8 : 6.6) * s * (mode === 'wide' ? 0.75 : 1);
  const [ox, oy] = mode === 'lookUp' ? [3, -4] : [0, 0];
  let lid = '';
  if (mode === 'halfLid') lid = `<rect x="-16" y="-18" width="32" height="${f1(15 * sc)}" fill="${skin}"/><path d="M-14 ${f1(-3 * sc)}H14" stroke="${ink}" stroke-width="3"/>`;
  if (mode === 'angry') lid = `<path d="M-16 -20H16V${f1(-1 * sc)}L-16 ${f1(-9 * sc)}Z" fill="${skin}"/><path d="M-14 ${f1(-8.5 * sc)}L14 ${f1(-1.5 * sc)}" stroke="${ink}" stroke-width="3"/>`;
  const lashes = av.lashes === 'longs' ? `<path d="M${f1(10 * sc)} ${f1(-5 * sc)}l7 -5M${f1(12 * sc)} ${f1(-1 * sc)}l8 -2M${f1(6 * sc)} ${f1(-8 * sc)}l4 -6" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`
    : av.lashes === 'fins' ? `<path d="M${f1(11 * sc)} ${f1(-3 * sc)}l5 -3" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>` : '';
  const ig = nid('i'), R = ir * 1.3;
  return T(`<defs><linearGradient id="${ig}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(av.eyeColor, -0.55)}"/><stop offset=".55" stop-color="${av.eyeColor}"/><stop offset="1" stop-color="${shade(av.eyeColor, 0.35)}"/></linearGradient></defs>
    <clipPath id="${id}"><path d="${white}"/></clipPath><path d="${white}" fill="#f6f1ee"/>
    <g clip-path="url(#${id})"><circle cx="${ox}" cy="${oy + 1}" r="${f1(R)}" fill="url(#${ig})"/><circle cx="${ox}" cy="${oy + 1}" r="${f1(R * 0.45)}" fill="#0d0809"/>
    <circle cx="${ox - R * 0.35}" cy="${oy - R * 0.3}" r="${f1(R * 0.26)}" fill="#fff"/><circle cx="${ox + R * 0.38}" cy="${oy + R * 0.42}" r="${f1(R * 0.12)}" fill="#fff" opacity=".8"/>
    <path d="M-20 -20H20V${f1(-5.5 * sc)}Q0 ${f1(-12 * sc)} -20 ${f1(-5.5 * sc)}Z" fill="#000" opacity=".18"/>${lid}</g>
    <path d="${white}" fill="none" stroke="${ink}" stroke-width="1.4" opacity=".6"/>
    ${mode === 'halfLid' || mode === 'angry' ? '' : `<path d="M${f1(-12.5 * sc)} ${f1(0.5 * sc)}Q${f1(-2 * sc)} ${f1(-11.5 * sc)} ${f1(12.5 * sc)} ${f1(-1 * sc)}L${f1(16 * sc)} ${f1(-4.5 * sc)}" stroke="${ink}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}${mode === 'halfLid' || mode === 'angry' ? '' : lashes}`);
}
const BROWS = {
  droits: ['M-12 0L12 -2', 4.6], arqués: ['M-12 2Q0 -8 12 1', 4.4], épais: ['M-13 1Q0 -5 13 0', 7], fins: ['M-12 2Q0 -6 12 1', 2.4],
  anguleux: ['M-12 2L5 -5L12 1', 4.4], doux: ['M-12 1Q0 -3 12 2', 4], broussailleux: ['M-13 1Q0 -6 13 0', 8.5], relevés: ['M-12 3Q2 -4 12 -6', 4.4],
};
function brow(av, x, y, side, mode) {
  const [d, sw] = BROWS[av.brows] || BROWS.épais;
  const color = shade(av.hairColor === '#FAFAFA' || av.hairColor === '#D6D6D6' ? '#9EA3A8' : av.hairColor, -0.15);
  let dy = 0, rot = 0;
  if (mode === 'raised') dy = -5; if (mode === 'high') dy = -9;
  if (mode === 'angry') { rot = 16; dy = 2; } if (mode === 'focus') { rot = 10; dy = 1; }
  if (mode === 'sad' || mode === 'worried') { rot = -14; dy = -2; }
  if (mode === 'skeptic' && side > 0) { dy = -7; rot = -6; }
  const dash = av.brows === 'broussailleux' ? ` stroke-dasharray="3 1.2"` : '';
  return `<g transform="translate(${f1(x)} ${f1(y + dy)}) scale(${side} 1) rotate(${rot})"><path d="${d}" stroke="${color}" stroke-width="${sw}" fill="none" stroke-linecap="round"${dash}/></g>`;
}
const NOSES = {
  bouton: 'M-6 0Q0 6 6 0', droit: 'M-1 -18L-4 2Q0 6 5 2', large: 'M-11 -1Q-9 6 -3 4M11 -1Q9 6 3 4M-4 -3Q0 0 4 -3', pointu: 'M0 -17L-6 4H4',
  retroussé: 'M-3 -15Q-7 0 -6 2Q0 5 6 0', rond: 'M-8 1Q0 10 8 1M-3 -4Q0 -7 3 -4', fin: 'M-1 -17L-2 2Q1 4 3 2', aquilin: 'M-1 -19Q6 -6 -3 2Q1 5 5 2',
};
function nose(av) {
  const k = 1 + av.noseSize * 0.1;
  return `<g transform="translate(${CX} ${CY + 24}) scale(${k})"><path d="M-7 -2Q-9 4 -2 5" fill="${shade(av.skin, -0.25)}" opacity=".35"/><path d="${NOSES[av.nose] || NOSES.droit}" stroke="${shade(av.skin, -0.38)}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function lipColor(av) { return av.lipColor === 'naturel' ? shade(av.skin, -0.28) : av.lipColor; }
function mouth(av, g, mode) {
  if (!mode) return '';
  const k = 1 + av.mouthW * 0.08, ink = '#3a1d1d', lip = lipColor(av), lw = av.lips === 'fines' ? 2.4 : av.lips === 'pulpeuses' ? 4 : 3;
  const full = av.lips === 'pulpeuses' || av.lipColor !== 'naturel';
  const lower = full ? `<path d="M-11 3Q0 ${av.lips === 'pulpeuses' ? 14 : 10} 11 3Q0 6 -11 3Z" fill="${lip}" opacity=".9"/>` : '';
  const body = {
    smile: `${lower}<path d="M-14 -2Q0 12 14 -2" stroke="${ink}" stroke-width="${lw}" fill="none" stroke-linecap="round"/>`,
    flat: `${lower}<path d="M-10 2Q0 3 10 1" stroke="${ink}" stroke-width="${lw}" fill="none" stroke-linecap="round"/>`,
    flatSide: `<path d="M-7 3L12 0" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round"/>`,
    smirk: `${lower}<path d="M-11 3Q4 7 14 -5" stroke="${ink}" stroke-width="${lw}" fill="none" stroke-linecap="round"/>`,
    frown: `<path d="M-12 7Q0 -5 12 7" stroke="${ink}" stroke-width="${lw + 0.4}" fill="none" stroke-linecap="round"/>`,
    smirkTeeth: `<path d="M-15 -3Q2 16 17 -7Q0 3 -15 -3Z" fill="${ink}"/><path d="M-13 -2Q0 3 15 -6L13 -1Q0 6 -12 1Z" fill="#fff"/>`,
    grin: `<path d="M-16 -4Q0 18 16 -4Z" fill="${ink}"/><path d="M-14 -3H14L12 2H-12Z" fill="#fff"/>`,
    laugh: `<path d="M-22 -8Q0 30 22 -8Z" fill="${ink}" stroke="${lip}" stroke-width="2"/><path d="M-19 -6H19L16 0H-16Z" fill="#fff"/><path d="M-9 14Q0 6 9 14Q0 20 -9 14Z" fill="#e85d75"/>`,
    O: `<ellipse cx="0" cy="3" rx="8" ry="10" fill="${ink}" stroke="${lip}" stroke-width="2.5"/><ellipse cx="0" cy="8" rx="5" ry="3.5" fill="#e85d75"/>`,
    smallO: `<ellipse cx="0" cy="2" rx="4" ry="4.5" fill="${ink}"/>`,
    kiss: `<path d="M-5 0Q-9 -7 0 -5Q9 -7 5 0Q9 7 0 5Q-9 7 -5 0Z" fill="${lip}" stroke="${ink}" stroke-width="2"/>`,
    clench: `<rect x="-15" y="-7" width="30" height="15" rx="6" fill="#fff" stroke="${ink}" stroke-width="2.6"/><path d="M-15 0.5H15M-7 -7V8M0 -7V8M7 -7V8" stroke="${ink}" stroke-width="1.6"/>`,
  }[mode];
  return `<g transform="translate(${CX} ${CY + 46}) scale(${k} 1)">${body}</g>`;
}

function facialHair(av, g) {
  const { w, h, jaw } = g, x = CX, y = CY, c = av.hairColor;
  let s = '';
  const jawOuter = `M${x - w + 2} ${y + 4}C${x - w + 2} ${y + h * 0.4} ${x - jaw - 6} ${y + h * 0.6} ${x - jaw} ${y + h * 0.74}Q${x - g.chin} ${y + h + 2} ${x} ${y + h + 2}Q${x + g.chin} ${y + h + 2} ${x + jaw} ${y + h * 0.74}C${x + jaw + 6} ${y + h * 0.6} ${x + w - 2} ${y + h * 0.4} ${x + w - 2} ${y + 4}`;
  const extra = { pleine: 10, longue: 34 }[av.beard] || 0;
  switch (av.beard) {
    case '3 jours': s += `<path d="${jawOuter}L${x + w - 14} ${y + 20}Q${x} ${y + 30} ${x - w + 14} ${y + 20}Z" fill="${c}" opacity=".22"/>`; break;
    case 'courte': case 'pleine': case 'longue':
      s += `<path fill-rule="evenodd" d="M${x - w + 2} ${y + 2}C${x - w} ${y + h * 0.5} ${x - jaw - 8} ${y + h * 0.7} ${x - jaw + 2} ${y + h * 0.84 + extra * 0.4}Q${x - g.chin * 0.6} ${y + h + 8 + extra} ${x} ${y + h + 8 + extra}Q${x + g.chin * 0.6} ${y + h + 8 + extra} ${x + jaw - 2} ${y + h * 0.84 + extra * 0.4}C${x + jaw + 8} ${y + h * 0.7} ${x + w} ${y + h * 0.5} ${x + w - 2} ${y + 2}L${x + w - 12} ${y + 8}Q${x + w - 14} ${y + 40} ${x + 20} ${y + 40}Q${x + 24} ${y + 58} ${x} ${y + 60}Q${x - 24} ${y + 58} ${x - 20} ${y + 40}Q${x - w + 14} ${y + 40} ${x - w + 12} ${y + 8}Z" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width="1.5"/>`;
      break;
    case 'bouc': s += `<path d="M${x - 14} ${y + 58}Q${x} ${y + 54} ${x + 14} ${y + 58}Q${x + 12} ${y + h + 8} ${x} ${y + h + 10}Q${x - 12} ${y + h + 8} ${x - 14} ${y + 58}Z" fill="${c}"/>`; break;
    case 'collier': s += `<path d="${jawOuter}" stroke="${c}" stroke-width="7" fill="none"/>`; break;
    case 'favoris': for (const sd of [-1, 1]) s += `<path d="M${x + sd * (w - 3)} ${y - 18}L${x + sd * (w - 2)} ${y + 22}L${x + sd * (w - 12)} ${y + 24}L${x + sd * (w - 11)} ${y - 18}Z" fill="${c}"/>`; break;
  }
  const m = {
    fine: `<path d="M-14 3Q0 -6 14 3Q0 -1 -14 3Z" fill="${c}"/>`,
    épaisse: `<path d="M-18 5Q-10 -8 0 -4Q10 -8 18 5Q0 2 -18 5Z" fill="${c}"/>`,
    guidon: `<path d="M-14 1Q0 -8 14 1Q22 2 24 -8Q26 4 14 5Q0 0 -14 5Q-26 4 -24 -8Q-22 2 -14 1Z" fill="${c}"/>`,
    chevron: `<path d="M-20 6Q-12 -9 0 -5Q12 -9 20 6L12 4Q0 0 -12 4Z" fill="${c}"/>`,
    crayon: `<path d="M-12 1Q0 -3 12 1" stroke="${c}" stroke-width="2.4" fill="none"/>`,
  }[av.mustache];
  if (m) s += `<g transform="translate(${x} ${y + 38})">${m}</g>`;
  return s;
}

function freckles(av, ex) {
  if (av.freckles === 'aucune') return '';
  const n = av.freckles === 'beaucoup' ? 7 : 4, c = shade(av.skin, -0.35);
  let s = '';
  for (const x0 of ex) for (let i = 0; i < n; i++) s += `<circle cx="${f1(x0 + ((i * 37) % 17) - 8)}" cy="${f1(CY + 16 + ((i * 23) % 11))}" r="1.3" fill="${c}" opacity=".8"/>`;
  return s;
}

// ------------------------------------------------------------------ tenue
function clothing(av, pose) {
  const c = av.topColor, c2 = av.top2Color, line = shade(c, -0.35), skin = av.skin;
  const torso = 'M18 304C22 252 60 236 104 228Q150 246 196 228C240 236 278 252 282 304Z';
  let s = '';
  if (av.top === 'débardeur') {
    s += `<path d="${torso}" fill="${skin}" stroke="${shade(skin, -0.25)}" stroke-width="2"/><path d="M78 304V244Q86 236 98 236L112 248Q150 270 188 248L202 236Q214 236 222 244V304Z" fill="${c}" stroke="${line}" stroke-width="2.5"/>`;
    return s;
  }
  if (av.top === 'sweat capuche' && !pose.hood) s += `<path d="M88 234Q150 196 212 234Q150 256 88 234Z" fill="${shade(c, -0.2)}" stroke="${line}" stroke-width="2.5"/>`;
  s += `<path d="${torso}" fill="${c}" stroke="${line}" stroke-width="2.5"/>`;
  const id = nid('t');
  if (av.motif === 'rayures') s += `<clipPath id="${id}"><path d="${torso}"/></clipPath><g clip-path="url(#${id})" stroke="${c2}" stroke-width="7" opacity=".9">${[252, 268, 284, 300].map((yy) => `<path d="M0 ${yy}H300"/>`).join('')}</g>`;
  switch (av.top) {
    case 'sweat capuche': s += `<path d="M138 240L134 274M162 240L166 274" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><circle cx="134" cy="276" r="3" fill="${c2}"/><circle cx="166" cy="276" r="3" fill="${c2}"/>`; break;
    case 't-shirt': s += `<path d="M112 230Q150 254 188 230" stroke="${shade(c, -0.25)}" stroke-width="6" fill="none"/>`; break;
    case 'chemise': s += `<path d="M150 246L118 226L126 256Z M150 246L182 226L174 256Z" fill="${c2}" stroke="${line}" stroke-width="2"/><path d="M150 248V304" stroke="${line}" stroke-width="2"/>${[262, 280, 298].map((yy) => `<circle cx="150" cy="${yy}" r="2.4" fill="${line}"/>`).join('')}`; break;
    case 'polo': s += `<path d="M150 244L122 228L130 250Z M150 244L178 228L170 250Z" fill="${c}" stroke="${line}" stroke-width="2"/><path d="M150 244V272" stroke="${line}" stroke-width="2"/><circle cx="150" cy="256" r="2.2" fill="${c2}"/><circle cx="150" cy="268" r="2.2" fill="${c2}"/>`; break;
    case 'veste jean': s += `<path d="M118 232Q150 252 182 232L172 304H128Z" fill="${c2}"/><path d="M118 232L104 270L128 304M182 232L196 270L172 304" stroke="${line}" stroke-width="3" fill="none"/><path d="M70 270H100M200 270H230" stroke="#f5d08a" stroke-width="2" stroke-dasharray="4 3"/>`; break;
    case 'col roulé': s += `<path d="M120 236Q118 196 130 186H170Q182 196 180 236Q150 248 120 236Z" fill="${c}" stroke="${line}" stroke-width="2.5"/>${[134, 142, 150, 158, 166].map((xx) => `<path d="M${xx} 192V238" stroke="${line}" stroke-width="1.5" opacity=".6"/>`).join('')}`; break;
    case 'pull': s += `<path d="M112 230Q150 256 188 230" stroke="${c2}" stroke-width="8" fill="none"/><path d="M96 236L82 304M204 236L218 304" stroke="${line}" stroke-width="2" opacity=".6"/>`; break;
    case 'blazer': s += `<path d="M124 232Q150 250 176 232L162 304H138Z" fill="${c2}"/><path d="M124 232L108 262L140 304M176 232L192 262L160 304" fill="${c}" stroke="${line}" stroke-width="3"/>`; break;
    case 'maillot': s += `<path d="M118 230L150 262L182 230" stroke="${c2}" stroke-width="7" fill="none"/><text x="150" y="298" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="28" fill="${c2}">10</text>`; break;
    case 'salopette': s += `<path d="M112 230Q150 252 188 230" stroke="${shade(c, -0.2)}" stroke-width="5" fill="none"/><path d="M112 270H188V304H112Z" fill="${c2}" stroke="${shade(c2, -0.3)}" stroke-width="2.5"/><path d="M106 236L118 272M194 236L182 272" stroke="${c2}" stroke-width="9" stroke-linecap="round"/><circle cx="119" cy="272" r="3.5" fill="#f5d08a"/><circle cx="181" cy="272" r="3.5" fill="#f5d08a"/>`; break;
    case 'doudoune': s += `${[256, 276, 296].map((yy) => `<path d="M30 ${yy}Q150 ${yy + 10} 270 ${yy}" stroke="${line}" stroke-width="2.5" fill="none"/>`).join('')}<path d="M118 228Q150 246 182 228L180 212Q150 224 120 212Z" fill="${c}" stroke="${line}" stroke-width="2.5"/><path d="M150 240V304" stroke="${line}" stroke-width="2.5"/>`; break;
  }
  const m = {
    cœur: `<path d="M0 8C-14 -4 -9 -15 0 -8C9 -15 14 -4 0 8Z" fill="${c2}"/>`,
    étoile: `<path d="M0 -12L3.5 -3.5L12 -3L5 3L7 12L0 7L-7 12L-5 3L-12 -3L-3.5 -3.5Z" fill="${c2}"/>`,
    éclair: `<path d="M3 -14L-8 2H0L-4 14L9 -3H1Z" fill="${c2}"/>`,
    smiley: `<circle r="11" fill="${c2}"/><circle cx="-4" cy="-3" r="1.8" fill="${c}"/><circle cx="4" cy="-3" r="1.8" fill="${c}"/><path d="M-6 3Q0 9 6 3" stroke="${c}" stroke-width="2" fill="none"/>`,
    virgule: `<path d="M-12 4Q4 2 14 -8Q4 8 -10 8Q-14 7 -12 4Z" fill="${c2}"/>`,
  }[av.motif];
  if (m && !['chemise', 'blazer', 'salopette', 'maillot', 'veste jean'].includes(av.top)) s += `<g transform="translate(212 284)">${m}</g>`;
  return s;
}

function necklace(av) {
  const j = av.jewelColor;
  switch (av.necklace) {
    case 'chaîne': return `<path d="M124 232Q150 262 176 232" stroke="${j}" stroke-width="3" fill="none" stroke-dasharray="4 2"/>`;
    case 'perles': return `<path d="M122 232Q150 262 178 232" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="0.1 7" stroke-linecap="round"/>`;
    case 'cœur': return `<path d="M124 232Q150 256 176 232" stroke="${j}" stroke-width="2.5" fill="none"/><path transform="translate(150 252) scale(.7)" d="M0 8C-14 -4 -9 -15 0 -8C9 -15 14 -4 0 8Z" fill="${j}"/>`;
    case 'ras-du-cou': return `<path d="M130 206Q150 214 170 206" stroke="#111" stroke-width="6" fill="none"/>`;
    default: return '';
  }
}

// ------------------------------------------------------------------ couvre-chefs, lunettes, bijoux
function headwear(av, g) {
  const c = av.headwearColor, line = shade(c, -0.35), { w, h } = g, x = CX, y = CY;
  const dome = (top, bottom) => `M${x - w - 8} ${bottom}C${x - w - 8} ${top + 10} ${x - w * 0.5} ${top} ${x} ${top}C${x + w * 0.5} ${top} ${x + w + 8} ${top + 10} ${x + w + 8} ${bottom}Z`;
  const t = y - h - 16, b = y - h * 0.38;
  switch (av.headwear) {
    case 'casquette': return `<path d="${dome(t, b)}" fill="${c}" stroke="${line}" stroke-width="2.5"/><path d="M${x - w - 4} ${b}Q${x + 10} ${b - 8} ${x + w + 40} ${b + 6}Q${x + 10} ${b + 12} ${x - w - 4} ${b}Z" fill="${shade(c, -0.2)}" stroke="${line}" stroke-width="2.5"/><circle cx="${x}" cy="${t + 2}" r="4" fill="${line}"/>`;
    case 'casquette inversée': return `<path d="${dome(t, b)}" fill="${c}" stroke="${line}" stroke-width="2.5"/><path d="M${x - 26} ${t + 6}Q${x} ${t - 8} ${x + 26} ${t + 6}" stroke="${shade(c, -0.2)}" stroke-width="9" fill="none"/><path d="M${x - w - 8} ${b}H${x + w + 8}" stroke="${line}" stroke-width="3"/>`;
    case 'bonnet': return `<path d="${dome(t - 6, b + 4)}" fill="${c}" stroke="${line}" stroke-width="2.5"/><rect x="${x - w - 10}" y="${b - 12}" width="${2 * w + 20}" height="20" rx="8" fill="${shade(c, -0.15)}" stroke="${line}" stroke-width="2.5"/><circle cx="${x}" cy="${t - 10}" r="12" fill="${av.top2Color}" stroke="${shade(av.top2Color, -0.3)}" stroke-width="2"/>`;
    case 'bob': return `<path d="${dome(t, b)}" fill="${c}" stroke="${line}" stroke-width="2.5"/><path d="M${x - w - 10} ${b - 4}L${x - w - 26} ${b + 16}H${x + w + 26}L${x + w + 10} ${b - 4}Z" fill="${shade(c, -0.12)}" stroke="${line}" stroke-width="2.5"/>`;
    case 'bandeau': return `<path d="M${x - w - 2} ${y - h * 0.5}Q${x} ${y - h * 0.68} ${x + w + 2} ${y - h * 0.5}L${x + w + 1} ${y - h * 0.34}Q${x} ${y - h * 0.52} ${x - w - 1} ${y - h * 0.34}Z" fill="${c}" stroke="${line}" stroke-width="2"/>`;
    case 'bandana': return `<path d="${dome(t + 8, b + 2)}" fill="${c}" stroke="${line}" stroke-width="2.5"/>${[0, 1, 2, 3].map((i) => `<circle cx="${x - 34 + i * 22}" cy="${b - 22 + (i % 2) * 6}" r="3" fill="#fff" opacity=".8"/>`).join('')}<path d="M${x + w + 4} ${b - 4}L${x + w + 26} ${b + 6}L${x + w + 16} ${b + 20}Z" fill="${c}" stroke="${line}" stroke-width="2"/>`;
    case 'béret': return `<ellipse cx="${x - 8}" cy="${t + 12}" rx="${w + 18}" ry="20" fill="${c}" stroke="${line}" stroke-width="2.5" transform="rotate(-8 ${x} ${t})"/><rect x="${x - 6}" y="${t - 12}" width="5" height="10" fill="${line}"/>`;
    case 'durag': return `<path d="${dome(t + 8, b + 6)}" fill="${c}" stroke="${line}" stroke-width="2.5"/><path d="M${x - w} ${b + 2}Q${x} ${b - 10} ${x + w} ${b + 2}" stroke="${line}" stroke-width="2" fill="none"/>`;
    case 'turban': return `<path d="${dome(t - 10, b + 2)}" fill="${c}" stroke="${line}" stroke-width="2.5"/>${[0, 1, 2].map((i) => `<path d="M${x - w - 6} ${b - 6 - i * 16}Q${x} ${b - 30 - i * 14} ${x + w + 6} ${b - 10 - i * 18}" stroke="${line}" stroke-width="2" fill="none"/>`).join('')}`;
    case 'fleurs': return ['#ff6b9a', '#ffd166', '#c77dff', '#80ed99', '#ff8fab', '#4cc9f0'].map((fc, i) => {
      const a = Math.PI * (0.95 - i * 0.18), fx = x + Math.cos(a) * (w + 4), fy = y - h * 0.38 - Math.sin(a) * (h * 0.62);
      return `<circle cx="${f1(fx)}" cy="${f1(fy)}" r="10" fill="${fc}" stroke="#fff" stroke-width="2"/><circle cx="${f1(fx)}" cy="${f1(fy)}" r="3.5" fill="#ffd60a"/>`;
    }).join('');
    default: return '';
  }
}
function hijab(av, g, layer) {
  if (av.headwear !== 'hijab') return '';
  const c = av.headwearColor, line = shade(c, -0.35), { w, h } = g, x = CX, y = CY;
  if (layer === 'back') return `<path d="M${x - w - 22} ${y - 10}C${x - w - 24} ${y - h - 30} ${x + w + 24} ${y - h - 30} ${x + w + 22} ${y - 10}C${x + w + 30} ${y + 60} ${x + 90} ${y + 96} ${x + 120} 304H${x - 120}C${x - 90} ${y + 96} ${x - w - 30} ${y + 60} ${x - w - 22} ${y - 10}Z" fill="${c}" stroke="${line}" stroke-width="2.5"/>`;
  return `<path fill-rule="evenodd" d="M${x - w - 20} ${y}C${x - w - 22} ${y - h - 26} ${x + w + 22} ${y - h - 26} ${x + w + 20} ${y}V${y + 30}H${x - w - 20}Z M${x} ${y - h + 6}C${x + w * 0.85} ${y - h + 6} ${x + w - 2} ${y - h * 0.4} ${x + w - 2} ${y}V${y + 30}H${x - w + 2}V${y}C${x - w + 2} ${y - h * 0.4} ${x - w * 0.85} ${y - h + 6} ${x} ${y - h + 6}Z" fill="${c}" stroke="${line}" stroke-width="2"/>`;
}
function glasses(av, ey, ex, sun) {
  const style = sun ? 'sun' : av.glasses;
  if (style === 'aucune') return '';
  const col = sun ? '#111' : av.glassesColor, lens = sun ? '#151515' : '#ffffff', op = sun ? 0.95 : 0.18;
  const lensShape = (x) => {
    switch (style) {
      case 'rondes': return `<circle cx="${x}" cy="${ey}" r="14"/>`;
      case 'carrées': return `<rect x="${x - 15}" y="${ey - 13}" width="30" height="26" rx="5"/>`;
      case 'rectangulaires': return `<rect x="${x - 17}" y="${ey - 10}" width="34" height="20" rx="4"/>`;
      case 'aviateur': return `<path d="M${x - 16} ${ey - 9}H${x + 16}Q${x + 17} ${ey + 14} ${x} ${ey + 14}Q${x - 17} ${ey + 14} ${x - 16} ${ey - 9}Z"/>`;
      case 'papillon': return `<path d="M${x - 16} ${ey - 4}Q${x - 14} ${ey - 14} ${x + 4} ${ey - 11}Q${x + 20} ${ey - 16} ${x + 17} ${ey - 3}Q${x + 14} ${ey + 13} ${x} ${ey + 11}Q${x - 16} ${ey + 11} ${x - 16} ${ey - 4}Z"/>`;
      case 'demi-cerclées': return `<path d="M${x - 16} ${ey - 9}H${x + 16}V${ey + 2}Q${x} ${ey + 14} ${x - 16} ${ey + 2}Z"/>`;
      case 'grandes': return `<rect x="${x - 19}" y="${ey - 16}" width="38" height="32" rx="10"/>`;
      case 'sport': return `<path d="M${x - 20} ${ey - 8}H${x + 20}L${x + 16} ${ey + 10}H${x - 16}Z"/>`;
      default: return `<path d="M${x - 19} ${ey - 11}H${x + 19}L${x + 17} ${ey + 6}Q${x + 12} ${ey + 14} ${x} ${ey + 13}Q${x - 12} ${ey + 14} ${x - 17} ${ey + 6}Z"/>`; // soleil
    }
  };
  const sw = style === 'demi-cerclées' ? 2 : 4;
  return `<g fill="${lens}" fill-opacity="${op}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round">${lensShape(ex[0])}${lensShape(ex[1])}</g>
    <path d="M${ex[0] + 14} ${ey - 3}Q${CX} ${ey - 9} ${ex[1] - 14} ${ey - 3}M${ex[0] - 16} ${ey - 4}L${ex[0] - 30} ${ey - 2}M${ex[1] + 16} ${ey - 4}L${ex[1] + 30} ${ey - 2}" stroke="${col}" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${sun ? `<path d="M${ex[0] - 9} ${ey - 5}L${ex[0] - 3} ${ey + 4}M${ex[1] - 9} ${ey - 5}L${ex[1] - 3} ${ey + 4}" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>` : ''}`;
}
function ears(av, g) {
  if (av.headwear === 'hijab') return '';
  const r = { petites: [8, 11], moyennes: [10, 14], grandes: [12, 17], décollées: [14, 16], pointues: [10, 16] }[av.ears] || [10, 14];
  const out = av.ears === 'décollées' ? 6 : 0, line = shade(av.skin, -0.25);
  return [-1, 1].map((s) => {
    const x = CX + s * (g.w - 2 + out), y = CY + 4;
    const shape = av.ears === 'pointues'
      ? `<path d="M${x - s * 6} ${y - 12}L${x + s * 16} ${y - 26}L${x + s * 12} ${y + 6}Q${x + s * 6} ${y + 16} ${x - s * 4} ${y + 12}Z" fill="${av.skin}" stroke="${line}" stroke-width="2.5"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="${r[0]}" ry="${r[1]}" fill="${av.skin}" stroke="${line}" stroke-width="2.5"/><path d="M${x + s * 2} ${y - 6}Q${x + s * 6} ${y} ${x + s * 1} ${y + 6}" stroke="${line}" stroke-width="2" fill="none"/>`;
    return shape + earring(av, x, y + r[1] - 1);
  }).join('');
}
function earring(av, x, y) {
  const j = av.jewelColor;
  switch (av.earrings) {
    case 'puces': return `<circle cx="${x}" cy="${y}" r="3" fill="${j}" stroke="#fff" stroke-width="1"/>`;
    case 'anneaux': return `<circle cx="${x}" cy="${y + 7}" r="8" fill="none" stroke="${j}" stroke-width="2.6"/>`;
    case 'pendantes': return `<path d="M${x} ${y}V${y + 14}" stroke="${j}" stroke-width="2"/><path d="M${x} ${y + 12}l5 8l-5 8l-5 -8Z" fill="${j}"/>`;
    case 'perles': return `<circle cx="${x}" cy="${y + 3}" r="5" fill="#fbf7ef" stroke="#d9d2c3" stroke-width="1"/>`;
    default: return '';
  }
}
function piercing(av, ex, ey) {
  const j = av.jewelColor;
  switch (av.piercing) {
    case 'nez': return `<circle cx="${CX + 7}" cy="${CY + 28}" r="3.6" fill="none" stroke="${j}" stroke-width="2"/>`;
    case 'sourcil': return `<path d="M${ex[1] + 10} ${ey - 24}l3 8" stroke="${j}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${ex[1] + 10}" cy="${ey - 25}" r="2" fill="${j}"/><circle cx="${ex[1] + 13}" cy="${ey - 15}" r="2" fill="${j}"/>`;
    case 'lèvre': return `<circle cx="${CX + 8}" cy="${CY + 54}" r="3.4" fill="none" stroke="${j}" stroke-width="2"/>`;
    default: return '';
  }
}

// ------------------------------------------------------------------ mains et effets de pose
function hand(av, x, y, rot, kind, scale = 1) {
  const sk = av.skin, line = shade(sk, -0.3);
  const shapes = {
    fist: `<rect x="-17" y="-15" width="34" height="32" rx="12" fill="${sk}" stroke="${line}" stroke-width="2.5"/><path d="M-9 -15V-6M0 -15V-6M9 -15V-6" stroke="${line}" stroke-width="2"/>`,
    thumb: `<rect x="-17" y="-12" width="34" height="32" rx="12" fill="${sk}" stroke="${line}" stroke-width="2.5"/><path d="M-12 -2H6M-12 7H6" stroke="${line}" stroke-width="2"/><rect x="-14" y="-42" width="15" height="36" rx="7.5" fill="${sk}" stroke="${line}" stroke-width="2.5"/>`,
    palm: `<path d="M-15 16Q-19 -4 -14 -18Q-11 -24 -7 -18L-6 -26Q-3 -31 1 -26L2 -27Q6 -31 9 -26L10 -22Q14 -25 16 -19Q18 -2 14 16Z" fill="${sk}" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-6 -18V-6M2 -24V-6M10 -20V-6" stroke="${line}" stroke-width="1.6" opacity=".7"/><path d="M-15 4Q-28 -2 -26 -10Q-22 -12 -14 -4" fill="${sk}" stroke="${line}" stroke-width="2.5"/>`,
    point: `<rect x="-20" y="-6" width="40" height="34" rx="13" fill="${sk}" stroke="${line}" stroke-width="2.5"/><circle cx="0" cy="-8" r="13" fill="${sk}" stroke="${line}" stroke-width="2.5"/><path d="M-6 -14Q0 -18 6 -14" stroke="${line}" stroke-width="2" fill="none"/><path d="M-12 12H12" stroke="${line}" stroke-width="2"/>`,
    chin: `<rect x="-16" y="-10" width="32" height="30" rx="11" fill="${sk}" stroke="${line}" stroke-width="2.5"/><rect x="-10" y="-36" width="11" height="32" rx="5.5" fill="${sk}" stroke="${line}" stroke-width="2.5" transform="rotate(28)"/>`,
  };
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${shapes[kind]}</g>`;
}
function sleeve(av, x1, y1, x2, y2, wdt = 30) {
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${shade(av.topColor, -0.35)}" stroke-width="${wdt + 5}" stroke-linecap="round"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${av.topColor}" stroke-width="${wdt}" stroke-linecap="round"/>`;
}
const heartP = (x, y, s, c = '#ff2d55') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 9C-15 -3 -10 -15 0 -7C10 -15 15 -3 0 9Z" fill="${c}" stroke="#7a0a1f" stroke-width="1.2"/>`;
const label = (x, y, t, size, fill, rot = 0) => `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="#000" stroke-width="1" paint-order="stroke">${t}</text>`;

// ------------------------------------------------------------------ poses
// Même sens que les 16 vignettes de la planche : les intentions du moteur restent valables.
export const POSES = {
  0: { eyes: 'open', brows: 'neutral', mouth: 'smile', tilt: 0 }, // portrait (éditeur)
  1: { eyes: 'open', brows: 'skeptic', mouth: 'smirkTeeth', tilt: 4 },
  2: { eyes: 'halfLid', brows: 'neutral', mouth: 'flat', tilt: -6, noHat: true },
  3: { eyes: 'happy', brows: 'raised', mouth: 'laugh', tilt: -5 },
  4: { eyes: 'open', brows: 'neutral', mouth: 'flat', tilt: 3, sun: true },
  5: { eyes: 'wide', brows: 'high', mouth: 'O', tilt: 0 },
  6: { eyes: 'angry', brows: 'angry', mouth: 'frown', tilt: 0 },
  7: { eyes: 'halfLid', brows: 'sad', mouth: 'flat', tilt: 9 },
  8: { eyes: 'wink', brows: 'neutral', mouth: 'kiss', tilt: -4 },
  9: { eyes: 'lookUp', brows: 'skeptic', mouth: 'flatSide', tilt: -5 },
  10: { eyes: 'halfLid', brows: 'raised', mouth: 'smirk', tilt: 5 },
  11: { eyes: 'squeeze', brows: 'worried', mouth: 'clench', tilt: 0 },
  12: { eyes: 'halfLid', brows: 'angry', mouth: null, tilt: 0, hood: true, noHat: true },
  13: { eyes: 'angry', brows: 'focus', mouth: 'flat', tilt: -3 },
  14: { eyes: 'closed', brows: 'neutral', mouth: 'smallO', tilt: 10 },
  15: { eyes: 'halfLid', brows: 'skeptic', mouth: 'smirk', tilt: -3 },
  16: { eyes: 'heart', brows: 'raised', mouth: 'O', tilt: 0 },
};

function backFx(av, id) {
  if (id === 6) return `<g opacity=".95">${[[40, 300, 1], [260, 300, -1]].map(([x, y, s]) => `<path d="M${x - 34} ${y}Q${x - 40} ${y - 60} ${x - 10} ${y - 110}Q${x - 8} ${y - 70} ${x + s * 6} ${y - 60}Q${x + 10} ${y - 100} ${x + 24} ${y - 130}Q${x + 44} ${y - 60} ${x + 34} ${y}Z" fill="#c1121f"/><path d="M${x - 20} ${y}Q${x - 20} ${y - 40} ${x} ${y - 70}Q${x + 6} ${y - 40} ${x + 20} ${y - 60}Q${x + 26} ${y - 30} ${x + 20} ${y}Z" fill="#ff4d00"/>`).join('')}</g>`;
  if (id === 13) return `<circle cx="150" cy="140" r="120" fill="#6d28d9" opacity=".18"/>`;
  return '';
}
function frontFx(av, id, g) {
  const ey = CY - 2;
  switch (id) {
    case 1: return sleeve(av, 44, 330, 70, 262, 36) + hand(av, 78, 236, -8, 'thumb', 1.5) + `<path d="M24 196l14 8M20 214l16 2" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
    case 2: return `<path d="M42 64L50 34L66 52L80 26L94 52L110 34L114 64Z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
    case 3: return label(244, 168, 'HA', 34, '#a78bfa', -8) + label(254, 206, 'HA', 34, '#a78bfa', -8) + `<path d="M${CX - 44} ${ey + 8}q-4 10 0 14q4 -4 0 -14M${CX + 44} ${ey + 8}q-4 10 0 14q4 -4 0 -14" fill="#7cc6ff"/><path d="M58 178h12M64 172v12" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/>`;
    case 4: return sleeve(av, 270, 320, 248, 240) + hand(av, 232, 150, -24, 'palm', 0.9) + `<path d="M262 36l5 13l13 5l-13 5l-5 13l-5 -13l-13 -5l13 -5Z" fill="#fff"/>`;
    case 5: case 16: {
      const fx = sleeve(av, 54, 320, 92, 236) + sleeve(av, 246, 320, 208, 236) + hand(av, CX - g.w + 6, CY + 40, 18, 'palm') + hand(av, CX + g.w - 6, CY + 40, -18, 'palm');
      return id === 5 ? fx + label(250, 70, '!?', 44, '#fff', 8) : fx + heartP(40, 70, 1.6) + heartP(262, 64, 1.3) + heartP(28, 150, 1.1) + heartP(272, 150, 1.4);
    }
    case 6: return `<g transform="translate(${CX + 40} ${CY - g.h + 6})" stroke="#e00" stroke-width="5" stroke-linecap="round"><path d="M-12 -4Q-4 -4 -4 -12M12 -4Q4 -4 4 -12M-12 4Q-4 4 -4 12M12 4Q4 4 4 12" fill="none"/></g>`;
    case 7: return sleeve(av, 40, 320, 84, 236) + hand(av, CX - g.w + 10, CY + 46, 20, 'palm') + `<path d="M246 46a10 10 0 1 1 -2 8a16 16 0 1 0 6 -14a22 22 0 1 1 -10 20" stroke="#fff" stroke-width="3" fill="none"/>`;
    case 8: return heartP(250, 196, 2);
    case 9: return sleeve(av, 70, 320, 120, 250) + hand(av, CX - 8, CY + g.h + 2, 0, 'chin') + label(252, 86, '?', 64, '#fff', 8);
    case 10: return sleeve(av, 40, 320, 52, 280) + sleeve(av, 260, 320, 248, 280) + hand(av, 44, 262, -70, 'palm') + hand(av, 256, 262, 70, 'palm') + `<path d="M24 222l10 12M40 214l4 14M276 222l-10 12M260 214l-4 14" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`;
    case 11: return sleeve(av, 30, 320, 74, 150) + sleeve(av, 270, 320, 226, 150) + hand(av, CX - g.w - 2, CY - g.h * 0.45, 30, 'palm') + hand(av, CX + g.w + 2, CY - g.h * 0.45, -30, 'palm')
      + `<path d="M${CX + g.w + 16} ${CY - 10}q-6 10 0 14q6 -4 0 -14" fill="#7cc6ff"/><path d="M60 20v26M70 16v32M230 20v26M240 16v32" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    case 12: return `<path d="M210 40L216 16L228 30L238 10L248 30L260 16L264 40Z" fill="none" stroke="#a78bfa" stroke-width="4" stroke-linejoin="round"/>`;
    case 13: return `<g transform="translate(44 230)" fill="none" stroke="#fff" stroke-width="3.5"><path d="M-30 -14H30Q42 -14 44 2Q46 22 32 22Q24 22 18 10H-18Q-24 22 -32 22Q-46 22 -44 2Q-42 -14 -30 -14Z"/><path d="M-22 -4v12M-28 2h12"/><circle cx="20" cy="-2" r="2.5" fill="#fff"/><circle cx="27" cy="5" r="2.5" fill="#fff"/></g>`;
    case 14: return `<g transform="translate(150 300)"><path d="M-70 0Q-74 -60 -40 -70L-46 -96L-22 -76Q0 -82 22 -76L46 -96L40 -70Q74 -60 70 0Z" fill="#141414" stroke="#3b3b3b" stroke-width="3"/><circle cx="-18" cy="-44" r="4" fill="#ddd"/><circle cx="18" cy="-44" r="4" fill="#ddd"/><path d="M-6 -34q6 6 12 0" stroke="#ddd" stroke-width="2" fill="none"/></g>`
      + sleeve(av, 40, 330, 110, 270) + sleeve(av, 260, 330, 190, 270) + label(240, 60, 'Z', 30, '#fff', 8) + label(262, 36, 'Z', 22, '#fff', 8) + label(278, 18, 'z', 16, '#fff', 8);
    case 15: return sleeve(av, 250, 330, 170, 268, 40) + hand(av, 146, 250, 0, 'point', 1.7);
    default: return '';
  }
}

// ------------------------------------------------------------------ rendu
/** Sommet du crâne (pour les chapeaux de saison), en tenant compte de l'inclinaison. */
export function hatAnchor(av0, id) {
  const av = normalizeAvatar(av0), p = POSES[id], g = geom(av);
  if (!p || p.noHat) return null;
  const V = av.hairTop === 'chauve' ? 0 : av.hairTop === 'afro' ? (VOL[av.hairVol] ?? 14) + 30 : (VOL[av.hairVol] ?? 14) * 0.8;
  const top = CY - g.h - V;
  const a = (p.tilt * Math.PI) / 180, dx = CX - PIVOT[0], dy = top - PIVOT[1];
  return [Math.round(PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a)), Math.round(PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a) - 4), p.tilt];
}

function background(bg) {
  if (bg.startsWith('grad:')) {
    const [, a, b] = bg.split(':'), id = nid('g');
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="300" fill="url(#${id})"/>`;
  }
  return `<rect width="300" height="300" fill="${bg}"/>`;
}

/** SVG complet d'une pose (1..16) pour un avatar. */
export function renderPose(av0, id = 1, { size = 300, bg = true } = {}) {
  const av = normalizeAvatar(av0), p = POSES[id] || POSES[1], g = geom(av);
  const hairC = av.hairColor, hairLine = shade(hairC, -0.4), skinLine = shade(av.skin, -0.25);
  const { y: ey, xs: ex } = eyePositions(av, g);
  const hood = p.hood, hijabOn = av.headwear === 'hijab';
  const showHair = !hood && !hijabOn;
  const tex = av.hairTop === 'piques' ? 'pointes' : ['boucles', 'décoiffé'].includes(av.hairTop) && av.hairTex === 'lisse' ? 'bouclé' : av.hairTop === 'rasé' ? 'lisse' : av.hairTex;

  let back = '';
  if (showHair) for (const sh of hairBackShapes(av, g)) back += `<path d="${texturedPath(sh, av.hairTex)}" fill="${hairC}" stroke="${hairLine}" stroke-width="2.5"/>`;

  const neck = `<path d="M128 170V236Q150 250 172 236V170Z" fill="${av.skin}" stroke="${skinLine}" stroke-width="2.5"/><path d="M128 ${CY + g.h - 6}Q150 ${CY + g.h + 16} 172 ${CY + g.h - 6}V${CY + g.h + 14}Q150 ${CY + g.h + 22} 128 ${CY + g.h + 14}Z" fill="${shade(av.skin, -0.18)}"/>`;

  // Tête (inclinable)
  let head = '';
  if (hood) {
    const c = av.topColor, line = shade(c, -0.35);
    head += `<path d="M${CX - g.w - 34} 250C${CX - g.w - 44} ${CY - g.h - 50} ${CX + g.w + 44} ${CY - g.h - 50} ${CX + g.w + 34} 250Z" fill="${c}" stroke="#a78bfa" stroke-width="3"/>`;
    head += `<path d="M${CX - g.w - 14} 220C${CX - g.w - 20} ${CY - g.h - 26} ${CX + g.w + 20} ${CY - g.h - 26} ${CX + g.w + 14} 220Z" fill="${shade(c, -0.45)}"/>`;
  }
  head += hijab(av, g, 'back');
  if (!hood) head += ears(av, g);
  const sk = nid('s'), fp = facePath(g);
  head += `<defs><radialGradient id="${sk}" cx=".45" cy=".42" r=".7"><stop offset="0" stop-color="${shade(av.skin, 0.12)}"/><stop offset=".6" stop-color="${av.skin}"/><stop offset="1" stop-color="${shade(av.skin, -0.18)}"/></radialGradient></defs>`;
  head += `<path d="${fp}" fill="url(#${sk})" stroke="${skinLine}" stroke-width="2.2"/>`;
  // ombre portée des cheveux sur le front + ombre sous la mâchoire
  if (showHair && av.hairTop !== 'chauve' && av.hairTop !== 'rasé') {
    const cl = nid('c');
    head += `<clipPath id="${cl}"><path d="${fp}"/></clipPath><g clip-path="url(#${cl})"><path d="M${CX - g.w - 10} ${CY - g.h * 0.55}Q${CX} ${CY - g.h * 0.1} ${CX + g.w + 10} ${CY - g.h * 0.55}V${CY - g.h - 20}H${CX - g.w - 10}Z" fill="${shade(av.skin, -0.3)}" opacity=".35"/></g>`;
  }
  if (av.cheeks !== 'aucune' || p.eyes === 'heart' || p.mouth === 'kiss') {
    const o = av.cheeks === 'très rosées' ? 0.55 : 0.32;
    head += ex.map((x) => `<ellipse cx="${x + (x < CX ? -6 : 6)}" cy="${CY + 26}" rx="12" ry="7" fill="#ff6b81" opacity="${o}"/>`).join('');
  }
  if (!hood) head += hijab(av, g, 'front');
  head += freckles(av, ex);
  if (av.dimples === 'oui') head += `<path d="M${CX - 24} ${CY + 46}q-3 3 0 6M${CX + 24} ${CY + 46}q3 3 0 6" stroke="${skinLine}" stroke-width="2" fill="none"/>`;
  if (av.mole !== 'aucun') { const [mx, my] = { joue: [CX + 30, CY + 30], lèvre: [CX + 16, CY + 40], œil: [ex[1] + 14, ey + 14] }[av.mole]; head += `<circle cx="${mx}" cy="${my}" r="2.6" fill="#3b2418"/>`; }
  head += facialHair(av, g);
  head += nose(av);
  head += `<ellipse cx="${CX + 3}" cy="${CY + 18}" rx="2.4" ry="6" fill="#fff" opacity=".22"/>`; // reflet de l'arête du nez
  head += mouth(av, g, p.mouth);
  // yeux
  const modes = p.eyes === 'wink' ? ['open', 'happy'] : [p.eyes, p.eyes];
  if (!p.sun) head += ex.map((x, i) => eye(av, x, ey, i ? 1 : -1, modes[i])).join('');
  head += ex.map((x, i) => brow(av, x, ey - 20 - av.eyeSize, i ? 1 : -1, p.brows)).join('');
  head += piercing(av, ex, ey);
  if (showHair) {
    const top = hairTopPoints(av, g);
    if (top) {
      const d = texturedPath(top, tex), id = nid('h');
      const shaved = ['rasé', 'dégradé', 'iroquoise'].includes(av.hairTop);
      if (shaved && av.hairTop !== 'rasé') {
        const cap = [[CX - g.w - 1, CY - 2], [CX - g.w - 2, CY - g.h * 0.45], [CX - g.w * 0.7, CY - g.h - 2], [CX, CY - g.h - 3], [CX + g.w * 0.7, CY - g.h - 2], [CX + g.w + 2, CY - g.h * 0.45], [CX + g.w + 1, CY - 2], [CX + g.w - 8, CY - g.h * 0.5], [CX, CY - g.h * 0.62], [CX - g.w + 8, CY - g.h * 0.5]];
        head += `<path d="${texturedPath(cap, 'lisse')}" fill="${hairC}" opacity="${av.hairTop === 'iroquoise' ? 0.25 : 0.55}"/>`;
      }
      const hg = nid('hg');
      head += `<defs><linearGradient id="${hg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(hairC, 0.06)}"/><stop offset="1" stop-color="${shade(hairC, -0.3)}"/></linearGradient></defs>`;
      head += `<path d="${d}" fill="url(#${hg})" stroke="${hairLine}" stroke-width="2.5" ${av.hairTop === 'rasé' ? 'opacity=".85"' : ''}/>`;
      if (!['rasé', 'chauve'].includes(av.hairTop)) {
        const hc = nid('hc'), lt = shade(hairC, hairC === '#0F0D0C' || hairC === '#1E1916' ? 0.3 : 0.35);
        const strands = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((t, i) => {
          const x0 = CX + t * g.w, y0 = CY - g.h - 6 - (i % 2) * 8;
          return `M${f1(x0 - 6)} ${f1(y0)}q${8 + t * 6} 10 ${4 + t * 10} 22`;
        }).join('');
        head += `<clipPath id="${hc}"><path d="${d}"/></clipPath><g clip-path="url(#${hc})" stroke="${lt}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"><path d="${strands}"/></g>`;
      }
      if (av.highlights !== 'aucune') head += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" stroke="${av.highlights}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"><path d="M${CX - 30} ${CY - g.h - 30}Q${CX - 40} ${CY - g.h + 10} ${CX - 44} ${CY - 20}"/><path d="M${CX + 10} ${CY - g.h - 30}Q${CX + 6} ${CY - g.h + 10} ${CX + 2} ${CY - g.h * 0.5}"/><path d="M${CX + 40} ${CY - g.h - 20}Q${CX + 46} ${CY - g.h + 20} ${CX + 48} ${CY - 20}"/></g>`;
      if (tex === 'lisse' || tex === 'ondulé') head += `<path d="M${CX - 20} ${CY - g.h - 4}Q${CX - 30} ${CY - g.h * 0.75} ${CX - 40} ${CY - g.h * 0.55}M${CX + 14} ${CY - g.h - 6}Q${CX + 24} ${CY - g.h * 0.8} ${CX + 36} ${CY - g.h * 0.6}" stroke="${hairLine}" stroke-width="2" fill="none" opacity=".55"/>`;
    }
    head += headwear(av, g);
  }
  if (hood && av.hairTop !== 'chauve') head += `<path d="${texturedPath([[CX - 44, CY - g.h * 0.55], [CX - 10, CY - g.h - 6], [CX + 44, CY - g.h * 0.55], [CX + 30, CY - g.h * 0.3], [CX, CY - g.h * 0.42], [CX - 30, CY - g.h * 0.3]], av.hairTex)}" fill="${hairC}" stroke="${hairLine}" stroke-width="2"/>`;
  if (p.sun) head += glasses(av, ey, ex, true);
  else if (!hood) head += glasses(av, ey, ex, false);
  if (id === 13) {
    head += `<path d="M${CX - g.w - 8} ${CY}C${CX - g.w - 14} ${CY - g.h - 40} ${CX + g.w + 14} ${CY - g.h - 40} ${CX + g.w + 8} ${CY}" stroke="#1d1b24" stroke-width="10" fill="none"/>`;
    head += [-1, 1].map((s) => `<rect x="${CX + s * (g.w + 6) - 13}" y="${CY - 16}" width="26" height="40" rx="11" fill="#1d1b24" stroke="#8b5cf6" stroke-width="3"/>`).join('');
  }
  if (id === 12) head += `<path d="M${CX - 46} ${CY + 18}Q${CX} ${CY + 6} ${CX + 46} ${CY + 18}Q${CX + 50} ${CY + 70} ${CX} ${CY + g.h + 6}Q${CX - 50} ${CY + 70} ${CX - 46} ${CY + 18}Z" fill="#111" stroke="#333" stroke-width="2"/>`;
  const tilted = `<g transform="rotate(${p.tilt} ${PIVOT[0]} ${PIVOT[1]})">${head}</g>`;

  const fx = frontFx(av, id, g);

  // halo violet autour du personnage, comme l'éclairage néon de la planche
  const glow = nid('gl');
  const glowDef = `<defs><filter id="${glow}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="2" result="d"/><feFlood flood-color="#8b5cf6" flood-opacity=".75"/><feComposite in2="d" operator="in" result="g"/><feGaussianBlur in="g" stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  const body = `${bg ? background(av.bg) : ''}${glowDef}${backFx(av, id)}<g filter="url(#${glow})">${back}${hijabOn ? '' : neck}${clothing(av, p)}${hijabOn ? '' : necklace(av)}${braids(av, g, hairC)}${locks(av, g, hairC)}${tilted}</g>${fx}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 300 300">${body}</svg>`;
}
