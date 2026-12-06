# -*- coding: utf-8 -*-
"""Fail if any photo appears in more than one place on the site.

Two checks:
  1. source-file identity  — the same file used by two slugs
  2. perceptual similarity — different files that are visually the same shot
     (the source folders contain several near-identical burst frames)
"""
import io, os, sys, collections
from PIL import Image, ImageOps
import imagehash
import pillow_heif
pillow_heif.register_heif_opener()

HERE = os.path.dirname(os.path.abspath(__file__))
src = io.open(os.path.join(HERE, 'build_images.py'), encoding='utf-8').read()
ns = {'__file__': os.path.join(HERE, 'build_images.py')}
exec(compile(src.split('os.makedirs')[0], 'build_images', 'exec'), ns)

slots = []
for slug, p in ns['HERO']:     slots.append(('hero', slug, p))
for slug, p, *_ in ns['PORTRAIT']: slots.append(('about', slug, p))
for slug, p in ns['GALLERY']:  slots.append(('gallery', slug, p))
for slug, b, a in ns['PAIRS']:
    slots.append(('before-after', slug + '-before', b))
    slots.append(('before-after', slug + '-after', a))

fail = False

# ── 1. identical source files ───────────────────────────────────────────────
by_src = collections.defaultdict(list)
for sec, slug, p in slots:
    by_src[os.path.normpath(p)].append((sec, slug))

reused = {p: u for p, u in by_src.items() if len(u) > 1}
print(f'[1] source-file reuse: {len(reused)} photo(s) used more than once')
for p, uses in reused.items():
    fail = True
    print(f'    FAIL {os.path.basename(p)}')
    for sec, slug in uses:
        print(f'         {sec:13s} {slug}')

# ── 2. visually near-identical, different files ─────────────────────────────
print('[2] perceptual duplicates (hash distance <= 14):')
hashes = {}
for sec, slug, p in slots:
    hashes[slug] = (sec, imagehash.phash(ImageOps.exif_transpose(Image.open(p)).convert('RGB'),
                                         hash_size=16))

keys = list(hashes)
found = 0
for i in range(len(keys)):
    for j in range(i + 1, len(keys)):
        a, b = keys[i], keys[j]
        (sa, ha), (sb, hb) = hashes[a], hashes[b]
        d = ha - hb
        if d <= 14:
            # A before/after pair is *supposed* to be the same place; it is not
            # a duplicate. Everything else is.
            if sa == sb == 'before-after' and a.rsplit('-', 1)[0] == b.rsplit('-', 1)[0]:
                continue
            found += 1
            fail = True
            print(f'    FAIL {a} ({sa})  <->  {b} ({sb})   distance={d}')
if not found:
    print('    none')

counts = collections.Counter(s for s, _, _ in slots)
print(f'\nslots: {dict(counts)}  total photos: {len(slots)}  distinct files: {len(by_src)}')
print('RESULT:', 'FAIL' if fail else 'PASS — every photo appears exactly once')
sys.exit(1 if fail else 0)
