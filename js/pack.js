// Le pack = 16 poses de base (ta planche 4x4) + décors contextuels + légendes.
// Une suggestion = pose (+ décor) (+ légende). Les poses portent leurs propres
// intentions ; décors et légendes en ajoutent sans redessiner l'avatar.
// hat = [x, y, rotation] : sommet du crâne dans la vignette 300x300 (null = pas de chapeau possible).

export const TILES = [
  { id: 1, name: 'Pouce levé', hat: [175, 26, 8], int: { ok: 1, thanks: 0.75, congrats: 0.6, happy: 0.6, hello: 0.45, cool: 0.3 }, pop: 0.9 },
  { id: 2, name: 'Couronne', hat: null, int: { proud: 1, congrats: 0.5, cool: 0.45, no: 0.3 }, pop: 0.5 },
  { id: 3, name: 'Fou rire', hat: [150, 34, -6], int: { funny: 1, happy: 0.7 }, pop: 1 },
  { id: 4, name: 'Lunettes', hat: [140, 30, 0], int: { cool: 1, proud: 0.6, sunny: 0.6, hot: 0.35, hello: 0.3, travel: 0.3 }, pop: 0.7 },
  { id: 5, name: 'Choqué', hat: [128, 44, -6], int: { surprised: 1, stress: 0.3, hungry: 0.2 }, pop: 0.8 },
  { id: 6, name: 'Énervé', hat: [140, 42, 0], int: { angry: 1, no: 0.45, sad: 0.2 }, pop: 0.6 },
  { id: 7, name: 'Blasé', hat: [122, 46, -10], int: { bored: 1, tired: 0.7, sad: 0.45, question: 0.2 }, pop: 0.6 },
  { id: 8, name: 'Bisou', hat: [150, 40, 0], int: { kiss: 1, love: 0.8, bye: 0.5, thanks: 0.4 }, pop: 0.8 },
  { id: 9, name: 'Réfléchit', hat: [140, 38, 0], int: { question: 1, dunno: 0.6 }, pop: 0.5 },
  { id: 10, name: 'Haussement', hat: [170, 38, 0], int: { dunno: 1, no: 0.4, sorry: 0.4, question: 0.3 }, pop: 0.6 },
  { id: 11, name: 'Stress', hat: [158, 44, 0], int: { stress: 1, late: 0.7, sorry: 0.6, sad: 0.5, angry: 0.2 }, pop: 0.6 },
  { id: 12, name: 'Capuche', hat: null, int: { mystery: 1, cool: 0.4, no: 0.3, proud: 0.3 }, pop: 0.4 },
  { id: 13, name: 'Gamer', hat: [182, 26, 4], int: { gaming: 1, cool: 0.2 }, pop: 0.6 },
  { id: 14, name: 'Dodo', hat: [170, 36, 0], int: { goodnight: 1, tired: 0.85, love: 0.2 }, pop: 0.7 },
  { id: 15, name: 'Toi !', hat: [160, 24, 0], int: { you: 1, hello: 0.3, congrats: 0.3 }, pop: 0.5 },
  { id: 16, name: 'Coup de foudre', hat: [160, 32, 0], int: { love: 1, happy: 0.5, surprised: 0.4, hungry: 0.3 }, pop: 0.8 },
];
export const tileById = (id) => TILES.find((t) => t.id === id);
const HAT = TILES.filter((t) => t.hat).map((t) => t.id);
const ALL = TILES.map((t) => t.id);
const FESTIVE = [1, 3, 4, 5, 8, 9, 10, 13, 14, 15, 16];

// ---------- dessins SVG (repère 300x300) ----------
// Le bord du chapeau se pose dans les cheveux (~40 px sous le sommet), à 78 % de taille.
const hatAt = ([x, y, r], body) => `<g transform="translate(${x} ${y + 40}) rotate(${r}) scale(.78)">${body}</g>`;
const santaHat = (a) => hatAt(a, `
  <path d="M-62 2 Q-46 -78 22 -86 Q62 -86 74 -40 L58 -36 Q48 -62 18 -56 Q44 -28 58 2 Z" fill="#d62828" stroke="#7a0f0f" stroke-width="3"/>
  <rect x="-70" y="-14" width="140" height="26" rx="13" fill="#fff" stroke="#ccc" stroke-width="2"/>
  <circle cx="68" cy="-38" r="14" fill="#fff" stroke="#ccc" stroke-width="2"/>`);
const partyHat = (a) => hatAt(a, `
  <path d="M-34 0 L0 -92 L34 0 Z" fill="#7c4dff" stroke="#2a1366" stroke-width="3"/>
  <path d="M-25 -24 L20 -40 M-16 -50 L12 -62" stroke="#ffd60a" stroke-width="7" stroke-linecap="round"/>
  <circle cx="0" cy="-94" r="11" fill="#ff4d6d" stroke="#2a1366" stroke-width="3"/>`);
const witchHat = (a) => hatAt(a, `
  <ellipse cx="0" cy="-4" rx="80" ry="14" fill="#2b1b3f" stroke="#a78bfa" stroke-width="3"/>
  <path d="M-38 -8 Q-20 -70 8 -96 Q20 -108 38 -92 Q16 -84 34 -8 Z" fill="#2b1b3f" stroke="#a78bfa" stroke-width="3"/>
  <rect x="-37" y="-26" width="72" height="12" fill="#f97316"/>`);
const confetti = (seed = 1) => {
  const c = ['#ffd60a', '#ff4d6d', '#4cc9f0', '#80ed99', '#c77dff'];
  let s = '', r = seed * 9301;
  for (let i = 0; i < 26; i++) {
    r = (r * 9301 + 49297) % 233280; const x = (r / 233280) * 300;
    r = (r * 9301 + 49297) % 233280; const y = (r / 233280) * 120;
    r = (r * 9301 + 49297) % 233280; const rot = (r / 233280) * 180;
    s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="10" height="5" rx="2" fill="${c[i % 5]}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  return s;
};
const heart = (x, y, s = 1, fill = '#ff2d55') =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-14 -6 -8 -18 0 -10 C8 -18 14 -6 0 8 Z" fill="${fill}" stroke="#fff" stroke-width="1.5"/>`;
const flakes = (n = 22, seed = 3) => {
  let s = '', r = seed * 7777;
  for (let i = 0; i < n; i++) {
    r = (r * 9301 + 49297) % 233280; const x = (r / 233280) * 300;
    r = (r * 9301 + 49297) % 233280; const y = (r / 233280) * 300;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(3 + (i % 3) * 1.5).toFixed(1)}" fill="#fff" opacity=".9"/>`;
  }
  return s;
};
const rainLines = () => {
  let s = '';
  for (let i = 0; i < 30; i++) {
    const x = (i * 53) % 300, y = 40 + ((i * 97) % 240);
    s += `<line x1="${x}" y1="${y}" x2="${x - 8}" y2="${y + 22}" stroke="#7cc6ff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`;
  }
  return s;
};
const cloud = (x, y) => `<g transform="translate(${x} ${y})" fill="#cfd8e3" stroke="#5b6b80" stroke-width="2.5">
  <path d="M0 30 Q-4 8 18 8 Q24 -10 44 -4 Q58 -14 70 4 Q90 4 88 30 Z"/></g>`;
const corner = (body) => `<g transform="translate(14 12)">${body}</g>`;
const sun = corner(`<g transform="translate(30 30)">${Array.from({ length: 8 }, (_, i) =>
  `<line x1="0" y1="-30" x2="0" y2="-42" stroke="#ffb703" stroke-width="5" stroke-linecap="round" transform="rotate(${i * 45})"/>`).join('')}
  <circle r="22" fill="#ffd60a" stroke="#fb8500" stroke-width="3"/></g>`);
const plane = corner(`<g transform="translate(34 32) rotate(-25)" fill="#e9f1ff" stroke="#1d3557" stroke-width="2.5">
  <path d="M-34 0 Q-34 -6 -26 -6 L26 -6 Q38 -6 40 0 Q38 6 26 6 L-26 6 Q-34 6 -34 0 Z"/>
  <path d="M-4 -6 L-18 -30 L-8 -30 L14 -6 Z M-4 6 L-18 30 L-8 30 L14 6 Z M-30 -5 L-38 -18 L-32 -18 L-22 -5 Z"/></g>`);
const ball = corner(`<g transform="translate(30 30)"><circle r="26" fill="#fff" stroke="#111" stroke-width="3"/>
  <path d="M0 -9 L9 -3 L6 8 L-6 8 L-9 -3 Z" fill="#111"/>
  <path d="M0 -9 L0 -26 M9 -3 L24 -9 M6 8 L15 21 M-6 8 L-15 21 M-9 -3 L-24 -9" stroke="#111" stroke-width="2.5"/></g>`);
const pizza = corner(`<g transform="translate(8 6)"><path d="M0 0 L60 10 L22 64 Z" fill="#ffcf56" stroke="#a0522d" stroke-width="3"/>
  <path d="M0 0 L60 10" stroke="#c8792a" stroke-width="8" stroke-linecap="round"/>
  <circle cx="28" cy="22" r="6" fill="#d62828"/><circle cx="20" cy="38" r="5" fill="#d62828"/><circle cx="40" cy="20" r="4" fill="#d62828"/></g>`);
const coffee = corner(`<g transform="translate(10 16)"><rect width="40" height="44" rx="6" fill="#fff" stroke="#333" stroke-width="3"/>
  <path d="M40 10 q16 0 16 12 q0 12 -16 12" fill="none" stroke="#333" stroke-width="3"/><rect x="4" y="6" width="32" height="8" fill="#6b3e1e"/>
  <path d="M12 -2 q5 -8 0 -16 M26 -2 q5 -8 0 -16" stroke="#ddd" stroke-width="3" fill="none" stroke-linecap="round"/></g>`);
const moon = corner(`<g transform="translate(32 30)"><path d="M10 -26 A28 28 0 1 0 10 26 A22 22 0 1 1 10 -26 Z" fill="#ffe66d" stroke="#b08900" stroke-width="2"/>
  <circle cx="40" cy="-10" r="3" fill="#fff"/><circle cx="34" cy="22" r="2" fill="#fff"/></g>`);
const notes = corner(`<g fill="#c77dff" stroke="#fff" stroke-width="1.5"><ellipse cx="14" cy="52" rx="10" ry="7"/><rect x="22" y="10" width="4" height="42"/>
  <ellipse cx="50" cy="44" rx="10" ry="7"/><rect x="58" y="2" width="4" height="42"/><path d="M22 10 L62 2 L62 12 L22 20 Z"/></g>`);
const disco = corner(`<g transform="translate(32 34)"><line x1="0" y1="-34" x2="0" y2="-22" stroke="#aaa" stroke-width="2"/>
  <circle r="24" fill="#b8c0cc" stroke="#fff" stroke-width="2"/>
  <path d="M-24 0 H24 M0 -24 V24 M-17 -17 L17 17 M-17 17 L17 -17" stroke="#6c7a89" stroke-width="2"/>
  <path d="M30 -20 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 l8 -4 Z" fill="#ffd60a"/></g>`);
const clock = corner(`<g transform="translate(30 32)"><circle r="26" fill="#fff" stroke="#e63946" stroke-width="4"/>
  <path d="M0 -16 V0 L12 8" stroke="#111" stroke-width="4" stroke-linecap="round" fill="none"/>
  <path d="M-22 -28 l-8 -6 M22 -28 l8 -6" stroke="#e63946" stroke-width="4" stroke-linecap="round"/></g>`);
const pumpkin = `<g transform="translate(238 238)"><ellipse rx="34" ry="28" fill="#f97316" stroke="#7c2d12" stroke-width="3"/>
  <path d="M-12 -28 Q0 -10 12 -28" fill="none" stroke="#7c2d12" stroke-width="3"/><rect x="-4" y="-40" width="8" height="14" fill="#166534"/>
  <path d="M-18 -6 l8 -8 l4 8 Z M18 -6 l-8 -8 l-4 8 Z M-16 8 Q0 20 16 8 L8 12 L0 6 L-8 12 Z" fill="#1c1917"/></g>`;
const frost = `<rect width="300" height="300" fill="#7cc6ff" opacity=".18"/>
  <path d="M0 0 H300 V10 L290 34 L280 10 L262 26 L250 10 L232 40 L220 10 L196 22 L184 10 L160 30 L150 10 L128 24 L116 10 L96 36 L84 10 L64 22 L52 10 L34 30 L22 10 L10 24 L0 10 Z" fill="#e0f4ff" stroke="#9fd3ff" stroke-width="2"/>`;

export const DECOS = [
  { id: 'santa', label: 'Bonnet de Noël', ctx: { christmas: 1 }, int: { christmas: 1 }, compat: FESTIVE.filter((t) => HAT.includes(t)), draw: (t) => santaHat(t.hat) + flakes(10, t.id) },
  { id: 'partyhat', label: 'Chapeau de fête', ctx: { birthdayMe: 1, birthdayFriend: 0.9 }, int: { birthday: 1, party: 0.4 }, compat: FESTIVE.filter((t) => HAT.includes(t)), draw: (t) => partyHat(t.hat) + confetti(t.id) },
  { id: 'witch', label: 'Chapeau de sorcier', ctx: { halloween: 1 }, int: { halloween: 1 }, compat: HAT, draw: (t) => witchHat(t.hat) + pumpkin },
  { id: 'confetti', label: 'Confettis', ctx: { newyear: 1 }, int: { newyear: 1, congrats: 0.5, party: 0.6 }, compat: [1, 2, 3, 4, 8, 15, 16], draw: (t) => confetti(t.id + 7) },
  { id: 'hearts', label: 'Cœurs', ctx: { valentine: 1 }, int: { valentine: 1, love: 0.6 }, compat: [8, 16, 1, 3, 14], draw: () => heart(40, 40, 2.2) + heart(262, 120, 1.6) + heart(30, 200, 1.3, '#ff7aa2') + heart(255, 250, 1.8) },
  { id: 'rain', label: 'Pluie', ctx: { rain: 1 }, int: { rain: 1 }, compat: [7, 11, 9, 6, 14, 10, 12, 5], draw: () => rainLines() + cloud(6, 10) },
  { id: 'snow', label: 'Neige', ctx: { snow: 1 }, int: { snow: 1, cold: 0.6 }, compat: ALL, draw: (t) => flakes(28, t.id) },
  { id: 'frost', label: 'Givre', ctx: { cold: 1 }, int: { cold: 1 }, compat: [11, 7, 5, 6, 10, 14], draw: (t) => frost + flakes(10, t.id + 2) },
  { id: 'sun', label: 'Soleil', ctx: { hot: 1, sunny: 0.8, summer: 0.5 }, int: { hot: 1, sunny: 1 }, compat: [4, 7, 1, 11, 3], draw: () => sun },
  { id: 'plane', label: 'Avion', ctx: { airport: 1, summer: 0.4 }, int: { travel: 1 }, compat: [4, 1, 15, 3, 16], draw: () => plane },
  { id: 'ball', label: 'Ballon', ctx: { worldcup: 1 }, int: { football: 1 }, compat: [3, 5, 1, 2, 6, 16, 15], draw: () => ball },
  { id: 'pizza', topical: true, label: 'Pizza', ctx: { midday: 0.45, evening: 0.3 }, int: { hungry: 1 }, compat: [16, 5, 9, 3], draw: () => pizza },
  { id: 'coffee', topical: true, label: 'Café', ctx: { morning: 1 }, int: { morning: 1, tired: 0.3 }, compat: [7, 14, 1, 4], draw: () => coffee },
  { id: 'moon', topical: true, label: 'Lune', ctx: { night: 1 }, int: { goodnight: 0.8 }, compat: [14, 12, 7], draw: () => moon },
  { id: 'notes', topical: true, label: 'Notes', ctx: { musicday: 1 }, int: { music: 1, party: 0.3 }, compat: [13, 3, 4, 1], draw: () => notes },
  { id: 'disco', topical: true, label: 'Boule disco', ctx: { fridayNight: 0.8 }, int: { party: 1 }, compat: [4, 3, 2, 12, 1], draw: () => disco },
  { id: 'clock', topical: true, label: 'Réveil', ctx: {}, int: { late: 1 }, compat: [11, 5], draw: () => clock },
];

// Légendes : déclenchées uniquement par le texte (on n'écrit pas à ta place sans indice).
const C = (text, int, compat) => ({ id: text, text, int, compat });
export const CAPTIONS = [
  C('MDR', { funny: 1 }, [3]), C('TROP DRÔLE', { funny: 0.9 }, [3, 5]),
  C('MERCI !', { thanks: 1 }, [1, 8]), C('BRAVO !', { congrats: 1 }, [1, 2, 15]), C('OK !', { ok: 1 }, [1]),
  C('NON.', { no: 1 }, [6, 12, 10, 2]), C('QUOI ?!', { surprised: 1 }, [5, 16]), C('GRR', { angry: 1 }, [6]),
  C('LA FLEMME', { bored: 1 }, [7]), C('CREVÉ', { tired: 1 }, [7, 14]), C('BONNE NUIT', { goodnight: 1 }, [14, 12]),
  C('BONJOUR', { morning: 1, hello: 0.6 }, [1, 7, 4]), C('SALUT !', { hello: 1 }, [1, 15, 4, 8]), C('À PLUS', { bye: 1 }, [8, 1, 4]),
  C("JE T'AIME", { love: 1 }, [16, 8]), C('TU ME MANQUES', { miss: 1 }, [16, 8, 7]), C('BISOUS', { kiss: 1 }, [8]), C('HMM…', { question: 1 }, [9]),
  C('JSP', { dunno: 1 }, [10, 9]), C('DÉSOLÉ', { sorry: 1 }, [11, 10]), C("J'ARRIVE !", { late: 1 }, [11, 5]),
  C('AU SECOURS', { stress: 1 }, [11]), C('TOI !', { you: 1 }, [15]), C('CHUT…', { mystery: 1 }, [12]),
  C('ON JOUE ?', { gaming: 1 }, [13]), C("J'AI FAIM", { hungry: 1 }, [16, 5, 9]),
  C('JOYEUX ANNIV !', { birthday: 1 }, [3, 1, 16, 8]), C('JOYEUX NOËL', { christmas: 1 }, [1, 3, 16, 8]),
  C('BONNE ANNÉE', { newyear: 1 }, [3, 1, 16, 4]), C('BOUH !', { halloween: 1 }, [6, 12, 5]),
  C('IL PLEUT…', { rain: 1 }, [7, 11, 9, 14]), C('IL NEIGE !', { snow: 1 }, [5, 16, 3, 1]), C('ÇA CAILLE', { cold: 1 }, [11, 7, 5]),
  C('CANICULE', { hot: 1 }, [4, 7, 11]), C('EN VACANCES', { travel: 1 }, [4, 1]), C('BUUUT !', { football: 1 }, [3, 5, 2]),
  C("C'EST LA FÊTE", { party: 1 }, [4, 3, 2]), C('TRISTE', { sad: 1 }, [7, 11]), C('STYLÉ', { cool: 1 }, [4]),
  C('LE BOSS', { proud: 1 }, [2, 4]), C('BEAU GOSSE', { love: 0.5, cool: 0.6 }, [4]), C('LOVE', { love: 0.9, valentine: 0.8 }, [16, 8]),
];

// Friendmojis : scènes à deux. `me`/`friend` = numéro de pose dans chaque pack.
export const DUOS = [
  { id: 'duo-love', me: 16, friend: 8, fx: 'hearts', caption: 'LOVE', int: { love: 0.95, kiss: 0.7, miss: 0.8, valentine: 0.8 }, ctx: { valentine: 1 } },
  { id: 'duo-clash', me: 6, friend: 15, fx: 'clash', caption: 'BAGARRE !', int: { angry: 0.75, you: 0.6, funny: 0.35 }, ctx: {} },
  { id: 'duo-mdr', me: 3, friend: 3, fx: null, caption: 'MDR', int: { funny: 0.9 }, ctx: {} },
  { id: 'duo-topela', me: 1, friend: 1, fx: 'spark', caption: 'TOPE LÀ', int: { congrats: 0.9, ok: 0.65, thanks: 0.55 }, ctx: {} },
  { id: 'duo-game', me: 13, friend: 13, fx: null, caption: 'ON JOUE ?', int: { gaming: 1 }, ctx: { weekend: 0.3 } },
  { id: 'duo-anniv', me: 3, friend: 16, fx: 'confetti', friendDeco: 'partyhat', caption: 'JOYEUX ANNIV !', int: { birthday: 1 }, ctx: { birthdayFriend: 1.2 } },
  { id: 'duo-dodo', me: 14, friend: 14, fx: 'moon', caption: 'BONNE NUIT', int: { goodnight: 0.85, tired: 0.4 }, ctx: { night: 0.4 } },
  { id: 'duo-choc', me: 5, friend: 5, fx: null, caption: 'QUOI ?!', int: { surprised: 0.85 }, ctx: {} },
  { id: 'duo-jsp', me: 10, friend: 9, fx: null, caption: 'AUCUNE IDÉE', int: { dunno: 0.85, question: 0.5 }, ctx: {} },
  { id: 'duo-noel', me: 1, friend: 3, fx: 'snow', meDeco: 'santa', friendDeco: 'santa', caption: 'JOYEUX NOËL', int: { christmas: 1 }, ctx: { christmas: 0.9 } },
];

export const decoById = (id) => DECOS.find((d) => d.id === id);
export const FX = {
  hearts: () => heart(300, 60, 2.4) + heart(270, 120, 1.5) + heart(330, 110, 1.7, '#ff7aa2'),
  clash: () => `<path d="M300 40 L284 100 L304 100 L290 160 L326 86 L304 86 L318 40 Z" fill="#ffd60a" stroke="#d00000" stroke-width="4" stroke-linejoin="round"/>`,
  spark: () => `<g transform="translate(300 70)" fill="#ffd60a" stroke="#fff" stroke-width="2"><path d="M0 -36 L8 -8 L36 0 L8 8 L0 36 L-8 8 L-36 0 L-8 -8 Z"/></g>`,
  confetti: () => confetti(5) + `<g transform="translate(300 0)">${confetti(8)}</g>`,
  moon: () => `<g transform="translate(270 0)">${moon}</g>`,
  snow: () => flakes(20, 4) + `<g transform="translate(300 0)">${flakes(20, 9)}</g>`,
};
