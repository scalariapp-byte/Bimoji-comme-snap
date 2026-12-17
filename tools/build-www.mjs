// Construit www/ pour l'app Android : la police est copiée en local pour jouer hors ligne.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const www = path.join(root, 'www');
const fail = m => { console.error('build-www: ' + m); process.exit(1); };
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const link = /<link href="https:\/\/fonts\.googleapis\.com[^>]*>/;
if (!link.test(html)) fail('lien de police introuvable');
html = html.replace(link, '<link href="fonts/lilita.css" rel="stylesheet">');
if (/https?:\/\//.test(html)) fail('il reste une ressource en ligne');
const f = 'lilita-one-latin-400-normal.woff2', fe = 'lilita-one-latin-ext-400-normal.woff2';
for (const x of [f, fe]) fs.copyFileSync(path.join(root, 'node_modules/@fontsource/lilita-one/files', x), path.join(www, 'fonts', x));
fs.writeFileSync(path.join(www, 'fonts', 'lilita.css'),
  `@font-face{font-family:'Lilita One';font-weight:400;font-display:swap;src:url(${f}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212}\n` +
  `@font-face{font-family:'Lilita One';font-weight:400;font-display:swap;src:url(${fe}) format('woff2');unicode-range:U+0100-024F,U+1E00-1EFF}\n`);
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.copyFileSync(path.join(root, 'game.js'), path.join(www, 'game.js'));
fs.cpSync(path.join(root, 'assets'), path.join(www, 'assets'), { recursive: true });
for (const e of fs.readdirSync(www, { recursive: true })) { const p = path.join(www, e); if (fs.statSync(p).isFile() && fs.statSync(p).size === 0) fail('fichier vide : ' + e); }
console.log('www prêt');
