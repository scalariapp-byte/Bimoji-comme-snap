// Rendu DOM d'une suggestion (pose + décor + légende, ou scène à deux).
// Un sticker n'est jamais une image figée : il est recomposé depuis sa "recette"
// ({tile, deco, caption} ou {duo}) et le pack de chaque personne.

import { tileById, decoById, DUOS, FX } from './pack.js';

// Taille de légende inversement proportionnelle à sa longueur : toujours sur une ligne.
const capStyle = (t) => `style="--fs:${Math.min(14, 122 / Math.max(4, [...t].length)).toFixed(1)}cqw"`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function layer(tileId, decoId, src, flip = false) {
  const tile = tileById(tileId);
  const deco = decoId && decoById(decoId);
  const needsHead = deco && ['santa', 'partyhat', 'witch'].includes(deco.id);
  const svg = deco && (tile.hat || !needsHead)
    ?`<svg class="deco" viewBox="0 0 300 300" aria-hidden="true">${deco.draw(tile)}</svg>` : '';
  return `<div class="layer${flip ? ' flip' : ''}"><img src="${esc(src)}" alt="${esc(tile.name)}" draggable="false">${svg}</div>`;
}

/**
 * @param recipe  {kind:'solo', tile, deco, caption} | {kind:'duo', duo}
 * @param packs   { me: string[16], friend?: string[16] } URLs des vignettes
 */
export function stickerHTML(recipe, packs) {
  if (recipe.kind === 'duo') {
    const duo = DUOS.find((d) => d.id === recipe.duo);
    if (!duo || !packs.friend) return '';
    const fx = duo.fx ? `<svg class="fx" viewBox="0 0 600 300" aria-hidden="true">${FX[duo.fx]()}</svg>` : '';
    return `<div class="stk duo" title="${esc(duo.caption)}">
      ${layer(duo.me, duo.meDeco, packs.me[duo.me - 1])}${layer(duo.friend, duo.friendDeco, packs.friend[duo.friend - 1], true)}
      ${fx}<span class="cap" ${capStyle(duo.caption)}>${esc(duo.caption)}</span></div>`;
  }
  const cap = recipe.caption ? `<span class="cap" ${capStyle(recipe.caption)}>${esc(recipe.caption)}</span>` : '';
  return `<div class="stk" title="${esc(recipe.caption || tileById(recipe.tile).name)}">${layer(recipe.tile, recipe.deco, packs.me[recipe.tile - 1])}${cap}</div>`;
}

export const recipeKey = (r) => (r.kind === 'duo' ? r.duo : `${r.tile}|${r.deco || ''}|${r.caption || ''}`);
