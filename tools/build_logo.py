# -*- coding: utf-8 -*-
"""Regenerate every logo / favicon file from the brand sources.

One command for a future logo swap:  python tools/build_logo.py

Sources live OUTSIDE the repo, in a sibling `brand/` folder of the repo
(override with DUDU_BRAND_DIR):
  logo-dddb-circle.png    circular logo (tree + dddb), transparent outside the circle
  logo-dddb-original.webp square original; the tree-only favicon is cropped from it

Outputs (all committed):
  assets/img/logo-38.webp, logo-76.webp   header mark (tree only), 1x / 2x
  assets/img/logo-dddb-512.png             JSON-LD `logo`
  assets/img/favicon-32.png                tree in a circle, transparent corners
  assets/img/apple-touch-icon.png          180x180, opaque square
  favicon.ico                              16 + 32 + 48 (repo root, served at /favicon.ico)

If the new logo has a different tree box, change TREE_BOX below.
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.environ.get('DUDU_BRAND_DIR', os.path.join(os.path.dirname(ROOT), 'brand'))
OUT = os.path.join(ROOT, 'assets', 'img')

CIRCLE_SRC = os.path.join(BRAND, 'logo-dddb-circle.png')
ORIGINAL_SRC = os.path.join(BRAND, 'logo-dddb-original.webp')
TREE_BOX = (202, 27, 1262, 1087)  # tree only, no «dddb» text, in the 1500px original


def circle_mask(size, ss=4):
    m = Image.new('L', (size * ss, size * ss), 0)
    ImageDraw.Draw(m).ellipse((0, 0, size * ss - 1, size * ss - 1), fill=255)
    return m.resize((size, size), Image.LANCZOS)


def tree_square(size):
    """Tree-only crop on the logo's own background, opaque square."""
    img = Image.open(ORIGINAL_SRC).convert('RGB').crop(TREE_BOX)
    return img.resize((size, size), Image.LANCZOS)


def tree_circle(size):
    img = tree_square(size).convert('RGBA')
    img.putalpha(circle_mask(size))
    return img


def main():
    for p in (CIRCLE_SRC, ORIGINAL_SRC):
        if not os.path.exists(p):
            raise SystemExit(f'missing source: {p}\n(set DUDU_BRAND_DIR to the brand folder)')
    circle = Image.open(CIRCLE_SRC).convert('RGBA')

    for px in (38, 76):  # header mark: tree-only circle, same art as the favicon
        tree_circle(px).save(
            os.path.join(OUT, f'logo-{px}.webp'), 'WEBP', quality=88, method=6)
    # 256-colour palette keeps the 512px PNG small; the art is flat line work.
    circle.resize((512, 512), Image.LANCZOS).quantize(
        256, method=Image.Quantize.FASTOCTREE).save(
        os.path.join(OUT, 'logo-dddb-512.png'), optimize=True)

    tree_circle(32).save(os.path.join(OUT, 'favicon-32.png'), optimize=True)
    tree_square(180).quantize(256).save(
        os.path.join(OUT, 'apple-touch-icon.png'), optimize=True)  # stays opaque; iOS rounds it
    # Pillow downsizes the largest frame to each requested size.
    tree_circle(256).save(os.path.join(ROOT, 'favicon.ico'), format='ICO',
                          sizes=[(16, 16), (32, 32), (48, 48)])
    print('logo + favicon files written')


if __name__ == '__main__':
    main()
