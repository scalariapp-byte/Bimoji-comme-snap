"""Découpe les stickers bonus listés dans js/extras.js depuis tes planches de stickers.
Usage : python3 tools/cut-extras.py planche_a.png planche_b.png
Boîtes : tools/extras/{a,bl,br}.json (bl/br = moitiés gauche/droite de la planche b)."""
import json, re, sys
from pathlib import Path
from PIL import Image

a = Image.open(sys.argv[1]).convert('RGB')
b = Image.open(sys.argv[2]).convert('RGB')
sheets = {'a': a, 'bl': b.crop((0, 0, 762, 1024)), 'br': b.crop((774, 0, 1536, 1024))}
boxes = {k: json.load(open(f'tools/extras/{k}.json')) for k in sheets}
ids = re.findall(r'\b(a|bl|br)(\d+) ', Path('js/extras.js').read_text())
out = Path('assets/extra'); out.mkdir(parents=True, exist_ok=True)
for sheet, n in ids:
    x0, y0, x1, y1 = boxes[sheet][int(n)]
    tile = sheets[sheet].crop((x0, y0, x1, y1))
    s = max(tile.size)
    sq = Image.new('RGB', (s, s), (0, 0, 0)); sq.paste(tile, ((s - tile.width) // 2, (s - tile.height) // 2))
    sq.resize((256, 256), Image.LANCZOS).save(out / f'{sheet}{n}.webp', quality=88)
print(len(ids), 'stickers')
