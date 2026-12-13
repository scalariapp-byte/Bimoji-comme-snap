import { EXTRAS } from './extras.js';
import { PERSOS } from './persos.js';
import { analyze } from './nlp.js';
import { timeSignals, calendarSignals, fetchWeather, mergeTags, TAG_LABELS } from './context.js';
import { rankStickers } from './ranker.js';
import { stickerHTML, recipeKey } from './render.js';
import { tileById, DUOS } from './pack.js';
import { sliceSheet } from './slicer.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DEFAULT_PACK = Array.from({ length: 16 }, (_, i) => `assets/pack/${String(i + 1).padStart(2, '0')}.webp`);
const KEY = 'bimoji.v1';

// ---------- état (localStorage uniquement) ----------
function todayISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function seed() {
  return {
    me: { name: 'Moi', birthday: '', pack: 'default' },
    contacts: [
      { id: 'alex', name: 'Alex', birthday: todayISO(), pack: 'default', note: 'démo : réutilise ta planche, importe la sienne' },
      { id: 'sam', name: 'Sam', birthday: '2004-05-18', pack: 'default', note: 'démo : réutilise ta planche' },
      { id: 'ines', name: 'Inès', birthday: '2003-03-02', pack: null, note: 'pas de pack : pas de Friendmoji' },
    ],
    packs: {},
    msgs: {},
    sim: { date: '', weather: 'auto', airport: false },
    weather: null,
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { S = seed(); }
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Stockage local plein : ' + e.message); }
};

let current = null; // id du contact ouvert
// Avatar créé dans avatar.html : vignettes + calques de décor calés sur sa tête.
function avatarPack() {
  try {
    const p = JSON.parse(localStorage.getItem('bimoji.avatarPack'));
    if (!p?.tiles?.length) return null;
    return Object.assign([...p.tiles], { overlays: p.overlays });
  } catch { return null; }
}
const AVATAR = avatarPack();
const packOf = (ref) => (ref === 'default' ? DEFAULT_PACK : ref === 'avatar' ? AVATAR : ref ? S.packs[ref] : null);
// Premier avatar créé : il devient ton pack (tu peux revenir à la planche dans le panneau).
if (AVATAR && !S.me.packChosen) { S.me.pack = 'avatar'; S.me.packChosen = true; save(); }
const myPack = () => packOf(S.me.pack) || DEFAULT_PACK;
const friend = () => S.contacts.find((c) => c.id === current);

// ---------- contexte ----------
function now() { return S.sim.date ? new Date(S.sim.date) : new Date(); }
function context() {
  const d = now();
  const f = friend();
  const sim = S.sim.weather;
  let weather = {};
  if (sim === 'auto') weather = S.weather && Date.now() - S.weather.at < 3 * 3600e3 ? S.weather.tags : {};
  else if (sim !== 'none') weather = { rain: { rain: 1 }, snow: { snow: 1, cold: 0.8 }, sunny: { sunny: 1 }, hot: { hot: 1, sunny: 0.8 }, cold: { cold: 1 } }[sim] || {};
  return mergeTags(
    timeSignals(d),
    calendarSignals(d, { myBirthday: S.me.birthday, friendBirthday: f?.birthday }),
    weather,
    S.sim.airport ? { airport: 1 } : {},
  );
}

// ---------- vues ----------
function avatarThumb(ref, size = 44) {
  const p = packOf(ref);
  return p ? `<img class="thumb" src="${esc(p[0])}" width="${size}" height="${size}" alt="">` : `<span class="thumb none">?</span>`;
}

function renderList() {
  $('#contacts').innerHTML = S.contacts.map((c) => {
    const last = (S.msgs[c.id] || []).at(-1);
    const bday = calendarSignals(now(), { friendBirthday: c.birthday }).birthdayFriend ? ' 🎂' : '';
    const preview = last ? (last.type === 'sticker' ? '🖼️ Sticker' : esc(last.text)) : `<i>${esc(c.note || 'Nouveau chat')}</i>`;
    return `<li><button class="contact" data-id="${c.id}">${avatarThumb(c.pack)}<span><b>${esc(c.name)}${bday}</b><small>${preview}</small></span></button></li>`;
  }).join('');
}

function openChat(id) {
  current = id;
  const f = friend();
  $('#chat-name').textContent = f.name;
  $('#chat-avatar').innerHTML = avatarThumb(f.pack, 34);
  $('#view-list').hidden = true;
  $('#view-chat').hidden = false;
  $('#input').value = '';
  renderMessages();
  update();
  $('#input').focus();
}
function closeChat() {
  current = null;
  $('#view-chat').hidden = true;
  $('#view-list').hidden = false;
  $('#drawer').hidden = true;
  renderList();
  update();
}

function packsFor(from) {
  const mine = myPack(), theirs = packOf(friend()?.pack);
  return from === 'me' ? { me: mine, friend: theirs } : { me: theirs || mine, friend: mine };
}

function renderMessages() {
  const list = S.msgs[current] || [];
  $('#messages').innerHTML = list.map((m) => {
    const who = m.from === 'me' ? 'MOI' : esc(friend().name.toUpperCase());
    const body = m.type === 'sticker' ? stickerHTML(m.recipe, packsFor(m.from)) : `<p>${esc(m.text)}</p>`;
    return `<div class="msg ${m.from}"><span class="who">${who}</span>${body}</div>`;
  }).join('') || `<p class="empty">Tape « mdr », « j'ai faim », « bon anniversaire »…<br>Les stickers apparaissent au-dessus du clavier avant l'envoi.</p>`;
  $('#messages').scrollTop = 1e9;
}

function send(msg) {
  (S.msgs[current] ||= []).push({ ...msg, from: 'me', at: Date.now() });
  save();
  renderMessages();
  autoReply(msg);
}

// L'ami répond avec SON pack, choisi par le même moteur (démo).
function autoReply(msg) {
  const f = friend();
  if (!packOf(f.pack)) return;
  const id = current;
  const intents = msg.type === 'text' ? analyze(msg.text).intents
    : msg.recipe.kind === 'solo' ? tileById(msg.recipe.tile).int : msg.recipe.kind === 'extra' ? (EXTRAS.find((e) => e.id === msg.recipe.extra)?.int || {}) : DUOS.find((d) => d.id === msg.recipe.duo).int;
  const [best] = rankStickers({ text: intents, ctx: context(), mode: 'typing', hasFriend: false, limit: 3 })
    .sort(() => Math.random() - 0.5).slice(0, 1);
  if (!best) return;
  setTimeout(() => {
    (S.msgs[id] ||= []).push({ type: 'sticker', recipe: best, from: 'them', at: Date.now() });
    save();
    if (current === id) renderMessages();
  }, 900);
}

// ---------- bandeau de suggestions + tiroir ----------
let lastAnalysis = { intents: {}, matches: [], tokens: [] };
function update() {
  const text = $('#input')?.value || '';
  const ctx = context();
  lastAnalysis = analyze(text);
  const hasFriend = !!(current && packOf(friend()?.pack));
  const sugg = current ? rankStickers({ text: lastAnalysis.intents, ctx, mode: 'typing', hasFriend }) : [];
  const tray = $('#tray');
  tray.hidden = !sugg.length;
  tray.querySelector('.items').innerHTML = sugg.map((r, i) =>
    `<button class="pick" data-i="${i}" title="score ${r.score.toFixed(2)} (texte ${r.why.text.toFixed(2)}, contexte ${r.why.ctx.toFixed(2)})">${stickerHTML(r, packsFor('me'))}</button>`).join('');
  tray._items = sugg;
  if (!$('#drawer').hidden) renderDrawer(ctx, hasFriend);
  renderInsights(ctx, sugg);
}

function renderDrawer(ctx = context(), hasFriend = !!packOf(friend()?.pack)) {
  const all = rankStickers({ text: {}, ctx, mode: 'drawer', hasFriend });
  const seen = new Set();
  const items = all.filter((r) => !seen.has(recipeKey(r)) && seen.add(recipeKey(r)))
    .concat(PERSOS.map((id) => ({ kind: 'extra', extra: id, score: 0, why: { text: 0, ctx: 0 } })));
  const top = items.filter((r) => r.why.ctx > 0);
  $('#drawer-hint').textContent = top.length ? `En tête : ${Object.keys(ctx).map((k) => TAG_LABELS[k]).filter(Boolean).join(' · ')}` : 'Aucun signal fort : tri par popularité';
  $('#drawer .items').innerHTML = items.map((r, i) => `<button class="pick" data-i="${i}">${stickerHTML(r, packsFor('me'))}</button>`).join('');
  $('#drawer')._items = items;
}

function renderInsights(ctx, sugg) {
  $('#ctx-chips').innerHTML = Object.entries(ctx).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<span class="chip" style="--v:${v}">${TAG_LABELS[k] || k} <small>${v.toFixed(2)}</small></span>`).join('') || '<i>aucun</i>';
  const ints = Object.entries(lastAnalysis.intents).sort((a, b) => b[1] - a[1]);
  $('#intents').innerHTML = ints.length
    ? ints.map(([k, v]) => `<div class="bar"><span>${k}</span><i style="width:${v * 100}%"></i><small>${v.toFixed(2)}</small></div>`).join('')
    : '<i>Aucun déclencheur. Tape dans le chat.</i>';
  $('#matches').innerHTML = lastAnalysis.matches.map((m) =>
    `<tr class="${m.negated ? 'neg' : ''}"><td>${esc(m.label)}</td><td>${m.kind}</td><td>${m.intent}</td><td>${m.w.toFixed(2)}</td><td>${m.negated ? 'nié' : ''}</td></tr>`).join('');
  $('#tokens').textContent = lastAnalysis.tokens.join(' · ');
  $('#ranking').innerHTML = sugg.slice(0, 6).map((r) =>
    `<li>${r.kind === 'extra' ? `⭐ bonus ${r.extra}` : r.kind === 'duo' ? `👥 ${r.duo}` : `#${r.tile} ${tileById(r.tile).name}${r.deco ? ' + ' + r.deco : ''}${r.caption ? ' « ' + esc(r.caption) + ' »' : ''}`}
     <small>${r.score.toFixed(2)} = ${r.why.text.toFixed(2)} texte + 0,35×${r.why.ctx.toFixed(2)} ctx</small></li>`).join('');
}

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (el.hidden = true), 3500);
}

// ---------- météo réelle (opt-in) ----------
async function enableWeather() {
  if (!navigator.geolocation) return toast('Géolocalisation indisponible');
  navigator.geolocation.getCurrentPosition(async (pos) => {
    try {
      const w = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
      S.weather = { ...w, at: Date.now() };
      S.sim.weather = 'auto';
      save(); syncSim(); update();
      toast(`Météo : code ${w.code}, ${w.temp} °C`);
    } catch (e) { toast('Météo indisponible : ' + e.message); }
  }, (e) => toast('Position refusée : ' + e.message), { maximumAge: 600000, timeout: 10000 });
}

function syncSim() {
  $('#sim-date').value = S.sim.date;
  $('#sim-weather').value = S.sim.weather;
  $('#sim-airport').checked = S.sim.airport;
  $('#me-birthday').value = S.me.birthday;
  $('#me-pack').innerHTML = `<option value="default">Ma planche dessinée</option>${AVATAR ? '<option value="avatar">Mon avatar personnalisé</option>' : ''}${Object.keys(S.packs).map((k) => `<option value="${k}">Planche importée</option>`).join('')}`;
  $('#me-pack').value = S.me.pack;
  $('#weather-state').textContent = S.weather ? `réelle : code ${S.weather.code}, ${S.weather.temp} °C (${new Date(S.weather.at).toLocaleTimeString()})` : 'non activée';
}

// ---------- événements ----------
$('#contacts').addEventListener('click', (e) => { const b = e.target.closest('.contact'); if (b) openChat(b.dataset.id); });
$('#back').addEventListener('click', closeChat);
$('#input').addEventListener('input', update);
$('#composer').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('#input').value.trim();
  if (!text) return;
  $('#input').value = '';
  send({ type: 'text', text });
  update();
});
function pickFrom(container) {
  return (e) => {
    const b = e.target.closest('.pick'); if (!b) return;
    const r = container()._items[+b.dataset.i];
    const recipe = r.kind === 'extra' ? { kind: 'extra', extra: r.extra } : r.kind === 'duo' ? { kind: 'duo', duo: r.duo } : { kind: 'solo', tile: r.tile, deco: r.deco, caption: r.caption };
    send({ type: 'sticker', recipe });
    $('#input').value = '';
    update();
    $('#input').focus();
  };
}
$('#tray').addEventListener('click', pickFrom(() => $('#tray')));
$('#drawer').addEventListener('click', pickFrom(() => $('#drawer')));
$('#btn-drawer').addEventListener('click', () => {
  const d = $('#drawer'); d.hidden = !d.hidden;
  if (!d.hidden) renderDrawer();
});
$('#sim-date').addEventListener('input', (e) => { S.sim.date = e.target.value; save(); update(); renderList(); });
$('#sim-weather').addEventListener('change', (e) => { S.sim.weather = e.target.value; save(); update(); });
$('#sim-airport').addEventListener('change', (e) => { S.sim.airport = e.target.checked; save(); update(); });
$('#me-pack').addEventListener('change', (e) => { S.me.pack = e.target.value; S.me.packChosen = true; save(); renderList(); if (current) openChat(current); else update(); });
$('#me-birthday').addEventListener('input', (e) => { S.me.birthday = e.target.value; save(); update(); });
$('#btn-weather').addEventListener('click', enableWeather);
$('#btn-reset').addEventListener('click', () => { if (confirm('Effacer chats, packs importés et réglages ?')) { localStorage.removeItem(KEY); location.reload(); } });

async function importSheet(file, assign) {
  if (!file) return;
  try {
    const tiles = await sliceSheet(file);
    const id = 'p' + Date.now().toString(36);
    S.packs[id] = tiles;
    assign(id);
    save();
    toast('Planche importée (16 poses)');
    renderList();
    if (current) openChat(current); else update();
  } catch (e) { toast('Import impossible : ' + e.message); }
}
$('#import-me').addEventListener('change', (e) => importSheet(e.target.files[0], (id) => (S.me.pack = id)));
$('#import-friend').addEventListener('change', (e) => importSheet(e.target.files[0], (id) => (friend().pack = id)));

syncSim();
renderList();
update();
// Rafraîchit les signaux horaires chaque minute (le matin devient midi…).
setInterval(() => { if (!S.sim.date) update(); }, 60000);
