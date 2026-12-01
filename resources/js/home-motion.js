/* Home page motion: first-visit intro, scroll-lit statement, laptop
   showcase scene, and story-style reels (one loop at a time). */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  // --- intro: full STOLL mark + growing gold line, then the curtain lifts ---
  // The head snippet adds .intro only on the first visit per session.
  if (root.classList.contains('intro')) {
    var screen = document.querySelector('.intro-screen');
    var HOLD = 1500; // ms the mark stays before the curtain lifts
    var done = false;

    var finish = function () {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('stoll-intro', '1'); } catch (e) {}
      // .intro-out fades the screen while removing .intro releases the
      // paused hero animations underneath, so both happen together.
      root.classList.add('intro-out');
      root.classList.remove('intro');
      if (screen) {
        screen.addEventListener('transitionend', function () { screen.remove(); }, { once: true });
        setTimeout(function () { if (screen.parentNode) screen.remove(); }, 1200);
      }
    };

    setTimeout(finish, HOLD);
    if (screen) screen.addEventListener('click', finish);
    document.addEventListener('keydown', finish, { once: true });
  }

  var updaters = [];

  // --- statements: words light up one after another while scrolling ---
  // (any number per page; the Über page has two)
  document.querySelectorAll('.statement-text').forEach(function (text) {
    var words = text.querySelectorAll('.sw');
    if (reduce) {
      words.forEach(function (w) { w.classList.add('on'); });
      return;
    }
    updaters.push(function () {
      var r = text.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 when the text's top reaches 85% of the viewport, 1 at 35%
      var lit = Math.round(clamp((vh * 0.85 - r.top) / (vh * 0.5)) * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
    });
  });

  // --- showcase: photo fills the screen -> laptop -> plan -> laptop steps back ---
  var show = document.querySelector('.showcase');
  if (show) {
    var display = show.querySelector('.laptop-display');
    // camera flight: scroll position -> frame. iOS only paints seeks after one
    // play(), so the clip is primed (play + pause) the first time it is needed.
    // The clip (1.4 MB) is pulled into memory as a blob first: seeking needs
    // HTTP range requests, which some servers (python http.server) lack.
    var fly = show.querySelector('.dsw-fly');
    var primed = false, lastT = -1;
    var prime = function () {
      var play = function () {
        var pr = fly.play();
        if (pr && pr.then) pr.then(function () { fly.pause(); }).catch(function () {});
        else fly.pause();
      };
      var src = fly.querySelector('source');
      if (window.fetch && window.URL && src) {
        fetch(src.src).then(function (r) { return r.blob(); }).then(function (b) {
          fly.src = URL.createObjectURL(b);
          fly.addEventListener('loadeddata', play, { once: true });
          lastT = -1;
        }).catch(play);
      } else {
        play();
      }
    };
    var scrub = function (f) {
      if (!fly) return;
      if (!primed) { primed = true; prime(); }
      if (!fly.duration) return;
      var tt = f * (fly.duration - 0.04);
      if (Math.abs(tt - lastT) > 1 / 60) { fly.currentTime = tt; lastT = tt; }
    };
    var set = function (zoom, app, pfade, to2d, split, move) {
      show.style.setProperty('--zoom', zoom.toFixed(4));
      show.style.setProperty('--app', app.toFixed(4));
      show.style.setProperty('--pfade', pfade.toFixed(4));
      show.style.setProperty('--to2d', to2d.toFixed(4));
      show.style.setProperty('--split', split.toFixed(4));
      show.style.setProperty('--move', move.toFixed(4));
    };
    if (reduce) {
      show.classList.add('is-static');
      set(1, 1, 1, 1, 1, 1);
    } else {
      updaters.push(function () {
        var r = show.getBoundingClientRect();
        var span = show.offsetHeight - window.innerHeight;
        var p = span > 0 ? clamp(-r.top / span) : 1;
        // scale at which the (unscaled) display covers the whole viewport
        var z0 = Math.max(window.innerWidth / display.offsetWidth,
                          window.innerHeight / display.offsetHeight) * 1.04;
        var a = ease(clamp(p / 0.16));          // picture zooms out onto the laptop
        var w = ease(clamp((p - 0.18) / 0.1));  // window appears, picture glides into its 3D view
        var pf = clamp((p - 0.3) / 0.06);       // picture -> rendering of the same view
        var f = clamp((p - 0.38) / 0.18);       // camera moves towards the counter
        var t = clamp((p - 0.6) / 0.08);        // 3D -> 2D front view
        var s = ease(clamp((p - 0.71) / 0.08)); // perspective + front view side by side
        var c = ease(clamp((p - 0.82) / 0.16)); // laptop steps back, copy enters
        set(z0 + (1 - z0) * a, w, pf, t, s, c);
        scrub(f);
      });
    }
  }

  if (updaters.length) {
    var ticking = false;
    var run = function () { ticking = false; updaters.forEach(function (f) { f(); }); };
    var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    run();
  }

  // --- hover-to-play media (Wohnen areas): mouse devices only ---
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('video[data-hoverplay]').forEach(function (v) {
      var host = v.closest('.wohnen-media') || v.parentElement;
      host.addEventListener('mouseenter', function () {
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () {});
      });
      host.addEventListener('mouseleave', function () { v.pause(); });
    });
  }

  // --- reels arrows (mouse only): hover glides slowly, click = one tile ---
  var reelRow = document.querySelector('.reels-row');
  var prevBtn = document.querySelector('.reels-nudge--prev');
  var nextBtn = document.querySelector('.reels-nudge--next');
  if (reelRow && prevBtn && nextBtn && window.matchMedia('(hover: hover)').matches) {
    var SPEED = 0.12; // px per ms, a calm glide (~120px/s)
    var glideDir = 0, last = 0, raf = 0;

    var refresh = function () {
      var max = reelRow.scrollWidth - reelRow.clientWidth - 2;
      prevBtn.hidden = reelRow.scrollLeft <= 2;
      nextBtn.hidden = reelRow.scrollLeft >= max;
      if ((glideDir < 0 && prevBtn.hidden) || (glideDir > 0 && nextBtn.hidden)) stopGlide();
    };
    var step = function (now) {
      if (!glideDir) return;
      reelRow.scrollLeft += glideDir * SPEED * (now - last);
      last = now;
      raf = requestAnimationFrame(step);
    };
    var startGlide = function (dir) {
      if (reduce) return;
      glideDir = dir;
      // mandatory snapping would yank the row back every frame
      reelRow.style.scrollSnapType = 'none';
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    function stopGlide() {
      glideDir = 0;
      cancelAnimationFrame(raf);
      reelRow.style.scrollSnapType = ''; // settles on the nearest tile
    }
    var jump = function (dir) {
      stopGlide();
      var tile = reelRow.querySelector('.reel');
      reelRow.scrollBy({ left: dir * (tile ? tile.offsetWidth + 16 : 300), behavior: reduce ? 'auto' : 'smooth' });
    };

    [[prevBtn, -1], [nextBtn, 1]].forEach(function (pair) {
      var btn = pair[0], dir = pair[1];
      btn.addEventListener('mouseenter', function () { startGlide(dir); });
      btn.addEventListener('mouseleave', stopGlide);
      btn.addEventListener('click', function () { jump(dir); });
    });
    reelRow.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
    refresh();
  }

  // --- reels: one loop at a time, like stories ---
  // Mouse: the hovered (or keyboard-focused) tile plays. Touch: the most
  // visible tile plays while the row is on screen.
  var row = document.querySelector('.reels-row');
  if (!row || reduce) return;
  var tiles = Array.prototype.slice.call(row.querySelectorAll('.reel'))
    .filter(function (t) { return t.querySelector('video'); });
  if (!tiles.length) return;

  var current = null;
  var play = function (tile) {
    if (tile === current) return;
    if (current) { current.querySelector('video').pause(); current.classList.remove('is-playing'); }
    current = tile;
    if (!tile) return;
    var v = tile.querySelector('video');
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {});
    tile.classList.add('is-playing');
  };

  tiles.forEach(function (tile) {
    var v = tile.querySelector('video');
    var bar = tile.querySelector('.reel-bar span');
    // the story bar shows the clip's real progress
    if (bar) v.addEventListener('timeupdate', function () {
      if (v.duration) bar.style.transform = 'scaleX(' + (v.currentTime / v.duration).toFixed(3) + ')';
    });
  });

  if (window.matchMedia('(hover: hover)').matches) {
    tiles.forEach(function (tile) {
      tile.addEventListener('mouseenter', function () { play(tile); });
      tile.addEventListener('mouseleave', function () { if (current === tile) play(null); });
      tile.addEventListener('focus', function () { play(tile); });
      tile.addEventListener('blur', function () { if (current === tile) play(null); });
    });
    return;
  }

  var rowVisible = false;
  var pick = function () {
    if (!rowVisible) { play(null); return; }
    // tiles snap to the start, so play the most visible one (first wins ties)
    var rr = row.getBoundingClientRect();
    var best = null, bestW = 0;
    tiles.forEach(function (t) {
      var tr = t.getBoundingClientRect();
      var w = Math.min(tr.right, rr.right) - Math.max(tr.left, rr.left);
      if (w > bestW + 1) { bestW = w; best = t; }
    });
    play(best);
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      rowVisible = es[0].isIntersecting;
      pick();
    }, { threshold: 0.6 }).observe(row);
  }
  var pending = false;
  row.addEventListener('scroll', function () {
    if (!pending) { pending = true; requestAnimationFrame(function () { pending = false; pick(); }); }
  }, { passive: true });
})();
