import { PAINT_OPTIONS, PAINT_DEFAULT, paintCombinations, randomPaint, renderPaintTile, buildPaintPack } from './restyle.js';

const $ = (s) => document.querySelector(s);
const bridge = window.Android; // présent dans l'app Android (WebView)
const KEY = 'bimoji.avatar';
// replaceChildren n'existe pas avant Chrome 86 (vieilles WebView Android)
const fill = (el, ...kids) => { el.textContent = ''; el.append(...kids); };

function load() {
  try {
    const raw = bridge?.getAvatar?.() || localStorage.getItem(KEY);
    if (raw === 'random') return randomPaint();
    const a = raw && JSON.parse(raw);
    if (a?.style === 'paint') return { ...PAINT_DEFAULT, ...a };
  } catch { /* illisible : couleurs d'origine */ }
  return { ...PAINT_DEFAULT };
}

let st = load(), pose = 1, gen = 0;
const history = [];

function set(k, v) {
  if (st[k] === v) return;
  history.push({ ...st });
  if (history.length > 60) history.shift();
  st = { ...st, [k]: v };
  render();
}

async function renderStage() {
  const g = ++gen;
  const big = await renderPaintTile(st, pose, { size: 300 });
  if (g !== gen) return;
  fill($('#big'), big);
  const minis = [];
  for (let id = 1; id <= 16; id++) {
    const c = await renderPaintTile(st, id, { size: 80 });
    if (g !== gen) return;
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.pose = id; b.setAttribute('aria-pressed', id === pose); b.setAttribute('aria-label', 'Pose ' + id);
    b.append(c);
    minis.push(b);
  }
  fill($('#poses'), ...minis);
}

function swatch(v) {
  if (v == null) return 'background:repeating-linear-gradient(45deg,#2a2337 0 6px,#17131f 6px 12px)';
  if (v.startsWith('g:')) { const [, a, b] = v.split(':'); return `background:linear-gradient(180deg,${a},${b})`; }
  return `background:${v}`;
}

function renderOpts() {
  $('#opts').innerHTML = PAINT_OPTIONS.map((o) => {
    const cur = st[o.key];
    const custom = cur && !o.values.includes(cur);
    return `<div class="opt"><h3>${o.label}</h3><div class="sw">${o.values.map((v, i) =>
      `<button type="button" data-k="${o.key}" data-i="${i}" aria-pressed="${cur === v}" style="${swatch(v)}" title="${v ?? 'Comme la planche'}" aria-label="${v ?? 'Comme la planche'}"></button>`).join('')}
      ${o.key === 'bg' ? '' : `<label>Libre <input type="color" data-k="${o.key}" value="${cur && cur.startsWith('#') ? cur : '#888888'}" ${custom ? 'aria-pressed="true"' : ''}></label>`}</div></div>`;
  }).join('') + '<p class="count">Case hachurée = couleur d\'origine de la planche.</p>';
}

function render() { renderStage(); renderOpts(); $('#undo').disabled = !history.length; }

$('#opts').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]');
  if (b) set(b.dataset.k, PAINT_OPTIONS.find((o) => o.key === b.dataset.k).values[+b.dataset.i]);
});
$('#opts').addEventListener('change', (e) => { if (e.target.type === 'color') set(e.target.dataset.k, e.target.value.toUpperCase()); });
$('#poses').addEventListener('click', (e) => { const b = e.target.closest('[data-pose]'); if (b) { pose = +b.dataset.pose; renderStage(); } });
$('#rand').addEventListener('click', () => { history.push({ ...st }); st = randomPaint(); render(); });
$('#undo').addEventListener('click', () => { if (history.length) { st = history.pop(); render(); } });

$('#save').addEventListener('click', async () => {
  const btn = $('#save');
  btn.disabled = true;
  try {
    const pack = await buildPaintPack(st, { onProgress: (p) => { $('#status').textContent = `Création des stickers… ${Math.round(p * 100)} %`; } });
    if (bridge?.savePack) {
      $('#status').textContent = 'Enregistrement…';
      bridge.savePack(JSON.stringify({ avatar: st, ...pack }));
    } else {
      localStorage.setItem(KEY, JSON.stringify(st));
      localStorage.setItem('bimoji.avatarPack', JSON.stringify(pack));
      $('#status').innerHTML = 'Enregistré. <a href="index.html" style="color:#c4b5fd">Retour au chat</a> : tes stickers peints remplacent la planche.';
    }
  } catch (err) {
    $('#status').textContent = 'Échec : ' + err.message;
  } finally { btn.disabled = false; }
});

$('#count').textContent = `${paintCombinations().toLocaleString('fr-FR')} combinaisons de couleurs, + couleurs libres`;
render();
