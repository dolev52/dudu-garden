# -*- coding: utf-8 -*-
"""Generate the gallery tile markup in index.html from the image manifest."""
import json, io, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
man = json.load(io.open(ROOT + '/assets/img/manifest.json', encoding='utf-8'))

# slug, categories, eyebrow, caption, alt
TILES = [
 ('koppel-path-flowers', 'gardens planting', 'גינת קופל · כברי', 'שביל וגבול פורח',
  'שביל אבן עם ערוגות פורחות משני צדדיו בגינת משפחת קופל בכברי'),
 ('roses-sand-circle', 'planting', 'פריחה וצמחייה', 'פרחים עונתיים',
  'ערוגת ורדים אדומים ומרבדי צמחי כיסוי סביב רחבת חול מעוגלת'),
 ('yellow-strelitzia', 'gardens planting', 'גינה פרטית', 'סטרליציה בכניסה',
  'סטרליציה בעלת עלווה צהובה בולטת לצד שביל הכניסה לבית'),
 ('paver-path-border', 'gardens paths', 'שבילים ואבן', 'שביל מרצפות',
  'שביל מרצפות אפורות עם ערוגת צמחייה מלווה לאורכו'),
 ('rose-path', 'gardens planting', 'פריחה וצמחייה', 'שביל הוורדים',
  'שביל גינה עובר בין ערוגות ורדים אדומים פורחים וצמחייה בוגרת'),
 ('roses-bougainvillea', 'planting', 'פריחה וצמחייה', 'ורדים ובוגנוויליה',
  'ורדים אדומים ובוגנוויליה פורחת לצד צמחי כיסוי כסופים'),
 ('strelitzia-stone-path', 'gardens paths', 'שבילים ואבן', 'מדרך אבן וסטרליציה',
  'מדרכי אבן גדולים בין ערוגות שתולות לצד סטרליציה בעלת עלווה בהירה'),
 ('wall-flower-border', 'planting', 'פריחה וצמחייה', 'גבול פורח לאורך הקיר',
  'ערוגה פורחת בגוונים אדומים וירוקים לאורך קיר הבית הלבן'),
 ('side-path-roses', 'gardens paths', 'שבילים ואבן', 'שביל צד וורדים',
  'שביל מרצפות צר לאורך צד הבית עם ערוגת ורדים פורחת'),
 ('purple-border', 'planting', 'פריחה וצמחייה', 'גבול פורח סגול',
  'ערוגה פורחת בגוונים סגולים וורודים לאורך שביל הגינה'),
 ('flagstone-grass-joint', 'paths', 'שבילים ואבן', 'פרט מישקי דשא',
  'פרט קרוב של לוחות אבן טבעית עם מישקי דשא ירוקים ביניהם'),
 ('colour-mass-bed', 'planting gardens', 'פריחה וצמחייה', 'שתילה במסות',
  'ערוגה עשירה בפריחה כתומה וסגולה בשתילת מסות לצד רחבת אבן'),
 ('colour-bed-wide', 'planting gardens', 'גינה פרטית', 'ערוגות הצבע',
  'מבט רחב על ערוגות פורחות בגוונים חמים לצד רחבת אבן טבעית'),
 ('patio-border', 'gardens paths', 'גינה פרטית', 'רחבת ישיבה',
  'רחבת ישיבה מאבן טבעית מוקפת בגבול צמחייה פורחת'),
 ('nasturtium-daisies', 'planting', 'פריחה וצמחייה', 'פריחת אביב',
  'מרבד פורח של כובע הנזיר כתום וחרציות לבנות בפריחת אביב'),
 ('geranium-planter', 'terrace', 'מרפסות וגגות', 'אדנית גרניום',
  'אדנית בטון עם גרניום ורוד פורח בשפע על רצפת דק עץ'),
 ('cascade-planters', 'terrace', 'מרפסות וגגות', 'צמחייה נופלת',
  'שורת אדניות בטון עם צמחייה כסופה נופלת על מרפסת דק'),
 ('amaryllis-planter', 'terrace planting', 'מרפסות וגגות', 'אמריליס במרפסת',
  'פרח אמריליס אדום גדול פורח באדנית בטון על מרפסת'),
 ('deck-planter-grass', 'terrace', 'מרפסות וגגות', 'אדנית על הדק',
  'אדנית בטון מוארכת עם צמחייה ירוקה על מרפסת דק עץ מתחת לעץ בוגר'),
 ('givati-bamboo-fence', 'gardens', 'גינת גבעתי · מנות', 'ערוגה לאורך הגדר',
  'ערוגה צפופה בצמחייה ירוקה ואדומה לאורך גדר במבוק בגינת משפחת גבעתי'),
 ('givati-hill-view', 'gardens planting', 'גינת גבעתי · מנות', 'נוף וצמחייה חסכונית',
  'ערוגת צמחייה חסכונית במים על מדרון עם נוף פתוח לגבעות הגליל'),
 ('koppel-dusk-beds', 'gardens', 'גינת קופל · כברי', 'בין הערביים',
  'עץ צעיר וערוגות שתולות בשעת בין הערביים בגינת משפחת קופל'),
 ('seaview-flagstone-lawn', 'gardens paths', 'גינה פרטית', 'שביל אל הים',
  'שביל אבן טבעית מתעגל בין מרבדי דשא אל נוף הים, עם דקל ותצוגת בין הערביים'),
 ('border-path-mixed', 'planting paths', 'שבילים ואבן', 'מדרך בין ערוגות',
  'מדרך אבן בין ערוגות עשירות בחרציות צהובות, לבנדר וברבריס אדום'),
 ('alocasia-side-garden', 'gardens planting', 'גינה פרטית', 'עלווה דרמטית',
  'צמח פיל בעל עלווה צהובה בולטת במעבר צד שתול במרבד צמחי כיסוי ומדרכי אבן'),
 ('deck-dichondra-planters', 'terrace', 'מרפסות וגגות', 'אדניות נופלות על הדק',
  'אדניות עם דיכונדרה כסופה נופלת לאורך מרפסת דק עץ מול קיר לבן'),
 ('jasmine-door-trellis', 'planting', 'פריחה וצמחייה', 'יסמין מטפס',
  'יסמין לבן פורח מטפס על סבכה לצד דלת כניסה כהה'),
 ('petunia-stone-wall', 'planting paths', 'פריחה וצמחייה', 'פטוניות לצד קיר אבן',
  'פטוניות כהות וורודות פורחות לצד קיר אבן טבעית ושביל מרוצף'),
 ('browallia-steps', 'planting', 'פריחה וצמחייה', 'מפל פריחה במדרגות',
  'צמחייה פורחת בלבן ובסגול נשפכת על מדרגות הגינה'),
 ('mandevilla-fence-lawn', 'gardens', 'גינה פרטית', 'מנדווילה על הגדר',
  'מנדווילה ורודה מטפסת על גדר עץ לצד מרבד דשא ירוק'),
 ('lemon-mixed-border', 'gardens planting', 'גינה פרטית', 'עץ לימון בלב הערוגה',
  'עץ לימון נושא פרי בלב ערוגה מעורבת — חרציות לבנות וצהובות, עלווה סגולה ופריחה אדומה לצד שביל אבן'),
 ('crape-myrtle-planter', 'terrace planting', 'מרפסות וגגות', 'לגרסטרמיה באדנית',
  'עץ לגרסטרמיה צעיר בפריחה אדומה באדנית שחורה על דק עץ, עם דיכונדרה כסופה נשפכת מהשוליים'),
 ('trailing-geranium-deck', 'terrace planting', 'מרפסות וגגות', 'גרניום נשפך על הדק',
  'גרניום נשפך בפריחה ורודה ואדומה מאדניות עץ כחולות על רצפת דק'),
 ('stephanotis-wall', 'planting', 'פריחה וצמחייה', 'סטפנוטיס מטפס',
  'אשכולות פרחים לבנים של סטפנוטיס מטפס על קיר הבית'),
 ('dutch-iris-hedge', 'planting', 'פריחה וצמחייה', 'אירוסים באביב',
  'אירוסים סגולים ולבנים פורחים על רקע שיח בעלווה זהובה'),
 ('dichondra-bidens-planter', 'terrace planting', 'מרפסות וגגות', 'כסף וזהב באדנית',
  'אדנית שחורה מוארכת עם דיכונדרה כסופה נשפכת ופריחה צהובה על דק עץ'),
]

SIZES = '(max-width:520px) 92vw, (max-width:900px) 46vw, 22vw'
out = []

for slug, cats, eyebrow, cap, alt in TILES:
    e = man[slug]
    sizes = e['sizes']
    small = sizes[0]
    srcset = ', '.join(f"assets/img/{s['file']} {s['w']}w" for s in sizes)
    full = 'assets/img/' + sizes[-1]['file']
    tall = ' is-tall' if e['ratio'] < 1 else ''
    out.append(
f'''      <button class="tile{tall}" type="button" data-cat="{cats}" data-full="{full}" data-caption="{cap} — {eyebrow}">
        <img src="assets/img/{small['file']}" srcset="{srcset}" sizes="{SIZES}" width="{small['w']}" height="{small['h']}" loading="lazy" decoding="async" alt="{alt}">
        <span class="tile__cap"><small>{eyebrow}</small>{cap}</span>
      </button>''')

block = ('    <div class="gallery__grid" id="galleryGrid">\n'
         '      <!-- Generated from assets/img/manifest.json — see gen_gallery.py.\n'
         '           Tiles are static markup so photos and captions stay crawlable. -->\n'
         + '\n\n'.join(out) + '\n    </div>')

html = io.open(ROOT + '/index.html', encoding='utf-8').read()
new, n = re.subn(r'    <div class="gallery__grid" id="galleryGrid">.*?\n    </div>',
                 lambda _: block, html, count=1, flags=re.S)
assert n == 1, 'gallery grid block not found'
io.open(ROOT + '/index.html', 'w', encoding='utf-8').write(new)

refs = set(re.findall(r'assets/img/([A-Za-z0-9._-]+\.webp)', new))
missing = sorted(r for r in refs if not os.path.exists(f'{ROOT}/assets/img/{r}'))
print(f'{len(TILES)} tiles written | referenced files: {len(refs)} | missing: {missing or "none"}')
