# Image pipeline

The site's image markup is **generated**, not hand-written. Run in this order
after changing any photo selection:

```bash
python tools/build_images.py    # source photos -> assets/img/*.webp + manifest.json
python tools/verify_unique.py   # FAILS if any photo appears in two sections
python tools/gen_gallery.py     # rewrites the gallery tiles in index.html
python tools/sync_markup.py     # rewrites every other srcset + inlines window.__IMG
```

## Why generated

`build_images.py` never upscales, so a slug only gets the widths its source can
actually support (many originals are WhatsApp-compressed). Hand-written srcsets
drifted from that and 404'd — including 8 gallery lightbox images. Generating the
markup from `manifest.json` makes that class of bug impossible.

## Why verify_unique.py

The client requires that no photo appear twice on the site. The hero, about
portrait, gallery and before/after pairs draw from **disjoint** source sets.
The check is two-layer:

- source-file identity — the same file used by two slugs
- perceptual hash (distance <= 14) — different files that are the same shot.
  The source folders contain near-identical burst frames, which a filename
  check does not catch.

A before/after pair is exempt from the second check: those two frames are
*supposed* to show the same place.
