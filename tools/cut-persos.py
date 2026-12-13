"""Découpe les planches de persos (grilles régulières) -> assets/extra/p/<sheet>_<n>.webp
Usage : python3 tools/cut-persos.py n1:fichier1 n2:fichier2 ...   (n = taille de grille, ex 8:planche.jpg)"""
import sys, os
from PIL import Image
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'extra', 'p')
os.makedirs(out, exist_ok=True)
for si, arg in enumerate(sys.argv[1:], 1):
    n, f = arg.split(':', 1); n = int(n)
    im = Image.open(f).convert('RGB'); W, H = im.size
    ins = 3 if n <= 8 else 1
    for r in range(n):
        for c in range(n):
            box = (round(c*W/n)+ins, round(r*H/n)+ins, round((c+1)*W/n)-ins, round((r+1)*H/n)-ins)
            t = im.crop(box)
            s = max(t.size); size = min(256, s if s >= 128 else 128)
            t = t.resize((size, size), Image.LANCZOS)
            t.save(f'{out}/{si}_{r*n+c}.webp', quality=82, method=6)
