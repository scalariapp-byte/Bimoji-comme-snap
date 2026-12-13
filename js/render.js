// Rendu DOM d'une suggestion (pose + décor + légende, ou scène à deux).
// Un sticker n'est jamais une image figée : il est recomposé depuis sa "recette"
// ({tile, deco, caption} ou {duo}) et le pack de chaque personne.

import { tileById, decoById, DUOS, FX } from './pack.js';

// Taille de légende inversement proportionnelle à sa longueur : toujours sur une ligne.
const capStyle = (t) => `style="--fs:${Math.min(14, 122 / Math.max(4, [...t].length)).toFixed(1)}cqw"`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function layer(tileId, decoId, pack, flip = false) {
  const tile = tileById(tileId);
  const deco = decoId && decoById(decoId);
  const needsHead = deco && ['santa', 'partyhat', 'witch'].includes(deco.id);
  let over = '';
  if (deco && pack.overlays) {
    // Pack d'avatar : calques pré-rendus sur la position de SA tête.
    const o = pack.overlays[`${deco.id}_${tileId}`];
    if (o) over = `<img class="deco" src="${esc(o)}" alt="" draggable="false">`;
  } else if (deco && (tile.hat || !needsHead)) {
    over = `<svg class="deco" viewBox="0 0 300 300" aria-hidden="true">${deco.draw(tile)}</svg>`;
  }
  return `<div class="layer${flip ? ' flip' : ''}"><img src="${esc(pack[tileId - 1])}" alt="${esc(tile.name)}" draggable="false">${over}</div>`;
}

/**
 * @param recipe  {kind:'solo', tile, deco, caption} | {kind:'duo', duo}
 * @param packs   { me: string[16], friend?: string[16] } URLs des vignettes
 */
export function stickerHTML(recipe, packs) {
  if (recipe.kind === 'extra') return `<div class="stk" title="Bimoji"><div class="layer"><img src="assets/extra/${esc(recipe.extra)}.webp" alt="Bimoji" loading="lazy" draggable="false"></div></div>`;
  if (recipe.kind === 'duo') {
    const duo = DUOS.find((d) => d.id === recipe.duo);
    if (!duo || !packs.friend) return '';
    const fx = duo.fx ? `<svg class="fx" viewBox="0 0 600 300" aria-hidden="true">${FX[duo.fx]()}</svg>` : '';
    return `<div class="stk duo" title="${esc(duo.caption)}">
      ${layer(duo.me, duo.meDeco, packs.me)}${layer(duo.friend, duo.friendDeco, packs.friend, true)}
      ${fx}<span class="cap" ${capStyle(duo.caption)}>${esc(duo.caption)}</span></div>`;
  }
  const cap = recipe.caption ? `<span class="cap" ${capStyle(recipe.caption)}>${esc(recipe.caption)}</span>` : '';
  return `<div class="stk" title="${esc(recipe.caption || tileById(recipe.tile).name)}">${layer(recipe.tile, recipe.deco, packs.me)}${cap}</div>`;
}

export const recipeKey = (r) => (r.kind === 'duo' ? r.duo : `${r.tile}|${r.deco || ''}|${r.caption || ''}`);
