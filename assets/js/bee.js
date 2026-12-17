/*
 * The Bee Kind bee: the soft plush Bea of the app, made of the pictures of her parts.
 *
 * The places of the parts and the way they move are the same as in the iPhone app
 * (ios/Shared/Bee/PlushBeeView.swift). The numbers are in the dots of the picture on which the app
 * laid out the parts: the square of the bee is 465 dots wide. tools/site_pictures.py makes the
 * pictures (assets/img/plush).
 */
(function () {
  'use strict';

  var BASE = ((document.currentScript && document.currentScript.src) || '').replace(/assets\/js\/bee\.js.*$/, '');
  var IMG = BASE + 'assets/img/plush/';
  var SIDE = 465, ORIGIN = { x: 367, y: 803 };
  // The design square of the jar and of the poses is 1200 units wide.
  var SPACE = 1200;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smoothstep(a, b, x) {
    var u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  }
  function r2(n) { return Math.round(n * 100) / 100; }

  // Each part: its width and height, the middle of it at rest, the point where it is joined to the
  // bee (it swings around it), its turn at rest, and if the picture is turned over.
  var PARTS = {
    wingB: { img: 'wing_b', w: 118, h: 95.4, x: 493, y: 938, px: 548, py: 990, rest: 28, flip: true },
    wingA: { img: 'wing_a', w: 158, h: 124.3, x: 457, y: 992, px: 530, py: 1048 },
    stinger: { img: 'stinger', w: 30, h: 40.5, x: 428, y: 1111, px: 446, py: 1120, rest: -66 },
    body: { img: 'body', w: 262, h: 234.5, x: 547, y: 1136, px: 547, py: 1136, rest: 42 },
    footA: { img: 'ball_3', w: 48, h: 46.2, x: 508, y: 1222, px: 520, py: 1200 },
    footB: { img: 'ball_4', w: 48, h: 46.2, x: 580, y: 1238, px: 584, py: 1214 },
    ringFootA: { img: 'ball_3', w: 48, h: 46.2, x: 579, y: 1235, px: 584, py: 1215 },
    ringFootB: { img: 'ball_4', w: 48, h: 46.2, x: 675, y: 1236, px: 671, py: 1215 },
    armA: { img: 'ball_1', w: 60, h: 51.7, x: 603, y: 1158, px: 596, py: 1136 },
    armB: { img: 'ball_2', w: 54, h: 48.3, x: 679, y: 1161, px: 673, py: 1140, flip: true },
    antennaA: { img: 'antenna_a', w: 66, h: 121.3, x: 598, y: 854, px: 626, py: 914, rest: -11, flip: true },
    antennaB: { img: 'antenna_b', w: 60, h: 92.8, x: 725, y: 864, px: 700, py: 910, rest: 10 },
    head: { w: 296, h: 247.1, x: 662, y: 1018, px: 598, py: 1094 }
  };
  // A hat turns around the middle of its low edge. A flower or a bow turns around its middle.
  var HATS = {
    flower: { w: 62, h: 57.3, x: 592, y: 925 },
    bow: { w: 96, h: 55.7, x: 733, y: 922, rest: 14 },
    partyHat: { w: 92, h: 115.3, x: 663, y: 860, rest: -9, base: true },
    topHat: { w: 122, h: 92.3, x: 663, y: 874, rest: 8, base: true },
    crown: { w: 112, h: 84.3, x: 663, y: 876, rest: -5, base: true }
  };
  // The neck: the head turns around it, and the whole bee leans around it. A stretch starts at the feet.
  var NECK = { x: 598, y: 1094 }, FEET = { x: 545, y: 1240 };
  // The ring: the size of its two pictures and the middle of the ring, in units of the design square.
  var RING = { w: 1150, h: 580, x: 670, y: 1095 };

  /**
   * Makes one bee.
   * opts.mode: 'flying' (in the air), 'ring' (on its ring in the honey) or 'head' (only the head).
   * opts.item: what it wears ('none', 'flower', 'bow', 'partyHat', 'topHat' or 'crown').
   */
  function createBee(opts) {
    opts = opts || {};
    var mode = opts.mode || 'flying';
    // The part of the layout that the element shows.
    var box = mode === 'head'
      ? { x: ORIGIN.x + 350 / SPACE * SIDE, y: ORIGIN.y - 30 / SPACE * SIDE, w: 840 / SPACE * SIDE, h: 1040 / SPACE * SIDE }
      : { x: ORIGIN.x, y: ORIGIN.y, w: SIDE, h: SIDE };

    var root = document.createElement('div');
    root.className = 'bee bee--' + mode;
    root.setAttribute('aria-hidden', 'true');

    function layer(cls, parent) {
      var d = document.createElement('div');
      d.className = 'bee__layer' + (cls ? ' ' + cls : '');
      (parent || root).appendChild(d);
      return d;
    }
    function picture(name, parent) {
      var i = document.createElement('img');
      i.className = 'bee__part';
      i.alt = '';
      i.draggable = false;
      i.decoding = 'sync';
      i.src = IMG + name + '.webp';
      parent.appendChild(i);
      return i;
    }
    function put(el, p) {
      el.style.left = r2((p.x - p.w / 2 - box.x) / box.w * 100) + '%';
      el.style.top = r2((p.y - p.h / 2 - box.y) / box.h * 100) + '%';
      el.style.width = r2(p.w / box.w * 100) + '%';
      el.style.height = r2(p.h / box.h * 100) + '%';
    }
    function add(key, parent, img) {
      var p = PARTS[key];
      var el = picture(img || p.img, parent);
      put(el, p);
      return el;
    }
    // The transform of one part: its turn at rest, then `turn` around its joint, then a shift in dots.
    function pose1(key, turn, stretch, dx, dy) {
      var p = PARTS[key];
      var jx = (p.px - p.x) / p.w * 100, jy = (p.py - p.y) / p.h * 100;
      var s = stretch || 0;
      return (dx || dy ? 'translate(' + r2((dx || 0) / p.w * 100) + '%,' + r2((dy || 0) / p.h * 100) + '%) ' : '') +
        'translate(' + r2(jx) + '%,' + r2(jy) + '%) rotate(' + r2(turn) + 'deg) translate(' + r2(-jx) + '%,' + r2(-jy) + '%)' +
        (p.rest ? ' rotate(' + p.rest + 'deg)' : '') +
        ' scale(' + r2((p.flip ? -1 : 1) * (1 - s * 0.7) * 100) / 100 + ',' + Math.round((1 + s) * 1000) / 1000 + ')';
    }
    // A turn or a stretch of a whole layer around one point of the layout.
    function about(point, what) {
      var x = r2((point.x - box.x) / box.w * 100), y = r2((point.y - box.y) / box.h * 100);
      return 'translate(' + x + '%,' + y + '%) ' + what + ' translate(' + (-x) + '%,' + (-y) + '%)';
    }

    // ----- The layers, from the back to the front -----

    var el = {};
    var toy = [];
    var flapB = null, flapA = null;
    function ring(name) {
      var d = picture(name, root);
      var k = SIDE / SPACE;
      put(d, { x: ORIGIN.x + RING.x * k, y: ORIGIN.y + RING.y * k, w: RING.w * k, h: RING.h * k });
    }
    if (mode !== 'head') {
      if (mode === 'ring') ring('ring_back');
      var back = layer('bee__toy');
      toy.push(back);
      // Each wing has a layer of its own, so the browser can move it while the script poses the bee.
      flapB = layer('', back);
      el.wingB = add('wingB', flapB);
      flapA = layer('', back);
      el.wingA = add('wingA', flapA);
      [[flapB, PARTS.wingB], [flapA, PARTS.wingA]].forEach(function (w) {
        w[0].style.transformOrigin = r2((w[1].px - box.x) / box.w * 100) + '% ' + r2((w[1].py - box.y) / box.h * 100) + '%';
      });
      el.wingB.style.transform = pose1('wingB', 0);
      el.wingA.style.transform = pose1('wingA', 0);
      el.stinger = add('stinger', back);
      el.body = add('body', back);
      if (mode === 'ring') ring('ring_front');
    }
    var front = layer('bee__toy');
    toy.push(front);
    var footA = mode === 'ring' ? 'ringFootA' : 'footA', footB = mode === 'ring' ? 'ringFootB' : 'footB';
    if (mode !== 'head') {
      el.footA = add(footA, front);
      el.footB = add(footB, front);
      el.armA = add('armA', front);
      el.armB = add('armB', front);
    }
    var head = layer('', front);
    el.antennaA = add('antennaA', head);
    el.antennaB = add('antennaB', head);
    var faceOpen = add('head', head, 'head_open');
    var faceBlink = add('head', head, 'head_blink');
    var faceLaugh = add('head', head, 'head_laugh');
    faceBlink.style.opacity = 0;
    faceLaugh.style.opacity = 0;
    var hat = null;

    // ----- Pose -----

    var cache = {};
    function set(node, key, prop, value) {
      if (cache[key] === value) return;
      cache[key] = value;
      node.style[prop] = value;
    }

    var pose = {
      eyeOpen: 1, happy: 0, antL: 0, antR: 0, head: 0, armRaise: 0,
      foot: 0, lookX: 0, lookY: 0, breathe: 0, hop: 0
    };

    function apply() {
      var p = pose;
      // She is one toy: the whole bee leans with the head, and the head turns a little on the body.
      var lean = p.head * 0.75, nod = p.head * 0.65;
      var laugh = smoothstep(0.25, 0.75, p.happy);
      var closed = (1 - smoothstep(0.2, 0.7, p.eyeOpen)) * (1 - laugh);
      var foot = p.foot * 1.6, arm = p.foot * 0.8;
      // Her eyes are part of her face, so her head goes a little toward what she looks at.
      var lx = clamp(p.lookX, -28, 28), ly = clamp(p.lookY, -20, 20);
      var hx = -0.70 * p.happy * 3 + lx * 0.16;
      var hy = -p.breathe * 1.8 + 0.72 * p.happy * 3 + ly * 0.14;

      set(el.antennaA, 'antA', 'transform', pose1('antennaA', p.antL * 1.2));
      set(el.antennaB, 'antB', 'transform', pose1('antennaB', p.antR * 1.2));
      set(head, 'head', 'transform', 'translate(' + r2(hx / box.w * 100) + '%,' + r2(hy / box.h * 100) + '%) ' +
        about(NECK, 'rotate(' + r2(nod + lx * 0.05) + 'deg)'));
      set(faceOpen, 'open', 'opacity', laugh < 1 ? 1 : 0);
      set(faceBlink, 'blink', 'opacity', r2(closed));
      set(faceLaugh, 'laugh', 'opacity', r2(laugh));
      if (mode === 'head') return;

      set(el.body, 'body', 'transform', pose1('body', 0, p.breathe * 0.016 + p.happy * 0.012));
      set(el.stinger, 'stinger', 'transform', pose1('stinger', foot * 0.35));
      set(el.footA, 'footA', 'transform', pose1(footA, foot));
      set(el.footB, 'footB', 'transform', pose1(footB, -foot));
      var raise = clamp(p.armRaise, 0, 1);
      set(el.armA, 'armA', 'transform', pose1('armA', arm, 0, -raise * 16, -raise * 34));
      set(el.armB, 'armB', 'transform', pose1('armB', -arm, 0, raise * 16, -raise * 34));

      // A hop makes the whole bee a little taller and thinner. The ring stays on the honey.
      var stretch = Math.min(p.hop / 30, 1.5) * 0.03;
      var move = 'translate(0,' + r2(-p.hop / SPACE * 100) + '%) ' + about(NECK, 'rotate(' + r2(lean) + 'deg)') + ' ' +
        about(FEET, 'scale(' + Math.round((1 - stretch * 0.5) * 1000) / 1000 + ',' + Math.round((1 + stretch) * 1000) / 1000 + ')');
      if (cache.toy !== move) {
        cache.toy = move;
        for (var i = 0; i < toy.length; i++) toy[i].style.transform = move;
      }
    }

    // ---------- Wings ----------

    var flaps = [];
    var flapKind = '';
    /** kind: 'fast' (the bee flies), 'slow' (the bee rests) or 'off'. */
    function setFlap(kind) {
      if (kind === flapKind || !flapB || !flapB.animate) return;
      flapKind = kind;
      var i;
      for (i = 0; i < flaps.length; i++) flaps[i].cancel();
      flaps = [];
      if (kind === 'off') return;
      var fast = kind === 'fast';
      var a = fast ? [-9, 15] : [-3.5, 3.5];
      var options = { duration: fast ? 92 : 1500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' };
      flaps.push(flapB.animate(
        [{ transform: 'rotate(' + a[0] + 'deg)' }, { transform: 'rotate(' + a[1] + 'deg)' }], options));
      flaps.push(flapA.animate(
        [{ transform: 'rotate(' + (a[0] * 1.2) + 'deg)' }, { transform: 'rotate(' + (a[1] * 1.2) + 'deg)' }], options));
    }
    function setFlapRate(rate) {
      for (var i = 0; i < flaps.length; i++) flaps[i].playbackRate = rate;
    }

    var bodyShown = true;
    /** In ring mode: false hides the bee and keeps the ring. */
    function setBodyVisible(on) {
      if (on === bodyShown) return;
      bodyShown = on;
      for (var i = 0; i < toy.length; i++) toy[i].style.visibility = on ? '' : 'hidden';
    }

    var item = 'none';
    function setItem(name) {
      item = HATS[name] ? name : 'none';
      if (hat) hat.remove();
      hat = null;
      if (item === 'none') return;
      var h = HATS[item];
      hat = picture('item_' + item, head);
      hat.className = 'bee__part bee__hat';
      put(hat, h);
      if (h.base) hat.style.transformOrigin = '50% 100%';
      hat.style.transform = 'rotate(' + (h.rest || 0) + 'deg)';
    }

    if (opts.item) setItem(opts.item);
    apply();

    return {
      el: root,
      mode: mode,
      pose: pose,
      /** Draws the bee again with the values in `pose`. */
      apply: apply,
      setItem: setItem,
      getItem: function () { return item; },
      setFlap: setFlap,
      setFlapRate: setFlapRate,
      setBodyVisible: setBodyVisible
    };
  }

  window.BeeKind = window.BeeKind || {};
  window.BeeKind.createBee = createBee;
  window.BeeKind.plush = IMG;
  /** The place on the ring bee that sits on the honey surface, in units of the design square. */
  window.BeeKind.waterline = { x: 670, y: 1267 };
})();
