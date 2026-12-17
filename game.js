'use strict';
// Les Ruines d'Émeraude : plateforme 2D dans des ruines de jungle aux cascades.
// Tout le décor est peint par le code au chargement (aucune image externe).
const cv = document.getElementById('c'), X = cv.getContext('2d');
const $ = id => document.getElementById(id);
const T = 48, ROWS = 13, VH = 470;               // taille d'une case, lignes du niveau, hauteur de vue (unités monde)
let DPR = Math.min(devicePixelRatio || 1, 2), SW = 0, SH = 0, S = 1, VW = 0;
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- niveaux
// Morceaux de niveau alignés en bas (la dernière ligne est la ligne 12).
// # sol de pierre  = pierre flottante  c pierre qui s'écroule  o pièce  C cristal
// b scarabée  ^ pics  F drapeau  E porte du temple  S départ
const CH = {
  start: ['S..o.o.o....', '############', '############', '############'],
  flat: ['..o..o..', '########', '########', '########'],
  stones: ['.o.o.o.o.o.', '...........', '##.c.c.c.##', '##.......##', '##.......##'],
  stones2: ['.o.o.o.o.o.o.o.', '...............', '##c=c.c=c.c=c##', '##...........##', '##...........##'],
  beetle: ['.o...o..', '....b...', '########', '########', '########'],
  beetle2: ['..o.o.o..', '.=======.', '.........', '..b...b..', '#########', '#########', '#########'],
  steps: ['......o.o...', '....=====...', '..o.o.......', '.====.......', '............', '############', '############', '############'],
  high: ['....oCo...', '..######..', '..######..', '##########', '##########', '##########'],
  pit: ['....o....', '...===...', '##.....##', '##.....##', '##.....##'],
  spikes: ['..o.o.o..', '...^^^...', '#########', '#########', '#########'],
  check: ['..C.....', '....F.o.', '########', '########', '########'],
  end: ['..o.o.......', '.......E....', '############', '############', '############'],
};
const STAGES = [
  { n: '1-1 : PORTE DE LA JUNGLE', p: ['start', 'flat', 'stones', 'beetle', 'steps', 'check', 'high', 'spikes', 'beetle', 'pit', 'flat', 'end'] },
  { n: '1-2 : AQUEDUC OUBLIÉ', p: ['start', 'beetle', 'stones2', 'steps', 'beetle2', 'check', 'pit', 'spikes', 'high', 'stones', 'beetle2', 'end'] },
  { n: '2-1 : RUINES DES CASCADES', p: ['start', 'spikes', 'stones2', 'beetle2', 'pit', 'check', 'steps', 'stones2', 'beetle2', 'spikes', 'high', 'stones', 'flat', 'end'] },
];
function buildLevel(i) {
  const cols = [];
  for (const k of STAGES[i].p) {
    const ch = CH[k], w = Math.max(...ch.map(r => r.length));
    const rows = Array(ROWS - ch.length).fill('').concat(ch);
    for (let x = 0; x < w; x++) cols.push(rows.map(r => r[x] || '.'));
  }
  return cols; // cols[x][y]
}

// ---------------------------------------------------------------- état
const L = { i: 0, W: 0, g: null, coins: [], gems: [], bugs: [], spikes: [], flags: [], crum: [], gate: null };
const P = { x: 0, y: 0, vx: 0, vy: 0, w: 28, h: 56, gr: false, face: 1, ph: 0, coy: 0, buf: 0, inv: 0, dash: 0, en: 60, hp: 4, cx: 0, cy: 0, land: 0 };
const G = { score: 0, coins: 0, lives: 3, run: false, t: 0, cam: { x: 0, y: 0 }, won: false, sv: { un: 1, best: 0 } };
try { Object.assign(G.sv, JSON.parse(localStorage.getItem('ruines') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('ruines', JSON.stringify(G.sv)); } catch (e) {} };
// partie en cours : sauvegardée en continu, pour la retrouver même après avoir fermé l'appli ou l'onglet
let live = false; // vrai quand une partie est en cours (pas finie, pas perdue)
function snap() {
  if (!live || !L.g) return;
  try { localStorage.setItem('ruines_run', JSON.stringify({ i: L.i, score: G.score, lives: G.lives, coins: G.coins, hp: P.hp, en: P.en, x: P.x, y: P.y, cx: P.cx, cy: P.cy, face: P.face,
    co: L.coins.map(o => [o.x, o.y]), ge: L.gems.map(o => [o.x, o.y]), bu: L.bugs.filter(b => !b.dead).map(b => [b.x, b.y, b.vx]), fl: L.flags.map(f => f.on ? 1 : 0) })); } catch (e) {}
}
function dropRun() { live = false; try { localStorage.removeItem('ruines_run'); } catch (e) {} }
function savedRun() { try { const r = JSON.parse(localStorage.getItem('ruines_run') || 'null'); return r && STAGES[r.i] ? r : null; } catch (e) { return null; } }
function resume() {
  const r = savedRun(); if (!r) return;
  loadLevel(r.i); G.score = r.score; G.lives = r.lives; G.coins = r.coins; P.hp = r.hp; P.en = r.en; P.cx = r.cx; P.cy = r.cy;
  L.coins = r.co.map(([x, y]) => ({ x, y, t: rnd() * 6 })); L.gems = r.ge.map(([x, y]) => ({ x, y, t: rnd() * 6 }));
  L.bugs = r.bu.map(([x, y, vx]) => ({ x, y, vx, ph: rnd() * 6, dead: 0 })); L.flags.forEach((f, k) => f.on = !!r.fl[k]);
  P.x = r.x; P.y = r.y; P.face = r.face || 1; P.vx = P.vy = 0; P.inv = 1.5; G.cam.x = Math.max(0, Math.min(L.W * T - VW, P.x - VW * .38)); camY(true);
  live = true; hud(true); $('ov').classList.add('hide'); G.run = true; last = performance.now(); loop();
}
setInterval(() => { if (G.run) snap(); }, 1500);
addEventListener('pagehide', snap);

const solid = (cx, cy) => {
  if (cx < 0 || cx >= L.W) return true;
  if (cy < 0 || cy >= ROWS) return false;
  const v = L.g[cx][cy];
  return v === '#' || v === '=' || (v === 'c');
};

function loadLevel(i) {
  L.i = i; L.g = buildLevel(i); L.W = L.g.length;
  L.coins = []; L.gems = []; L.bugs = []; L.spikes = []; L.flags = []; L.crum = []; L.gate = null;
  for (let x = 0; x < L.W; x++) for (let y = 0; y < ROWS; y++) {
    const v = L.g[x][y], px = x * T, py = y * T;
    if (v === 'o') { L.coins.push({ x: px + T / 2, y: py + T / 2, t: rnd() * 6 }); L.g[x][y] = '.'; }
    else if (v === 'C') { L.gems.push({ x: px + T / 2, y: py + T / 2 + 4, t: rnd() * 6 }); L.g[x][y] = '.'; }
    else if (v === 'b') { L.bugs.push({ x: px + T / 2, y: py + T, vx: -55, ph: rnd() * 6, dead: 0 }); L.g[x][y] = '.'; }
    else if (v === '^') { L.spikes.push({ x: px, y: py }); L.g[x][y] = '.'; }
    else if (v === 'F') { L.flags.push({ x: px + T / 2, y: py + T, on: false }); L.g[x][y] = '.'; }
    else if (v === 'E') { L.gate = { x: px + T / 2, y: py + T }; L.g[x][y] = '.'; }
    else if (v === 'S') { P.cx = px + T / 2; P.cy = py + T; L.g[x][y] = '.'; }
    else if (v === 'c') L.crum.push({ x, y, t: -1, fy: 0, vy: 0, st: 0 });
  }
  TC.clear(); G.won = false; G.coins = 0; P.hp = 4; P.en = 60;
  spawn(); hud(true);
}
function spawn() {
  P.x = P.cx; P.y = P.cy; P.vx = P.vy = 0; P.inv = 1; P.dash = 0; P.face = 1;
  G.cam.x = Math.max(0, P.x - VW * .35); camY(true);
}

// ---------------------------------------------------------------- dessin : utilitaires de peinture
function blob(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; }
function shade(hex, f) { // assombrit (f<1) ou éclaircit (f>1) une couleur
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = v => Math.max(0, Math.min(255, f > 1 ? v + (255 - v) * (f - 1) : v * f)) | 0;
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
// falaise peinte : polygone + strates de blocs + mousse
function cliff(c, x0, w, top, bot, col, haze, sd) {
  const pts = []; seed = sd;
  for (let x = 0; x <= w; x += w / 14) pts.push([x0 + x + rr(-w * .03, w * .03), top + rr(-.08, .08) * w * .4]);
  const gr = c.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, shade(col, 1.12)); gr.addColorStop(1, shade(col, .7));
  c.fillStyle = gr; c.beginPath(); c.moveTo(x0, bot);
  for (const p of pts) c.lineTo(p[0], p[1]);
  c.lineTo(x0 + w, bot); c.closePath(); c.fill();
  c.save(); c.clip();
  // blocs de roche
  for (let i = 0; i < w * (bot - top) / 900; i++) {
    const bx = x0 + rnd() * w, by = top + rnd() * (bot - top), bw = rr(14, 46) * (w / 300), bh = bw * rr(.35, .7);
    c.globalAlpha = rr(.08, .22); c.fillStyle = rnd() < .5 ? shade(col, 1.35) : shade(col, .55);
    c.fillRect(bx, by, bw, bh);
  }
  // fissures verticales
  c.strokeStyle = shade(col, .45); c.lineWidth = Math.max(1, w / 260);
  for (let i = 0; i < w / 40; i++) { c.globalAlpha = rr(.15, .35); const fx = x0 + rnd() * w; let fy = top + rnd() * (bot - top) * .5; c.beginPath(); c.moveTo(fx, fy); for (let k = 0; k < 5; k++) { fy += rr(8, 30); c.lineTo(fx + rr(-6, 6), fy); } c.stroke(); }
  // mousse et lianes
  for (let i = 0; i < w / 10; i++) { const p = pts[(rnd() * pts.length) | 0]; blob(c, p[0] + rr(-20, 20), p[1] + rr(0, 30), rr(4, 16) * w / 400, rnd() < .5 ? '#4d7a2c' : '#6d9a38', rr(.35, .8)); }
  c.strokeStyle = '#3f6a26';
  for (let i = 0; i < w / 60; i++) { const p = pts[(rnd() * pts.length) | 0]; c.globalAlpha = .7; c.lineWidth = Math.max(1, w / 400); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + rr(-10, 10), p[1] + 40, p[0] + rr(-6, 6), p[1] + rr(40, 140)); c.stroke(); }
  c.globalAlpha = 1;
  // brume atmosphérique
  if (haze > 0) { const hz = c.createLinearGradient(0, top, 0, bot); hz.addColorStop(0, `rgba(214,236,236,${haze})`); hz.addColorStop(1, `rgba(214,236,236,${haze * .5})`); c.fillStyle = hz; c.fillRect(x0, top - 60, w, bot - top + 60); }
  c.restore();
}
function tree(c, x, y, s, col, a) { // arbre de jungle arrondi
  c.globalAlpha = a; c.fillStyle = '#5a4128'; c.fillRect(x - s * .06, y - s * .55, s * .12, s * .55);
  for (let i = 0; i < 7; i++) blob(c, x + rr(-.35, .35) * s, y - s * rr(.55, .95), s * rr(.18, .3), i % 2 ? col : shade(col, 1.2), a);
  c.globalAlpha = 1;
}
function palm(c, x, y, s, col, a) {
  c.globalAlpha = a; c.strokeStyle = '#6b5232'; c.lineWidth = s * .05; c.lineCap = 'round';
  const tx = x + s * .25, ty = y - s;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * .05, y - s * .6, tx, ty); c.stroke();
  for (let i = 0; i < 8; i++) {
    const an = -Math.PI / 2 + (i - 3.5) * .42, L2 = s * rr(.45, .6), ex = tx + Math.cos(an) * L2 * 1.2, ey = ty + Math.sin(an) * L2 * .55 + L2 * .35;
    c.fillStyle = i % 2 ? col : shade(col, 1.18); c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo((tx + ex) / 2 + Math.sin(an) * s * .12, (ty + ey) / 2 - s * .18, ex, ey);
    c.quadraticCurveTo((tx + ex) / 2 - Math.sin(an) * s * .05, (ty + ey) / 2 - s * .02, tx, ty); c.fill();
  }
  c.globalAlpha = 1;
}
function arches(c, x, y, w, h, n, col) { // aqueduc à arches
  c.fillStyle = col; c.fillRect(x, y, w, h * .22);
  const aw = w / n;
  for (let i = 0; i < n; i++) {
    const ax = x + i * aw;
    c.fillStyle = col; c.fillRect(ax, y, aw * .22, h); c.fillRect(ax + aw * .78, y, aw * .22, h);
    c.beginPath(); c.moveTo(ax, y + h * .22); c.lineTo(ax + aw, y + h * .22); c.lineTo(ax + aw, y + h * .45);
    c.arc(ax + aw / 2, y + h * .45, aw * .28, 0, Math.PI, true); c.lineTo(ax, y + h * .45); c.fill();
  }
  c.globalAlpha = .25; c.fillStyle = '#fff'; c.fillRect(x, y, w, h * .04); c.globalAlpha = .2; c.fillStyle = '#000';
  for (let i = 0; i < n; i++) c.fillRect(x + i * aw + aw * .78, y + h * .22, aw * .05, h * .78);
  c.globalAlpha = 1;
  for (let i = 0; i < n * 3; i++) blob(c, x + rnd() * w, y + rr(0, h * .3), rr(3, 10) * w / 500, '#5d8a34', .6);
}
function temple(c, x, y, s, col) { // tour de temple à étages
  for (let k = 0; k < 5; k++) {
    const w = s * (1 - k * .16), h = s * .26;
    const yy = y - k * h;
    c.fillStyle = shade(col, 1 - k * .04); c.fillRect(x - w / 2, yy - h, w, h);
    c.fillStyle = shade(col, .6); for (let j = 0; j < 3; j++) c.fillRect(x - w * .3 + j * w * .25, yy - h * .75, w * .1, h * .5);
    c.fillStyle = shade(col, 1.25); c.fillRect(x - w / 2 - 3, yy - h, w + 6, h * .1);
  }
  c.fillStyle = shade(col, 1.1); c.beginPath(); c.moveTo(x - s * .18, y - s * 1.3); c.lineTo(x, y - s * 1.55); c.lineTo(x + s * .18, y - s * 1.3); c.fill();
  for (let i = 0; i < 12; i++) blob(c, x + rr(-.4, .4) * s, y - rnd() * s * 1.2, rr(3, 9) * s / 160, '#5d8a34', .55);
}
function ropeBridge(c, x1, y1, x2, y2, sag, col) {
  c.strokeStyle = col; c.lineWidth = 2;
  for (const o of [0, -16]) { c.beginPath(); c.moveTo(x1, y1 + o); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag + o, x2, y2 + o); c.stroke(); }
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, bx = lerp(x1, x2, t), by = lerp(y1, y2, t) + sag * 4 * t * (1 - t);
    c.fillStyle = col; c.fillRect(bx - 3, by - 1, 6, 4); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 16); c.stroke();
  }
}

// ---------------------------------------------------------------- couches du décor (pré-peintes)
const BG = { sky: null, layers: [], falls: [], fg: null, mist: null, wf: null };
const LAYERS = [ // facteur de parallaxe, largeur de boucle (unités écran à la hauteur 552)
  { f: .1, w: 1500 }, { f: .28, w: 2100 }, { f: .5, w: 1800 },
];
function paintSky() {
  const c = mk(SW, SH), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#6fbbe6'); g.addColorStop(.5, '#bfe3e8'); g.addColorStop(1, '#f6e6bf');
  x.fillStyle = g; x.fillRect(0, 0, SW, SH);
  const sg = x.createRadialGradient(SW * .62, -SH * .05, 10, SW * .62, -SH * .05, SH * .9);
  sg.addColorStop(0, 'rgba(255,250,220,.95)'); sg.addColorStop(.35, 'rgba(255,240,190,.35)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
  x.fillStyle = sg; x.fillRect(0, 0, SW, SH);
  BG.sky = c;
}
function paintLayer(n) {
  const Ld = LAYERS[n], k = SH / VH, W = Ld.w * k, c = mk(W, SH), x = c.getContext('2d');
  x.scale(k, k); const H = VH, falls = [];
  seed = 100 + n * 77;
  if (n === 0) { // falaises lointaines bleutées, petites cascades, pont de corde
    for (let i = 0; i < 6; i++) {
      const cx = i * 250 + rr(-30, 30), w = rr(170, 260), top = rr(90, 190);
      cliff(x, cx, w, top, H, '#a7a693', .38, 10 + i);
      for (let j = 0; j < 6; j++) tree(x, cx + rr(20, w - 20), top + 8, rr(26, 44), '#6f9a58', .85);
      falls.push({ x: cx + w * rr(.3, .7), y: top + 10, w: rr(12, 18), h: H - top, a: .7 });
    }
    x.globalAlpha = .7; ropeBridge(x, 380, 150, 560, 135, 26, '#6d6250'); x.globalAlpha = 1;
  } else if (n === 1) { // falaises dorées, aqueduc, temple, grande cascade
    for (let i = 0; i < 5; i++) {
      const cx = i * 430 + rr(-30, 30), w = rr(220, 300), top = rr(40, 130);
      cliff(x, cx, w, top, H, '#c09a66', .1, 30 + i);
      for (let j = 0; j < 7; j++) tree(x, cx + rr(15, w - 15), top + 8, rr(36, 60), '#4f8f34', 1);
      falls.push({ x: cx + w * rr(.25, .7), y: top + 20, w: rr(30, 44), h: H - top, a: .92 });
    }
    arches(x, 600, 210, 380, 190, 4, '#b39468');
    temple(x, 1450, 300, 150, '#b0956c');
    x.globalAlpha = .9; ropeBridge(x, 980, 205, 1240, 190, 34, '#5a4a36'); ropeBridge(x, 1560, 180, 1900, 150, 40, '#5a4a36'); x.globalAlpha = 1;
    for (let i = 0; i < 4; i++) palm(x, rr(0, Ld.w), H * .78, rr(90, 130), '#4f8a34', .9);
  } else { // parois proches, végétation dense, arches brisées
    for (let i = 0; i < 4; i++) {
      const cx = i * 470 + rr(-40, 40), w = rr(150, 220), top = rr(150, 300);
      cliff(x, cx, w, top, H, '#94744c', 0, 60 + i);
      for (let j = 0; j < 5; j++) tree(x, cx + rr(10, w - 10), top + 6, rr(50, 84), '#3a7a28', 1);
      if (i % 2) falls.push({ x: cx + w * .5, y: top + 30, w: rr(28, 40), h: H - top, a: .9 });
    }
    arches(x, 980, 330, 260, 140, 2, '#8a7558');
    for (let i = 0; i < 6; i++) palm(x, rr(0, Ld.w), H * .9, rr(110, 160), '#3f7f2e', 1);
  }
  // brume au fond du gouffre
  const mg = x.createLinearGradient(0, H * .62, 0, H); mg.addColorStop(0, 'rgba(235,245,240,0)'); mg.addColorStop(1, `rgba(235,245,240,${.75 - n * .18})`);
  x.fillStyle = mg; x.fillRect(0, H * .62, Ld.w, H * .38);
  BG.layers[n] = { c, f: Ld.f, w: Ld.w, falls };
}
function paintWaterfall() { // texture de cascade (rayures verticales), défile en boucle
  const h = 256, c = mk(64, h * 2), x = c.getContext('2d'); seed = 999;
  for (let i = 0; i < 60; i++) {
    const sx = rr(0, 64), w = rr(1, 5), a = rr(.25, .8);
    const y0 = rr(0, h); x.fillStyle = `rgba(255,255,255,${a})`;
    for (const o of [0, h]) x.fillRect(sx, y0 + o - h * .5, w, rr(40, 140));
  }
  const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(200,235,242,.8)'); g.addColorStop(.5, 'rgba(240,250,252,.65)'); g.addColorStop(1, 'rgba(200,235,242,.8)');
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = g; x.fillRect(0, 0, 64, h * 2);
  const e = x.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(.3, 'rgba(0,0,0,1)'); e.addColorStop(.7, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = e; x.fillRect(0, 0, 64, h * 2); x.globalCompositeOperation = 'source-over';
  BG.wf = c;
}
function paintMist() {
  const c = mk(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); BG.mist = c;
}
function paintFG() { // éventail de grandes feuilles de fougère, peint une fois
  const k = SH / VH, W2 = 300, H2 = 220, c = mk(W2 * k, H2 * k), x = c.getContext('2d'); x.scale(k, k); seed = 555;
  const leaf = (bx, by, an, L2, col) => {
    const ex = bx + Math.cos(an) * L2, ey = by + Math.sin(an) * L2, nx = -Math.sin(an), ny = Math.cos(an);
    x.fillStyle = col; x.beginPath(); x.moveTo(bx, by);
    for (let j = 1; j <= 12; j++) { const t = j / 12, px = lerp(bx, ex, t), py = lerp(by, ey, t) + t * t * 30, w = Math.sin(t * Math.PI) * L2 * .14 * (j % 2 ? 1.25 : .8); x.lineTo(px + nx * w, py + ny * w); }
    for (let j = 12; j >= 1; j--) { const t = j / 12, px = lerp(bx, ex, t), py = lerp(by, ey, t) + t * t * 30, w = Math.sin(t * Math.PI) * L2 * .14 * (j % 2 ? .8 : 1.25); x.lineTo(px - nx * w, py - ny * w); }
    x.closePath(); x.fill();
    x.strokeStyle = 'rgba(15,40,10,.45)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(bx, by); for (let j = 1; j <= 12; j++) { const t = j / 12; x.lineTo(lerp(bx, ex, t), lerp(by, ey, t) + t * t * 30); } x.stroke();
  };
  const cols = ['#2c6a20', '#3a8228', '#4b9a32', '#336f24'];
  for (let i = 0; i < 11; i++) leaf(20, H2 + 10, -Math.PI * rr(.12, .48), rr(150, 230), cols[i % 4]);
  BG.fg = c;
}
// ---------------------------------------------------------------- tuiles : sol de pierre pré-peint par tranches (chargées seulement autour du joueur)
const TILE = {};
function paintTiles() {
  const k = SH / VH, s = Math.ceil(T * k);
  const stone = (top, var2) => {
    const c = mk(s, s), x = c.getContext('2d'); x.scale(k, k); seed = 300 + var2 * 13;
    x.fillStyle = '#4a3a26'; x.fillRect(0, 0, T, T);
    // un gros bloc taillé par case, décalé d'une ligne à l'autre
    const blk = (bx, by, bw, bh) => {
      const g = x.createLinearGradient(bx, by, bx + bw * .4, by + bh); g.addColorStop(0, '#d2b98c'); g.addColorStop(.55, '#b0956a'); g.addColorStop(1, '#8a7050');
      x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(bx + 1.2, by + 1.2, bw - 2.4, bh - 2.4, 3) : x.rect(bx + 1.2, by + 1.2, bw - 2.4, bh - 2.4); x.fill();
      x.fillStyle = 'rgba(255,248,225,.45)'; x.fillRect(bx + 3, by + 2, bw - 6, 2.2); x.fillRect(bx + 2, by + 3, 2, bh - 7);
      x.fillStyle = 'rgba(55,38,18,.45)'; x.fillRect(bx + 3, by + bh - 4.5, bw - 6, 2.4); x.fillRect(bx + bw - 4.5, by + 3, 2.2, bh - 7);
      for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '255,250,230' : '70,50,25'},${rr(.07, .2)})`; x.beginPath(); x.arc(bx + rr(4, bw - 4), by + rr(4, bh - 4), rr(.8, 2.4), 0, 7); x.fill(); }
      if (rnd() < .45) { x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 1; x.beginPath(); let cx2 = bx + rr(6, bw - 6), cy2 = by + 3; x.moveTo(cx2, cy2); for (let k2 = 0; k2 < 3; k2++) { cx2 += rr(-5, 5); cy2 += rr(4, 8); x.lineTo(cx2, cy2); } x.stroke(); }
      if (rnd() < .35) blob(x, bx + rr(3, bw - 3), by + rr(bh * .5, bh - 3), rr(2.5, 5), '#5f8f35', .75);
    };
    if (var2 === 1) { blk(-T / 2, 0, T, T * .55); blk(T / 2, 0, T, T * .55); blk(0, T * .55, T, T * .45); }
    else if (var2 === 2) { blk(0, 0, T * .6, T * .5); blk(T * .6, 0, T * .4, T * .5); blk(0, T * .5, T, T * .5); }
    else blk(0, 0, T, T);
    if (top) { // dessus moussu
      x.fillStyle = '#5c8f2e'; x.beginPath(); x.moveTo(0, 0); x.lineTo(T, 0); x.lineTo(T, 6);
      for (let i = T; i >= 0; i -= 4) x.lineTo(i, 6 + rr(0, 6)); x.closePath(); x.fill();
      x.fillStyle = '#86b84a'; x.fillRect(0, 0, T, 3);
      for (let i = 0; i < 7; i++) { const gx = rr(2, T - 2); x.strokeStyle = rnd() < .5 ? '#6fa83a' : '#4c7d26'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(gx, 2); x.lineTo(gx + rr(-3, 3), -rr(4, 9)); x.stroke(); }
    }
    return c;
  };
  TILE.top = [0, 1, 2].map(v => stone(true, v)); TILE.mid = [0, 1, 2].map(v => stone(false, v));
  TILE.crum = (() => { const c = stone(true, 1), x = c.getContext('2d'); x.scale(k, k); x.strokeStyle = 'rgba(40,28,14,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(10, 6); x.lineTo(20, 22); x.lineTo(16, 40); x.moveTo(34, 8); x.lineTo(28, 26); x.stroke(); return c; })();
}
const TC = new Map(); const CHW = 12; // tranches de 12 colonnes
function chunk(ci) {
  let c = TC.get(ci); if (c) return c;
  const k = SH / VH; c = mk(CHW * T * k, ROWS * T * k + 140 * k);
  const x = c.getContext('2d'); x.scale(k, k);
  for (let cx = 0; cx < CHW; cx++) {
    const gx = ci * CHW + cx; if (gx >= L.W) break;
    for (let y = 0; y < ROWS; y++) {
      const v = L.g[gx][y]; if (v !== '#' && v !== '=') continue;
      const top = !solid(gx, y - 1) || L.g[gx][y - 1] === 'c', vv = (gx * 7 + y * 3) % 3;
      x.drawImage(top ? TILE.top[vv] : TILE.mid[vv], cx * T, y * T, T, T);
      // ombre sous les pierres flottantes
      if (v === '=' && !solid(gx, y + 1)) { const g = x.createLinearGradient(0, y * T + T, 0, y * T + T + 16); g.addColorStop(0, 'rgba(40,30,15,.35)'); g.addColorStop(1, 'rgba(40,30,15,0)'); x.fillStyle = g; x.fillRect(cx * T, y * T + T, T, 16); }
      // lianes qui pendent sur les bords
      seed = gx * 131 + y * 17 + 1;
      if (top && rnd() < .3) { x.strokeStyle = '#3f6e24'; x.lineWidth = 2; const lx = cx * T + rr(6, T - 6); x.beginPath(); x.moveTo(lx, y * T + 4); x.quadraticCurveTo(lx + rr(-8, 8), y * T + 30, lx + rr(-4, 4), y * T + rr(40, 90)); x.stroke(); for (let i = 0; i < 4; i++) blob(x, lx + rr(-5, 5), y * T + rr(12, 70), 3.5, '#5e9a34', .9); }
      if (top && v === '#' && !L.g[gx][y - 1].match(/[cF]/)) { const d = rnd(), bx = cx * T + rr(10, 38), by = y * T + 2;
        if (d < .18) { for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * .38, l = rr(14, 24); x.strokeStyle = i % 2 ? '#3f8a2a' : '#5aa838'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + Math.cos(an) * l * .6, by + Math.sin(an) * l, bx + Math.cos(an) * l, by + Math.sin(an) * l * .7); x.stroke(); } }
        else if (d < .24) x.drawImage(SPR.gemY, bx - 14, by - 32, 28, 34);
        else if (d < .3) { x.fillStyle = '#e9dcc0'; x.fillRect(bx - 1.5, by - 8, 3, 8); x.fillStyle = '#b8582e'; x.beginPath(); x.ellipse(bx, by - 8, 7, 4.5, 0, Math.PI, 0); x.fill(); x.fillStyle = '#f3e2c0'; x.beginPath(); x.arc(bx - 2, by - 10, 1.2, 0, 7); x.arc(bx + 3, by - 9, 1, 0, 7); x.fill(); }
        else if (d < .38) { x.fillStyle = '#8f7a5c'; x.beginPath(); x.ellipse(bx, by - 3, rr(5, 9), rr(3, 5), 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,240,210,.35)'; x.beginPath(); x.ellipse(bx - 2, by - 5, 3, 1.5, 0, 0, 7); x.fill(); }
        else if (d < .55) { blob(x, bx, by - 3, rr(5, 9), '#4f8a2c', .95); blob(x, bx + 4, by - 6, rr(4, 7), '#76b043', .95); } }
      // pierres du bas plus sombres (profondeur)
      if (v === '#' && y > 10) { x.fillStyle = `rgba(30,22,10,${(y - 10) * .16})`; x.fillRect(cx * T, y * T, T, T); }
      // arche sous un bord de falaise
      if (v === '#' && y === ROWS - 1 && !solid(gx + 1, y) && gx + 1 < L.W) { x.fillStyle = 'rgba(30,22,10,.35)'; x.fillRect(cx * T + T - 6, (y - 2) * T, 6, T * 3); }
    }
  }
  TC.set(ci, c);
  if (TC.size > 6) { const far = [...TC.keys()].sort((a, b) => Math.abs(b * CHW * T - G.cam.x) - Math.abs(a * CHW * T - G.cam.x))[0]; TC.delete(far); }
  return c;
}

// ---------------------------------------------------------------- sprites
const SPR = {};
function paintSprites() {
  const k = SH / VH;
  // cristal bleu (et jaune pour la décoration)
  const crystal = (h1, h2) => { const c = mk(60 * k, 70 * k), x = c.getContext('2d'); x.scale(k, k);
    const g = x.createRadialGradient(30, 40, 2, 30, 40, 34); g.addColorStop(0, h1 + '88'); g.addColorStop(1, h1 + '00'); x.fillStyle = g; x.fillRect(0, 0, 60, 70);
    const sh = [[30, 8, 9, 50], [17, 24, 7, 36], [43, 22, 7, 38], [24, 34, 6, 26], [37, 36, 6, 24]];
    for (const [cx, ty, w, by] of sh) { x.fillStyle = h2; x.beginPath(); x.moveTo(cx, ty); x.lineTo(cx + w, ty + 10); x.lineTo(cx + w * .8, by + 8); x.lineTo(cx - w * .8, by + 8); x.lineTo(cx - w, ty + 10); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(cx, ty); x.lineTo(cx - w, ty + 10); x.lineTo(cx - w * .6, by + 8); x.lineTo(cx, by + 8); x.closePath(); x.fill(); }
    return c; };
  SPR.gem = crystal('#7fd8ff', '#3aa3e8'); SPR.gemY = crystal('#ffd56a', '#f0a81c');
  // pics de pierre
  const sp = mk(T * k, T * k), sx = sp.getContext('2d'); sx.scale(k, k);
  for (let i = 0; i < 3; i++) { const bx = i * 16; const g = sx.createLinearGradient(bx, 0, bx + 16, 0); g.addColorStop(0, '#d8d2c4'); g.addColorStop(1, '#7c7466'); sx.fillStyle = g; sx.beginPath(); sx.moveTo(bx, T); sx.lineTo(bx + 8, T * .35); sx.lineTo(bx + 16, T); sx.fill(); }
  SPR.spike = sp;
  // brume douce
  SPR.dust = BG.mist;
}

// ---------------------------------------------------------------- héros (dessiné en vectoriel, animé)
function drawHero(c, x, y, sc, face, st, ph, t) {
  c.save(); c.translate(x, y); c.scale(sc * face, sc);
  const run = st === 'run', air = st === 'air', sw = run ? Math.sin(ph) : 0;
  const lg = (a1, a2, hx) => { // jambe : cuisse puis tibia
    c.save(); c.translate(hx, -24); c.rotate(a1);
    c.strokeStyle = '#5b4a33'; c.lineWidth = 7.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 11); c.stroke();
    c.translate(0, 11); c.rotate(a2); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 10); c.stroke();
    c.fillStyle = '#7a4524'; c.beginPath(); c.roundRect ? c.roundRect(-4, 7, 11, 7, 3) : c.rect(-4, 7, 11, 7); c.fill();
    c.fillStyle = '#5a3018'; c.fillRect(-4, 12, 11, 2.5);
    c.restore();
  };
  const arm = (a1, a2, sx) => {
    c.save(); c.translate(sx, -41); c.rotate(a1);
    c.strokeStyle = '#3a6f9a'; c.lineWidth = 6.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke();
    c.translate(0, 9); c.rotate(a2); c.strokeStyle = '#e0a77a'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8); c.stroke();
    c.fillStyle = '#4a2e18'; c.beginPath(); c.arc(0, 10, 3.8, 0, 7); c.fill();
    c.restore();
  };
  let A = [0, 0, 0, 0], B = [0, 0, 0, 0];
  if (run) { A = [sw * .9, Math.max(0, -sw) * 1.1 + .2, -sw * .9, Math.max(0, sw) * 1.1 + .2]; B = [-sw * 1.1, -.5, sw * 1.1, -.5]; }
  else if (air) { A = [-.9, 1.4, .5, .5]; B = [-2.2, -.4, .9, -.8]; }
  else { const br = Math.sin(t * 2.4) * .04; A = [.08, .05, -.08, .05]; B = [.15 + br, -.2, -.15 - br, -.2]; }
  const bob = run ? Math.abs(Math.cos(ph)) * -2.5 : air ? -1 : Math.sin(t * 2.4) * .6;
  c.translate(0, bob);
  // bras et jambe du fond (plus sombres)
  c.globalAlpha = 1; c.filter = 'none';
  arm(B[2], B[3], -1); lg(A[2], A[3], -2);
  // sac à dos
  c.fillStyle = '#7a5532'; c.beginPath(); c.roundRect ? c.roundRect(-14, -45, 9, 18, 3) : c.rect(-14, -45, 9, 18); c.fill();
  c.fillStyle = '#5e3f22'; c.fillRect(-14, -38, 9, 3);
  // torse
  c.fillStyle = '#3a6f9a'; c.beginPath(); c.moveTo(-8, -46); c.lineTo(8, -46); c.lineTo(9, -24); c.lineTo(-8, -24); c.closePath(); c.fill();
  c.fillStyle = '#2d5a80'; c.fillRect(-8, -30, 17, 3);
  c.strokeStyle = '#6b4626'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-6, -46); c.lineTo(7, -26); c.stroke();
  c.fillStyle = '#6b4626'; c.fillRect(-8, -27, 17, 3.5); c.fillStyle = '#d9a441'; c.fillRect(0, -27, 3.5, 3.5);
  lg(A[0], A[1], 2);
  // écharpe bleue qui flotte
  const fl = Math.sin(t * 12) * 3;
  c.fillStyle = '#2f6fb0'; c.beginPath(); c.moveTo(-4, -50); c.quadraticCurveTo(-14, -52 + fl, -22 - (run ? 6 : 0), -48 + fl); c.lineTo(-20 - (run ? 6 : 0), -44 + fl); c.quadraticCurveTo(-12, -47, -4, -46); c.fill();
  c.fillStyle = '#3d86c8'; c.beginPath(); c.ellipse(0, -48, 8, 3.5, 0, 0, 7); c.fill();
  // tête
  c.fillStyle = '#e8b38a'; c.beginPath(); c.ellipse(1, -59, 9, 10, 0, 0, 7); c.fill();
  c.fillStyle = '#d99a72'; c.beginPath(); c.ellipse(-6, -58, 2.4, 3.2, 0, 0, 7); c.fill();
  // cheveux bruns en mèches
  c.fillStyle = '#6b3f1e'; c.beginPath(); c.moveTo(-9, -58); c.lineTo(-12, -66); c.lineTo(-6, -64); c.lineTo(-7, -72); c.lineTo(0, -67); c.lineTo(3, -74); c.lineTo(6, -67); c.lineTo(12, -70); c.lineTo(10, -62); c.lineTo(8, -63); c.lineTo(-4, -62); c.lineTo(-7, -56); c.closePath(); c.fill();
  // bandeau bleu + lunettes d'aviateur
  c.fillStyle = '#2f6fb0'; c.fillRect(-9, -65, 19, 3);
  c.fillStyle = '#4a3a2a'; c.fillRect(-2, -67, 13, 3);
  for (const gx of [2, 8]) { c.fillStyle = '#8a7a5a'; c.beginPath(); c.arc(gx, -67, 3.6, 0, 7); c.fill(); c.fillStyle = '#9fd6e8'; c.beginPath(); c.arc(gx, -67, 2.3, 0, 7); c.fill(); }
  // visage
  c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(6, -59, 1.4, 2, 0, 0, 7); c.fill();
  c.strokeStyle = '#6b3f1e'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, -62.5); c.lineTo(8.5, -63); c.stroke();
  c.strokeStyle = '#a05a3a'; c.beginPath(); c.moveTo(5, -54); c.quadraticCurveTo(7.5, -52.5, 9, -54.5); c.stroke();
  arm(B[0], B[1], 2);
  c.restore();
}
function drawBug(c, b, sc) {
  c.save(); c.translate(b.x, b.y); c.scale(sc * (b.vx > 0 ? -1 : 1), sc * (b.dead ? .4 : 1));
  const w = Math.sin(b.ph * 2);
  c.strokeStyle = '#2a1a12'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const lx = -8 + i * 8; c.beginPath(); c.moveTo(lx, -8); c.lineTo(lx + (i % 2 ? w : -w) * 4 - 3, -1); c.lineTo(lx + (i % 2 ? w : -w) * 4 - 6, 0); c.stroke(); }
  const g = c.createLinearGradient(0, -24, 0, -4); g.addColorStop(0, '#b0603a'); g.addColorStop(1, '#5a2a18');
  c.fillStyle = g; c.beginPath(); c.ellipse(2, -12, 15, 10, 0, Math.PI, 0); c.lineTo(17, -6); c.lineTo(-13, -6); c.fill();
  c.strokeStyle = '#3a1a0e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(2, -22); c.lineTo(2, -6); c.stroke();
  c.fillStyle = 'rgba(255,220,180,.45)'; c.beginPath(); c.ellipse(-3, -17, 5, 2.2, -.4, 0, 7); c.fill();
  c.fillStyle = '#3a2216'; c.beginPath(); c.ellipse(-14, -9, 6, 5, 0, 0, 7); c.fill();
  c.fillStyle = '#ff3a2a'; c.shadowColor = '#ff2a1a'; c.shadowBlur = 0; c.beginPath(); c.arc(-17, -10, 2.4, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,60,40,.35)'; c.beginPath(); c.arc(-17, -10, 5, 0, 7); c.fill();
  c.strokeStyle = '#2a1a12'; c.beginPath(); c.moveTo(-17, -13); c.quadraticCurveTo(-22, -20, -25, -18); c.stroke();
  c.restore();
}
function drawCoin(c, o, t) {
  const s = Math.cos(t * 3 + o.t), w = Math.abs(s) * 11 + 1.5, y = o.y + Math.sin(t * 2 + o.t) * 2;
  c.fillStyle = '#a86e0c'; c.beginPath(); c.ellipse(o.x + 1, y + 1, w, 13, 0, 0, 7); c.fill();
  const g = c.createLinearGradient(o.x - w, 0, o.x + w, 0); g.addColorStop(0, '#ffe680'); g.addColorStop(.5, '#ffc91a'); g.addColorStop(1, '#e09a10');
  c.fillStyle = g; c.beginPath(); c.ellipse(o.x, y, w, 12.5, 0, 0, 7); c.fill();
  if (w > 5) { c.strokeStyle = '#d98f10'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(o.x, y, w * .65, 8.5, 0, 0, 7); c.stroke(); c.fillStyle = '#fff8d0'; c.fillRect(o.x - w * .15, y - 6, Math.max(1, w * .22), 12); }
  c.globalAlpha = .35; c.fillStyle = '#fff3a0'; c.beginPath(); c.arc(o.x, y, 16, 0, 7); c.fill(); c.globalAlpha = 1;
}
function drawFlag(c, f, t) {
  c.fillStyle = '#7a5a3a'; c.fillRect(f.x - 2, f.y - 96, 4, 96);
  c.fillStyle = '#6a4a2a'; c.fillRect(f.x - 9, f.y - 6, 18, 6);
  c.fillStyle = '#b4a48a'; c.beginPath(); c.arc(f.x, f.y - 98, 4, 0, 7); c.fill();
  const col = f.on ? '#f08a2a' : '#9a8f80';
  c.fillStyle = col; c.beginPath(); c.moveTo(f.x + 2, f.y - 92);
  for (let i = 0; i <= 10; i++) c.lineTo(f.x + 2 + i * 4.6, f.y - 92 + Math.sin(t * 6 + i * .7) * 3 * (i / 10) + i * .5);
  c.lineTo(f.x + 40, f.y - 76); c.lineTo(f.x + 48, f.y - 70);
  for (let i = 10; i >= 0; i--) c.lineTo(f.x + 2 + i * 4.6, f.y - 70 + Math.sin(t * 6 + i * .7) * 3 * (i / 10));
  c.closePath(); c.fill();
}
function drawGate(c, g, t) {
  const x = g.x, y = g.y;
  c.fillStyle = '#8a7658'; c.fillRect(x - 56, y - 150, 112, 150);
  c.fillStyle = '#a8946f'; c.fillRect(x - 64, y - 162, 128, 16); c.fillRect(x - 46, y - 178, 92, 16);
  const pg = c.createRadialGradient(x, y - 50, 4, x, y - 50, 60); pg.addColorStop(0, `rgba(160,255,220,${.9 + Math.sin(t * 3) * .1})`); pg.addColorStop(1, 'rgba(40,140,120,.6)');
  c.fillStyle = pg; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 30, y - 80); c.arc(x, y - 80, 30, Math.PI, 0); c.lineTo(x + 30, y); c.fill();
  c.fillStyle = '#d9a441'; c.beginPath(); c.arc(x, y - 135, 9, 0, 7); c.fill();
  for (let i = 0; i < 10; i++) { seed = i * 77 + 3; blob(c, x - 60 + rnd() * 120, y - 170 + rnd() * 60, rr(4, 9), '#5d8a34', .8); }
}

// ---------------------------------------------------------------- particules
const PT = [];
function puff(x, y, n, col, sp, life, sz) { for (let i = 0; i < n; i++) { if (PT.length > 220) PT.shift(); PT.push({ x, y, vx: rr(-1, 1) * sp, vy: rr(-1, .3) * sp, l: life, m: life, c: col, s: sz * rr(.6, 1.2) }); } }

// ---------------------------------------------------------------- son (synthèse WebAudio)
let AC = null, MG = null;
function aInit() { if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); MG = AC.createGain(); MG.gain.value = .5; MG.connect(AC.destination); music(); } catch (e) {} }
function tone(f, d, type, v, f2) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v || .12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(MG); o.start(t); o.stop(t + d); }
const SFX = {
  jump: () => tone(320, .16, 'square', .07, 640), coin: () => { tone(988, .08, 'square', .06); setTimeout(() => tone(1319, .18, 'square', .06), 70); },
  gem: () => [660, 880, 1175, 1568].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .1), i * 60)), stomp: () => tone(220, .18, 'square', .1, 80),
  hurt: () => tone(300, .35, 'sawtooth', .1, 90), dash: () => tone(180, .25, 'sawtooth', .06, 700), flag: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', .1), i * 90)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .12), i * 120)), crum: () => tone(110, .3, 'sawtooth', .05, 50),
};
function music() { // petite musique d'aventure en boucle + bruit de cascade
  const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let l = 0;
  for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3; }
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = AC.createGain(); g.gain.value = .18; s.connect(f); f.connect(g); g.connect(MG); s.start();
  const sc = [262, 294, 330, 392, 440, 523, 587, 659], mel = [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 4, 7, 6, 4, 5, 3], bass = [131, 131, 110, 98];
  let i = 0; setInterval(() => { if (!G.run || document.hidden) return; const t = AC.currentTime;
    const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'triangle'; o.frequency.value = sc[mel[i % 16]]; gg.gain.setValueAtTime(.045, t); gg.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(gg); gg.connect(MG); o.start(t); o.stop(t + .3);
    if (i % 4 === 0) { const ob = AC.createOscillator(), gb = AC.createGain(); ob.type = 'sine'; ob.frequency.value = bass[(i / 4 | 0) % 4]; gb.gain.setValueAtTime(.08, t); gb.gain.exponentialRampToValueAtTime(.001, t + .9); ob.connect(gb); gb.connect(MG); ob.start(t); ob.stop(t + 1); }
    i++; }, 260);
}

// ---------------------------------------------------------------- entrées
const K = { l: 0, r: 0, j: 0, d: 0 };
let jPrev = 0, dPrev = 0;
addEventListener('keydown', e => { aInit(); const c = e.code; if (c === 'ArrowLeft' || c === 'KeyA' || c === 'KeyQ') K.l = 1; if (c === 'ArrowRight' || c === 'KeyD') K.r = 1; if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW' || c === 'KeyZ') K.j = 1; if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyX') K.d = 1; if (c === 'Escape' || c === 'KeyP') pause(); });
addEventListener('keyup', e => { const c = e.code; if (c === 'ArrowLeft' || c === 'KeyA' || c === 'KeyQ') K.l = 0; if (c === 'ArrowRight' || c === 'KeyD') K.r = 0; if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW' || c === 'KeyZ') K.j = 0; if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyX') K.d = 0; });
for (const [id, k] of [['bL', 'l'], ['bR', 'r'], ['bJ', 'j'], ['bD', 'd']]) {
  const el = $(id), on = v => e => { e.preventDefault(); aInit(); K[k] = v; el.classList.toggle('on', !!v); if (v) try { el.setPointerCapture(e.pointerId); } catch (_) {} };
  el.addEventListener('pointerdown', on(1)); el.addEventListener('pointerup', on(0)); el.addEventListener('pointercancel', on(0)); el.addEventListener('lostpointercapture', on(0));
}
$('bP').addEventListener('pointerdown', e => { e.preventDefault(); pause(); });

// ---------------------------------------------------------------- physique
const GRAV = 2400, JV = 860, RUN = 300;
function overlapSolid(x, y, w, h) { // AABB (x,y = centre bas)
  const x0 = Math.floor((x - w / 2) / T), x1 = Math.floor((x + w / 2 - .01) / T), y0 = Math.floor((y - h) / T), y1 = Math.floor((y - .01) / T);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) if (solid(cx, cy)) return { cx, cy };
  return null;
}
function step(dt) {
  G.t += dt;
  // saut et dash avec mémoire de l'appui
  const jp = K.j && !jPrev, dp = K.d && !dPrev; jPrev = K.j; dPrev = K.d;
  if (jp) P.buf = .14; else P.buf -= dt;
  P.coy = P.gr ? .1 : P.coy - dt; P.inv -= dt;
  P.en = Math.min(100, P.en + dt * 9);
  const dir = (K.r ? 1 : 0) - (K.l ? 1 : 0);
  if (dp && P.dash <= 0 && P.en >= 35) { P.en -= 35; P.dash = .2; P.vy = 0; SFX.dash(); puff(P.x, P.y - 20, 12, '#fff6d8', 160, .4, 10); }
  if (P.dash > 0) { P.dash -= dt; P.vx = P.face * 760; P.vy = 0; if (Math.random() < .7) puff(P.x - P.face * 14, P.y - rr(8, 40), 1, '#ffffff', 40, .3, 6); }
  else {
    const tv = dir * RUN, ac = P.gr ? 2600 : 1500;
    if (dir) { P.face = dir; P.vx += Math.sign(tv - P.vx) * Math.min(Math.abs(tv - P.vx), ac * dt); }
    else P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx), (P.gr ? 2200 : 600) * dt);
    P.vy += GRAV * dt * (P.vy < 0 && !K.j ? 2.1 : 1); if (P.vy > 1100) P.vy = 1100;
  }
  if (P.buf > 0 && P.coy > 0) { P.vy = -JV; P.buf = 0; P.coy = 0; P.gr = false; SFX.jump(); puff(P.x, P.y, 6, '#e8dcc0', 80, .45, 9); }
  // déplacement X puis Y, avec sous-pas pour ne jamais traverser un mur
  const n = Math.ceil(Math.max(Math.abs(P.vx), Math.abs(P.vy)) * dt / 10) || 1;
  const wasGr = P.gr; P.gr = false;
  for (let i = 0; i < n; i++) {
    P.x += P.vx * dt / n; let h = overlapSolid(P.x, P.y, P.w, P.h);
    if (h) { P.x = P.vx > 0 ? h.cx * T - P.w / 2 : (h.cx + 1) * T + P.w / 2; P.vx = 0; if (P.dash > 0) P.dash = 0; }
    P.y += P.vy * dt / n; h = overlapSolid(P.x, P.y, P.w, P.h);
    if (h) { if (P.vy > 0) { P.y = h.cy * T; P.gr = true; } else P.y = (h.cy + 1) * T + P.h; P.vy = 0; }
  }
  if (!P.gr && P.vy >= 0 && overlapSolid(P.x, P.y + 1, P.w, P.h)) P.gr = true;
  if (P.gr && !wasGr && P.land > .15) { puff(P.x, P.y, 8, '#e8dcc0', 90, .5, 10); }
  P.land = P.gr ? 0 : P.land + dt;
  P.ph += Math.abs(P.vx) * dt * .045;
  if (P.gr && Math.abs(P.vx) > 120 && Math.random() < .2) puff(P.x - P.face * 8, P.y, 1, '#d8cbb0', 40, .4, 7);
  // pierres qui s'écroulent
  if (P.gr) { const cy = Math.floor(P.y / T); for (const cx of [Math.floor((P.x - P.w / 2) / T), Math.floor((P.x + P.w / 2 - .01) / T)]) { const b = L.crum.find(b => b.x === cx && b.y === cy && b.st === 0); if (b) { b.st = 1; b.t = .45; SFX.crum(); } } }
  for (const b of L.crum) {
    if (b.st === 1) { b.t -= dt; if (b.t <= 0) { b.st = 2; b.vy = 0; b.fy = 0; L.g[b.x][b.y] = '.'; puff(b.x * T + T / 2, b.y * T + T, 10, '#b9a888', 120, .6, 10); } }
    else if (b.st === 2) { b.vy += GRAV * dt; b.fy += b.vy * dt; if (b.fy > 700) { b.st = 3; b.t = 3.2; } }
    else if (b.st === 3) { b.t -= dt; if (b.t <= 0 && !(Math.abs(P.x - (b.x * T + T / 2)) < T && Math.abs(P.y - (b.y + 1) * T) < T * 1.2)) { b.st = 0; L.g[b.x][b.y] = 'c'; } }
  }
  // pièces, cristaux
  for (let i = L.coins.length - 1; i >= 0; i--) { const o = L.coins[i]; if (Math.abs(o.x - P.x) < 26 && Math.abs(o.y - (P.y - 22)) < 34) { L.coins.splice(i, 1); G.coins++; G.score += 100; SFX.coin(); puff(o.x, o.y, 8, '#ffe066', 140, .5, 6); hud(); } }
  for (let i = L.gems.length - 1; i >= 0; i--) { const o = L.gems[i]; if (Math.abs(o.x - P.x) < 28 && Math.abs(o.y - (P.y - 22)) < 38) { L.gems.splice(i, 1); G.score += 1000; P.en = 100; SFX.gem(); puff(o.x, o.y, 18, '#8fe0ff', 200, .7, 8); hud(); } }
  // drapeaux
  for (const f of L.flags) if (!f.on && Math.abs(f.x - P.x) < 30 && Math.abs(f.y - P.y) < 60) { f.on = true; P.cx = f.x; P.cy = f.y; G.score += 500; SFX.flag(); puff(f.x + 20, f.y - 80, 16, '#ffb050', 150, .7, 7); hud(); }
  // scarabées
  for (const b of L.bugs) {
    if (b.dead) { b.dead += dt; continue; }
    b.ph += dt * 6; const nx = b.x + b.vx * dt, fx = Math.floor((nx + Math.sign(b.vx) * 16) / T), fy = Math.floor((b.y - 10) / T);
    if (solid(fx, fy) || !solid(fx, Math.floor(b.y / T) )) b.vx = -b.vx; else b.x = nx;
    if (Math.abs(b.x - P.x) < 28 && Math.abs((b.y - 12) - (P.y - 22)) < 30) {
      if (P.vy > 60 && P.y - 10 < b.y - 8 || P.dash > 0) { b.dead = .01; P.vy = -560; G.score += 200; SFX.stomp(); puff(b.x, b.y - 10, 12, '#c0703a', 150, .5, 7); hud(); }
      else hurt(Math.sign(P.x - b.x) || 1);
    }
  }
  L.bugs = L.bugs.filter(b => !b.dead || b.dead < .6);
  // pics
  for (const s of L.spikes) if (P.x + P.w / 2 > s.x + 6 && P.x - P.w / 2 < s.x + T - 6 && P.y > s.y + 18 && P.y - P.h < s.y + T) hurt(-P.face);
  // chute dans le gouffre
  if (P.y > ROWS * T + 160) { P.hp--; SFX.hurt(); if (P.hp <= 0) return die(); spawn(); hud(); }
  // porte du temple
  if (L.gate && !G.won && Math.abs(P.x - L.gate.x) < 30 && Math.abs(P.y - L.gate.y) < 40) win();
  // particules
  for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.l -= dt; if (p.l <= 0) { PT.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 200 * dt; }
  // caméra
  const tx = P.x - VW * .38 + P.face * 40; G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5); G.cam.x = Math.max(0, Math.min(L.W * T - VW, G.cam.x));
  camY(false, dt);
}
function camY(snap, dt) { const ty = Math.max(0, Math.min(ROWS * T - VH, P.y - VH * .62)); G.cam.y = snap ? ty : G.cam.y + (ty - G.cam.y) * Math.min(1, dt * 4); }
function hurt(dx) {
  if (P.inv > 0 || G.won) return; P.hp--; P.inv = 1.3; P.vx = dx * 320; P.vy = -480; SFX.hurt(); puff(P.x, P.y - 24, 10, '#ff8a6a', 140, .5, 7); hud();
  if (P.hp <= 0) die();
}
function die() {
  G.lives--; hud();
  if (G.lives < 0) { G.run = false; dropRun(); show('over'); return; }
  P.hp = 4; spawn(); hud();
}
function win() {
  G.won = true; dropRun(); G.score += 2000 + P.hp * 500; SFX.win(); hud();
  if (L.i + 2 > G.sv.un) G.sv.un = Math.min(STAGES.length, L.i + 2);
  G.sv.best = Math.max(G.sv.best, G.score); save();
  setTimeout(() => { G.run = false; show('win'); }, 900);
}

// ---------------------------------------------------------------- rendu
// fond peint : l'image fournie, nettoyée (sans héros ni interface), répétée en miroir
const PHOTO = new Image(); PHOTO.onload = () => { paintPhoto(); if (L.g) render(); }; PHOTO.src = 'assets/bg.jpg';
const PFALLS = [{ x: 490, y: 70, w: 80, h: 380, a: .42 }, { x: 1046, y: 92, w: 62, h: 240, a: .38 }, { x: 992, y: 342, w: 80, h: 108, a: .42 }];
function paintPhoto() {
  if (!PHOTO.naturalWidth) return;
  const h = SH * 1.17, s = h / PHOTO.naturalHeight, w = Math.round(PHOTO.naturalWidth * s), c = mk(w * 2, h), x = c.getContext('2d');
  x.drawImage(PHOTO, 0, 0, w, h); x.save(); x.translate(w * 2, 0); x.scale(-1, 1); x.drawImage(PHOTO, 0, 0, w, h); x.restore();
  BG.photo = { c, s, w };
}
function render() {
  const k = S, cx = G.cam.x, cy = G.cam.y;
  X.setTransform(1, 0, 0, 1, 0, 0);
  if (BG.photo) {
    const P2 = BG.photo, W = P2.c.width, off = ((cx * k * .3) % W + W) % W, yo = -(cy / (ROWS * T - VH)) * SH * .12 + SH * .02;
    for (let x = -off; x < SW; x += W) {
      X.drawImage(P2.c, x, yo);
      for (const f of PFALLS) for (const fx0 of [f.x * P2.s, W - f.x * P2.s]) {
        const fx = x + fx0, fw = f.w * P2.s; if (fx + fw < 0 || fx - fw > SW) continue;
        const sy = (G.t * 220) % 256, fy = yo + f.y * P2.s, fh = f.h * P2.s;
        X.globalAlpha = f.a; X.drawImage(BG.wf, 0, 256 - sy, 64, 256, fx - fw / 2, fy, fw, fh * .5); X.drawImage(BG.wf, 0, 256 - sy, 64, 256, fx - fw / 2, fy + fh * .5 - 1, fw, fh * .5 + 1);
        X.globalAlpha = .45 * f.a; X.drawImage(BG.mist, fx - fw * 1.6, fy + fh * .7, fw * 3.2, fh * .5);
      }
      X.globalAlpha = 1;
    }
  } else X.drawImage(BG.sky, 0, 0);
  // rayons de soleil
  X.globalCompositeOperation = 'lighter';
  if (!BG.photo) for (let i = 0; i < 5; i++) { const a = (BG.photo ? .04 : .08) + .03 * Math.sin(G.t * .4 + i * 1.7); X.fillStyle = `rgba(255,240,200,${a})`; const x0 = SW * (.45 + i * .09) - cx * k * .02; X.beginPath(); X.moveTo(x0, 0); X.lineTo(x0 + SW * .04, 0); X.lineTo(x0 - SW * .12 + i * SW * .05, SH); X.lineTo(x0 - SW * .22 + i * SW * .05, SH); X.fill(); }
  X.globalCompositeOperation = 'source-over';
  // couches de parallaxe (seulement tant que l'image n'est pas chargée)
  if (!BG.photo) for (const Lr of BG.layers) {
    const W = Lr.c.width, off = ((cx * Lr.f * k) % W + W) % W, yo = -cy * Lr.f * k * .5;
    for (let x = -off; x < SW; x += W) {
      X.drawImage(Lr.c, x, yo);
      for (const f of Lr.falls) {
        const fx = x + f.x * k, fw = f.w * k; if (fx + fw < 0 || fx - fw > SW) continue;
        const sy = ((G.t * 260 * (.5 + Lr.f)) % 256), fy = yo + f.y * k, fh = f.h * k;
        X.globalAlpha = f.a; X.drawImage(BG.wf, 0, 256 - sy, 64, 256, fx - fw / 2, fy, fw, fh * .5); X.drawImage(BG.wf, 0, 256 - sy, 64, 256, fx - fw / 2, fy + fh * .5 - 1, fw, fh * .5 + 1);
        X.globalAlpha = .55 * f.a; X.drawImage(BG.mist, fx - fw * 2.5, fy + fh * .55 - fw, fw * 5, fw * 3); X.globalAlpha = .35 * f.a; X.drawImage(BG.mist, fx - fw * 1.2, fy - fw * .6, fw * 2.4, fw * 1.4);
      }
      X.globalAlpha = 1;
    }
  }
  // brume qui dérive
  X.globalAlpha = .18; for (let i = 0; i < 4; i++) { const mx = ((i * SW * .4 - cx * k * .6 + G.t * 12 * k) % (SW * 1.6) + SW * 1.6) % (SW * 1.6) - SW * .3; X.drawImage(BG.mist, mx, SH * .72, SW * .5, SH * .3); } X.globalAlpha = 1;
  // monde
  X.setTransform(k, 0, 0, k, -cx * k, -cy * k);
  const c0 = Math.floor(cx / (CHW * T)), c1 = Math.floor((cx + VW) / (CHW * T));
  for (let ci = c0; ci <= c1; ci++) { if (ci * CHW >= L.W) break; X.drawImage(chunk(ci), ci * CHW * T, 0, CHW * T, (ROWS * T + 140)); }
  for (const b of L.crum) if (b.st === 1 || b.st === 2 || b.st === 0) { const sh = b.st === 1 ? Math.sin(G.t * 60) * 1.5 : 0; X.drawImage(TILE.crum, b.x * T + sh, b.y * T + (b.st === 2 ? b.fy : 0), T, T); }
  for (const s of L.spikes) X.drawImage(SPR.spike, s.x, s.y, T, T);
  if (L.gate) drawGate(X, L.gate, G.t);
  for (const f of L.flags) drawFlag(X, f, G.t);
  for (const o of L.gems) { const y = o.y + Math.sin(G.t * 2.5 + o.t) * 4; X.drawImage(SPR.gem, o.x - 25, y - 50, 50, 58); }
  for (const o of L.coins) if (o.x > cx - 40 && o.x < cx + VW + 40) drawCoin(X, o, G.t);
  for (const b of L.bugs) drawBug(X, b, 1.3);
  const st = !P.gr ? 'air' : Math.abs(P.vx) > 30 ? 'run' : 'idle';
  if (!(P.inv > 0 && Math.floor(G.t * 16) % 2)) {
    if (P.dash > 0) { X.globalAlpha = .3; drawHero(X, P.x - P.face * 26, P.y, 1.06, P.face, 'run', P.ph, G.t); X.globalAlpha = 1; }
    X.fillStyle = 'rgba(30,20,10,.25)'; X.beginPath(); X.ellipse(P.x, P.gr ? P.y : P.y + 2, 14, 3, 0, 0, 7); X.fill();
    drawHero(X, P.x, P.y + 1, 1.06, P.face, st, P.ph, G.t);
  }
  for (const p of PT) { X.globalAlpha = Math.max(0, p.l / p.m) * .8; X.fillStyle = p.c; X.beginPath(); X.arc(p.x, p.y, p.s * (1.4 - p.l / p.m * .6) * .5, 0, 7); X.fill(); } X.globalAlpha = 1;
  // premier plan : feuilles dans les coins
  X.setTransform(1, 0, 0, 1, 0, 0);
  const sw = Math.sin(G.t * 1.3) * 4 * k, fh = BG.fg.height;
  X.drawImage(BG.fg, -BG.fg.width * .18 + sw, SH - fh * .92);
  X.save(); X.translate(SW, 0); X.scale(-1, 1); X.drawImage(BG.fg, -BG.fg.width * .22 - sw, SH - fh * .8); X.restore();
  // vignette
  X.drawImage(BG.vig, 0, 0);
}
function paintVignette() { const c = mk(SW, SH), x = c.getContext('2d'), g = x.createRadialGradient(SW / 2, SH / 2, SH * .35, SW / 2, SH / 2, SW * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,14,6,.42)'); x.fillStyle = g; x.fillRect(0, 0, SW, SH); BG.vig = c; }

// ---------------------------------------------------------------- HUD
const HEART = f => `<svg viewBox="0 0 24 22"><path d="M12 21 2.5 11.5A5.6 5.6 0 0 1 12 4a5.6 5.6 0 0 1 9.5 7.5z" fill="${f ? '#e8322a' : '#4a2a1a'}" stroke="#3b130c" stroke-width="1.6"/>${f ? '<ellipse cx="7.5" cy="8.5" rx="2.4" ry="1.6" fill="#ff9a8a"/>' : ''}</svg>`;
let hp0 = -1;
function hud(force) {
  if (force || P.hp !== hp0) { hp0 = P.hp; $('hearts').innerHTML = [0, 1, 2, 3].map(i => HEART(i < P.hp)).join(''); }
  $('cn').textContent = 'x' + G.coins;
  const s = String(G.score).padStart(6, '0'); $('score').textContent = 'SCORE : ' + s.slice(0, 3) + ',' + s.slice(3);
  $('stage').textContent = 'ÉTAPE ' + STAGES[L.i].n; $('lv').textContent = 'x' + Math.max(0, G.lives);
}
function portrait() { const c = $('pc').getContext('2d'); c.clearRect(0, 0, 120, 120); const g = c.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#7fc0e0'); g.addColorStop(1, '#3a6f9a'); c.fillStyle = g; c.fillRect(0, 0, 120, 120); drawHero(c, 52, 200, 2.25, 1, 'idle', 0, 0); }

// ---------------------------------------------------------------- écrans
function show(k) {
  const ov = $('ov'), cd = $('card'); ov.classList.remove('hide');
  const stg = () => STAGES.map((s, i) => `<button class="go ${i < G.sv.un ? '' : 'dim'}" data-s="${i}">${s.n.split(' :')[0]}</button>`).join('');
  if (k === 'title') cd.innerHTML = `<h1>LES RUINES<br>D'ÉMERAUDE</h1><h2>Cours, saute et explore les ruines des cascades</h2>${savedRun() ? `<button class="go" id="cont">Continuer la partie (${STAGES[savedRun().i].n.split(' :')[0]})</button><p>ou commencer une étape :</p>` : ''}<div id="stg">${stg()}</div><p>Flèches ou boutons pour courir · bouton haut pour sauter · éclair pour foncer.<br>Saute sur les scarabées, ramasse les pièces et les cristaux, touche les drapeaux.</p>${G.sv.best ? `<p>Meilleur score : ${G.sv.best}</p>` : ''}`;
  else if (k === 'pause') cd.innerHTML = `<h1>PAUSE</h1><button class="go" id="res">Reprendre</button><button class="go dim" id="men">Menu</button>`;
  else if (k === 'win') cd.innerHTML = `<h1>ÉTAPE RÉUSSIE !</h1><h2>${STAGES[L.i].n}</h2><p>Score : ${G.score} · Pièces : ${G.coins}</p>${L.i + 1 < STAGES.length ? `<button class="go" data-s="${L.i + 1}">Étape suivante</button>` : '<h2>Tu as traversé toutes les ruines !</h2>'}<button class="go dim" id="men">Menu</button>`;
  else if (k === 'over') cd.innerHTML = `<h1>PERDU…</h1><h2>Score : ${G.score}</h2><button class="go" data-s="${L.i}">Rejouer</button><button class="go dim" id="men">Menu</button>`;
  cd.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s; if (i >= G.sv.un) return; aInit(); start(i, k !== 'win'); });
  const r = $('res'); if (r) r.onclick = () => { ov.classList.add('hide'); G.run = true; last = performance.now(); loop(); };
  const m = $('men'); if (m) m.onclick = () => show('title');
  const co = $('cont'); if (co) co.onclick = () => { aInit(); resume(); };
}
function pause() { snap(); if (!G.run) return; G.run = false; show('pause'); }
function start(i, fresh) {
  if (fresh) { G.score = 0; G.lives = 3; }
  loadLevel(i); live = true; snap(); $('ov').classList.add('hide'); G.run = true; last = performance.now(); loop();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---------------------------------------------------------------- boucle
let last = 0, looping = false, slow = 0;
function loop() {
  if (looping) return; looping = true;
  const f = now => {
    if (!G.run) { looping = false; render(); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    // qualité adaptative : si le téléphone peine, on peint à une résolution plus basse
    if (dt > .024) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 90 && DPR > 1) { DPR = Math.max(1, DPR - .5); slow = 0; resize(); }
    let r = dt; while (r > 0) { const d = Math.min(r, 1 / 60); step(d); r -= d; if (!G.run) break; }
    render(); requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}
function resize() {
  SW = Math.round(innerWidth * DPR); SH = Math.round(innerHeight * DPR); cv.width = SW; cv.height = SH;
  S = SH / VH; VW = SW / S;
  paintSky(); for (let i = 0; i < LAYERS.length; i++) paintLayer(i); paintWaterfall(); paintMist(); paintFG(); paintTiles(); paintSprites(); paintVignette(); paintPhoto(); TC.clear();
  if (L.g) render();
}
addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); });

// démarrage
resize(); loadLevel(0); render(); show('title');
document.fonts && document.fonts.ready.then(() => hud(true));
window.__dbg = { G, P, L, K, start, resume, snap, step, render, STAGES, drawHero, drawCoin, get DPR() { return DPR; } };
