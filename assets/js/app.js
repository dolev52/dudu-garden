/* =========================================================
   דודו דוד דהאן · תכנון גינות
   Vanilla JS, no dependencies. Direction-agnostic throughout.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isRTL = function () {
    return document.documentElement.getAttribute('dir') === 'rtl';
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  var clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };

  /* Image sources come from window.__IMG, generated from the build manifest.
     The image build never upscales, so a slug only has the widths its source
     could actually produce — hardcoding widths here would 404. */
  var IMG = window.__IMG || {};
  var variants = function (slug) { return IMG[slug] || []; };
  var imgSrc = function (slug) {
    var v = variants(slug);
    return v.length ? 'assets/img/' + v[0][0] : '';
  };
  var imgSrcset = function (slug) {
    return variants(slug).map(function (v) {
      return 'assets/img/' + v[0] + ' ' + v[1] + 'w';
    }).join(', ');
  };
  var imgDims = function (slug) {
    var v = variants(slug);
    return v.length ? { w: v[0][1], h: v[0][2] } : { w: 0, h: 0 };
  };

  /* ═══════════════ HERO FILMSTRIP ═══════════════ */
  var HERO_SIZES = '(min-width: 1200px) 360px, 30vw';
  var HERO_SLIDES = [
    { img: 'hero-1', alt: 'סטרליציה צהובה פורחת לצד שביל אבן ומדשאה בגינה פרטית' },
    { img: 'hero-2', lcp: true, alt: 'רחבת אבן טבעית עם מישקי דשא וערוגות פורחות' },
    { img: 'hero-3', alt: 'ערוגת ורדים ופרחי גובה לאורך שביל אבן טבעית' },
    { img: 'hero-4', alt: 'מדשאה ירוקה עם גבול צמחייה כסופה ושביל אבן משתלב' },
    { img: 'hero-5', alt: 'שביל אבן טבעית בין ערוגות פורחות בגינת משפחת קופל בכברי' },
    { img: 'hero-6', alt: 'שיחים פורחים לצד שביל מרצפות בגינה בוגרת' }
  ];

  (function buildHero() {
    var strip = $('#heroStrip');
    if (!strip) return;

    var prerendered = strip.querySelectorAll('.hero__cell').length;

    // The strip is rendered twice so the -50% keyframe loops seamlessly.
    var frag = document.createDocumentFragment();
    for (var lap = 0; lap < 2; lap++) {
      HERO_SLIDES.forEach(function (s, i) {
        // The first cells are server-rendered in index.html (tools/sync_markup.py)
        // so the browser discovers the LCP image without waiting for this script.
        if (lap === 0 && i < prerendered) return;

        var cell = document.createElement('div');
        cell.className = 'hero__cell';

        var d = imgDims(s.img);
        var img = document.createElement('img');
        img.src = imgSrc(s.img);
        img.srcset = imgSrcset(s.img);
        // Must match the <link rel=preload imagesizes> in <head> (sync_markup.py).
        // Cell width is min(30vw, 360px), see .hero__cell.
        img.sizes = HERO_SIZES;
        img.width = d.w;
        img.height = d.h;
        img.alt = lap === 0 ? s.alt : '';
        img.decoding = 'async';

        // Cells that can be on screen at load (the strip is ~30vw per cell, so
        // the first four) must not be lazy: lazy-loading them cost ~3.5s of
        // LCP in testing. Only the preloaded LCP cell gets fetchpriority=high;
        // the rest of the lap (offscreen) is lazy.
        if (lap === 0 && i < 4) {
          img.loading = 'eager';
          img.fetchPriority = s.lcp ? 'high' : 'auto';
        } else if (lap === 0) {
          img.loading = 'lazy';
        }
        // The second lap is deliberately NOT lazy. Lazy-loading resolves
        // against an element's layout position, which never changes here —
        // the marquee moves via transform — so lazy images in the duplicate
        // lap would never load and the strip would run empty. These URLs are
        // identical to lap 0, so the browser dedupes them: no extra bytes.
        if (lap === 1) {
          img.setAttribute('aria-hidden', 'true');
          img.fetchPriority = 'low';
        }

        cell.appendChild(img);
        frag.appendChild(cell);
      });
    }
    strip.appendChild(frag);
  })();

  /* ═══════════════ NAV ═══════════════ */
  (function nav() {
    var header = $('#nav');
    var links = $('#navLinks');
    var toggle = $('#navToggle');
    var scrim = $('#navScrim');
    if (!header || !links || !toggle) return;

    // sticky state
    var onScroll = function () {
      header.classList.toggle('is-stuck', window.scrollY > 30);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // mobile drawer
    // Body-level siblings made inert while the drawer is open. The header
    // (brand, drawer, toggle) and scrim stay live; the consent banner is
    // already hidden by .nav-open and the lightbox has its own handling.
    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, LINK: 1, TEMPLATE: 1 };
    var hasInert = 'inert' in HTMLElement.prototype;
    var inerted = [];

    var setBackgroundInert = function (on) {
      if (on) {
        if (inerted.length) return;
        Array.prototype.forEach.call(document.body.children, function (el) {
          if (SKIP_TAGS[el.tagName] || el === header || el === scrim ||
              el.id === 'consent' || el.id === 'lightbox') return;
          var rec = { el: el, aria: false };
          if (hasInert) {
            el.inert = true;
          } else if (!el.hasAttribute('aria-hidden')) {
            el.setAttribute('aria-hidden', 'true');
            rec.aria = true;
          }
          inerted.push(rec);
        });
      } else {
        inerted.forEach(function (rec) {
          if (hasInert) rec.el.inert = false;
          if (rec.aria) rec.el.removeAttribute('aria-hidden');
        });
        inerted = [];
      }
    };

    var isOpen = function () { return toggle.getAttribute('aria-expanded') === 'true'; };

    var setOpen = function (open) {
      links.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט');
      if (scrim) {
        scrim.hidden = false;
        scrim.classList.toggle('is-open', open);
      }
      document.body.style.overflow = open ? 'hidden' : '';
      document.documentElement.classList.toggle('nav-open', open); // hides the consent banner (T-015)
      setBackgroundInert(open);
      if (open) {
        var first = links.querySelector('a');
        if (first) first.focus();
      }
    };

    // Close and hand focus back to the toggle (X, Escape, scrim).
    var closeToToggle = function () {
      setOpen(false);
      toggle.focus();
    };

    toggle.addEventListener('click', function () {
      if (isOpen()) closeToToggle(); else setOpen(true);
    });
    if (scrim) scrim.addEventListener('click', function () {
      if (isOpen()) closeToToggle();
    });

    // A link click closes the drawer but must not steal focus from its target.
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        closeToToggle();
        return;
      }
      if (e.key !== 'Tab') return;
      // Focus cycle while open: every link in the drawer, then the toggle.
      var stops = $$('a[href]', links).concat([toggle]);
      var idx = stops.indexOf(document.activeElement);
      if (e.shiftKey && idx <= 0) {
        e.preventDefault();
        stops[stops.length - 1].focus();
      } else if (!e.shiftKey && (idx === -1 || idx === stops.length - 1)) {
        e.preventDefault();
        stops[0].focus();
      }
    });

    // Reset drawer state when leaving the mobile breakpoint
    var mq = window.matchMedia('(min-width: 1081px)');
    var onMQ = function (e) { if (e.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMQ);

    /* scrollspy */
    var sections = $$('section[id]');
    var byId = {};
    $$('a[href^="#"]', links).forEach(function (a) {
      byId[a.getAttribute('href').slice(1)] = a;
    });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Object.keys(byId).forEach(function (id) {
          byId[id].removeAttribute('aria-current');
        });
        var link = byId[entry.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (s) { spy.observe(s); });
  })();

  /* ═══════════════ SCROLL PROGRESS (fallback) ═══════════════ */
  (function progress() {
    var bar = $('#progress');
    if (!bar) return;
    // Browsers with scroll-driven animations handle this in CSS.
    if (CSS.supports && CSS.supports('animation-timeline: scroll()')) return;

    var ticking = false;
    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = 'scaleX(' + clamp(ratio, 0, 1) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ═══════════════ REVEAL ON SCROLL ═══════════════ */
  (function reveal() {
    var targets = $$('.reveal, .reveal-stagger');
    if (!targets.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });

    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ═══════════════ COUNTERS ═══════════════ */
  (function counters() {
    var nums = $$('[data-count]');
    if (!nums.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) return; // static text already correct

    var run = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var suffix = el.getAttribute('data-suffix') || '';
      var start = performance.now();
      var dur = 1400;

      var tick = function (now) {
        var p = clamp((now - start) / dur, 0, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    nums.forEach(function (el) { io.observe(el); });
  })();

  /* ═══════════════ BEFORE / AFTER SLIDERS ═══════════════ */
  var BA_ITEMS = [
    {
      slug: 'ba-curved-path',
      title: 'השביל המתעגל',
      project: 'גינת משפחת גבעתי · מנות',
      note: 'משטח עפר לאחר סיום הבנייה, מול אותו שביל חמישה חודשים אחרי השתילה.',
      altBefore: 'שביל אבן מתעגל בין משטחי עפר חשופים לפני השתילה',
      altAfter: 'אותו שביל אחרי שתילה — ערוגה מלאה בצמחייה וגדר במבוק ונוף הגליל ברקע'
    },
    {
      slug: 'ba-stone-steps',
      title: 'מדרגות האבן',
      project: 'גינת משפחת גבעתי · מנות',
      note: 'מיד בגמר השתילות, מול אותה נקודה חמישה חודשים לאחר מכן.',
      altBefore: 'מדרגות אבן בהירות עם ערוגה חשופה ושתילים צעירים לצד קיר לבן',
      altAfter: 'אותן מדרגות מוקפות בצמחייה טרופית עשירה ופורחת'
    },
    {
      slug: 'ba-side-strip',
      title: 'המעבר שלצד הבית',
      project: 'גינה פרטית · הגליל המערבי',
      note: 'רצועת עשבייה צרה בין הבית לגדר — והמעבר השתול שנוצר בה.',
      altBefore: 'רצועת אדמה מוזנחת ועשבייה יבשה בין קיר הבית לגדר',
      altAfter: 'אותה רצועה כמעבר משתלב עם ערוגות פורחות משני צדדיו'
    },
    {
      slug: 'ba-deck-bed',
      title: 'הערוגה שמול הדק',
      project: 'גינה פרטית · הגליל המערבי',
      note: 'המגרש הפראי שנשקף מהדק, מול הערוגה שנשתלה מולו.',
      altBefore: 'דק עץ מול שטח פראי מכוסה עשבייה יבשה',
      altAfter: 'אותו מבט מהדק אל ערוגה עשירה בצמחייה פורחת ומדרכי אבן'
    },
    {
      slug: 'ba-pergola-lawn',
      title: 'החצר שמאחורי הפרגולה',
      project: 'גינה פרטית · הגליל המערבי',
      note: 'משטח עפר עם קווי טפטוף בשלב ההקמה, מול אותו מבט אחרי שתילת הדשא והערוגה לאורך קיר האבן.',
      altBefore: 'חצר אחורית בעפר חשוף עם קיר אבן וקווי טפטוף לפני שתילה, פרגולה ושולחן טניס בצד',
      altAfter: 'אותה חצר אחרי שתילה — מרבד דשא ירוק וערוגה שתולה לאורך קיר האבן, מתחת לפרגולה'
    },
    {
      slug: 'ba-view-patio',
      title: 'הרחבה מול הנוף',
      project: 'גינה פרטית · הגליל המערבי',
      note: 'שתילים צעירים במרווחים שבין אבני הריצוף, מול אותה פינה אחרי שצמחי הכיסוי מילאו אותם.',
      altBefore: 'רחבת אבן טבעית מול נוף פתוח, עם שתילים קטנים ואדמה חשופה בין האבנים',
      altAfter: 'אותה רחבה אחרי קליטה — מרבד ירוק-כסוף של צמחי כיסוי ממלא את המרווחים בין האבנים'
    }
  ];

  function compareImg(role, slug, alt) {
    var d = imgDims(slug);
    return '<img class="compare__' + role + '" src="' + imgSrc(slug) + '" ' +
      'srcset="' + imgSrcset(slug) + '" sizes="(max-width: 900px) 92vw, 46vw" ' +
      'width="' + d.w + '" height="' + d.h + '" loading="lazy" decoding="async" ' +
      'alt="' + alt + '">';
  }

  (function buildCompare() {
    var list = $('#baList');
    if (!list) return;

    var frag = document.createDocumentFragment();

    BA_ITEMS.forEach(function (item, idx) {
      var wrapper = document.createElement('article');
      wrapper.className = 'ba__item reveal';

      wrapper.innerHTML =
        '<div class="compare" data-compare>' +
          compareImg('before', item.slug + '-before', item.altBefore) +
          compareImg('after', item.slug + '-after', item.altAfter) +
          '<span class="compare__label compare__label--before">לפני</span>' +
          '<span class="compare__label compare__label--after">אחרי</span>' +
          '<span class="compare__divider" aria-hidden="true"></span>' +
          '<button class="compare__handle" type="button" role="slider" ' +
            'aria-label="השוואה בין לפני ואחרי — ' + item.title + '" ' +
            'aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-valuetext="50 אחוז">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
              '<path d="M9 6l-5 6 5 6M15 6l5 6-5 6" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>' +
          '</button>' +
        '</div>' +
        '<div class="ba__caption">' +
          '<h3 class="visually-hidden">' + item.title + '</h3>' +
          '<p class="visually-hidden">' + item.project + ' — ' + item.note + '</p>' +
          (idx === 0
            ? '<span class="ba__hint">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                  '<path d="M9 6l-5 6 5 6M15 6l5 6-5 6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '</svg>גררו את הידית ימינה ושמאלה</span>'
            : '') +
        '</div>';

      frag.appendChild(wrapper);
    });

    list.appendChild(frag);

    $$('[data-compare]', list).forEach(initCompare);

    // Newly injected nodes need the reveal observer too.
    if (reduceMotion || !('IntersectionObserver' in window)) {
      $$('.reveal', list).forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.14 });
      $$('.reveal', list).forEach(function (el) { io.observe(el); });
    }
  })();

  /**
   * Drag-to-compare.
   * `pos` is always the distance from the INLINE-START edge, 0–100.
   * In RTL the inline-start edge is the right-hand edge, so the pointer
   * maths is mirrored — but the CSS consumes `--pos` identically in both
   * directions, so nothing else has to know.
   */
  function initCompare(root) {
    var handle = $('.compare__handle', root);
    var pos = 50;
    var dragging = false;

    var apply = function (next) {
      pos = clamp(next, 0, 100);
      root.style.setProperty('--pos', pos);
      if (handle) {
        var rounded = Math.round(pos);
        handle.setAttribute('aria-valuenow', String(rounded));
        handle.setAttribute('aria-valuetext', rounded + ' אחוז');
      }
    };

    var posFromClientX = function (clientX) {
      var rect = root.getBoundingClientRect();
      if (!rect.width) return pos;
      var fromStart = isRTL() ? rect.right - clientX : clientX - rect.left;
      return (fromStart / rect.width) * 100;
    };

    var onPointerDown = function (e) {
      // ignore secondary buttons
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      root.classList.add('is-dragging');
      root.setPointerCapture && e.pointerId !== undefined && root.setPointerCapture(e.pointerId);
      apply(posFromClientX(e.clientX));
      // preventDefault stops the browser's own drag/selection, but it also
      // suppresses the focus that would normally follow the press — which broke
      // "drag with the mouse, then fine-tune with the arrow keys". Focus manually.
      e.preventDefault();
      if (handle) handle.focus({ preventScroll: true });
    };

    var onPointerMove = function (e) {
      if (!dragging) return;
      apply(posFromClientX(e.clientX));
    };

    var onPointerUp = function (e) {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-dragging');
      if (root.releasePointerCapture && e.pointerId !== undefined) {
        try { root.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
      }
    };

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', onPointerUp);
    root.addEventListener('lostpointercapture', onPointerUp);

    if (handle) {
      handle.addEventListener('click', function (e) { e.preventDefault(); });

      handle.addEventListener('keydown', function (e) {
        var step = e.shiftKey ? 10 : 3;
        // Arrow keys follow what the user sees, so they mirror in RTL.
        var dir = isRTL() ? -1 : 1;
        var next = null;

        switch (e.key) {
          case 'ArrowRight': next = pos + step * dir; break;
          case 'ArrowLeft':  next = pos - step * dir; break;
          case 'Home':       next = 0; break;
          case 'End':        next = 100; break;
          case 'PageUp':     next = pos + 15 * dir; break;
          case 'PageDown':   next = pos - 15 * dir; break;
          default: return;
        }
        e.preventDefault();
        apply(next);
      });
    }

    // Double-click/tap resets to centre.
    root.addEventListener('dblclick', function () { apply(50); });

    apply(50);
  }

  /* ═══════════════ GALLERY FILTER ═══════════════ */
  (function galleryFilter() {
    var grid = $('#galleryGrid');
    if (!grid) return;

    var buttons = $$('.filter');
    var tiles = $$('.tile', grid);

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');

        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });

        tiles.forEach(function (tile) {
          var cats = (tile.getAttribute('data-cat') || '').split(/\s+/);
          var show = filter === 'all' || cats.indexOf(filter) !== -1;
          tile.classList.toggle('is-hidden', !show);
        });
      });
    });
  })();

  /* ═══════════════ LIGHTBOX ═══════════════ */
  (function lightbox() {
    var box = $('#lightbox');
    var img = $('#lbImg');
    var cap = $('#lbCap');
    var btnClose = $('#lbClose');
    var btnPrev = $('#lbPrev');
    var btnNext = $('#lbNext');
    var grid = $('#galleryGrid');
    if (!box || !img || !grid) return;

    var index = 0;
    var lastFocus = null;

    // Only tiles currently passing the filter are navigable.
    var visibleTiles = function () {
      return $$('.tile', grid).filter(function (t) {
        return !t.classList.contains('is-hidden');
      });
    };

    var show = function (i) {
      var tiles = visibleTiles();
      if (!tiles.length) return;
      index = (i + tiles.length) % tiles.length;

      var tile = tiles[index];
      var thumb = $('img', tile);

      img.src = tile.getAttribute('data-full');
      img.alt = thumb ? thumb.alt : '';
      cap.textContent = tile.getAttribute('data-caption') || '';

      var multiple = tiles.length > 1;
      btnPrev.hidden = !multiple;
      btnNext.hidden = !multiple;
    };

    var open = function (i) {
      lastFocus = document.activeElement;
      box.hidden = false;
      // next frame, so the transition actually runs
      requestAnimationFrame(function () { box.classList.add('is-open'); });
      show(i);
      document.body.style.overflow = 'hidden';
      btnClose.focus();
    };

    var close = function () {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      var done = function () {
        box.hidden = true;
        img.removeAttribute('src');
        box.removeEventListener('transitionend', done);
      };
      box.addEventListener('transitionend', done);
      // belt and braces if the transition is suppressed
      setTimeout(done, 400);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };

    grid.addEventListener('click', function (e) {
      var tile = e.target.closest('.tile');
      if (!tile) return;
      open(visibleTiles().indexOf(tile));
    });

    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function () { show(index - 1); });
    btnNext.addEventListener('click', function () { show(index + 1); });

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.tagName === 'FIGURE') close();
    });

    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;

      if (e.key === 'Escape') { close(); return; }

      // Arrows follow the visual order, which mirrors in RTL.
      if (e.key === 'ArrowRight') { show(index + (isRTL() ? -1 : 1)); return; }
      if (e.key === 'ArrowLeft')  { show(index + (isRTL() ? 1 : -1)); return; }

      // Keep focus inside the dialog.
      if (e.key === 'Tab') {
        var focusables = [btnClose, btnPrev, btnNext].filter(function (b) { return !b.hidden; });
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });
  })();

  /* ═══════════════ CONTACT FORM ═══════════════ */
  (function contactForm() {
    var form = $('#contactForm');
    if (!form) return;

    var WA_NUMBER = '972523373497';
    var EMAIL = 'dddb1973@gmail.com';

    var fields = {
      name: { el: $('#f-name'), err: $('#e-name') },
      phone: { el: $('#f-phone'), err: $('#e-phone') },
      message: { el: $('#f-msg'), err: $('#e-msg') }
    };

    // Israeli mobile/landline, tolerant of spaces, dashes and +972.
    var PHONE_RE = /^(?:\+?972[-\s]?|0)(?:[23489]|5[0-9]|7[2-9])(?:[-\s]?\d){7}$/;

    var setError = function (key, msg) {
      var f = fields[key];
      if (!f || !f.el) return;
      f.err.textContent = msg || '';
      if (msg) {
        f.el.setAttribute('aria-invalid', 'true');
      } else {
        f.el.removeAttribute('aria-invalid');
      }
    };

    var validate = function () {
      var ok = true;
      var firstBad = null;

      var name = fields.name.el.value.trim();
      if (name.length < 2) {
        setError('name', 'נא להזין שם מלא');
        firstBad = firstBad || fields.name.el;
        ok = false;
      } else {
        setError('name', '');
      }

      var phone = fields.phone.el.value.trim();
      if (!phone) {
        setError('phone', 'נא להזין מספר טלפון');
        firstBad = firstBad || fields.phone.el;
        ok = false;
      } else if (!PHONE_RE.test(phone.replace(/\s+/g, ''))) {
        setError('phone', 'מספר הטלפון אינו תקין — לדוגמה 050-1234567');
        firstBad = firstBad || fields.phone.el;
        ok = false;
      } else {
        setError('phone', '');
      }

      if (!ok && firstBad) firstBad.focus();
      return ok;
    };

    // Clear an error as soon as the visitor starts fixing it.
    Object.keys(fields).forEach(function (key) {
      var f = fields[key];
      if (!f.el) return;
      f.el.addEventListener('input', function () {
        if (f.el.getAttribute('aria-invalid') === 'true') setError(key, '');
      });
    });

    var buildMessage = function () {
      var topic = $('#f-topic');
      var lines = [
        'שלום דוד, הגעתי דרך האתר.',
        'שם: ' + fields.name.el.value.trim(),
        'טלפון: ' + fields.phone.el.value.trim(),
        'נושא: ' + (topic ? topic.value : '—')
      ];
      var msg = fields.message.el.value.trim();
      if (msg) lines.push('', msg);
      return lines.join('\n');
    };

    var send = function (channel) {
      // honeypot — silently no-op for bots
      var hp = $('#f-company');
      if (hp && hp.value) return;

      if (!validate()) return;

      var body = buildMessage();
      document.dispatchEvent(new CustomEvent('dudu-lead', { detail: channel }));

      if (channel === 'email') {
        window.location.href = 'mailto:' + EMAIL +
          '?subject=' + encodeURIComponent('פנייה מהאתר — תכנון גינה') +
          '&body=' + encodeURIComponent(body);
      } else {
        window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(body),
          '_blank', 'noopener');
      }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      send('whatsapp');
    });

    var mailBtn = form.querySelector('[data-send="email"]');
    if (mailBtn) mailBtn.addEventListener('click', function () { send('email'); });
  })();

  /* ═══════════════ FLOATING WHATSAPP ═══════════════ */
  (function waFloat() {
    var btn = $('#waFloat');
    if (!btn) return;
    var onScroll = function () {
      btn.classList.toggle('is-visible', window.scrollY > 600);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  })();

  /* ═══════════════ COOKIE CONSENT (T-006) ═══════════════
     Stores `dudu-consent` = {v:'granted'|'denied', t:<ISO time>} in localStorage.
     Nothing third-party loads here. T-007 hooks in via window.duduConsent:
       duduConsent.get()          -> 'granted' | 'denied' | null
       duduConsent.onGranted(cb)  -> cb runs once consent is (or already was) granted
     A 'dudu-consent-change' event (detail: 'granted' | 'denied') also fires on every
     choice so a later withdrawal can be handled. If storage throws, the choice lives
     in memory only: the banner shows again next visit and nothing loads without a click. */
  (function consent() {
    var KEY = 'dudu-consent';
    var queue = [];
    var lastOpener = null;

    var read = function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (!raw) return null;
        var v = JSON.parse(raw).v;
        return v === 'granted' || v === 'denied' ? v : null;
      } catch (e) { return null; }
    };
    var write = function (v) {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ v: v, t: new Date().toISOString() }));
      } catch (e) { /* storage unavailable: keep the choice in memory only */ }
    };
    var run = function (cb) {
      try { cb(); } catch (e) { /* a faulty callback must not break the others */ }
    };

    var state = read(); // 'granted' | 'denied' | null

    window.duduConsent = {
      get: function () { return state; },
      onGranted: function (cb) {
        if (typeof cb !== 'function') return;
        if (state === 'granted') run(cb);
        else queue.push(cb);
      }
    };

    var bar = $('#consent');
    if (!bar) return;

    var show = function (focusFirst) {
      bar.hidden = false;
      if (focusFirst) {
        var first = bar.querySelector('[data-consent]');
        if (first) first.focus();
      }
    };

    var choose = function (v) {
      var prev = state;
      state = v;
      write(v);
      bar.hidden = true;
      if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
      lastOpener = null;
      document.dispatchEvent(new CustomEvent('dudu-consent-change', { detail: v }));
      if (v === 'granted' && prev !== 'granted') {
        var cbs = queue;
        queue = [];
        cbs.forEach(run);
      }
    };

    $$('[data-consent]', bar).forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-consent')); });
    });
    $$('[data-consent-open]').forEach(function (b) {
      b.addEventListener('click', function () { lastOpener = b; show(true); });
    });

    if (state === null) show(false);
  })();

  /* ═══════════════ GOOGLE ANALYTICS 4 (T-007) ═══════════════
     Config: window.DUDU_CONFIG.gaId (inline script in index.html / privacy.html).
     Empty gaId -> GA is never loaded. gtag.js is injected only after consent is
     'granted', async, and (when consent was already stored) after the page `load`
     event + idle time so it cannot compete with LCP. Withdrawal sets the official
     `ga-disable-<ID>` flag, stops our event pushes and removes _ga / _ga_* cookies;
     later visits never load the script because onGranted never fires. */
  (function analytics() {
    var cfg = window.DUDU_CONFIG || {};
    var ID = typeof cfg.gaId === 'string' ? cfg.gaId.trim() : '';
    if (!/^G-[A-Z0-9]+$/.test(ID) || !window.duduConsent) return;

    var DISABLE = 'ga-disable-' + ID;
    var injected = false;
    var scheduled = false;

    var allowed = function () {
      return window.duduConsent.get() === 'granted' && window[DISABLE] !== true;
    };

    // GA's own queue shape: gtag() must push `arguments`, not an array.
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    var inject = function () {
      if (injected || !allowed()) return;
      injected = true;
      window.gtag('js', new Date());
      window.gtag('config', ID, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      });
      var el = document.createElement('script');
      el.async = true;
      el.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
      document.head.appendChild(el);
    };

    var schedule = function () {
      if (injected || scheduled) return;
      scheduled = true;
      var go = function () {
        // 2.5s after `load`, then idle: keeps gtag.js parse/eval out of the
        // render and interactivity window the page is measured on.
        window.setTimeout(function () {
          if ('requestIdleCallback' in window) window.requestIdleCallback(inject, { timeout: 2000 });
          else inject();
        }, 2500);
      };
      if (document.readyState === 'complete') go();
      else window.addEventListener('load', go, { once: true });
    };

    var clearCookies = function () {
      var names = document.cookie.split(';').map(function (c) {
        return c.split('=')[0].trim();
      }).filter(function (n) { return n === '_ga' || n.indexOf('_ga_') === 0; });
      var host = window.location.hostname.split('.');
      var domains = [''];
      for (var i = 0; i < host.length - 1; i++) domains.push('; domain=.' + host.slice(i).join('.'));
      domains.push('; domain=' + window.location.hostname);
      names.forEach(function (n) {
        domains.forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d + '; SameSite=Lax';
        });
      });
    };

    var track = function (name, params) {
      if (!allowed()) return;
      window.gtag('event', name, params || {});
    };

    window.duduConsent.onGranted(function () {
      window[DISABLE] = false;
      schedule();
    });

    document.addEventListener('dudu-consent-change', function (e) {
      if (e.detail === 'denied') {
        window[DISABLE] = true;
        clearCookies();
      } else if (e.detail === 'granted') {
        // re-grant in the same page session after a withdrawal
        window[DISABLE] = false;
        schedule();
      }
    });

    // Lead events: delegated so the floating button and every wa.me link (all phone links are WhatsApp since T-015) are covered.
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/^https?:\/\/wa\.me\//i.test(href)) track('click_whatsapp');
      else if (a.hasAttribute('data-social')) {
        var net = a.getAttribute('data-social') === 'instagram' ? 'instagram' : 'facebook';
        var loc = a.getAttribute('data-loc');
        track('click_social', { network: net, location: (loc === 'nav' || loc === 'contact' || loc === 'footer') ? loc : 'footer' });
      }
    });

    // Contact form: the form code dispatches this after validation succeeds.
    document.addEventListener('dudu-lead', function (e) {
      track('generate_lead', { method: e.detail === 'email' ? 'email' : 'whatsapp' });
    });
  })();

  /* ═══════════════ META PIXEL (T-011) ═══════════════
     Config: window.DUDU_CONFIG.metaPixelId. Empty -> never loaded. fbevents.js is
     injected only after consent is 'granted', on the same schedule as GA (after `load`
     + idle). No <noscript> pixel and no Advanced Matching: no personal data goes to Meta.
     Withdrawal: fbq('consent','revoke'), our events stop, _fbp / _fbc are removed;
     later visits never load the script because onGranted never fires. */
  (function metaPixel() {
    var cfg = window.DUDU_CONFIG || {};
    var ID = typeof cfg.metaPixelId === 'string' ? cfg.metaPixelId.trim() : '';
    if (!/^[0-9]{10,20}$/.test(ID) || !window.duduConsent) return;

    var injected = false;
    var scheduled = false;
    var disabled = false;

    var allowed = function () {
      return window.duduConsent.get() === 'granted' && !disabled;
    };

    // Same queue stub the vendor snippet creates, without its unconditional load.
    if (!window.fbq) {
      var n = window.fbq = function () {
        if (n.callMethod) n.callMethod.apply(n, arguments);
        else n.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
    }

    var inject = function () {
      if (injected || !allowed()) return;
      injected = true;
      window.fbq('init', ID);
      window.fbq('track', 'PageView');
      var el = document.createElement('script');
      el.async = true;
      el.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(el);
    };

    var schedule = function () {
      if (injected || scheduled) return;
      scheduled = true;
      var go = function () {
        window.setTimeout(function () {
          if ('requestIdleCallback' in window) window.requestIdleCallback(inject, { timeout: 2000 });
          else inject();
        }, 2500);
      };
      if (document.readyState === 'complete') go();
      else window.addEventListener('load', go, { once: true });
    };

    var clearCookies = function () {
      var host = window.location.hostname.split('.');
      var domains = [''];
      for (var i = 0; i < host.length - 1; i++) domains.push('; domain=.' + host.slice(i).join('.'));
      domains.push('; domain=' + window.location.hostname);
      ['_fbp', '_fbc'].forEach(function (n) {
        domains.forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d + '; SameSite=Lax';
        });
      });
    };

    var track = function (name, params) {
      if (!allowed()) return;
      if (params) window.fbq('track', name, params);
      else window.fbq('track', name);
    };

    window.duduConsent.onGranted(function () {
      disabled = false;
      schedule();
    });

    document.addEventListener('dudu-consent-change', function (e) {
      if (e.detail === 'denied') {
        disabled = true;
        if (injected) window.fbq('consent', 'revoke');
        clearCookies();
      } else if (e.detail === 'granted') {
        disabled = false;
        if (injected) window.fbq('consent', 'grant');
        schedule();
      }
    });

    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/^https?:\/\/wa\.me\//i.test(href)) track('Contact');
    });

    document.addEventListener('dudu-lead', function (e) {
      track('Lead', { method: e.detail === 'email' ? 'email' : 'whatsapp' });
    });
  })();

  /* ═══════════════ YEAR ═══════════════ */
  (function year() {
    var el = $('#year');
    if (!el) return;
    el.textContent = new Intl.DateTimeFormat('he-IL', {
      year: 'numeric',
      timeZone: 'Asia/Jerusalem'
    }).format(new Date()).replace(/\D/g, '');
  })();

})();
