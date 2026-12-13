// Analyse d'intention 100 % locale : aucune requête réseau, rien n'est stocké.
// Pipeline : normalisation -> propositions -> tokens (+ SMS) -> correspondances
// (phrases exactes, fautes de frappe, préfixe du mot en cours, regex, emojis)
// -> négation -> pondération (récence) -> score par intention (OU bruité).

import { LEXICON, EMOJI, SMS, NEGATORS } from './lexicon.js';

export function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/(\p{L})\1{2,}/gu, '$1'); // "faaaaim" -> "faim", "trooop" -> "trop"
}

// Retourne [{ t, clause }] : chaque token garde le numéro de sa proposition
// (la ponctuation coupe la portée d'une négation).
export function tokenize(text) {
  const out = [];
  normalize(text).split(/[.!?,;:\n]+/).forEach((clause, ci) => {
    for (const raw of clause.replace(/'/g, ' ').split(/[^a-z0-9+]+/)) {
      if (!raw) continue;
      for (const t of SMS[raw] || [raw]) out.push({ t, clause: ci });
    }
  });
  return out;
}

// Distance de Damerau-Levenshtein (transpositions adjacentes comprises).
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Tolérance aux fautes proportionnelle à la longueur : 0 sous 5 lettres
// ("faim"/"fait" ne doivent pas se confondre), 1 de 5 à 7, 2 au-delà.
function fuzzyEq(tok, kw) {
  if (tok === kw) return 1;
  const max = kw.length >= 8 ? 2 : kw.length >= 5 ? 1 : 0;
  if (!max || Math.abs(tok.length - kw.length) > max) return 0;
  return editDistance(tok, kw) <= max ? 0.85 : 0;
}

function compile() {
  const entries = [];
  for (const [intent, list] of Object.entries(LEXICON)) {
    for (const e of list) {
      if (typeof e === 'string') {
        const [p, w] = e.split('|');
        const toks = p.split(' ');
        entries.push({ intent, toks, w: w ? +w : toks.length > 1 ? 1 : 0.9, neg: true, label: p });
      } else if (e.re) {
        entries.push({ intent, re: e.re, w: e.w ?? 1, neg: e.neg ?? true, label: e.re.source });
      } else {
        entries.push({ intent, toks: e.p.split(' '), w: e.w ?? 0.9, neg: e.neg ?? true, label: e.p });
      }
    }
  }
  return entries;
}
const ENTRIES = compile();

function negatedAt(tokens, start) {
  const clause = tokens[start].clause;
  for (let k = start - 1; k >= Math.max(0, start - 3); k--) {
    if (tokens[k].clause !== clause) break;
    if (NEGATORS.has(tokens[k].t)) return true;
  }
  return false;
}

/**
 * @param {string} text  texte en cours de frappe
 * @returns {{ intents: Record<string, number>, matches: Array }}
 */
export function analyze(text) {
  const tokens = tokenize(text);
  const n = tokens.length;
  const typingLast = n > 0 && !/[\s.!?,;:]$/.test(text); // dernier mot encore en cours
  const matches = [];
  const recency = (end) => 0.6 + 0.4 * (n ? end / n : 1);

  for (const e of ENTRIES) {
    if (e.re) {
      tokens.forEach((tk, i) => {
        if (e.re.test(tk.t)) matches.push({ intent: e.intent, label: tk.t, kind: 'argot', w: e.w * recency(i + 1), negated: e.neg && negatedAt(tokens, i) });
      });
      continue;
    }
    const L = e.toks.length;
    for (let i = 0; i + L <= n; i++) {
      let q = 1, partial = false;
      for (let k = 0; k < L && q; k++) {
        const tok = tokens[i + k].t, kw = e.toks[k];
        let s = fuzzyEq(tok, kw);
        // Mot en cours de frappe : "anniv" -> "anniversaire" avant même la fin du mot.
        if (!s && i + k === n - 1 && k === L - 1 && typingLast && tok.length >= 4 && kw.startsWith(tok)) { s = 0.6; partial = true; }
        if (k > 0 && tokens[i + k].clause !== tokens[i].clause) s = 0;
        q *= s;
      }
      if (!q) continue;
      const negated = e.neg && negatedAt(tokens, i);
      const kind = partial ? 'préfixe' : q < 1 ? 'faute' : L > 1 ? 'phrase' : 'mot';
      const target = negated && typeof e.neg === 'string' ? e.neg : e.intent;
      matches.push({ intent: target, label: e.label, kind, w: e.w * q * recency(i + L), negated: negated && typeof e.neg !== 'string' });
    }
  }

  // Emojis sur le texte brut, position relative pour la récence.
  for (const [intent, list] of Object.entries(EMOJI)) {
    for (const em of list) {
      const at = text.lastIndexOf(em);
      if (at >= 0) matches.push({ intent, label: em, kind: 'emoji', w: 0.95 * (0.6 + 0.4 * ((at + em.length) / text.length)), negated: false });
    }
  }

  // Agrégation par intention : OU bruité (plusieurs indices renforcent, sans dépasser 1).
  const intents = {};
  for (const m of matches) {
    if (m.negated) continue;
    intents[m.intent] = 1 - (1 - (intents[m.intent] || 0)) * (1 - Math.min(1, m.w) * 0.9);
  }
  for (const k in intents) intents[k] = Math.round(Math.min(1, intents[k] / 0.9) * 1000) / 1000;
  return { intents, matches, tokens: tokens.map((t) => t.t) };
}
