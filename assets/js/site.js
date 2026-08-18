/* Hacienda Capital — site behavior
   Progressive enhancement only. Every section reads and works with JS off. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -------------------------------------------------------------- nav -- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');

  if (toggle && nav && links) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var onScroll = function () {
    if (nav) nav.classList.toggle('is-stuck', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------- section spy -- */
  var navAnchors = links ? Array.prototype.slice.call(links.querySelectorAll('a[href^="#"]')) : [];
  var targets = navAnchors
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if (targets.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach(function (t) { spy.observe(t); });
  }

  /* --------------------------------------------------------- reveal -- */
  var reveals = document.querySelectorAll('.reveal');
  if (reduceMotion) {
    Array.prototype.forEach.call(reveals, function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------- counting stats -- */
  var counters = document.querySelectorAll('[data-count]');
  var runCount = function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduceMotion || isNaN(target)) {
      el.textContent = prefix + target + suffix;
      return;
    }
    var start = null;
    var dur = 1100;
    var settle = function () { el.textContent = prefix + target + suffix; };
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else settle();
    };
    requestAnimationFrame(step);
    // rAF stalls in a backgrounded tab. Never leave a stat frozen on a
    // partial value: force the real number once the animation should be over.
    setTimeout(settle, dur + 400);
  };

  /* ------------------------------------------------ viewport sweeper -- */
  /* Rect-based rather than IntersectionObserver. IO callbacks are dropped in
     backgrounded tabs, headless renderers and print/crawler contexts, which
     left reveal blocks stuck at opacity 0 and stats frozen mid-count. This
     runs synchronously on init, so content is correct on the very first paint. */
  var pending = Array.prototype.slice.call(reveals);
  var pendingCounts = Array.prototype.slice.call(counters);

  var sweep = function () {
    var fold = window.innerHeight * 0.92;

    pending = pending.filter(function (el) {
      if (el.getBoundingClientRect().top > fold) return true;
      el.classList.add('is-in');
      return false;
    });

    pendingCounts = pendingCounts.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.85 || r.bottom < 0) return true;
      runCount(el);
      return false;
    });
  };

  window.addEventListener('scroll', sweep, { passive: true });
  window.addEventListener('resize', sweep);
  window.addEventListener('load', sweep);
  sweep();

  /* ------------------------------------------------------------ faq -- */
  var faq = document.getElementById('faq-list');
  if (faq) {
    faq.addEventListener('click', function (e) {
      var btn = e.target.closest('.faq__q');
      if (!btn) return;
      var item = btn.closest('.faq__item');
      var open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }

  /* ----------------------------------------------------------- form -- */
  var form = document.getElementById('investForm');
  var success = document.getElementById('formSuccess');
  var error = document.getElementById('formError');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var missing = [];

      if (!String(data.get('first') || '').trim()) missing.push('first name');
      if (!String(data.get('last') || '').trim()) missing.push('last name');

      var email = String(data.get('email') || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) missing.push('a valid email');

      if (!data.get('accredited')) missing.push('accreditation status');

      if (missing.length) {
        error.textContent = 'Please add ' + missing.join(', ') + '.';
        var firstInvalid = form.querySelector('input:invalid, select:invalid') ||
          form.querySelector('input, select');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      error.textContent = '';
      // No backend is wired up. Point this at the CRM or form endpoint when live.
      form.hidden = true;
      success.hidden = false;
      success.setAttribute('tabindex', '-1');
      success.focus();
    });
  }
})();
