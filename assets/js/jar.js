/*
 * The honey jar: the clear glass jar of the app, with real honey.
 *
 * The glass is a picture. The honey is drawn behind it, so its level, its waves and its bubbles are
 * live. The shape, the colors and the places are the same as in the iPhone app
 * (ios/Shared/Scene/GlassJarView.swift and JarPictureView.swift). One jar width is 1000 units here.
 */
(function () {
  'use strict';

  var W = 1000;
  // What the element shows, and the frame of the glass picture: 60 units more at each side of the jar.
  var VIEW = { x: -70, y: 0, w: 1140, h: 1190 };
  var GLASS = { x: -60, y: -60, w: 1120, h: 1220 };
  var NECK_Y = 0.10, BOTTOM_Y = 1.08, WIDEST_Y = 0.30, NECK_HALF = 0.375;
  // The bee on its ring is all inside the glass. It sits a little to the left of the middle.
  var BEE_WIDTH = 0.67 * 0.72, NUDGE = 0.06, DIP = -0.01;
  // The jar is seen a little from above, so the surface of the honey is an oval.
  var TILT = 0.10;
  var INK = '38,44,62';

  var BUBBLES = [
    [-0.62, 0.034, 19, 0.05], [0.55, 0.040, 23, 0.40], [-0.18, 0.026, 17, 0.72],
    [0.22, 0.020, 21, 0.22], [0.74, 0.022, 26, 0.88], [-0.42, 0.018, 15, 0.55]
  ];

  function smoothstep(a, b, x) {
    var u = Math.min(Math.max((x - a) / (b - a), 0), 1);
    return u * u * (3 - 2 * u);
  }
  function r1(n) { return Math.round(n * 10) / 10; }

  /** Half of the inner width at a height. `v` is the height as a part of the jar width. */
  function halfWidth(v) {
    if (v <= WIDEST_Y) {
      var s0 = Math.max(0, (v - NECK_Y) / (WIDEST_Y - NECK_Y));
      return NECK_HALF + (0.48 - NECK_HALF) * Math.pow(Math.sin(s0 * Math.PI / 2), 0.85);
    }
    var s = Math.min(1, (v - WIDEST_Y) / (BOTTOM_Y - WIDEST_Y));
    return 0.48 * Math.pow(1 - Math.pow(s, 3.4), 1 / 3.4);
  }

  /** The height of the honey surface for a level from 0 to 1. */
  function surfaceY(level) {
    return (0.93 - 0.50 * Math.min(Math.max(level, 0), 1.02)) * W;
  }

  /**
   * Makes one jar.
   * opts.goal: how many marks the glass has. opts.bee: a bee from BeeKind.createBee (ring mode), or nothing.
   * opts.shadow: false leaves out the shadow on the ground. opts.shade: the color of that shadow.
   */
  function createJar(opts) {
    opts = opts || {};
    var goal = opts.goal == null ? 5 : opts.goal;
    var IMG = window.BeeKind.plush;

    var root = document.createElement('div');
    root.className = 'jar';
    root.setAttribute('aria-hidden', 'true');

    function place(el, b) {
      el.style.left = (b.x - VIEW.x) / VIEW.w * 100 + '%';
      el.style.top = (b.y - VIEW.y) / VIEW.h * 100 + '%';
      el.style.width = b.w / VIEW.w * 100 + '%';
      el.style.height = b.h / VIEW.h * 100 + '%';
      root.appendChild(el);
      return el;
    }
    function picture(name) {
      var i = document.createElement('img');
      i.className = 'jar__layer';
      i.alt = '';
      i.draggable = false;
      i.decoding = 'sync';
      i.src = IMG + name + '.webp';
      return place(i, GLASS);
    }
    // A canvas in the frame of the glass. With `inside` it shows only in the room inside the glass.
    function canvas(inside) {
      var c = document.createElement('canvas');
      c.className = 'jar__layer';
      if (inside) {
        var mask = 'url("' + IMG + 'jar_inside.webp")';
        c.style.webkitMaskImage = mask;
        c.style.maskImage = mask;
        c.style.webkitMaskSize = c.style.maskSize = '100% 100%';
      }
      return place(c, GLASS);
    }

    // ----- From the back to the front: the shadow, the far rim, the top face of the honey, the bee,
    // the honey, the near glass and the marks. -----
    if (opts.shadow !== false) {
      var shade = opts.shade || '33,64,18';
      var shadow = document.createElement('div');
      shadow.className = 'jar__layer';
      shadow.style.background = 'radial-gradient(closest-side, rgba(' + shade + ',.6), rgba(' + shade + ',.48) 60%, rgba(' + shade + ',0))';
      place(shadow, { x: 440 - 627, y: 1025 - 94, w: 1254, h: 188 });
    }
    picture('jar_glass_back');
    var face = canvas(true);
    var slot = null;
    if (opts.bee) {
      slot = document.createElement('div');
      slot.className = 'jar__bee';
      slot.appendChild(opts.bee.el);
      root.appendChild(slot);
    }
    var body = canvas(true);
    picture('jar_glass');
    var marks = canvas(false);
    var faceCtx = face.getContext('2d'), bodyCtx = body.getContext('2d'), marksCtx = marks.getContext('2d');

    // ---------- State ----------

    var level = opts.level || 0;
    var target = level;
    var slosh = 0;
    var lift = 0;
    var scale = 0;
    var dots = 0;
    var beePlace = { x: 0, y: 0, roll: 0 };

    function wave(xn, t, gain, bandShift) {
      return (Math.sin(xn * 5.2 + t * 0.9 + bandShift) * 0.011 +
        Math.sin(xn * 9.1 - t * 0.62 + 1.3 + bandShift * 2) * 0.006) * W * gain;
    }

    /** Draws the honey: its oval top face, its body, the light in it and its bubbles. */
    function drawHoney(t, moving, gain, surface) {
      var steps = 40, k, x;
      var half = Math.max(0.05, halfWidth(surface / W) - 0.012) * W;
      function oval(px) {
        var u = (px - W / 2) / half;
        return TILT * half * Math.sqrt(Math.max(0, 1 - u * u));
      }
      var far = [], middle = [], near = [];
      for (k = 0; k <= steps; k++) {
        x = W * k / steps;
        far.push([x, surface + wave(x / W, t, gain, 1.7) - oval(x)]);
        middle.push([x, surface + wave(x / W, t, gain, 0)]);
        near.push([x, middle[k][1] + oval(x)]);
      }
      function path(ctx, there, back) {
        var i;
        ctx.beginPath();
        for (i = 0; i < there.length; i++) ctx[i ? 'lineTo' : 'moveTo'](there[i][0], there[i][1]);
        if (back) for (i = back.length - 1; i >= 0; i--) ctx.lineTo(back[i][0], back[i][1]);
      }
      var g, ctx = faceCtx;
      ctx.clearRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);
      path(ctx, far, near);
      g = ctx.createLinearGradient(0, surface - TILT * 0.48 * W, 0, surface + TILT * 0.48 * W);
      g.addColorStop(0, '#A9703C');
      g.addColorStop(1, '#D49A52');
      ctx.fillStyle = g;
      ctx.fill();

      ctx = bodyCtx;
      ctx.clearRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);
      var bottom = BOTTOM_Y * W;
      // A thin film of honey over the low part of what floats in it.
      path(ctx, middle, near);
      ctx.fillStyle = 'rgba(212,154,82,.45)';
      ctx.fill();
      path(ctx, near, [[0, 1100], [W, 1100]]);
      g = ctx.createLinearGradient(0, surface, 0, bottom);
      g.addColorStop(0, 'rgba(160,76,3,.96)');
      g.addColorStop(0.35, 'rgba(178,90,2,.96)');
      g.addColorStop(0.72, 'rgba(189,108,8,.97)');
      g.addColorStop(1, 'rgba(201,140,30,.97)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // The light comes from the right: the left is darker, and low at the right the honey glows.
      g = ctx.createLinearGradient(0.03 * W, 0, 0.52 * W, 0);
      g.addColorStop(0, 'rgba(90,38,0,.34)');
      g.addColorStop(1, 'rgba(90,38,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, 1100);
      ctx.save();
      ctx.translate(0.76 * W, bottom - 0.20 * W);
      ctx.scale(1, 0.8);
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.36 * W);
      g.addColorStop(0.05, 'rgba(255,190,69,.5)');
      g.addColorStop(1, 'rgba(255,190,69,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-0.36 * W, -0.36 * W, 0.72 * W, 0.72 * W);
      ctx.restore();

      // Bubbles rise slowly and fade near the top.
      var depth = bottom - surface;
      for (k = 0; k < BUBBLES.length && depth > 0.14 * W; k++) {
        var bb = BUBBLES[k];
        var rise = moving ? ((t / bb[2] + bb[3]) % 1) : bb[3];
        var by = bottom - 0.07 * W - rise * (depth - 0.13 * W);
        var bx = W / 2 + bb[0] * halfWidth(by / W) * W * 0.78 + Math.sin(t * 0.6 + bb[3] * 20) * 0.012 * W;
        var fade = moving ? smoothstep(0, 0.12, rise) * (1 - smoothstep(0.82, 1, rise)) : 1;
        var r = bb[1] * W * (0.8 + 0.2 * rise);
        ctx.fillStyle = 'rgba(247,199,106,' + 0.6 * fade + ')';
        ctx.beginPath(); ctx.arc(bx, by, r, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,' + 0.55 * fade + ')';
        ctx.beginPath(); ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.28, 0, 2 * Math.PI); ctx.fill();
      }
      ctx.restore();

      // The light line where the honey meets the glass at the front.
      path(ctx, near);
      ctx.strokeStyle = 'rgba(246,223,192,.85)';
      ctx.lineWidth = 0.010 * W;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke();
    }

    /** One mark in the glass for each kind act of the goal: a light line with a dark line below it. */
    function drawMarks() {
      var ctx = marksCtx;
      ctx.clearRect(GLASS.x, GLASS.y, GLASS.w, GLASS.h);
      ctx.lineCap = 'round';
      for (var i = 1; i <= goal; i++) {
        var y = surfaceY(i / goal), full = i === goal;
        var wall = (0.5 + halfWidth(y / W)) * W - 0.075 * W, end = wall - W * (full ? 0.15 : 0.09);
        ctx.strokeStyle = 'rgba(' + INK + ',.26)';
        ctx.lineWidth = 0.009 * W;
        ctx.beginPath(); ctx.moveTo(wall, y + 0.011 * W); ctx.lineTo(end, y + 0.011 * W); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (full ? 0.9 : 0.75) + ')';
        ctx.lineWidth = W * (full ? 0.016 : 0.013);
        ctx.beginPath(); ctx.moveTo(wall, y); ctx.lineTo(end, y); ctx.stroke();
      }
    }

    /** Draws one picture of the jar. `t` is the clock in seconds. `moving` false gives a still picture. */
    function draw(t, moving) {
      var gain = moving ? 1 + 1.6 * slosh : 0;
      var surface = surfaceY(level);
      if (dots) drawHoney(t, moving, gain, surface);

      // The bee floats on the honey.
      var move = moving ? 1 : 0;
      var beeX = (0.5 - NUDGE) * W + Math.sin(t * 0.31) * 0.014 * W * move;
      var bob = Math.sin(t * 1.15) * 0.012 * W * move;
      var beeY = surface + wave(beeX / W, t, gain, 0) * 0.7 + bob - lift * W + DIP * W;
      beePlace.x = beeX;
      beePlace.y = beeY;
      beePlace.roll = Math.sin(t * 0.86 + 1) * 2.2 * move;
      if (slot && scale) {
        var sc = BEE_WIDTH * W / 1200;
        var left = (beeX - window.BeeKind.waterline.x * sc - VIEW.x) * scale;
        var top = (beeY - window.BeeKind.waterline.y * sc - VIEW.y) * scale;
        slot.style.transform = 'translate3d(' + r1(left) + 'px,' + r1(top) + 'px,0) rotate(' + r1(beePlace.roll) + 'deg)';
      }
    }

    /** Moves the honey toward its level. `dt` is the time since the last call, in seconds. */
    function step(dt) {
      level += (target - level) * (1 - Math.exp(-dt / 0.42));
      slosh *= Math.exp(-dt / 0.9);
      lift *= Math.exp(-dt / 0.25);
    }

    function measure() {
      scale = root.clientWidth / VIEW.w;
      var now = Math.round(scale * Math.min(window.devicePixelRatio || 1, 2) * 1000) / 1000;
      if (!now || now === dots) return;
      dots = now;
      [face, body, marks].forEach(function (c) {
        c.width = Math.round(GLASS.w * dots);
        c.height = Math.round(GLASS.h * dots);
        c.getContext('2d').setTransform(dots, 0, 0, dots, -GLASS.x * dots, -GLASS.y * dots);
      });
      drawMarks();
      draw(0, false);
    }

    return {
      el: root,
      draw: draw,
      step: step,
      measure: measure,
      /** Sets the honey level, from 0 to 1. `now` true gives no motion. */
      setLevel: function (value, now) {
        var wasLower = value > target;
        target = value;
        if (now) { level = value; return; }
        if (wasLower) { slosh = 1; lift = 0.02; }
      },
      getLevel: function () { return level; },
      /** The square of the bee on the screen: its left, top and size in CSS pixels, and its roll. */
      beeBox: function () {
        var rect = root.getBoundingClientRect();
        var sc = BEE_WIDTH * W / 1200;
        var s = rect.width / VIEW.w;
        return {
          left: rect.left + (beePlace.x - window.BeeKind.waterline.x * sc - VIEW.x) * s,
          top: rect.top + (beePlace.y - window.BeeKind.waterline.y * sc - VIEW.y) * s,
          size: BEE_WIDTH * W * s,
          roll: beePlace.roll
        };
      }
    };
  }

  window.BeeKind = window.BeeKind || {};
  window.BeeKind.createJar = createJar;
})();
