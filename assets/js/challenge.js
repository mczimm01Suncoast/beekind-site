/*
 * The challenge on the home page: the film that shows how 1 kind act grows, with its words and its
 * steps, and the buttons that send a challenge to a friend.
 *
 * A friend gets the same words and the same link as from the app (ios/BeeKind/Scene/ShareCard.swift).
 * No network calls but the film. No tracking. The page never sees who gets the challenge.
 */
(function () {
  'use strict';

  var doc = document;
  var WORDS = 'I challenge you to do 1 kind act today. Then pass it on to 3 friends.';
  var LINK = 'https://beekind.io/get?src=challenge';

  // ---------- Send a challenge ----------

  var says = doc.getElementById('challengeSays');

  /** Puts the words and the link on the clipboard, also in a browser that has only the old way. */
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (done, fail) {
      var box = doc.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;opacity:0';
      doc.body.appendChild(box);
      box.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { /* not allowed */ }
      box.remove();
      if (ok) done(); else fail();
    });
  }

  function send(button) {
    // A phone or a tablet has a good share screen. On a computer the words go on the clipboard.
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share({ text: WORDS, url: LINK }).catch(function () { /* the visitor closed it */ });
      return;
    }
    copy(WORDS + ' ' + LINK).then(function () {
      button.classList.add('is-copied');
      says.textContent = 'Challenge copied';
      window.clearTimeout(button.timer);
      button.timer = window.setTimeout(function () {
        button.classList.remove('is-copied');
        says.textContent = '';
      }, 2600);
    }, function () {
      window.prompt('Copy your challenge:', WORDS + ' ' + LINK);
    });
  }

  Array.prototype.forEach.call(doc.querySelectorAll('[data-challenge]'), function (button) {
    button.addEventListener('click', function () { send(button); });
  });

  // ---------- The film ----------

  var film = doc.getElementById('film');
  if (!film) return;
  var video = film.querySelector('video');
  var line = film.querySelector('.film__words');
  var steps = doc.querySelectorAll('.chal__steps li');
  var playButton = doc.getElementById('filmPlay'), soundButton = doc.getElementById('filmSound');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still\b/.test(window.location.search);

  // What the film shows from each second on. The last one is the end of the film: all steps are done.
  var PARTS = [
    [0, ['1 kind act']], [2.8, ['Challenge', '3 friends']], [5.9, ['They each', 'challenge 3 more']],
    [10.3, ['Then kindness', 'is everywhere']], [15.3, ['Start it.', 'Challenge 3 friends.']]
  ];
  var part = -1;

  function paint() {
    var now = 0, t = video.currentTime;
    for (var i = 0; i < PARTS.length; i++) if (t >= PARTS[i][0] - 0.05) now = i;
    if (now === part) return;
    var first = part < 0;
    part = now;
    line.textContent = '';
    PARTS[now][1].forEach(function (words) {
      var span = doc.createElement('span');
      span.textContent = words;
      line.appendChild(span);
    });
    if (!first && !still) {
      line.classList.remove('is-new');
      void line.offsetWidth;
      line.classList.add('is-new');
    }
    Array.prototype.forEach.call(steps, function (step, k) {
      step.classList.toggle('is-now', k === now);
      step.classList.toggle('is-done', k < now);
    });
  }

  // The film loads when the visitor is near it. It plays while it is in view.
  var loaded = false, inView = false, stopped = still;
  function load() {
    if (loaded) return;
    loaded = true;
    video.src = video.getAttribute('data-src');
  }
  function play() {
    load();
    var p = video.play();
    if (p && p.catch) {
      p.catch(function () {
        // The browser allows no film with sound here: play it with no sound.
        if (!video.muted) { video.muted = true; paintButtons(); video.play().catch(function () { /* no film */ }); }
      });
    }
  }
  function paintButtons() {
    film.classList.toggle('is-playing', !video.paused);
    playButton.setAttribute('aria-label', video.paused ? 'Play the film' : 'Pause the film');
    soundButton.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
  }
  function follow() {
    if (inView && !stopped && !doc.hidden) play(); else video.pause();
  }

  playButton.addEventListener('click', function () {
    stopped = !video.paused;
    if (stopped) video.pause(); else play();
  });
  soundButton.addEventListener('click', function () {
    video.muted = !video.muted;
    if (!video.muted) {
      // With sound the film starts again, so the music starts at its start.
      video.currentTime = 0;
      stopped = false;
      play();
    }
    paintButtons();
  });
  ['play', 'pause', 'volumechange'].forEach(function (name) { video.addEventListener(name, paintButtons); });
  ['timeupdate', 'seeked'].forEach(function (name) { video.addEventListener(name, paint); });
  doc.addEventListener('visibilitychange', follow);

  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (entries) {
      if (entries[entries.length - 1].isIntersecting) { near.disconnect(); if (!still) load(); }
    }, { rootMargin: '500px 0px' });
    near.observe(film);
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      follow();
    }, { threshold: 0.35 }).observe(film);
  }
  paint();
  paintButtons();
})();
