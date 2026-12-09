/* TOWA DENSETSU — site interactions (no dependencies) */
(function () {
  'use strict';
  window.__towaReady = true;

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.header');
  var pagetop = document.querySelector('.pagetop');

  /* ---------- Header state ---------- */
  function onScrollState() {
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 40);
    if (pagetop) pagetop.classList.toggle('is-show', y > window.innerHeight * 0.9);
  }

  /* ---------- SP menu ---------- */
  var burger = document.querySelector('.burger');
  var spnav = document.getElementById('spnav');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    spnav.classList.toggle('is-open', open);
    spnav.setAttribute('aria-hidden', String(!open));
    doc.style.overflow = open ? 'hidden' : '';
  }
  if (burger && spnav) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    spnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && spnav.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
    window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  var rvEls = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    // Elements hidden with clip-path report no intersection in some browsers,
    // so those are observed through their parent element.
    var map = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        (map.get(en.target) || []).forEach(function (el) { el.classList.add('is-in'); });
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    rvEls.forEach(function (el) {
      var clipped = el.classList.contains('rv-wipe') || el.classList.contains('rv-reveal');
      var target = clipped ? el.parentElement : el;
      if (!map.has(target)) map.set(target, []);
      map.get(target).push(el);
      io.observe(target);
    });
  } else {
    rvEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Current nav item ---------- */
  var navLinks = document.querySelectorAll('.gnav a');
  if ('IntersectionObserver' in window) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['about', 'business', 'projects', 'company', 'contact'].forEach(function (id) {
      var s = document.getElementById(id); if (s) navIo.observe(s);
    });
  }

  /* ---------- Scroll-linked motion (parallax / drift / line drawing / pan / zoom) ---------- */
  var speedEls = [].slice.call(document.querySelectorAll('[data-speed]'));
  var driftEls = [].slice.call(document.querySelectorAll('[data-drift]'));
  var panEls = [].slice.call(document.querySelectorAll('[data-pan]'));
  var zoomEls = [].slice.call(document.querySelectorAll('[data-zoom]'));
  var drawEls = [].slice.call(document.querySelectorAll('[data-draw]'));
  var heroPhoto = document.querySelector('.hero__photo');

  // pathLength=1 → dash 1 ; set via style to keep it in sync with CSS
  drawEls.forEach(function (p) { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });

  var vh = window.innerHeight;
  var small = window.matchMedia('(max-width: 960px)');
  var ticking = false;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function frame() {
    ticking = false;
    var amp = small.matches ? 0.5 : 1;

    // vertical parallax : offset from viewport center
    speedEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var c = r.top + r.height / 2 - vh / 2;
      el.style.translate = '0 ' + (c * parseFloat(el.dataset.speed) * amp).toFixed(1) + 'px';
    });

    // big english words drift horizontally
    driftEls.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = (vh - r.top) / (vh + r.height); // 0 → 1 through the section
      el.style.translate = ((p - 0.5) * 600 * parseFloat(el.dataset.drift) * amp).toFixed(1) + 'px 0';
    });

    // the visible area of photos shifts while scrolling
    panEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      var img = el.firstElementChild;
      if (img) img.style.translate = '0 ' + ((0.5 - p) * r.height * 0.14).toFixed(1) + 'px';
    });

    // slow zoom out linked to scroll
    zoomEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      var img = el.firstElementChild;
      if (img) img.style.transform = 'scale(' + (1.14 - p * 0.14).toFixed(4) + ')';
    });

    // "power flow" lines grow with scroll progress of their section
    drawEls.forEach(function (p) {
      var sec = p.closest('section');
      var r = sec.getBoundingClientRect();
      var prog = clamp((vh * 0.85 - r.top) / (r.height * 0.85), 0, 1);
      p.style.strokeDashoffset = (1 - prog).toFixed(4);
    });

    // hero photo subtle parallax
    if (heroPhoto) {
      var y = window.scrollY;
      if (y < vh * 1.2) heroPhoto.style.translate = '0 ' + (y * 0.22 * amp).toFixed(1) + 'px';
    }
  }

  function requestFrame() {
    onScrollState();
    if (!ticking) { ticking = true; window.requestAnimationFrame(frame); }
  }

  onScrollState();
  if (!reduce) {
    window.addEventListener('scroll', requestFrame, { passive: true });
    window.addEventListener('resize', function () { vh = window.innerHeight; requestFrame(); });
    frame();
  } else {
    window.addEventListener('scroll', onScrollState, { passive: true });
    drawEls.forEach(function (p) { p.style.strokeDashoffset = '0'; });
  }

  /* ---------- Contact form (demo: sending disabled) ---------- */
  var form = document.querySelector('.form');
  if (form) {
    var status = form.querySelector('.form__status');
    var rules = {
      'f-name': function (v) { return v.trim() ? '' : 'お名前を入力してください。'; },
      'f-email': function (v) {
        if (!v.trim()) return 'メールアドレスを入力してください。';
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'メールアドレスの形式をご確認ください。';
      },
      'f-message': function (v) { return v.trim() ? '' : 'お問い合わせ内容を入力してください。'; }
    };
    function showErr(id, msg) {
      var el = document.getElementById(id);
      var box = form.querySelector('[data-err-for="' + id + '"]');
      if (box) box.textContent = msg;
      if (el) { el.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (box) el.setAttribute('aria-describedby', box.id || ''); }
    }
    function validate() {
      var first = null;
      Object.keys(rules).forEach(function (id) {
        var msg = rules[id](document.getElementById(id).value);
        showErr(id, msg);
        if (msg && !first) first = id;
      });
      var agree = document.getElementById('f-agree');
      var aMsg = agree.checked ? '' : 'プライバシーポリシーへの同意が必要です。';
      showErr('f-agree', aMsg);
      if (aMsg && !first) first = 'f-agree';
      return first;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form__status';
      status.textContent = '';
      var firstErr = validate();
      if (firstErr) { document.getElementById(firstErr).focus(); return; }

      // ▼ 本番接続時は form の data-enabled="true" に変更し、/api/contact（functions/api/contact.js）を有効化してください。
      if (form.dataset.enabled !== 'true') {
        status.classList.add('is-notice');
        status.textContent = '本サイトは制作見本のため、送信機能は無効になっています。入力内容は送信・保存されていません。';
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      status.textContent = '送信しています…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (r) {
          status.classList.add('is-notice');
          if (r.ok && r.data && r.data.ok) {
            status.textContent = 'お問い合わせを受け付けました。担当者よりご連絡いたします。';
            form.reset();
          } else {
            status.textContent = (r.data && r.data.message) || '送信できませんでした。時間をおいて再度お試しください。';
          }
        })
        .catch(function () {
          status.classList.add('is-notice');
          status.textContent = '通信エラーにより送信できませんでした。時間をおいて再度お試しください。';
        })
        .then(function () { btn.disabled = false; });
    });
    // clear error on input
    form.addEventListener('input', function (e) {
      var id = e.target.id;
      if (e.target.getAttribute('aria-invalid') === 'true') {
        var msg = rules[id] ? rules[id](e.target.value) : (e.target.checked ? '' : null);
        if (msg === '') showErr(id, '');
      }
    });
    form.querySelectorAll('[data-err-for]').forEach(function (box) { box.id = 'err-' + box.dataset.errFor; });
  }
})();
