// Construit le dossier www/ de l'app Android à partir de index.html :
// les bibliothèques et la police sont copiées en local pour que le jeu marche hors ligne.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const www = path.join(root, 'www');
const nm = p => path.join(root, 'node_modules', p);
const fail = m => { console.error('build-www: ' + m); process.exit(1); };

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'vendor', 'fonts'), { recursive: true });

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swap = (from, to) => { if (!html.includes(from)) fail('introuvable : ' + from); html = html.replaceAll(from, to); };

swap('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'vendor/three.min.js');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Sky.js', 'vendor/Sky.js');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', 'vendor/GLTFLoader.js');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js', 'vendor/SkeletonUtils.js');
swap('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/meshopt_decoder.js', 'vendor/meshopt_decoder.js');
html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link href="vendor/fonts/fredoka.css" rel="stylesheet">');
if (/https?:\/\/(cdn|fonts)/.test(html)) fail('il reste une ressource en ligne');

fs.copyFileSync(nm('three/build/three.min.js'), path.join(www, 'vendor', 'three.min.js'));
fs.copyFileSync(nm('three/examples/js/objects/Sky.js'), path.join(www, 'vendor', 'Sky.js'));
fs.copyFileSync(nm('three/examples/js/loaders/GLTFLoader.js'), path.join(www, 'vendor', 'GLTFLoader.js'));
fs.copyFileSync(nm('three/examples/js/utils/SkeletonUtils.js'), path.join(www, 'vendor', 'SkeletonUtils.js'));
fs.copyFileSync(nm('three/examples/js/libs/meshopt_decoder.js'), path.join(www, 'vendor', 'meshopt_decoder.js'));
fs.cpSync(path.join(root, 'lib'), path.join(www, 'lib'), { recursive: true });
fs.cpSync(path.join(root, 'models'), path.join(www, 'models'), { recursive: true });
let css = '';
for (const w of [400, 600, 700]) {
  const f = `fredoka-latin-${w}-normal.woff2`;
  fs.copyFileSync(nm('@fontsource/fredoka/files/' + f), path.join(www, 'vendor', 'fonts', f));
  css += `@font-face{font-family:Fredoka;font-style:normal;font-weight:${w};font-display:swap;src:url(${f}) format('woff2')}\n`;
}
fs.writeFileSync(path.join(www, 'vendor', 'fonts', 'fredoka.css'), css);
fs.writeFileSync(path.join(www, 'index.html'), html);

for (const f of fs.readdirSync(www, { recursive: true })) {
  const p = path.join(www, f);
  if (fs.statSync(p).isFile() && fs.statSync(p).size === 0) fail('fichier vide : ' + f);
}
console.log('www/ prêt');
