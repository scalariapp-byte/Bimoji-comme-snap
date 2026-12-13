// Découpe côté client d'une planche 4x4 (même ordre de poses que la tienne)
// en 16 vignettes 300x300 WebP. Sert à importer le pack d'un ami : tout reste
// dans le navigateur (localStorage), rien n'est envoyé.

export async function sliceSheet(file, { size = 300, inset = 3 } = {}) {
  const bmp = await createImageBitmap(file);
  const cw = bmp.width / 4, ch = bmp.height / 4;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const out = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      g.clearRect(0, 0, size, size);
      g.drawImage(bmp, c * cw + inset, r * ch + inset, cw - 2 * inset, ch - 2 * inset, 0, 0, size, size);
      out.push(canvas.toDataURL('image/webp', 0.82));
    }
  }
  bmp.close?.();
  return out;
}
