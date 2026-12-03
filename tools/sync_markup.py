# -*- coding: utf-8 -*-
"""Rewrite every image reference in index.html from the generated manifest.

The image build never upscales, so a slug only has the widths its source could
actually produce. Hand-written srcsets drifted from that and 404'd. This makes
the manifest the single source of truth for markup.
"""
import json, io, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
IMG = ROOT + '/assets/img'
manifest = json.load(io.open(IMG + '/manifest.json', encoding='utf-8'))


def entry(slug):
    return manifest[slug]


def srcset(slug):
    return ', '.join(f"assets/img/{s['file']} {s['w']}w" for s in entry(slug)['sizes'])


def smallest(slug):
    return 'assets/img/' + entry(slug)['sizes'][0]['file']


def largest(slug):
    return 'assets/img/' + entry(slug)['sizes'][-1]['file']


def dims(slug, which=0):
    s = entry(slug)['sizes'][which]
    return s['w'], s['h']


html = io.open(ROOT + '/index.html', encoding='utf-8').read()
fixed = {'srcset': 0, 'src': 0, 'full': 0, 'dims': 0}

# ---- gallery tiles + about portrait: rewrite src/srcset/width/height ----
def fix_img(m):
    tag = m.group(0)
    sm = re.search(r'src="assets/img/([a-z0-9-]+?)-(\d+)\.webp"', tag)
    if not sm:
        return tag
    slug = sm.group(1)
    if slug not in manifest:
        return tag

    new = re.sub(r'src="assets/img/[^"]+"', f'src="{smallest(slug)}"', tag)
    if 'srcset=' in new:
        new = re.sub(r'srcset="[^"]*"', f'srcset="{srcset(slug)}"', new)
        fixed['srcset'] += 1
    w, h = dims(slug)
    new = re.sub(r'\bwidth="\d+"', f'width="{w}"', new)
    new = re.sub(r'\bheight="\d+"', f'height="{h}"', new)
    fixed['dims'] += 1
    return new


html = re.sub(r'<img\b[^>]*>', fix_img, html)

# ---- data-full (lightbox source): point at the largest that exists ----
def fix_full(m):
    slug = m.group(1)
    if slug not in manifest:
        return m.group(0)
    fixed['full'] += 1
    return f'data-full="{largest(slug)}"'


html = re.sub(r'data-full="assets/img/([a-z0-9-]+?)-\d+\.webp"', fix_full, html)

# ---- inline manifest for app.js (hero strip + before/after are built in JS) ----
needed = {k: v['sizes'] for k, v in manifest.items()
          if k.startswith('hero-') or k.startswith('ba-')}
block = ('<script>window.__IMG=' +
         json.dumps({k: [[s['file'], s['w'], s['h']] for s in v] for k, v in needed.items()},
                    ensure_ascii=False, separators=(',', ':')) +
         ';</script>')

if 'window.__IMG=' in html:
    html = re.sub(r'<script>window\.__IMG=.*?</script>', block, html, flags=re.S)
else:
    html = html.replace('<script src="assets/js/app.js" defer></script>',
                        block + '\n<script src="assets/js/app.js" defer></script>')

io.open(ROOT + '/index.html', 'w', encoding='utf-8').write(html)
print('index.html:', fixed)

# ---- verify every referenced asset now exists ----
refs = set(re.findall(r'assets/img/([A-Za-z0-9._-]+\.webp)', html))
missing = sorted(r for r in refs if not os.path.exists(os.path.join(IMG, r)))
print('referenced:', len(refs), '| missing:', missing or 'none')
