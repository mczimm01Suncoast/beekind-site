/*
 * Bee Kind website: the meadow, the live jar, and the bee that flies with you.
 * No network calls. No tracking. All of it runs in the browser.
 */
(function () {
  'use strict';

  var BK = window.BeeKind;
  var doc = document;
  if (!BK || !window.BeeKindLook || !doc.body.classList.contains('home')) return;

  var BASE = ((doc.currentScript && doc.currentScript.src) || '').replace(/assets\/js\/site\.js.*$/, '');
  // "?still" in the address gives the page with no motion, for a test.
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(window.location.search);
  var HEART = 'M12 20.6c-.3 0-.6-.1-.9-.3C7.3 17.5 3 14.1 3 9.6 3 6.8 5.1 4.6 7.8 4.6c1.7 0 3.2.8 4.2 2.2 1-1.4 2.5-2.2 4.2-2.2C18.9 4.6 21 6.8 21 9.6c0 4.500-4.300 7.900-8.100 10.700-.300.200-.600.300-.900.300Z';

  // If the browser does not run the start animation (a page in the background, a preview tool),
  // the text and the jar still show.
  window.setTimeout(function () { doc.documentElement.classList.add('settled'); }, 2600);

  function $(sel, parent) { return (parent || doc).querySelector(sel); }
  function $$(sel, parent) { return Array.prototype.slice.call((parent || doc).querySelectorAll(sel)); }
  function div(cls) { var d = doc.createElement('div'); d.className = cls; return d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function damp(dt, tau) { return 1 - Math.exp(-dt / tau); }
  function r1(n) { return Math.round(n * 10) / 10; }

  // ---------- Sound (only after a tap or a click) ----------

  var Sound = (function () {
    var on = true;
    try { on = window.localStorage.getItem('bk-sound') !== 'off'; } catch (e) { /* no storage */ }
    var cache = {};
    var button = $('#soundToggle');
    function paint() { if (button) button.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    function play(name, volume) {
      if (!on) return;
      try {
        var a = cache[name];
        if (!a) a = cache[name] = new Audio(BASE + 'assets/audio/' + name + '.m4a');
        a.currentTime = 0;
        a.volume = volume == null ? 0.6 : volume;
        var p = a.play();
        if (p && p.catch) p.catch(function () { /* the browser said no */ });
      } catch (e) { /* no sound */ }
    }
    if (button) {
      button.addEventListener('click', function () {
        on = !on;
        try { window.localStorage.setItem('bk-sound', on ? 'on' : 'off'); } catch (e) { /* no storage */ }
        paint();
        if (on) play('tap', 0.5);
      });
    }
    paint();
    return { play: play };
  })();

  // ---------- The meadow ----------

  // The look of the meadow: its season and its time of day (assets/js/look.js).
  var LOOK = window.BeeKindLook.colors;

  var IMG = BK.plush;
  var CLOUDS = [
    [0.20, 0.76, 1.00, 5.0], [0.78, 0.90, 0.92, 3.6], [0.55, 0.36, 0.62, 2.6],
    [0.38, 0.58, 0.80, 3.1], [0.93, 0.18, 0.70, 2.2]
  ];
  // The flowers on the grass, in the order in which they open: the foot of each one in the dots of
  // the land picture, and which of the 6 flowers of the season it is. These are the places of the
  // app (ios/Shared/Scene/PlushBloom.swift). Each kind act opens some of them.
  var FLOWERS = [
    [205, 762, 1], [1012, 806, 2], [283, 884, 5], [850, 852, 4], [1120, 856, 0], [122, 640, 3],
    [505, 848, 0], [645, 880, 3], [95, 790, 2], [1052, 588, 3], [430, 962, 1], [790, 966, 0],
    [1120, 580, 2], [58, 560, 0], [700, 560, 1], [420, 600, 4]
  ];
  // Places of the stars: across the page, and how far down the sky.
  var STARS = [
    [0.06, 0.30, 1.0], [0.14, 0.62, 0.7], [0.23, 0.16, 0.8], [0.31, 0.74, 1.0], [0.40, 0.42, 0.6],
    [0.47, 0.86, 0.8], [0.55, 0.22, 0.7], [0.63, 0.66, 1.0], [0.71, 0.36, 0.6], [0.79, 0.80, 0.8],
    [0.86, 0.50, 1.0], [0.94, 0.26, 0.7], [0.19, 0.90, 0.6], [0.68, 0.94, 0.7]
  ];
  // Places of the snow and of the leaves that fall: across the page, the start height, the size
  // and the speed.
  var FALLING = [
    [0.04, 0.10, 1.0, 1.0], [0.11, 0.55, 0.7, 0.8], [0.17, 0.82, 0.9, 1.1], [0.24, 0.30, 0.6, 0.7],
    [0.30, 0.68, 0.8, 0.9], [0.69, 0.20, 0.7, 0.8], [0.75, 0.74, 1.0, 1.0], [0.81, 0.44, 0.6, 0.7],
    [0.87, 0.90, 0.9, 1.1], [0.93, 0.14, 0.8, 0.9], [0.98, 0.60, 0.7, 0.8], [0.08, 0.38, 0.6, 0.9],
    [0.21, 0.02, 0.8, 1.0], [0.78, 0.04, 0.9, 0.9], [0.90, 0.34, 0.7, 1.0], [0.14, 0.96, 0.7, 0.8],
    [0.42, 0.48, 0.8, 0.9], [0.52, 0.08, 0.7, 1.0], [0.60, 0.88, 0.9, 0.8], [0.36, 0.26, 0.6, 1.0]
  ];

  // A picture in the light of the time of day: a color is multiplied over it, as in the app.
  function lit(name, cls, color) {
    var url = IMG + name + '.webp';
    var tint = color ? '<i class="lit__tint" style="background:' + color + ";-webkit-mask-image:url('" + url + "');mask-image:url('" + url + "')\"></i>" : '';
    return '<div class="lit ' + cls + '"><img src="' + url + '" alt="" draggable="false">' + tint + '</div>';
  }

  function buildScene(host) {
    var sky = div('scene__sky');
    host.appendChild(sky);

    // Stars at night, behind the moon and the clouds.
    var stars = null;
    if (LOOK.stars) {
      stars = div('scene__stars');
      sky.appendChild(stars);
    }

    // The sun of felt: its rays turn slowly. At night the moon is in its place, with no rays.
    var sun = div('sun');
    sun.innerHTML = '<div class="sun__glow" style="--glow:' + LOOK.glow + ';--strong:' + (LOOK.moon ? '.6' : '1') + '"></div>' +
      (LOOK.moon ? lit('moon', 'sun__disc') : lit('sun_rays', 'sun__disc sun__rays', LOOK.sunTint) + lit('sun_disc', 'sun__disc', LOOK.sunTint));
    sky.appendChild(sun);

    var clouds = [];
    for (var c = 0; c < CLOUDS.length; c++) {
      var cloud = div('cloud');
      cloud.innerHTML = '<div class="cloud__bob">' + lit('cloud_' + c % 3, '', LOOK.cloud === '#FFFFFF' ? '' : LOOK.cloud) + '</div>';
      sky.appendChild(cloud);
      clouds.push(cloud);
    }

    var land = window.BeeKindLook.land(host);
    var plants = div('scene__plants');
    host.appendChild(plants);

    // Snow in winter and a few leaves in autumn fall slowly.
    var fall = null;
    if (LOOK.snow || LOOK.leaves) {
      fall = div('scene__fall');
      host.appendChild(fall);
    }

    // How many of the flowers are open, from 0 to 1.
    var bloom = 0;
    function paintBloom() {
      // Some places have no flower (text or a button is there). The count is for the flowers that are there.
      var all = Array.prototype.slice.call(plants.children).sort(function (a, b) {
        return a.getAttribute('data-step') - b.getAttribute('data-step');
      });
      var open = bloom > 0 ? Math.max(1, Math.round(bloom * all.length)) : 0;
      for (var i = 0; i < all.length; i++) all[i].classList.toggle('is-open', i < open);
    }

    /**
     * Puts the parts in their places.
     * `horizon` is the height of the grass edge in pixels. `opts.avoid` is a list of boxes
     * with no flowers. `opts.sunX` is the place of the sun, from 0 to 1. `opts.clear` is a list
     * of boxes with text or glass: snow and leaves do not fall across them.
     */
    function layout(horizon, opts) {
      opts = opts || {};
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      var u = clamp(w / 430, 1, 2.2);
      var wide = w > 760;
      var k;

      var copies = land.layout(w, h, horizon);
      // The far hills are this high above the grass edge.
      var hills = land.hills;

      // Sun
      var sunX = (opts.sunX == null ? (wide ? 0.9 : 0.84) : opts.sunX) * w;
      var sunSize = 200 * u * (wide ? 0.82 : 0.9);
      sun.style.setProperty('--sun', r1(sunSize) + 'px');
      sun.style.setProperty('--sx', r1(sunX) + 'px');
      sun.style.setProperty('--sy', r1(Math.max(opts.sunTop || 110, horizon - hills - (wide ? 60 : 70) * u)) + 'px');

      // Clouds drift across the sky. They stay above the hills.
      var skyTop = opts.skyTop == null ? 84 : opts.skyTop;
      var skyBottom = horizon - hills * 0.85;
      if (opts.skyBottom != null) skyBottom = Math.min(skyBottom, opts.skyBottom);
      var bandH = Math.max(skyBottom - skyTop, 60);
      for (k = 0; k < clouds.length; k++) {
        var spec = CLOUDS[k];
        if (k >= 3 && !wide) { clouds[k].style.display = 'none'; continue; }
        clouds[k].style.display = '';
        var cw = 42 * u * spec[2] * 2 * 1.2;
        var speed = spec[3] * u * 1.5;
        var span = w + cw + 40;
        clouds[k].style.setProperty('--cw', r1(cw) + 'px');
        clouds[k].style.setProperty('--cy', r1(clamp(skyTop + spec[1] * bandH - cw * 0.3, skyTop - 10, Math.max(skyTop - 10, skyBottom - cw * 0.6))) + 'px');
        clouds[k].style.setProperty('--dur', r1(span / speed) + 's');
        clouds[k].style.setProperty('--delay', r1(-(spec[0] * w + cw) / speed) + 's');
        clouds[k].style.setProperty('--rest', r1(spec[0] * w) + 'px');
      }

      // Stars: in the sky above the hills.
      var html = '';
      if (stars) {
        var starBottom = Math.max(skyTop + 1, horizon - hills * 1.1);
        for (k = 0; k < STARS.length; k++) {
          var sd = r1(3.8 * u * STARS[k][2]);
          html += '<i class="star' + (reduce ? ' star--still' : '') + '" style="left:' + r1(STARS[k][0] * w) + 'px;top:' +
            r1(skyTop + STARS[k][1] * (starBottom - skyTop)) + 'px;width:' + sd + 'px;height:' + sd + 'px;--tw:' +
            r1(3.5 + (k % 4) * 1.1) + 's;--delay:' + r1(-k * 0.7) + 's"></i>';
        }
        stars.innerHTML = html;
      }

      // The flowers stand on the grass of each copy of the land, and they move in the breeze.
      var avoid = opts.avoid || [];
      function free(x, y, half, tall) {
        for (var a = 0; a < avoid.length; a++) {
          var b = avoid[a];
          if (x + half > b.left && x - half < b.right && y > b.top && y - tall < b.bottom) return false;
        }
        return y < h - 14 && x > 0 && x < w;
      }
      html = '';
      var season = LOOK.season === 'spring' ? 'summer' : LOOK.season;
      for (var c = 0; c < copies.length; c++) {
        var copy = copies[c], dot = copy.width / 1206;
        for (k = 0; k < FLOWERS.length; k++) {
          var f = FLOWERS[k];
          var x = copy.left + (copy.mirror ? 1206 - f[0] : f[0]) * dot, y = copy.top + f[1] * dot;
          // A flower that is nearer is larger.
          var tall = Math.min(60 + (f[1] - 400) * 0.225, 172) * dot;
          if (!free(x, y, tall * 0.4, tall)) continue;
          html += '<div class="plant" data-step="' + k + '" style="left:' + r1(x) + 'px;top:' + r1(y) + 'px;--sd:' + r1(2.8 + (k % 4) * 0.5) +
            's;--delay:' + r1(-k * 0.9 - c) + 's"><img src="' + IMG + 'bloom_' + season + '_' + f[2] + '.webp" alt="" draggable="false" style="height:' +
            r1(tall) + 'px;transition-delay:' + (k % 5) * 70 + 'ms"></div>';
        }
      }
      plants.innerHTML = html;
      paintBloom();

      // Snow and leaves that fall. They stay below the top bar, and they do not fall across a
      // box with text or across the glass of the jar.
      if (fall) {
        var clear = opts.clear || [];
        var fallTop = skyTop - 20, fallSpan = Math.max(1, h - fallTop);
        html = '';
        for (k = 0; k < FALLING.length; k++) {
          var p = FALLING[k];
          // Leaves are fewer than snowflakes.
          if (LOOK.leaves && k % 3 !== 0) continue;
          if (!wide && k >= 16) continue;
          var fx = p[0] * w, blocked = false;
          for (var cb = 0; cb < clear.length; cb++) {
            if (fx > clear[cb].left && fx < clear[cb].right) blocked = true;
          }
          if (blocked) continue;
          var dur = fallSpan / (9 * u * p[3] * (LOOK.leaves ? 1.2 : 1));
          var bit;
          if (LOOK.snow) {
            var d = r1((1.6 + 1.5 * p[2]) * u * 2);
            bit = '<i class="fall__bit" style="width:' + d + 'px;height:' + d + 'px;background:#fff"></i>';
          } else {
            bit = '<img class="fall__bit--leaf" src="' + IMG + 'leaf_' + (k / 3 % 3) + '.webp" alt="" style="width:' + r1(19 * u * p[2]) +
              'px;--turn:' + (k * 41 % 360) + 'deg">';
          }
          if (reduce) {
            html += '<div class="fall fall--still" style="left:' + r1(fx) + 'px;top:' + r1(fallTop + p[1] * fallSpan) + 'px">' + bit + '</div>';
          } else {
            html += '<div class="fall" style="left:' + r1(fx) + 'px;--y0:' + r1(fallTop) + 'px;--y1:' + r1(h) + 'px;--dur:' + r1(dur) +
              's;--delay:' + r1(-p[1] * dur) + 's"><div class="fall__sway" style="--sway:' + r1(7 * u) + 'px;--delay:' + r1(-k * 2.1) + 's">' + bit + '</div></div>';
          }
        }
        fall.innerHTML = html;
      }
    }

    return {
      host: host, sky: sky, layout: layout,
      /** Opens the flowers, from 0 (none) to 1 (all). */
      setBloom: function (part) { bloom = part; paintBloom(); }
    };
  }

  // ---------- Hero: the live jar ----------

  var hero = $('.hero');
  var stage = $('#jarStage');
  var jarBee = BK.createBee({ mode: 'ring' });
  var jar = BK.createJar({ goal: 5, bee: jarBee, level: 0.4, shade: LOOK.shade });
  stage.appendChild(jar.el);
  jarBee.setFlap(reduce ? 'off' : 'slow');

  var heroScene = buildScene($('.scene[data-scene="hero"]'));
  var outro = $('.outro');
  var outroScene = buildScene($('.scene[data-scene="outro"]'));

  function boxIn(el, parentRect, pad) {
    var r = el.getBoundingClientRect();
    return { left: r.left - parentRect.left - pad, right: r.right - parentRect.left + pad, top: r.top - parentRect.top - pad, bottom: r.bottom - parentRect.top + pad };
  }

  function layoutScenes() {
    jar.measure();
    var hr = hero.getBoundingClientRect();
    var jr = jar.el.getBoundingClientRect();
    var jarW = jr.width * 1000 / 1140;
    var horizon = (jr.top - hr.top) + 0.58 * jarW;
    heroScene.layout(horizon, {
      skyBottom: (jr.top - hr.top) + 0.1 * jarW,
      avoid: [boxIn(jar.el, hr, 4), boxIn($('.hero__copy'), hr, 14), boxIn($('.demo__actions'), hr, 16)],
      // Snow and leaves do not fall behind the glass of the jar. On a wide screen they also stay
      // out of the column with the text.
      clear: hr.width > 760 ? [boxIn(jar.el, hr, 8), boxIn($('.hero__copy'), hr, 10)] : [boxIn(jar.el, hr, 8)]
    });

    var or = outro.getBoundingClientRect();
    outroScene.layout(or.height * 0.7, {
      // On a narrow screen the sun goes to the left edge, away from the app name and the badge.
      sunX: or.width < 520 ? 0 : 0.12, skyTop: 130, sunTop: 170,
      avoid: [boxIn($('.foot__nav'), or, 10), boxIn($('.foot__card'), or, 6), boxIn($('.outro__inner .store'), or, 20)],
      clear: or.width > 760 ? [boxIn($('#outro-title'), or, 10), boxIn($('.outro__inner .store'), or, 10)] : []
    });
    if (reduce) jar.draw(0, false);
  }

  outroScene.setBloom(1);

  // ---------- The count and the acts ----------

  var GOAL = 5;
  var counts = { others: 1, me: 1 };
  var countBig = $('#countBig'), countSmall = $('#countSmall');
  // As in the app, one tag shows only while the jar waits for one act for someone else.
  var tagWait = $('#tagWait');
  // As in the app, a full jar asks for a challenge (assets/js/challenge.js sends it).
  var friendsPill = $('#friendsPill');
  var addButton = $('#addAct'), againButton = $('#startAgain');
  var sheet = $('#actSheet');

  function total() { return counts.others + counts.me; }
  function waits() { return total() >= GOAL && counts.others < 1; }
  function isFull() { return total() >= GOAL && counts.others >= 1; }
  function levelNow() {
    if (waits()) return (GOAL - 0.4) / GOAL;
    return Math.min(total() / GOAL, 1);
  }

  function paintCount(pop) {
    var full = isFull();
    countBig.textContent = full ? 'Jar full!' : total() + ' of ' + GOAL;
    countSmall.textContent = full ? total() + ' kind acts today' : 'kind acts today';
    tagWait.hidden = !waits();
    // Each kind act opens flowers in the meadow, as in the app.
    heroScene.setBloom(levelNow());
    againButton.hidden = !full;
    friendsPill.hidden = !full;
    if (pop && !reduce) {
      countBig.classList.remove('is-pop');
      void countBig.offsetWidth;
      countBig.classList.add('is-pop');
    }
  }

  // The moods of the bee. Each one is a start time in seconds, or a very old time.
  var mood = { cheerAt: -99, giggleAt: -99, partyAt: -99 };
  var clock = 0;

  function addAct(kind) {
    var wasFull = isFull();
    counts[kind === 'me' ? 'me' : 'others'] += 1;
    paintCount(true);
    jar.setLevel(levelNow(), reduce);
    if (reduce) jar.draw(0, false);
    Sound.play('plop', 0.7);
    mood.cheerAt = clock;
    if (!wasFull && isFull()) {
      mood.partyAt = clock + 0.35;
      window.setTimeout(function () { Sound.play('fanfare', 0.5); }, 350);
      startConfetti();
    }
  }

  addButton.addEventListener('click', function () {
    Sound.play('tap', 0.5);
    if (sheet.showModal) sheet.showModal();
  });
  $('#sheetClose').addEventListener('click', function () { sheet.close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  $$('.act', sheet).forEach(function (button) {
    button.addEventListener('click', function () {
      sheet.close();
      addAct(button.getAttribute('data-for'));
    });
  });
  againButton.addEventListener('click', function () {
    counts.others = 0;
    counts.me = 0;
    mood.partyAt = -99;
    paintCount(true);
    jar.setLevel(0, reduce);
    if (reduce) jar.draw(0, false);
    Sound.play('tap', 0.5);
  });
  paintCount(false);

  // ---------- The small jar in "How it works" ----------

  var miniHost = $('#miniJar');
  // The card of step 3 has the same land of felt as the meadow.
  var miniLand = window.BeeKindLook.land(miniHost);
  function layoutMini() { miniLand.layout(miniHost.clientWidth, miniHost.clientHeight, miniHost.clientHeight * 0.62); }
  layoutMini();
  window.addEventListener('resize', layoutMini);
  var mini = BK.createJar({ goal: 5 });
  miniHost.appendChild(mini.el);
  var miniClock = 0;
  function stepMini(t, dt) {
    miniClock = (miniClock + dt) % 9;
    var acts = Math.min(5, Math.floor(miniClock / 1.15));
    var level = miniClock > 7.8 ? 0 : acts / 5;
    if (Math.abs(level - mini.target) > 0.001) {
      mini.target = level;
      mini.setLevel(level);
    }
    mini.step(dt);
    mini.draw(t, true);
  }
  mini.target = 0;
  if (reduce) { mini.setLevel(0.6, true); mini.draw(0, false); }

  // ---------- Things for the bee to wear ----------

  var looks = $$('.look');
  looks.forEach(function (button) {
    var name = button.getAttribute('data-item');
    var head = BK.createBee({ mode: 'head', item: name });
    $('.look__bee', button).appendChild(head.el);
    button.addEventListener('click', function () {
      looks.forEach(function (other) {
        var on = other === button;
        other.classList.toggle('is-on', on);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      jarBee.setItem(name);
      flyBee.setItem(name);
      mood.cheerAt = clock;
      Sound.play('tap', 0.5);
    });
  });

  // ---------- The bee that flies with you ----------

  var flyBee = BK.createBee({ mode: 'flying' });
  var flyer = div('flyer');
  flyer.appendChild(flyBee.el);
  var hit = doc.createElement('button');
  hit.type = 'button';
  hit.className = 'flyer__hit';
  hit.tabIndex = -1;
  hit.setAttribute('aria-hidden', 'true');
  flyer.appendChild(hit);
  doc.body.appendChild(flyer);

  var F = {
    out: false, x: 0, y: 0, vx: 0, vy: 0, size: 120, shown: 0, base: 120,
    flip: 1, face: 1, tilt: 0, antLag: 0, ox: -0.62, oy: -0.5,
    px: 0, py: 0, hasPointer: false, tapUntil: -1, lastSpark: 0,
    nextBlink: 2.5, blinkAt: -9, hitOn: true
  };
  var heroInView = true;
  var perchHeads = $$('main h2');

  function baseSize() {
    var w = window.innerWidth;
    return w < 600 ? 92 : (w < 1000 ? 108 : 124);
  }

  function undock() {
    if (F.out || reduce) return;
    var box = jar.beeBox();
    F.size = box.size;
    F.x = box.left + box.size / 2;
    F.y = box.top + box.size / 2;
    F.vx = 60;
    F.vy = -520;
    F.flip = 1;
    F.out = true;
    flyer.classList.add('is-out');
    flyBee.setItem(jarBee.getItem());
    flyBee.setFlap('fast');
    jarBee.setBodyVisible(false);
  }

  function dock() {
    F.out = false;
    flyer.classList.remove('is-out');
    flyBee.setFlap('off');
    jarBee.setBodyVisible(true);
  }

  /** Where the bee rests when it does not follow a pointer. */
  function pickPerch() {
    var vw = window.innerWidth, vh = window.innerHeight;
    if (heroInView) {
      var sr = stage.getBoundingClientRect();
      var seen = Math.min(sr.bottom, vh) - Math.max(sr.top, 0);
      if (seen > sr.height * 0.6) return { home: true };
    }
    var best = null, bestGap = 1e9;
    for (var i = 0; i < perchHeads.length; i++) {
      var r = perchHeads[i].getBoundingClientRect();
      if (r.bottom < 40 || r.top > vh - 60) continue;
      var gap = Math.abs((r.top + r.bottom) / 2 - vh * 0.36);
      if (gap < bestGap) { bestGap = gap; best = r; }
    }
    if (best) {
      return {
        x: clamp(best.right + F.base * 0.25, F.base * 0.6, vw - F.base * 0.6),
        y: clamp(best.top - F.base * (vw < 700 ? 0.66 : 0.3), F.base * 0.6, vh - F.base * 0.6),
        face: -1
      };
    }
    return { x: vw - F.base * 0.62, y: vh * 0.26, face: -1 };
  }

  function envelope(start, length) {
    var u = (clock - start) / length;
    if (u <= 0 || u >= 1) return 0;
    return Math.sin(Math.PI * u);
  }
  function partyNow() {
    var age = clock - mood.partyAt;
    if (age < 0 || age > 6.5) return 0;
    return Math.min(1, age / 0.3) * Math.min(1, (6.5 - age) / 0.6);
  }

  function blinkValue(state, t) {
    if (t >= state.nextBlink) {
      state.blinkAt = t;
      state.nextBlink = t + 2.6 + Math.random() * 4.2;
    }
    var bu = (t - state.blinkAt) / 0.3;
    return bu < 1 ? Math.abs(Math.cos(bu * Math.PI)) : 1;
  }

  function sharedPose(p, t) {
    var cheer = envelope(mood.cheerAt, 1.2);
    var giggle = envelope(mood.giggleAt, 1.3);
    var party = partyNow();
    p.happy = Math.max(cheer, giggle, party);
    p.armRaise = Math.max(cheer * 0.9, party);
    p.breathe = Math.sin(t * 1.4);
    return { cheer: cheer, giggle: giggle, party: party };
  }

  function giggle(x, y) {
    mood.giggleAt = clock;
    Sound.play('giggle', 0.7);
    if (reduce) return;
    for (var i = 0; i < 6; i++) {
      var h = div('pop-heart');
      h.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + HEART + '"/></svg>';
      var a = -Math.PI / 2 + (i - 2.5) * 0.42 + (Math.random() - 0.5) * 0.3;
      var far = 70 + Math.random() * 60;
      h.style.setProperty('--x0', r1(x - 13) + 'px');
      h.style.setProperty('--y0', r1(y - 13) + 'px');
      h.style.setProperty('--x1', r1(x - 13 + Math.cos(a) * far) + 'px');
      h.style.setProperty('--y1', r1(y - 13 + Math.sin(a) * far) + 'px');
      h.style.setProperty('--r0', r1((Math.random() - 0.5) * 40) + 'deg');
      h.style.setProperty('--r1', r1((Math.random() - 0.5) * 60) + 'deg');
      h.style.animationDelay = (i * 45) + 'ms';
      doc.body.appendChild(h);
      (function (el) { window.setTimeout(function () { el.remove(); }, 1500); })(h);
    }
  }

  hit.addEventListener('click', function () { giggle(F.x + F.size * 0.1 * F.flip, F.y - F.size * 0.2); });
  jarBee.el.addEventListener('click', function () {
    var box = jar.beeBox();
    giggle(box.left + box.size * 0.62, box.top + box.size * 0.3);
  });

  // The sparks behind the bee when it flies fast.
  var sparks = [];
  var sparkNext = 0;
  if (!reduce) {
    for (var sp = 0; sp < 12; sp++) {
      var dot = div('spark');
      doc.body.appendChild(dot);
      sparks.push(dot);
    }
  }
  function spark(x, y) {
    var el = sparks[sparkNext];
    sparkNext = (sparkNext + 1) % sparks.length;
    el.classList.remove('is-go');
    el.style.transform = 'translate3d(' + r1(x) + 'px,' + r1(y) + 'px,0)';
    void el.offsetWidth;
    el.classList.add('is-go');
  }

  function fly(t, dt) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var tx, ty, face = F.face, k = 40, c = 10.5, home = false, sizeTarget = F.base;
    var following = F.hasPointer || t < F.tapUntil;

    if (following) {
      // The bee stays up and to the left of the pointer, and looks at it.
      var wantX = F.px < F.base * 1.25 ? 0.62 : -0.62;
      var wantY = F.py < F.base * 1.15 ? 0.62 : -0.5;
      F.ox += (wantX - F.ox) * damp(dt, 0.25);
      F.oy += (wantY - F.oy) * damp(dt, 0.25);
      tx = F.px + F.ox * F.base;
      ty = F.py + F.oy * F.base;
      // When the mouse comes slowly to the bee, the bee stays there, so you can touch it.
      // A bee that flies fast does not stop on its way past the pointer.
      var reach = Math.hypot(F.px - F.x, F.py - F.y);
      var caught = F.hold ? reach < F.size * 0.6 : (reach < F.size * 0.44 && Math.hypot(F.vx, F.vy) < 260);
      F.hold = F.hasPointer && caught;
      if (F.hold) {
        tx = F.x;
        ty = F.y;
      }
    } else {
      var perch = pickPerch();
      k = 15; c = 7.2;
      if (perch.home) {
        var box = jar.beeBox();
        home = true;
        tx = box.left + box.size / 2;
        ty = box.top + box.size / 2;
        sizeTarget = box.size;
      } else {
        tx = perch.x;
        ty = perch.y;
        face = perch.face;
      }
    }

    var ax = (tx - F.x) * k - F.vx * c;
    var ay = (ty - F.y) * k - F.vy * c;
    F.vx = clamp(F.vx + ax * dt, -2400, 2400);
    F.vy = clamp(F.vy + ay * dt, -2400, 2400);
    F.x += F.vx * dt;
    F.y += F.vy * dt;
    var speed = Math.hypot(F.vx, F.vy);
    var dist = Math.hypot(tx - F.x, ty - F.y);

    if (home && dist < 9 && speed < 110) { dock(); return; }

    // Which way the bee looks
    if (home && dist < 170) face = 1;
    else if (speed > 110) face = F.vx > 0 ? 1 : -1;
    else if (following) face = F.px >= F.x ? 1 : -1;
    F.face = face;
    F.flip += (face - F.flip) * damp(dt, 0.11);

    F.size += (sizeTarget - F.size) * damp(dt, 0.22);
    if (Math.abs(F.size - F.shown) > 0.5) {
      F.shown = F.size;
      flyer.style.width = r1(F.size) + 'px';
      flyer.style.height = r1(F.size) + 'px';
    }

    var calm = home ? clamp(dist / 120, 0, 1) : 1;
    var hover = clamp(1 - speed / 500, 0, 1) * calm;
    var bobX = (Math.sin(t * 1.7) * 4 + Math.sin(t * 0.9 + 1) * 3) * hover;
    var bobY = Math.sin(t * 2.3) * 6 * hover;
    var tiltWant = clamp(F.vx * 0.034, -22, 22) * calm + Math.sin(t * 1.1) * 2 * hover;
    F.tilt += (tiltWant - F.tilt) * damp(dt, 0.09);
    flyer.style.transform = 'translate3d(' + r1(F.x + bobX - F.size / 2) + 'px,' + r1(F.y + bobY - F.size / 2) +
      'px,0) rotate(' + r1(F.tilt) + 'deg) scaleX(' + (Math.round(F.flip * 100) / 100) + ')';

    // Only a bee that is almost still takes a click. A fast bee lets clicks go through.
    var hitOn = speed < 140;
    if (hitOn !== F.hitOn) {
      F.hitOn = hitOn;
      hit.style.pointerEvents = hitOn ? 'auto' : 'none';
    }

    // Pose
    var p = flyBee.pose;
    var m = sharedPose(p, t);
    var side = F.flip < 0 ? -1 : 1;
    if (following) {
      var fx = F.x + 0.167 * F.size * side;
      p.lookX = clamp((F.px - fx) / F.size * 60, -28, 28) * side;
      p.lookY = clamp((F.py - F.y) / F.size * 60, -20, 20);
    } else {
      p.lookX = Math.sin(t * 0.5) * 12;
      p.lookY = Math.sin(t * 0.37 + 1) * 5 + 3;
    }
    F.antLag += (clamp(-F.vx * side * 0.035, -24, 24) - F.antLag) * damp(dt, 0.3);
    var wiggle = m.giggle * Math.sin(t * 21) * 4;
    p.antL = Math.sin(t * 1.5) * 3.5 + F.antLag + wiggle + m.party * Math.sin(t * 9) * 6;
    p.antR = Math.sin(t * 1.3 + 1.4) * 3.5 + F.antLag + wiggle - m.party * Math.sin(t * 9) * 6;
    p.foot = Math.sin(t * 1.9) * 5 + clamp(-F.vx * side * 0.02, -16, 16) + m.giggle * Math.sin(t * 21) * 3 + m.party * Math.sin(t * 8.4) * 10;
    p.head = clamp(F.vy * 0.006, -5, 5) + m.party * Math.sin(t * 6) * 3 + m.giggle * 3;
    p.eyeOpen = blinkValue(F, t);
    flyBee.apply();
    flyBee.setFlapRate(clamp(0.85 + speed / 420, 0.85, 2.4));

    if (speed > 330 && t - F.lastSpark > 0.055) {
      F.lastSpark = t;
      spark(F.x - side * F.size * 0.26 - 4, F.y + F.size * 0.08 - 4);
    }
  }

  // The bee in the jar
  var jarEyes = { nextBlink: 3.5, blinkAt: -9 };
  function poseJarBee(t) {
    var p = jarBee.pose;
    var m = sharedPose(p, t);
    p.antL = Math.sin(t * 1.5) * 3.5 + m.cheer * 6 + m.giggle * Math.sin(t * 21) * 4;
    p.antR = Math.sin(t * 1.3 + 1.4) * 3.5 - m.cheer * 6 + m.giggle * Math.sin(t * 21) * 4;
    p.foot = Math.sin(t * 1.9) * 5 + m.party * Math.sin(t * 8.4) * 10 + m.giggle * Math.sin(t * 21) * 3;
    p.head = m.party * Math.sin(t * 6) * 3 + m.giggle * 3;
    p.hop = m.cheer * 70 + m.party * Math.abs(Math.sin(t * 5.2)) * 90 + m.giggle * Math.abs(Math.sin(t * 10.5)) * 14;
    p.eyeOpen = blinkValue(jarEyes, t);
    if (F.hasPointer) {
      var box = jar.beeBox();
      p.lookX = clamp((F.px - (box.left + box.size * 0.66)) / box.size * 40, -28, 28);
      p.lookY = clamp((F.py - (box.top + box.size * 0.5)) / box.size * 40, -20, 20);
    } else {
      p.lookX = Math.sin(t * 0.45) * 10;
      p.lookY = Math.sin(t * 0.33 + 1) * 4;
    }
    jarBee.apply();
  }

  // ---------- Pointer, touch and scroll ----------

  var ready = false;
  window.setTimeout(function () { ready = true; }, 1100);

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    F.px = e.clientX;
    F.py = e.clientY;
    F.hasPointer = true;
    if (ready && !F.out) undock();
  }, { passive: true });
  doc.documentElement.addEventListener('mouseleave', function () { F.hasPointer = false; });
  window.addEventListener('blur', function () { F.hasPointer = false; });

  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    if (e.target && e.target.closest && e.target.closest('.jar__bee, .flyer__hit, dialog')) return;
    F.px = e.clientX - F.base * 0.1;
    F.py = e.clientY - F.base * 0.35;
    F.ox = -0.3;
    F.oy = -0.6;
    F.tapUntil = clock + 2.4;
    if (ready && !F.out) undock();
  }, { passive: true });

  window.addEventListener('scroll', function () {
    // With no mouse, the bee leaves its jar when the jar goes out of view.
    if (ready && !F.out && !F.hasPointer && !pickPerch().home) undock();
  }, { passive: true });

  // ---------- Confetti for a full jar ----------

  var confetti = null;
  var CONFETTI_COLORS = ['#F76C6C', '#6BB9F0', '#FFC83D', '#8AD96B', '#C59BEE', '#FF9EC0'];
  function startConfetti() {
    if (reduce) return;
    var canvas = doc.createElement('canvas');
    canvas.className = 'confetti';
    doc.body.appendChild(canvas);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    var pieces = [];
    for (var i = 0; i < 110; i++) {
      pieces.push({
        x: Math.random(), delay: Math.random() * 2.4 - 0.9, speed: 105 + Math.random() * 85,
        sway: 8 + Math.random() * 22, swayRate: 1 + Math.random() * 1.6, spin: 1.2 + Math.random() * 3,
        size: (7 + Math.random() * 6) * (w > 800 ? 1.35 : 1), color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]
      });
    }
    if (confetti) confetti.canvas.remove();
    confetti = { canvas: canvas, ctx: ctx, pieces: pieces, start: clock + 0.3, w: w, h: h, fall: Math.max(1, h / 760) };
  }
  function drawConfetti() {
    var cf = confetti;
    var age0 = clock - cf.start;
    var life = 7.5;
    if (age0 > life) { cf.canvas.remove(); confetti = null; return; }
    var amount = age0 > life - 1.4 ? Math.max(0, (life - age0) / 1.4) : 1;
    var ctx = cf.ctx;
    ctx.clearRect(0, 0, cf.w, cf.h);
    for (var i = 0; i < cf.pieces.length; i++) {
      var p = cf.pieces[i];
      var age = age0 - p.delay;
      if (age <= 0) continue;
      var y = -20 + age * p.speed * cf.fall;
      if (y > cf.h + 20) continue;
      var x = p.x * cf.w + Math.sin(age * p.swayRate + i) * p.sway;
      var flip = 0.35 + 0.65 * Math.abs(Math.cos(age * p.spin * 0.8 + i));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(age * p.spin + i);
      ctx.globalAlpha = amount;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2 * flip, -p.size * 0.7, p.size * flip, p.size * 1.4);
      ctx.restore();
    }
  }

  // ---------- The honey waves above the plans ----------

  var waves = $('#honeyWaves');
  var wavesCtx = waves.getContext('2d');
  var wavesSize = { w: 0, h: 0 };
  function sizeWaves() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    wavesSize.w = waves.clientWidth;
    wavesSize.h = waves.clientHeight;
    waves.width = wavesSize.w * dpr;
    waves.height = wavesSize.h * dpr;
    wavesCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawWaves(t) {
    var w = wavesSize.w, h = wavesSize.h, ctx = wavesCtx, x;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    function line(shift, lift) {
      ctx.beginPath();
      for (x = 0; x <= w + 12; x += 12) {
        var y = 70 - lift + Math.sin(x * 0.0062 + t * 0.9 + shift) * 11 + Math.sin(x * 0.0128 - t * 0.62 + 1.3 + shift * 2) * 6;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    line(1.7, 16);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = '#FFDE59';
    ctx.fill();
    line(0, 0);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = '#FFC229';
    ctx.fill();
    line(0, 0);
    ctx.strokeStyle = 'rgba(255, 226, 122, .95)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // ---------- Sections come in when you reach them ----------

  var seen = { hero: true, mini: false, waves: false };
  if ('IntersectionObserver' in window) {
    doc.documentElement.classList.add('reveal-on');
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          reveal.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach(function (el) { reveal.observe(el); });

    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === hero) { seen.hero = entry.isIntersecting; heroInView = entry.isIntersecting; }
        if (entry.target === miniHost) seen.mini = entry.isIntersecting;
        if (entry.target === waves) seen.waves = entry.isIntersecting;
      });
    });
    watch.observe(hero);
    watch.observe(miniHost);
    watch.observe(waves);
  } else {
    seen.mini = true;
    seen.waves = true;
  }

  // ---------- The row of phone pictures: arrows, dots, or a drag move it ----------

  var strip = $('#strip');
  var stripWrap = $('#stripWrap');
  var shots = $$('.shot', strip);
  var stripPrev = $('#stripPrev'), stripNext = $('#stripNext'), stripDots = $('#stripDots');
  var dots = shots.map(function (shot, i) {
    var dot = doc.createElement('button');
    dot.type = 'button';
    dot.className = 'strip__dot';
    dot.setAttribute('aria-label', 'Picture ' + (i + 1) + ' of ' + shots.length);
    dot.addEventListener('click', function () { showShot(i); });
    stripDots.appendChild(dot);
    return dot;
  });
  // On a phone one picture is in the middle of the row. On a wider screen the row starts at the
  // left (the same widths as in the style rules).
  var phoneRow = window.matchMedia('(max-width: 600px)');
  var ROW_EDGE = 28;
  // The left edge of one picture in the row.
  function shotLeft(shot) {
    return shot.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
  }
  // The picture that the row shows now: on a phone the one nearest to the middle, on a wider
  // screen the first one at the left edge.
  function shotInView() {
    var i;
    if (!phoneRow.matches) {
      for (i = 0; i < shots.length; i++) {
        if (shotLeft(shots[i]) >= strip.scrollLeft + ROW_EDGE - 8) return i;
      }
      return shots.length - 1;
    }
    var mid = strip.scrollLeft + strip.clientWidth / 2, best = 0, bestD = Infinity;
    for (i = 0; i < shots.length; i++) {
      var d = Math.abs(shotLeft(shots[i]) + shots[i].offsetWidth / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }
  function showShot(i) {
    i = clamp(i, 0, shots.length - 1);
    var left = phoneRow.matches
      ? shotLeft(shots[i]) + shots[i].offsetWidth / 2 - strip.clientWidth / 2
      : shotLeft(shots[i]) - ROW_EDGE;
    if (strip.scrollTo) strip.scrollTo({ left: left, behavior: reduce ? 'auto' : 'smooth' });
    else strip.scrollLeft = left;
  }
  // The arrows show only if the row is wider than the screen. The dots show on a phone, where
  // each picture has its own place in the row.
  function paintStrip() {
    var max = strip.scrollWidth - strip.clientWidth;
    var scrolls = max > 4;
    stripWrap.classList.toggle('is-scroll', scrolls);
    stripPrev.hidden = !scrolls || strip.scrollLeft <= 4;
    stripNext.hidden = !scrolls || strip.scrollLeft >= max - 4;
    stripDots.hidden = !scrolls || !phoneRow.matches;
    var now = shotInView();
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('is-on', i === now);
      if (i === now) dots[i].setAttribute('aria-current', 'true'); else dots[i].removeAttribute('aria-current');
    }
  }
  var stripFrame = 0;
  strip.addEventListener('scroll', function () {
    if (stripFrame) return;
    stripFrame = window.requestAnimationFrame(function () { stripFrame = 0; paintStrip(); });
  }, { passive: true });
  stripPrev.addEventListener('click', function () { showShot(shotInView() - 1); });
  stripNext.addEventListener('click', function () { showShot(shotInView() + 1); });
  strip.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { showShot(shotInView() + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { showShot(shotInView() - 1); e.preventDefault(); }
  });
  paintStrip();

  var drag = null;
  strip.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: strip.scrollLeft, moved: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; strip.classList.add('is-drag'); }
    if (drag.moved) strip.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', function () {
    if (drag) { strip.classList.remove('is-drag'); drag = null; }
  });

  // ---------- Size changes ----------

  var resizeTimer = 0;
  function onResize() {
    F.base = baseSize();
    layoutScenes();
    mini.measure();
    sizeWaves();
    if (reduce) drawWaves(0);
    paintStrip();
  }
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(onResize, 120);
  });
  window.addEventListener('load', onResize);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(onResize);
  if ('ResizeObserver' in window) {
    var sizeWatch = new ResizeObserver(function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(onResize, 120);
    });
    sizeWatch.observe(hero);
    sizeWatch.observe(outro);
  }
  onResize();

  // ---------- The clock ----------

  if (reduce) {
    jar.setLevel(levelNow(), true);
    jar.draw(0, false);
    jarBee.apply();
    return;
  }

  var last = performance.now();
  var scrollShown = -1;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock = now / 1000;
    var t = clock;

    if (seen.hero) {
      jar.step(dt);
      jar.draw(t, true);
      if (!F.out) poseJarBee(t);
      var sy = window.scrollY;
      if (sy !== scrollShown) {
        scrollShown = sy;
        heroScene.sky.style.transform = 'translate3d(0,' + r1(sy * 0.22) + 'px,0)';
      }
    }
    if (seen.mini) stepMini(t, dt);
    if (F.out) fly(t, dt);
    if (seen.waves) drawWaves(t);
    if (confetti) drawConfetti();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
})();
