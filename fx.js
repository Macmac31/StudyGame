// Study Game motion, ported from the SmartBoard system (fx.js, splash.js, loginfx.js).
// Load after app.js. Everything is skipped when the visitor asks their device for reduced motion.
(function () {
  window.__fx = 1;   // tells the safety timer in study-game.html that this file loaded
  var H = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { sessionStorage.setItem('sg_splash', '1'); } catch (e) {}   // intro plays once per session
  if (reduced) { H.classList.remove('fx'); return; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var EASE = 'cubic-bezier(.2,.7,.2,1)';

  // 1) Hero entrance starts once the splash begins to fade (or straight away if it was skipped).
  function start() { H.classList.add('fxgo'); }
  var sp = document.getElementById('splash');
  function gone() { return H.classList.contains('nosplash') || !sp || !document.body.contains(sp) || sp.style.opacity === '0' || getComputedStyle(sp).display === 'none'; }
  if (gone()) requestAnimationFrame(start);
  else {
    var mo = new MutationObserver(function () { if (gone()) { mo.disconnect(); start(); } });
    mo.observe(sp, { attributes: true, attributeFilter: ['style'] });
    mo.observe(document.body, { childList: true });
    setTimeout(start, 4500);   // never leave the page hidden
  }

  // 2) Header shadow after scrolling, plus a thin progress line showing how far down the page you are.
  var bar = document.createElement('div'), tick = false;
  bar.id = 'sgp'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  function onScroll() {
    tick = false;
    var y = window.scrollY || 0, max = H.scrollHeight - innerHeight;
    var a = $('.top'), b = $('.app header');
    if (a) a.classList.toggle('scrolled', y > 20);
    if (b) b.classList.toggle('scrolled', y > 20);
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // 3) Landing sections, subject cards and steps fade up as they come into view (staggered along each row).
  var SEL = '#landing .sec .eyebrow,#landing .sec h2,#landing .sub,#landing .step,#landing footer';
  var els = $$(SEL);
  els.forEach(function (e) {
    e.classList.add('rv');
    var sib = [].filter.call(e.parentNode.children, function (x) { return x.matches(SEL); });
    e.style.setProperty('--d', (sib.indexOf(e) % 4) * 0.1 + 's');
  });
  function settle(e) {   // hand the element back to its normal hover transitions once revealed
    setTimeout(function () { e.classList.remove('rv', 'in'); e.style.removeProperty('--d'); }, 2000);
  }
  if (!('IntersectionObserver' in window)) els.forEach(function (e) { e.classList.add('in'); settle(e); });
  else {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); settle(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  // 4) Inside the app: page-in on view change, answer feedback, progress growth, XP count-up.
  var St = (typeof S !== 'undefined') ? S : null, main = document.getElementById('main');
  if (St && main) {
    function snap() {
      return {
        vk: St.view + '|' + St.key + '|' + (St.view === 'learn' && !St.started ? 'p' : 'l'),
        st: !!St.done + '|' + (St.lives <= 0), i: St.i, card: St.card, flip: St.flip, checked: St.checked, sel: St.sel
      };
    }
    var prev = null, lastXP = St.xp || 0, lastLives = St.lives, lastPct = null, cleanup;

    function idx(sel) { $$(sel, main).forEach(function (e, i) { e.style.setProperty('--i', i); }); }
    function count(el, from, to, suffix) {
      var t0 = performance.now(), dur = 700;
      (function step(t) {
        var p = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        el.textContent = v + (suffix || '');
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
    function floatText(txt, el) {
      var r = el.getBoundingClientRect(), f = document.createElement('div');
      f.className = 'sg-fl'; f.textContent = txt;
      f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(f); setTimeout(function () { f.remove(); }, 1200);
    }

    new MutationObserver(function () {
      var cur = snap(), ev = '';
      if (!prev || cur.vk !== prev.vk) ev = 'pgin';
      else if (cur.st !== prev.st || cur.i !== prev.i) ev = 'swap';
      else if (cur.card !== prev.card) ev = 'card';
      else if (cur.flip !== prev.flip) ev = 'flip';
      else if (cur.checked && !prev.checked) ev = 'check';
      else if (cur.sel !== prev.sel && cur.sel !== null) ev = 'sel';
      prev = cur;

      main.classList.remove('pgin'); delete main.dataset.ev;
      if (ev === 'pgin') {
        main.classList.add('pgin');
        [].forEach.call(main.children, function (e, i) { e.style.setProperty('--i', i); });
        idx('.subjects>.sub'); idx('.grid3>.panel'); idx('.list>.li'); idx('.answers>.ans'); idx('.cta>.btn');
        $$('.stat b', main).forEach(function (b) {
          var m = /^(\d+)(%?)$/.exec(b.textContent.trim()); if (m) count(b, 0, +m[1], m[2]);
        });
        clearTimeout(cleanup); cleanup = setTimeout(function () { main.classList.remove('pgin'); }, 1600);
      } else if (ev) {
        main.dataset.ev = ev;
        if (ev === 'swap') idx('.answers>.ans');
      }

      // progress bar grows from where it was (or from zero on a new page)
      var pb = $('.prog .bar i', main);
      if (pb) {
        var to = pb.style.width || '0%', from = (ev === 'pgin' || lastPct === null) ? '0%' : lastPct;
        pb.style.transition = 'none'; pb.style.width = from; void pb.offsetWidth;
        pb.style.transition = 'width ' + (ev === 'pgin' ? '1s' : '.7s') + ' ' + EASE; pb.style.width = to;
        lastPct = to;
      } else lastPct = null;

      // XP pill counts up and bumps; losing a life shakes the pill
      var xp = $('.stats .pill:nth-child(2) b', main), lv = $('.stats .pill:first-child b', main);
      if (xp) {
        if (St.xp > lastXP) { count(xp, lastXP, St.xp); xp.classList.add('bump'); }
        lastXP = St.xp;
      }
      if (lv) {
        if (St.lives < lastLives) lv.parentNode.classList.add('hit');
        lastLives = St.lives;
      }
      if (ev === 'check') {
        var ok = $('.ans.right.sel, .ans.right', main);
        if (ok && $('.feedback.ok', main)) floatText('+8 XP', ok);
      }
      onScroll();
    }).observe(main, { childList: true });

    // each time the app is opened, play the page-in again
    var openApp = showApp;
    showApp = function () { prev = null; return openApp.apply(this, arguments); };
  }

  // 5) Login screen: drifting network background that pulls toward the cursor and ripples on click.
  var ov = document.getElementById('ov');
  if (ov) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), W, Ht, dots = [], waves = [], m = { x: -999, y: -999 }, run = false, acc = '#315f53';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:41;display:none';
    document.body.appendChild(c);
    var size = function () {
      var d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; Ht = innerHeight;
      c.width = W * d; c.height = Ht * d; g.setTransform(d, 0, 0, d, 0, 0);
      dots = [];
      for (var i = 0, n = Math.min(110, Math.round(W * Ht / 13000)); i < n; i++)
        dots.push({ x: Math.random() * W, y: Math.random() * Ht, vx: Math.random() * .5 - .25, vy: Math.random() * .5 - .25, px: 0, py: 0 });
    };
    var frame = function () {
      var auth = ov.querySelector('.auth');
      if (!auth) { run = false; c.style.display = 'none'; return; }
      requestAnimationFrame(frame);
      g.clearRect(0, 0, W, Ht);
      var left = auth.querySelector('.ah').getBoundingClientRect(), dark = H.dataset.theme === 'dark';
      var col = function (p) { return dark || (p.x < left.right && p.y < left.bottom) ? '#cfeee2' : acc; };
      var line = function (p, q, o) { g.globalAlpha = o; g.strokeStyle = col(p); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
      dots.forEach(function (p, i) {
        var dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        if (d < 120) { p.px += dx / d * (120 - d) / 200; p.py += dy / d * (120 - d) / 200; }
        waves.forEach(function (w) { var x = p.x - w.x, y = p.y - w.y, r = Math.hypot(x, y) || 1; if (Math.abs(r - w.r) < 20) { p.px += x / r * .9; p.py += y / r * .9; } });
        p.x = (p.x + p.vx + p.px + W) % W; p.y = (p.y + p.vy + p.py + Ht) % Ht; p.px *= .92; p.py *= .92;
        g.lineWidth = 1;
        for (var j = i + 1; j < dots.length; j++) { var l = Math.hypot(p.x - dots[j].x, p.y - dots[j].y); if (l < 110) line(p, dots[j], (1 - l / 110) * .35); }
        if (d < 190) line(p, m, (1 - d / 190) * .8);
        g.globalAlpha = .7; g.strokeStyle = g.fillStyle = col(p); g.beginPath(); g.arc(p.x, p.y, d < 190 ? 3 : 1.8, 0, 7); g.fill();
      });
      waves = waves.filter(function (w) { w.r += 7; g.globalAlpha = Math.max(0, 1 - w.r / 320); g.strokeStyle = col(w); g.beginPath(); g.arc(w.x, w.y, w.r, 0, 7); g.stroke(); return w.r < 320; });
      var af = auth.querySelector('.af');   // keep the form area clean
      if (af) { var r = af.getBoundingClientRect(); g.clearRect(r.left, r.top, r.width, r.height); }
    };
    var mount = function () {
      if (run || !ov.querySelector('.auth')) return;
      acc = getComputedStyle(H).getPropertyValue('--green').trim() || acc;
      c.style.display = ''; size(); run = true; requestAnimationFrame(frame);
    };
    addEventListener('resize', function () { if (run) size(); });
    addEventListener('pointermove', function (e) { m.x = e.clientX; m.y = e.clientY; });
    addEventListener('pointerdown', function (e) { if (run && !e.target.closest('.af,button,a,input,label')) waves.push({ x: e.clientX, y: e.clientY, r: 0 }); });
    H.addEventListener('pointerleave', function () { m.x = m.y = -999; });
    new MutationObserver(mount).observe(ov, { childList: true });
    mount();
  }
  // 6) Light / dark switch: the new theme grows as a circle out of the button you clicked (as in SmartBoard).
  var ck = { el: null, t: 0 };
  document.addEventListener('click', function (e) { ck = { el: e.target.closest && e.target.closest('button'), t: Date.now() }; }, true);
  function syncIcons() {   // header toggles show the mode you would switch TO
    var dark = H.dataset.theme === 'dark';
    $$('.tt use').forEach(function (u) { u.setAttribute('href', dark ? '#sun' : '#moon'); });
  }
  function reveal(el, change) {
    if (!document.startViewTransition) {   // fallback: soft colour fade
      H.classList.add('sg-tx'); change(); setTimeout(function () { H.classList.remove('sg-tx'); }, 450); return;
    }
    var r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    document.startViewTransition(change).ready.then(function () {
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      H.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () {});
  }
  if (typeof setTheme === 'function') {
    var baseSet = setTheme;
    setTheme = function (k) {
      var t = k === 'system' ? (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light') : k;
      if (t === H.dataset.theme) { baseSet(k); syncIcons(); return; }
      var el = Date.now() - ck.t < 500 ? ck.el : null;
      reveal(el, function () {
        baseSet(k); syncIcons();
        $$('.tt svg').forEach(function (s) { if (s.animate) s.animate({ transform: ['rotate(-90deg) scale(.6)', 'none'] }, { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' }); });
      });
    };
  }
  syncIcons();

  // soft light that follows the mouse on the stat cards
  document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.stat'); if (!c) return;
    var r = c.getBoundingClientRect();
    c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px');
  });
})();