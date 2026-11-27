/* ==========================================================================
   ד"ר אשרף אטמנה - Site behaviour
   Vanilla JS · no dependencies · progressive enhancement
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------------------------------------------------------------- header */
  var header = $('.header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ------------------------------------------------------- mobile drawer */
  var drawer = $('#drawer');
  var burger = $('#burger');
  if (drawer && burger) {
    var lastFocus = null;

    var openDrawer = function () {
      lastFocus = doc.activeElement;
      drawer.classList.add('is-open');
      drawer.removeAttribute('inert');
      burger.setAttribute('aria-expanded', 'true');
      doc.body.style.overflow = 'hidden';
      // wait a frame: the panel is still visibility:hidden when the class lands
      window.requestAnimationFrame(function () {
        var first = $('.drawer__close', drawer);
        if (first) first.focus();
      });
    };

    var closeDrawer = function () {
      drawer.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      doc.body.style.overflow = '';
      window.setTimeout(function () {
        if (!drawer.classList.contains('is-open')) drawer.setAttribute('inert', '');
      }, 380);
      if (lastFocus) lastFocus.focus();
    };

    drawer.setAttribute('inert', '');
    burger.addEventListener('click', function () {
      drawer.classList.contains('is-open') ? closeDrawer() : openDrawer();
    });
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer || e.target.closest('[data-close]')) closeDrawer();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });
    // keep focus inside the open drawer
    drawer.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('a[href], button:not([disabled])', drawer).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ------------------------------------------------ hash-free in-page links */
  /* Anchors scroll to their section but never write "#..." into the address bar,
     so the URL always stays the clean page URL. Focus still moves to the target,
     so keyboard and screen-reader users keep the normal skip-link behaviour. */
  (function cleanAnchors() {
    var samePage = function (a) {
      return a.hash && a.pathname === location.pathname && a.host === location.host;
    };

    var goTo = function (hash, smooth) {
      var target = null;
      try { target = doc.querySelector(hash); } catch (e) { return false; }
      if (!target) return false;

      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || root.getAttribute('data-a11y-motion') === '1';
      target.scrollIntoView({ behavior: (smooth && !reduce) ? 'smooth' : 'auto', block: 'start' });
      target.focus({ preventScroll: true });
      return true;
    };

    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      if (!samePage(a)) return;
      if (!goTo(a.hash, true)) return;
      e.preventDefault();
      if (drawer && drawer.classList.contains('is-open')) {
        var close = $('[data-close]', drawer);
        if (close) close.click();
      }
    });

    var strip = function () {
      if (window.history && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    };

    // arriving with a hash (e.g. from another page): scroll, then drop it from the URL
    var consume = function (smooth) {
      if (!location.hash) return;
      var jump = location.hash;
      window.requestAnimationFrame(function () {
        goTo(jump, smooth);
        strip();
      });
    };

    consume(false);
    // …and if a hash still turns up some other way, clean that too
    window.addEventListener('hashchange', function () { consume(false); });
  }());

  /* ------------------------------------------------- before / after slider */
  $$('.ba').forEach(function (ba) {
    var range = $('.ba__range', ba);
    if (!range) return;
    var apply = function () { ba.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', apply);
    apply();
  });

  /* -------------------------------------------- "show all results" toggle */
  (function moreResults() {
    var btn = $('#moreResults');
    if (!btn) return;
    var hiddenCards = $$('[data-more]');
    if (!hiddenCards.length) { btn.remove(); return; }

    // the label is a bare text node next to the arrow icon
    var setLabel = function (text) {
      var svg = $('svg', btn);
      btn.textContent = text;
      if (svg) btn.appendChild(svg);
    };

    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      hiddenCards.forEach(function (el) {
        if (open) el.setAttribute('hidden', '');
        else { el.removeAttribute('hidden'); el.classList.add('is-in'); }
      });
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      setLabel(btn.getAttribute(open ? 'data-more-label' : 'data-less-label'));
      if (open) {
        var grid = $('#resultsGrid');
        if (grid) grid.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    });
  }());

  /* ----------------------------------------------------------- map facade */
  $$('.map__facade').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var map = btn.parentNode;
      var src = btn.getAttribute('data-src');
      if (!src) return;
      var frame = doc.createElement('iframe');
      frame.src = src;
      frame.loading = 'lazy';
      frame.title = btn.getAttribute('data-title') || 'מפה';
      frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      frame.setAttribute('allowfullscreen', '');
      map.appendChild(frame);
      btn.remove();
    });
  });

  /* -------------------------------------------------------- reveal on scroll */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      reveals.forEach(function (el, i) {
        el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
        io.observe(el);
      });
    }
  }

  /* ------------------------------------------------- google reviews slider */
  $$('[data-greviews]').forEach(function (box) {
    var track = $('.greviews__track', box);
    var nav = $('.greviews__nav', box);
    var dotsWrap = $('.greviews__dots', box);
    var prev = $('[data-dir="prev"]', box);
    var next = $('[data-dir="next"]', box);
    var cards = $$('.greview', box);
    if (!track || !nav || cards.length < 2) return;

    var pages = 1, current = 0, timer = null, paused = false, visible = false, scrollT = null;

    var noMotion = function () {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || root.getAttribute('data-a11y-motion') === '1';
    };
    var isRtl = function () { return getComputedStyle(track).direction === 'rtl'; };

    // distance from the card's start edge to the track's start edge (works in RTL and LTR)
    var offsetOf = function (card) {
      var t = track.getBoundingClientRect(), c = card.getBoundingClientRect();
      var pad = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
      return isRtl() ? (t.right - pad) - c.right : c.left - (t.left + pad);
    };

    var perView = function () {
      var w = cards[0].getBoundingClientRect().width;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var pad = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
      return Math.max(1, Math.floor((track.clientWidth - pad * 2 + gap + 2) / (w + gap)));
    };

    var goTo = function (i, smooth) {
      i = Math.max(0, Math.min(pages - 1, i));
      var delta = offsetOf(cards[i]);
      track.scrollBy({ left: isRtl() ? -delta : delta, behavior: (smooth && !noMotion()) ? 'smooth' : 'auto' });
      setCurrent(i);
    };

    var setCurrent = function (i) {
      current = i;
      $$('.greviews__dot', dotsWrap).forEach(function (d, k) {
        if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      prev.disabled = i <= 0;
      next.disabled = i >= pages - 1;
    };

    var build = function () {
      pages = cards.length - perView() + 1;
      nav.hidden = pages < 2;
      dotsWrap.innerHTML = '';
      for (var k = 0; k < pages; k++) {
        var d = doc.createElement('button');
        d.type = 'button';
        d.className = 'greviews__dot';
        d.setAttribute('aria-label', 'מעבר לביקורת ' + (k + 1));
        d.addEventListener('click', (function (n) { return function () { goTo(n, true); restart(); }; })(k));
        dotsWrap.appendChild(d);
      }
      setCurrent(Math.min(current, pages - 1));
    };

    // sync dots with manual swipes / trackpad scrolling
    track.addEventListener('scroll', function () {
      clearTimeout(scrollT);
      scrollT = setTimeout(function () {
        var best = 0, bestD = Infinity;
        for (var k = 0; k < pages; k++) {
          var d = Math.abs(offsetOf(cards[k]));
          if (d < bestD) { bestD = d; best = k; }
        }
        setCurrent(best);
      }, 90);
    }, { passive: true });

    prev.addEventListener('click', function () { goTo(current - 1, true); restart(); });
    next.addEventListener('click', function () { goTo(current + 1, true); restart(); });

    // autoplay: only while on screen, never on hover/focus/touch or with reduced motion
    var tick = function () {
      if (paused || !visible || noMotion() || pages < 2) return;
      goTo(current >= pages - 1 ? 0 : current + 1, true);
    };
    var restart = function () { clearInterval(timer); timer = setInterval(tick, 6500); };
    box.addEventListener('mouseenter', function () { paused = true; });
    box.addEventListener('mouseleave', function () { paused = false; });
    box.addEventListener('focusin', function () { paused = true; });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) paused = false; });
    track.addEventListener('touchstart', function () { paused = true; }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0.35 }).observe(box);
    } else {
      visible = true;
    }

    var resizeT = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeT);
      resizeT = setTimeout(function () { build(); goTo(current, false); }, 150);
    });

    build();
    restart();
  });

  /* -------------------------------------------------------------- footer year */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------------------------------------------------- accessibility widget */
  (function a11y() {
    var toggle = $('#a11yToggle');
    var panel = $('#a11yPanel');
    if (!toggle || !panel) return;

    var KEY = 'atamna-a11y';
    var opts = ['font', 'contrast', 'links', 'readable', 'motion'];
    var state = {};

    try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }

    var render = function () {
      opts.forEach(function (name) {
        var val = state[name] || 0;
        if (val) root.setAttribute('data-a11y-' + name, String(val));
        else root.removeAttribute('data-a11y-' + name);
        var btn = $('[data-a11y="' + name + '"]', panel);
        if (btn) {
          btn.setAttribute('aria-pressed', val ? 'true' : 'false');
          var out = $('[data-a11y-level]', btn);
          if (out) out.textContent = val ? ' (' + val + ')' : '';
        }
      });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    };

    var setOpen = function (open) {
      panel.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { var f = $('.a11y-opt', panel); if (f) f.focus(); }
    };

    toggle.addEventListener('click', function () {
      setOpen(!panel.classList.contains('is-open'));
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    doc.addEventListener('click', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (!panel.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });

    $$('.a11y-opt', panel).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-a11y');
        if (name === 'reset') { state = {}; render(); return; }
        var max = parseInt(btn.getAttribute('data-max') || '1', 10);
        state[name] = ((state[name] || 0) + 1) > max ? 0 : (state[name] || 0) + 1;
        render();
      });
    });

    render();
  }());

  /* --------------------------------------------------------- contact form */
  $$('form[data-contact]').forEach(function (form) {
    var status = $('.form__status', form);
    var submit = $('[type="submit"]', form);

    var say = function (msg, state) {
      if (!status) return;
      status.textContent = msg;
      status.setAttribute('data-state', state);
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;

      var data = new FormData(form);
      var endpoint = form.getAttribute('data-endpoint');
      var to = form.getAttribute('data-mailto') || 'drasrf.clinic@gmail.com';
      var name = (data.get('name') || '').toString().trim();
      var phone = (data.get('phone') || '').toString().trim();
      var email = (data.get('email') || '').toString().trim();
      var subject = (data.get('subject') || '').toString().trim();
      var message = (data.get('message') || '').toString().trim();

      // honeypot - silently accept bots
      if ((data.get('company') || '').toString()) { say('תודה! ההודעה נשלחה.', 'ok'); form.reset(); return; }

      var FAIL = 'אירעה תקלה בשליחה. אפשר להתקשר ל-03-6483477 / 050-4588554 או לכתוב ל-' + to;

      if (endpoint) {
        submit.disabled = true;
        say('שולח…', '');

        // the Hebrew keys become the row labels in the e-mail the clinic receives,
        // so a lead arrives as a readable table and not as raw field names
        var payload = {
          'שם מלא': name,
          'טלפון': phone,
          'אימייל': email || '(לא נמסר)',
          'נושא הפנייה': subject || '(לא נבחר)',
          'הודעה': message || '(ללא הודעה)',
          'נשלח מהעמוד': location.href,
          'תאריך ושעה': new Date().toLocaleString('he-IL'),
          _subject: 'פנייה חדשה מהאתר' + (name ? ' - ' + name : ''),
          _template: 'table',
          _captcha: 'false'
        };
        if (email) payload._replyto = email;   // "Reply" goes straight back to the patient

        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (res) {
          return res.json().catch(function () { return { ok: res.ok }; });
        }).then(function (body) {
          var ok = body && (body.success === 'true' || body.success === true ||
                            body.ok === true || body.id || body.next);
          if (!ok) throw new Error('rejected');
          form.reset();
          say('תודה' + (name ? ' ' + name : '') + '! הפנייה התקבלה ונחזור אליך בהקדם.', 'ok');
        }).catch(function () {
          say(FAIL, 'err');
        }).then(function () { submit.disabled = false; });
        return;
      }

      // no endpoint configured - open the visitor's mail client with a prefilled message
      var lines = [
        'שם מלא: ' + name,
        'טלפון: ' + phone,
        email ? 'אימייל: ' + email : '',
        subject ? 'נושא הפנייה: ' + subject : '',
        '',
        message
      ].filter(Boolean).join('\n');

      window.location.href = 'mailto:' + to
        + '?subject=' + encodeURIComponent('פנייה חדשה מהאתר' + (subject ? ' - ' + subject : ''))
        + '&body=' + encodeURIComponent(lines);

      say('נפתחה עבורך תוכנת הדוא"ל לשליחת הפנייה. אפשר גם להתקשר ישירות: 03-6483477', 'ok');
    });
  });
}());
