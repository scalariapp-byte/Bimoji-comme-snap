import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, normalize, editDistance } from '../js/nlp.js';
import { timeSignals, calendarSignals, weatherTags } from '../js/context.js';
import { rankStickers } from '../js/ranker.js';

const top = (text, ctx = {}, hasFriend = false) => rankStickers({ text: analyze(text).intents, ctx, hasFriend })[0];
const I = (t) => analyze(t).intents;

test('normalisation : accents, lettres répétées, apostrophes', () => {
  assert.equal(normalize("J’ai FAAAAIM, trooop drôle"), "j'ai faim, trop drole");
});

test('déclencheurs de base', () => {
  assert.ok(I("j'ai faim").hungry > 0.8);
  assert.ok(I('bon anniversaire !').birthday > 0.8);
  assert.ok(I('trop drôle').funny > 0.8);
  assert.ok(I('mdrrrr').funny > 0.8);
  assert.ok(I('hahahaha').funny > 0.8);
  assert.ok(I('jtm').love > 0.8);
  assert.ok(I('😂').funny > 0.5);
});

test('SMS et fautes de frappe', () => {
  assert.ok(I('jai faim').hungry > 0.8);
  assert.ok(I('joyeux anniverssaire').birthday > 0.7);
  assert.equal(editDistance('faim', 'fiam'), 1);
  assert.equal(I('je fait').hungry, undefined, '"fait" ne doit pas valoir "faim"');
});

test('mot en cours de frappe (préfixe)', () => {
  assert.ok(I('joyeux annivers').birthday > 0.4);
  assert.equal(I('joyeux annivers ').birthday, undefined, 'le préfixe ne compte plus après un espace');
});

test('négation dans la même proposition', () => {
  assert.equal(I("j'ai pas faim").hungry, undefined);
  assert.equal(I("je n'ai plus faim").hungry, undefined);
  assert.ok(I("c'est pas grave mdr").funny > 0.8, "l'argot n'est pas nié");
  assert.ok(I("pas moi, j'ai faim").hungry > 0.8, 'la virgule coupe la négation');
  assert.ok(I('pas content').sad > 0.5, 'bascule vers sad');
});

test('signaux horaires et calendrier', () => {
  assert.equal(timeSignals(new Date(2026, 11, 14, 8, 0)).morning, 1);
  assert.equal(timeSignals(new Date(2026, 11, 18, 21, 0)).fridayNight, 1);
  assert.equal(timeSignals(new Date(2026, 11, 14, 23, 30)).night, 1);
  assert.equal(calendarSignals(new Date(2026, 11, 25)).christmas, 1);
  assert.ok(calendarSignals(new Date(2026, 11, 13)).christmas > 0.4);
  assert.equal(calendarSignals(new Date(2026, 6, 1)).worldcup, 1);
  assert.equal(calendarSignals(new Date(2027, 0, 1)).newyear, 1);
  assert.equal(calendarSignals(new Date(2026, 11, 13), { friendBirthday: '2001-12-13' }).birthdayFriend, 1);
  assert.deepEqual(weatherTags(63, 9), { rain: 1 });
});

test('classement : texte puis contexte', () => {
  assert.equal(top('mdr').tile, 3);
  assert.equal(top("j'ai faim").caption, "J'AI FAIM");
  assert.equal(top('bonne nuit').tile, 14);
  // À Noël, "mdr" gagne le bonnet sans perdre la pose.
  const xmas = top('mdr', { christmas: 1 });
  assert.equal(xmas.tile, 3); assert.equal(xmas.deco, 'santa');
  // Sans déclencheur : pas de bandeau.
  assert.equal(rankStickers({ text: I('rdv à 14h'), ctx: { christmas: 1 } }).length, 0);
});

test('Friendmojis seulement si l’ami a un pack', () => {
  assert.equal(top('bon anniversaire', { birthdayFriend: 1 }, true).duo, 'duo-anniv');
  assert.notEqual(top('bon anniversaire', { birthdayFriend: 1 }, false).kind, 'duo');
});

test('tiroir : événement du jour en tête', () => {
  const d = rankStickers({ text: {}, ctx: { christmas: 1 }, mode: 'drawer' });
  assert.equal(d[0].deco, 'santa');
});
