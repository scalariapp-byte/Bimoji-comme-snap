// Exporte lexique + pack vers JSON pour l'app Android (ordre des clés conservé : paires [clé, valeur]).
import { writeFileSync, mkdirSync } from 'node:fs';
import { LEXICON, EMOJI, SMS, NEGATORS } from '../js/lexicon.js';
import { TILES, DECOS, CAPTIONS, DUOS } from '../js/pack.js';
import { analyze } from '../js/nlp.js';
import { rankStickers } from '../js/ranker.js';
import { EXTRAS } from '../js/extras.js';
import { PERSOS } from '../js/persos.js';

const pairs = (o = {}) => Object.entries(o);
const lexicon = pairs(LEXICON).map(([intent, list]) => [intent, list.map((e) => {
  if (typeof e === 'string') return { s: e };
  if (e.re) return { re: e.re.source, w: e.w ?? 1, neg: e.neg ?? true };
  return { p: e.p, w: e.w ?? 0.9, neg: e.neg ?? true };
})]);
const data = {
  lexicon, emoji: pairs(EMOJI), sms: pairs(SMS), negators: [...NEGATORS],
  tiles: TILES.map((t) => ({ id: t.id, name: t.name, hat: !!t.hat, int: pairs(t.int), pop: t.pop })),
  decos: DECOS.map((d) => ({ id: d.id, label: d.label, topical: !!d.topical, ctx: pairs(d.ctx), int: pairs(d.int), compat: d.compat })),
  captions: CAPTIONS.map((c) => ({ text: c.text, int: pairs(c.int), compat: c.compat })),
  persos: PERSOS,
  extras: EXTRAS.map((e) => ({ id: e.id, int: pairs(e.int) })),
  duos: DUOS.map((d) => ({ id: d.id, me: d.me, friend: d.friend, fx: d.fx, meDeco: d.meDeco || null, friendDeco: d.friendDeco || null, caption: d.caption, int: pairs(d.int), ctx: pairs(d.ctx) })),
};
const out = process.argv[2];
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/bimoji.json`, JSON.stringify(data));

// Jeu de référence : la version Java doit produire exactement les mêmes classements.
if (process.argv[3]) {
  const texts = ['mdr', "j'ai faim", 'jai faaaim', 'bon anniversaire !', 'joyeux annivers', 'il pleut', 'bonne nuit', 'merci',
    'je sais pas', 'on joue ce soir ?', 'tu me manques', "j'arrive", 'pas content', 'salut ça va', "j'ai pas faim",
    "c'est pas grave mdr", 'trop drôle 😂', 'grrr je suis vénère', 'gg bien joué', 'bisous ❤️', 'quoi ?!', 'rdv à 14h', 'BON ANNIV', 'Noël approche 🎄', 'gg ez', 'sus', 'bruh', 'rip je suis mort', 'let s go hype', 'noob', 'j ai une idee', 'bro', 'wtf', 'mvp legend'];
  const ctxs = [{}, { christmas: 0.71, midday: 1, weekend: 0.6 }, { birthdayFriend: 1, night: 1 }, { rain: 1, morning: 1 }, { halloween: 1, fridayNight: 1, evening: 1 }];
  const cases = [];
  for (const text of texts) for (const ctx of ctxs) for (const hasFriend of [false, true]) {
    const a = analyze(text);
    cases.push({ text, ctx: pairs(ctx), hasFriend, intents: pairs(a.intents),
      top: rankStickers({ text: a.intents, ctx, hasFriend }).map((r) => [r.kind === 'extra' ? 'x:' + r.extra : r.kind === 'duo' ? r.duo : `${r.tile}|${r.deco || ''}|${r.caption || ''}`, +r.score.toFixed(6)]) });
  }
  for (const ctx of ctxs) for (const hasFriend of [false, true])
    cases.push({ drawer: true, ctx: pairs(ctx), hasFriend, top: rankStickers({ text: {}, ctx, mode: 'drawer', hasFriend }).map((r) => [r.kind === 'extra' ? 'x:' + r.extra : r.kind === 'duo' ? r.duo : `${r.tile}|${r.deco || ''}|${r.caption || ''}`, +r.score.toFixed(6)]) });
  mkdirSync(process.argv[3], { recursive: true });
  writeFileSync(`${process.argv[3]}/fixtures.json`, JSON.stringify(cases));
  console.log('fixtures:', cases.length);
}
