# -*- coding: utf-8 -*-
"""Resize + WebP-encode the selected source photos into assets/img/.

Every photo appears in exactly ONE section of the site. The hero, the about
portrait, the gallery and the before/after pairs draw from disjoint sets of
source files — see verify_unique.py, which fails the build if that is violated.
"""
import os, sys, json
from PIL import Image, ImageOps, ImageFilter
import pillow_heif
pillow_heif.register_heif_opener()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
# Source photos live outside the repo (too large, never published).
# Default: a sibling folder of the repo; override with DUDU_PHOTOS_DIR.
SRC = os.environ.get('DUDU_PHOTOS_DIR',
                     os.path.join(os.path.dirname(ROOT), 'דוד דהאן עיצוב גינות')).replace(os.sep, '/')
OUT = os.path.join(ROOT, 'assets', 'img')

GIV = SRC + '/גינת משפחת גבעתי . מנות'
BEF = GIV + '/לפני תכנון ולפני שתילות'
APR = GIV + '/בגמר השתילות  04-2025'
MO5 = GIV + '/5 חודשים לאחר שתילה 09-2029'
DRV = SRC + '/drive-download-20260705T112603Z-3-001'
KOP = SRC + '/גינת משפחת קופל  ק. כברי/לאחר שתילה'
NEW = SRC + '/תמונות נוספות'   # second photo batch added 2026-12


def W(name):
    return f'{APR}/WhatsApp Image 2026-05-19 at {name}.jpeg'


def M(name):
    return f'{MO5}/WhatsApp Image 2026-05-19 at {name}.jpeg'


# ── HERO — exclusive to the filmstrip ────────────────────────────────────────
HERO = [
    ('hero-1', f'{DRV}/IMG_9616.JPG'),
    ('hero-2', f'{SRC}/IMG_2660.JPEG'),
    ('hero-3', f'{DRV}/IMG_9672.JPG'),
    ('hero-4', f'{DRV}/76546597-0A45-4008-ABA7-68C9901782CB.jpg'),
    ('hero-5', f'{KOP}/IMG_2445.JPEG'),
    ('hero-6', f'{DRV}/IMG_9615.JPG'),
]

# ── ABOUT — exclusive ────────────────────────────────────────────────────────
# Explicit crop box (on the EXIF-transposed source) drops the phone shadow at the bottom.
PORTRAIT = [('about-portrait', f'{DRV}/IMG_9614.JPG', (60, 0, 2964, 3630))]

# ── GALLERY — exclusive; every entry a distinct scene ────────────────────────
GALLERY = [
    ('roses-sand-circle',    f'{DRV}/IMG_9609.JPG'),
    ('paver-path-border',    f'{DRV}/IMG_9617.JPG'),
    ('rose-path',            f'{DRV}/IMG_9606.JPG'),
    # IMG_9612 (wall vines) deliberately NOT used here: it is a burst frame of
    # IMG_9611, which is the "after" of the ba-wall-strip comparison.
    ('purple-border',        f'{DRV}/7B8FC5FA-E77D-4136-8024-B999CD25C8D5.jpg'),
    ('roses-bougainvillea',  f'{DRV}/BA5B56CF-E7B7-457A-8AAD-0991DFBDE6CC.jpg'),
    ('yellow-strelitzia',    f'{DRV}/4223858A-1C85-4DAF-ABA1-6D65899E172B.jpg'),
    ('strelitzia-stone-path', f'{DRV}/F06079ED-0B13-4C4F-8AED-BFD50D53C45E.jpg'),
    ('wall-flower-border',   f'{DRV}/IMG_9607.JPG'),
    ('side-path-roses',      f'{DRV}/06FAD46B-BDA8-473B-B1D9-E6A2317BE33A.jpg'),

    ('flagstone-grass-joint', f'{SRC}/IMG_2661.JPEG'),
    ('colour-mass-bed',      f'{SRC}/IMG_2663.JPEG'),
    ('colour-bed-wide',      f'{SRC}/IMG_2664.JPEG'),
    ('patio-border',         f'{SRC}/IMG_2768.JPEG'),
    ('nasturtium-daisies',   f'{SRC}/F310B889-2487-4731-863F-4ADA0C62CF85.jpg'),
    ('geranium-planter',     f'{SRC}/IMG_4826.JPEG'),
    ('cascade-planters',     f'{SRC}/IMG_4827.JPEG'),
    ('amaryllis-planter',    f'{SRC}/IMG_2653-1.JPEG'),
    ('deck-planter-grass',   f'{SRC}/IMG_2662.JPEG'),

    ('givati-bamboo-fence',  M('23.52.10')),
    ('givati-hill-view',     M('23.52.11 (2)')),

    ('koppel-dusk-beds',     f'{KOP}/IMG_1963.JPEG'),
    ('koppel-path-flowers',  f'{KOP}/IMG_1965.JPEG'),

    # ── second batch (תמונות נוספות) ─────────────────────────────────────────
    ('seaview-flagstone-lawn', f'{NEW}/IMG_2758.JPEG'),
    ('border-path-mixed',      f'{NEW}/IMG_1789.JPEG'),
    ('alocasia-side-garden',   f'{NEW}/IMG_9451.JPEG'),
    ('deck-dichondra-planters', f'{NEW}/IMG_4833.JPEG'),
    ('jasmine-door-trellis',   f'{NEW}/IMG_2036.JPEG'),
    ('petunia-stone-wall',     f'{NEW}/IMG_2147.JPEG'),
    ('browallia-steps',        f'{NEW}/IMG_1834.JPEG'),
    ('mandevilla-fence-lawn',  f'{NEW}/IMG_2565.JPEG'),

    # ── third batch ──────────────────────────────────────────────────────────
    ('lemon-mixed-border',      f'{NEW}/IMG_3354.JPEG'),
    ('crape-myrtle-planter',    f'{NEW}/FA0F5E75-4638-419C-8239-C5AB5A2369F2.JPEG'),
    ('trailing-geranium-deck',  f'{NEW}/IMG_2148.JPEG'),
    ('stephanotis-wall',        f'{NEW}/IMG_2144.JPEG'),
    ('dutch-iris-hedge',        f'{NEW}/IMG_3269.JPEG'),
    ('dichondra-bidens-planter',f'{NEW}/IMG_4826.JPEG'),
]

# ── BEFORE / AFTER — exclusive; verified same viewpoint ──────────────────────
PAIRS = [
    ('ba-curved-path',  f'{BEF}/WhatsApp Image 2026-05-19 at 23.39.43.jpeg', M('23.52.11 (5)')),
    ('ba-house-bed',    f'{BEF}/WhatsApp Image 2026-05-19 at 23.39.42.jpeg', M('23.52.11 (1)')),
    ('ba-stone-steps',  W('23.42.53'), M('23.52.11 (4)')),
    ('ba-side-strip',   f'{NEW}/side-strip-before.jpg', f'{NEW}/side-strip-after.webp'),
    ('ba-stepping',     f'{DRV}/IMG_9689.JPG', f'{DRV}/IMG_9613.JPG'),
    ('ba-wall-strip',   f'{DRV}/IMG_9661.JPG', f'{DRV}/IMG_9611.JPG'),
    ('ba-pergola-lawn', f'{NEW}/IMG_4664.JPEG', f'{NEW}/IMG_4703.JPEG'),
]

# Explicit 4:3 crop of a pair frame, so both frames line up under the slider.
PAIR_BOX = {
    'ba-side-strip-before': (0, 430, 1239, 1359),
    'ba-side-strip-after':  (43, 286, 1065, 1052),
}

os.makedirs(OUT, exist_ok=True)
manifest = {}


def load(path):
    return ImageOps.exif_transpose(Image.open(path)).convert('RGB')


def emit(slug, path, widths, ratio=None, box=None):
    if slugs is not None and slug not in slugs:
        return
    im = load(path)
    if box:
        im = im.crop(box)
    elif ratio:
        tw, th = ratio
        target = tw / th
        w, h = im.size
        if w / h > target:
            nw = int(h * target)
            im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else:
            nh = int(w / target)
            top = int((h - nh) * 0.35)          # bias slightly above centre
            im = im.crop((0, top, w, top + nh))

    out = []
    for wd in widths:
        # Never upscale: a slug only gets the widths its source can support.
        # The markup is generated from this manifest, so it cannot reference
        # a file that was skipped here.
        if wd > im.width and out:
            continue
        eff = min(wd, im.width) if out else wd
        r = im.resize((eff, max(1, round(im.height * eff / im.width))), Image.LANCZOS)
        fn = f'{slug}-{eff}.webp'
        r.save(os.path.join(OUT, fn), 'WEBP', quality=76, method=6)
        out.append({'file': fn, 'w': eff, 'h': r.height})

    manifest[slug] = {'sizes': out, 'ratio': round(im.width / im.height, 4),
                      'source': os.path.basename(path)}
    return out


# Usage: build_images.py [--only hero,about,gallery,pairs,og]
# With --only, the existing manifest.json is kept and only those slugs are
# rebuilt (so a partial rebuild never rewrites unrelated photos).
# --slugs a,b narrows it further, to named slugs (use when adding photos).
only = slugs = None
if '--slugs' in sys.argv:
    slugs = set(sys.argv[sys.argv.index('--slugs') + 1].split(','))
    if '--only' not in sys.argv:
        sys.exit('--slugs needs --only (e.g. --only gallery,pairs)')
if '--only' in sys.argv:
    only = set(sys.argv[sys.argv.index('--only') + 1].split(','))
    with open(os.path.join(OUT, 'manifest.json'), encoding='utf-8') as f:
        manifest = json.load(f)


def want(part):
    return only is None or part in only


# Hero cells are ~30vw wide (max 360px) so 320/480 serve phones; 640/1000 serve
# desktop and high-DPR screens. The browser picks via `sizes` (see app.js).
if want('hero'):
    for slug, p in HERO:
        emit(slug, p, [320, 480, 640, 1000], ratio=(3, 4))
if want('about'):
    for slug, p, box in PORTRAIT:
        emit(slug, p, [700, 1100], box=box)
if want('gallery'):
    for slug, p in GALLERY:
        emit(slug, p, [600, 1000, 1600])
if want('pairs'):
    for slug, b, a in PAIRS:
        emit(slug + '-before', b, [900, 1500], ratio=(4, 3),
             box=PAIR_BOX.get(slug + '-before'))
        emit(slug + '-after',  a, [900, 1500], ratio=(4, 3),
             box=PAIR_BOX.get(slug + '-after'))

# ── OG share image: 1200x630 JPG (WebP is not rendered by some scrapers) ─────
OG_SOURCE = dict(GALLERY)['colour-mass-bed']
if want('og'):
    im = load(OG_SOURCE)
    tw, th = 1200, 630
    w, h = im.size
    nh = round(w * th / tw)                      # crop to 1.905:1 around centre
    top = max(0, (h - nh) // 2)
    im = im.crop((0, top, w, top + min(nh, h))).resize((tw, th), Image.LANCZOS)
    im.save(os.path.join(OUT, 'og-1200x630.jpg'), 'JPEG', quality=82,
            optimize=True, progressive=True)

with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)

total = sum(os.path.getsize(os.path.join(OUT, f))
            for f in os.listdir(OUT) if f.endswith('.webp'))
print(f'{len(manifest)} slugs, {len(os.listdir(OUT))} files, {total/1e6:.1f} MB')
