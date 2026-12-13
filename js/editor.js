import { OPTIONS, DEFAULT, renderPose, randomAvatar, countOptions, combinationsLabel, normalizeAvatar } from './avatar.js';
import { buildPack } from './avatar-pack.js';

const $ = (s) => document.querySelector(s);
const bridge = window.Android; // présent dans l'app Android (WebView)
const KEY = 'bimoji.avatar';

function load() {
  try {
    const raw = bridge?.getAvatar?.() || localStorage.getItem(KEY);
    if (raw === 'random') return randomAvatar(Math.floor(Math.random() * 2e9)); // avatar d'un nouvel ami
    const a = raw && JSON.parse(raw);
    if (a && a.style !== 'paint') return normalizeAvatar(a); // un avatar « peint » ne se lit pas ici
  } catch { /* avatar illisible : on repart du défaut */ }
  return { ...DEFAULT };
}

let av = load(), pose = 0, tab = OPTIONS[0].group;
const history = [];
const groups = [...new Set(OPTIONS.map((o) => o.group))];
const CROP = { Visage: '55 48 190 190', Yeux: '80 100 140 70', 'Nez & bouche': '95 140 110 80', Cheveux: '0 0 300 300', Pilosité: '70 110 160 150', Accessoires: '30 20 240 240', Tenue: '0 160 300 140', Fond: '0 0 300 300' };

const crop = (svg, vb) => svg.replace('viewBox="0 0 300 300"', `viewBox="${vb}"`).replace(/width="\d+" height="\d+"/, '');

function set(id, v) {
  if (av[id] === v) return;
  history.push({ ...av });
  if (history.length > 60) history.shift();
  av = { ...av, [id]: v };
  render();
}

function renderStage() {
  $('#big').innerHTML = renderPose(av, pose, { size: 300 });
  $('#poses').innerHTML = Array.from({ length: 16 }, (_, i) =>
    `<button type="button" data-pose="${i + 1}" aria-pressed="${pose === i + 1}" aria-label="Pose ${i + 1}">${renderPose(av, i + 1, { size: 60 })}</button>`).join('');
  $('#undo').disabled = !history.length;
}

function renderTabs() {
  $('#tabs').innerHTML = groups.map((g) => `<button type="button" role="tab" data-tab="${g}" aria-selected="${g === tab}">${g}</button>`).join('');
}

const label = (v) => String(v).startsWith('#') || String(v).startsWith('grad:') ? '' : v;
function swatch(v) {
  if (v === 'aucune' || v === 'naturel') return `background:repeating-linear-gradient(45deg,#2a2337 0 6px,#17131f 6px 12px)`;
  if (String(v).startsWith('grad:')) { const [, a, b] = v.split(':'); return `background:linear-gradient(135deg,${a},${b})`; }
  return `background:${v}`;
}

function renderOpts() {
  const vb = CROP[tab];
  $('#opts').innerHTML = OPTIONS.filter((o) => o.group === tab).map((o) => {
    let body;
    if (o.kind === 'color') {
      const custom = String(av[o.id]).startsWith('#') && !o.values.includes(av[o.id]);
      body = `<div class="sw">${o.values.map((v) => `<button type="button" data-id="${o.id}" data-v="${v}" aria-pressed="${av[o.id] === v}" style="${swatch(v)}" title="${label(v) || v}" aria-label="${label(v) || v}"></button>`).join('')}
        <label>Libre <input type="color" data-id="${o.id}" value="${String(av[o.id]).startsWith('#') ? av[o.id] : '#888888'}" ${custom ? 'aria-pressed="true"' : ''}></label></div>`;
    } else if (o.kind === 'range') {
      body = `<div class="range">${o.values.map((v) => `<button type="button" data-id="${o.id}" data-v="${v}" data-num="1" aria-pressed="${av[o.id] === v}">${v > 0 ? '+' + v : v === 0 ? '•' : v}</button>`).join('')}</div>`;
    } else {
      body = `<div class="grid">${o.values.map((v) => `<button type="button" data-id="${o.id}" data-v="${v}" aria-pressed="${av[o.id] === v}">${crop(renderPose({ ...av, [o.id]: v }, 0), vb)}<span>${v}</span></button>`).join('')}</div>`;
    }
    return `<div class="opt"><h3>${o.label}</h3>${body}</div>`;
  }).join('');
}

function render() { renderStage(); renderTabs(); renderOpts(); }

$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderTabs(); renderOpts(); } });
$('#poses').addEventListener('click', (e) => { const b = e.target.closest('[data-pose]'); if (b) { pose = +b.dataset.pose; renderStage(); } });
$('#opts').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]');
  if (b) set(b.dataset.id, b.dataset.num ? +b.dataset.v : b.dataset.v);
});
$('#opts').addEventListener('change', (e) => { if (e.target.type === 'color') set(e.target.dataset.id, e.target.value); });
$('#rand').addEventListener('click', () => { history.push({ ...av }); av = randomAvatar(Math.floor(Math.random() * 2e9)); render(); });
$('#undo').addEventListener('click', () => { if (history.length) { av = history.pop(); render(); } });

$('#save').addEventListener('click', async () => {
  const btn = $('#save');
  btn.disabled = true;
  try {
    const pack = await buildPack(av, { onProgress: (p) => { $('#status').textContent = `Création des stickers… ${Math.round(p * 100)} %`; } });
    const payload = JSON.stringify({ avatar: av, ...pack });
    if (bridge?.savePack) {
      $('#status').textContent = 'Enregistrement…';
      bridge.savePack(payload); // l'app reprend la main et ferme l'éditeur
    } else {
      localStorage.setItem(KEY, JSON.stringify(av));
      localStorage.setItem('bimoji.avatarPack', JSON.stringify(pack));
      $('#status').innerHTML = 'Enregistré. <a href="index.html" style="color:#c4b5fd">Retour au chat</a> : ton avatar remplace la planche.';
    }
  } catch (err) {
    $('#status').textContent = 'Échec : ' + err.message;
  } finally { btn.disabled = false; }
});

$('#count').textContent = `${countOptions()} options · ${combinationsLabel()} combinaisons, + couleurs libres`;
render();
