// Classement : score = correspondance texte + 0,35 × contexte.
// Mode "typing" : rien n'apparaît sans déclencheur textuel (comme le bandeau au-dessus du clavier).
// Mode "drawer" : tiroir complet, trié par contexte seul (événements et heure en tête).

import { TILES, DECOS, CAPTIONS, DUOS } from './pack.js';
import { EXTRAS } from './extras.js';

export const EXTRA_BONUS = 0.03; // un sticker bonus est fait pour ce mot précis (« GG », « SUS »…)
export const MAX_EXTRAS = 5;

export const CTX_WEIGHT = 0.35;
export const MIN_TEXT = 0.3;

const dot = (weights, signal) => {
  let s = 0;
  for (const k in weights) if (signal[k]) s += weights[k] * signal[k];
  return s;
};
const maxDot = (sets, signal) => {
  const keys = new Set(sets.flatMap((w) => Object.keys(w)));
  let s = 0;
  for (const k of keys) if (signal[k]) s += Math.max(...sets.map((w) => w[k] || 0)) * signal[k];
  return s;
};

// Décor et légende apportent une intention, mais une pose qui l'exprime d'elle-même reste préférée.
const ADDON = 0.85;
const scale = (w = {}) => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v * ADDON]));

export function rankStickers({ text = {}, ctx = {}, mode = 'typing', hasFriend = false, limit = 10 }) {
  const typing = mode === 'typing';
  if (typing && !Object.keys(text).length) return [];
  const out = [];

  // Décors d'ambiance (saison, météo) : posés sur toute pose compatible.
  // Décors thématiques (pizza, café, lune…) : en mode frappe, seulement si le texte en parle.
  const decos = DECOS.filter((d) => (typing ? dot(d.int, text) > 0 || (!d.topical && dot(d.ctx, ctx) > 0) : dot(d.ctx, ctx) > 0));
  const caps = typing ? CAPTIONS.filter((c) => dot(c.int, text) > 0) : [];

  for (const tile of TILES) {
    const D = [null, ...decos.filter((d) => d.compat.includes(tile.id))];
    const Cs = [null, ...caps.filter((c) => c.compat.includes(tile.id))];
    const best = [];
    for (const d of D) {
      for (const c of Cs) {
        const t = maxDot([tile.int, scale(d?.int), scale(c?.int)], text);
        const x = maxDot([d?.ctx || {}], ctx);
        if (typing && t < MIN_TEXT) continue;
        // Une légende qui ne colle pas au texte dominant est pénalisée par t lui-même ;
        // petit bonus quand elle colle, pour que "MDR" légendé passe devant le "MDR" nu.
        const fits = d ? Math.min(1, dot(d.int, text)) : 0; // décor qui illustre le texte ("il pleut" -> pluie)
        const score = typing ? t + CTX_WEIGHT * x + (c ? 0.06 : 0) + 0.25 * fits : x + 0.05 * tile.pop;
        best.push({ kind: 'solo', tile: tile.id, deco: d?.id || null, caption: c?.text || null, score, why: { text: t, ctx: x } });
      }
    }
    // Diversité : au plus 2 variantes par pose.
    best.sort((a, b) => b.score - a.score);
    out.push(...best.slice(0, typing ? 2 : 1 + decos.filter((d) => d.compat.includes(tile.id)).length));
  }

  if (hasFriend) {
    for (const duo of DUOS) {
      const t = dot(duo.int, text);
      const x = dot(duo.ctx, ctx);
      if (typing && t < MIN_TEXT) continue;
      // Léger bonus social : à score égal, la scène à deux passe devant.
      const score = typing ? t + CTX_WEIGHT * x + 0.15 : x + 0.03;
      out.push({ kind: 'duo', duo: duo.id, score, why: { text: t, ctx: x } });
    }
  }

  // Stickers bonus : en frappe, seulement s'ils collent au texte, les 5 meilleurs.
  const extras = [];
  for (const e of EXTRAS) {
    const t = dot(e.int, text);
    if (typing && t < MIN_TEXT) continue;
    extras.push({ kind: 'extra', extra: e.id, score: typing ? t + EXTRA_BONUS : 0, why: { text: t, ctx: 0 } });
  }
  if (typing) { extras.sort((a, b) => b.score - a.score); extras.length = Math.min(extras.length, MAX_EXTRAS); }
  out.push(...extras);

  out.sort((a, b) => b.score - a.score);
  if (!typing) return out;
  // Pas plus de 3 suggestions avec le même décor : la saison accompagne, elle ne remplace pas.
  const perDeco = {};
  return out.filter((r) => !r.deco || (perDeco[r.deco] = (perDeco[r.deco] || 0) + 1) <= 3).slice(0, limit);
}
