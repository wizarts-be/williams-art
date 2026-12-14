"""Zoekt dubbele foto's per werk (hoofdfoto en galerij) met een eenvoudige beeldhash.
Schrijft data/dupes.json: per werk de galerijfoto's die build.mjs overslaat.
Opnieuw draaien na nieuwe foto's: python3 scripts/dupes.py  (vraagt Pillow)"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIMIT = 6  # verschil in bits (van 64) waaronder twee foto's als dezelfde gelden


def dhash(src):
    im = Image.open(os.path.join(ROOT, 'assets/img', src + '-900.webp')).convert('L').resize((9, 8), Image.LANCZOS)
    px = list(im.getdata())
    return sum(1 << i for i in range(64) if px[(i // 8) * 9 + i % 8] > px[(i // 8) * 9 + i % 8 + 1])


works = json.load(open(os.path.join(ROOT, 'data/works.json')))
out = {}
for w in works:
    seen = [dhash(w['cover']['src'])]
    skip = []
    for g in w['gallery']:
        h = dhash(g['src'])
        if any(bin(h ^ s).count('1') <= LIMIT for s in seen):
            skip.append(g['src'])
        else:
            seen.append(h)
    if skip:
        out[w['slug']] = skip
json.dump(out, open(os.path.join(ROOT, 'data/dupes.json'), 'w'), indent=1)
print({k: len(v) for k, v in out.items()})
