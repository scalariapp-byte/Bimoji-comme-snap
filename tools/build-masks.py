"""Calcule, une fois pour toutes, les masques de la planche peinte : cheveux, peau, vêtement, fond.

Source : assets/pack/planche.png (sans perte : la compression WebP brouille les noirs, or le
fond (~0,4 % de luminosité) ne se distingue du sweat (3-15 %) que là).
Sortie : assets/pack/base/NN.webp (vignette 300x300 sans perte, base de la recoloration)
         assets/pack/masks/NN.png (RGBA, 300x300)
  R = cheveux (+ sourcils), G = peau, B = vêtement (sweat, capuche), A = 255 - fond
Les masques sont « doux » (bords anti-crénelés) : la recoloration (js/restyle.js) mélange
pixel par pixel, ce qui garde intact le style peint (ombres, reflets, traits).

Méthode (couleur + géométrie, sans modèle d'IA) :
  - teinte chaude claire = peau ; teinte chaude sombre = cheveux ; sombre neutre = vêtement ;
  - le fond = noir pur relié au bord de la vignette, ouvert morphologiquement (les traits fins sont exclus) ;
  - on ne garde que les grandes zones connexes (élimine pupilles, bouche, ombres isolées du cou) ;
  - les rouges très saturés (flammes, cœurs) et les violets néon ne sont jamais recolorés ici.

Usage : python3 tools/build-masks.py [dossier_pack]
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

PACK = Path(sys.argv[1] if len(sys.argv) > 1 else 'assets/pack')
OUT = PACK / 'masks'


def hsv(a):
    mx, mn = a.max(2), a.min(2)
    d = np.maximum(mx - mn, 1e-6)
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, s, mx


def dilate(m, r):
    return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(2 * r + 1))) > 127


def erode(m, r):
    return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MinFilter(2 * r + 1))) > 127


def opening(m, r): return dilate(erode(m, r), r)
def closing(m, r): return erode(dilate(m, r), r)


def components(m):
    """Étiquettes 4-connexes (BFS) : liste de (aire, masque, centre y)."""
    lab = np.zeros(m.shape, np.int32)
    out, n = [], 0
    H, W = m.shape
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        n += 1
        q = deque([(y0, x0)])
        lab[y0, x0] = n
        ys = []
        while q:
            y, x = q.popleft()
            ys.append(y)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    q.append((yy, xx))
        out.append((len(ys), n, float(np.mean(ys))))
    return lab, out


def flood_from_border(m):
    lab, comps = components(m)
    H, W = m.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return np.isin(lab, list(border))


def keep_big(m, min_area, max_cy=None):
    lab, comps = components(m)
    keep = [n for area, n, cy in comps if area >= min_area and (max_cy is None or cy <= max_cy)]
    return np.isin(lab, keep)


def soft(m, blur=1.0):
    return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32) / 255


def slice_sheet(sheet, i, size=300, inset=3):
    """Même découpe que js/slicer.js."""
    W, H = sheet.size
    cw, ch = W / 4, H / 4
    r, c = divmod(i - 1, 4)
    box = (c * cw + inset, r * ch + inset, (c + 1) * cw - inset, (r + 1) * ch - inset)
    return sheet.resize((size, size), Image.LANCZOS, box=box)


def build(tile):
    a = np.asarray(tile).astype(np.float32) / 255
    h, s, v = hsv(a)
    neon = (h > 235) & (h < 310) & (s > 0.3) & (v > 0.2)
    red = ((h < 12) | (h > 340)) & (s > 0.72) & (v > 0.35)
    warm = ((h < 45) | (h > 345)) & ~red

    skin = warm & (s > 0.18) & (s < 0.82) & (v > 0.42)
    skin = keep_big(closing(skin, 1), 250)

    hair = warm & (s > 0.22) & (v > 0.04) & (v <= 0.45) & ~skin
    hair = closing(hair, 2) & ~skin
    # cheveux = grandes zones, centrées dans la moitié haute (ombres du cou et bouche exclues)
    hair = keep_big(hair, 700, max_cy=0.62 * a.shape[0])
    # sourcils : zones moyennes au-dessus des yeux, rattachées à la couleur des cheveux
    brows = keep_big(warm & (v < 0.38) & (s > 0.25) & ~hair & ~skin, 60, max_cy=0.5 * a.shape[0])
    lab, comps = components(brows & ~keep_big(brows, 700))
    elongated = []
    for area, n, cy in comps:
        ys, xs = np.nonzero(lab == n)
        if (xs.max() - xs.min() + 1) >= 2.2 * (ys.max() - ys.min() + 1):  # iris = rond, sourcil = allongé
            elongated.append(n)
    # ce que la peau entoure (yeux, bouche) n'est pas des cheveux, même relié à la frange
    sk = closing(skin, 3)
    enclosed = ~flood_from_border(~sk) & ~sk
    hair = (hair & ~enclosed) | np.isin(lab, elongated)

    vb = np.asarray(Image.fromarray((v * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255
    bg = closing(opening(flood_from_border(vb < 0.025), 2), 1)
    # haut de vignette : bas du sweat de la vignette du dessus, qui déborde à la découpe
    band = np.zeros_like(bg); band[:14] = True
    bg |= band & (v < 0.2) & ~skin & ~hair

    # sweat : sombre et peu saturé (les reflets violets restent violets), hors peau/cheveux/fond,
    # grandes zones dans le bas de la vignette (la capuche de la pose 12 comprise)
    dark = (v < 0.4) & ((s < 0.4) | (v < 0.06)) & ~neon & ~red & ~bg
    # les traits du visage et les mèches restent hors du sweat
    cand = dark & ~dilate(skin, 2) & ~dilate(hair, 1)
    lab, comps = components(cand)
    keep = [n for area, n, cy in comps if area >= 1500 and cy >= 0.4 * a.shape[0]]
    cloth = closing(np.isin(lab, keep), 1) & dark & ~skin & ~hair
    # zones du sweat teintées par l'éclairage violet : on les gagne de proche en proche depuis
    # le sweat déjà trouvé (croissance limitée : le halo violet du fond reste hors masque)
    tinted = (v < 0.2) & (h > 220) & (h < 320) & ~bg & ~skin & ~hair
    for _ in range(10):
        cloth = cloth | (dilate(cloth, 1) & tinted)

    R = soft(hair) * (~neon)
    G = soft(skin) * (~neon)
    B = soft(cloth) * (~neon)
    A = 1 - soft(bg, 0.8)
    rgba = np.stack([R, G, B, A], 2)
    return Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), 'RGBA')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    (PACK / 'base').mkdir(exist_ok=True)
    sheet = Image.open(PACK / 'planche.png').convert('RGB')
    for i in range(1, 17):
        tile = slice_sheet(sheet, i)
        tile.save(PACK / 'base' / f'{i:02d}.webp', lossless=True, quality=100, method=6)
        build(tile).save(OUT / f'{i:02d}.png', optimize=True)
        print('masque', i)


if __name__ == '__main__':
    main()
