/* Wohnen: room by room. The rooms section is a tall scroll track with a
   pinned stage; scroll progress picks the room (picture slides in, sentence
   and list update, story bar fills). "Mehr erfahren" or a click on the
   picture opens the room in a dialog with its full text. */
(function () {
  var s = document.querySelector('.rooms');
  if (!s) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var figs = s.querySelectorAll('.room-media');
  var texts = s.querySelectorAll('.room-text');
  var navs = s.querySelectorAll('.rooms-nav button');
  var bars = s.querySelectorAll('.rooms-bar i');
  var cur = s.querySelector('.rooms-cur');
  var hint = s.querySelector('.rooms-hint');
  var n = figs.length;
  var last = -1;

  var progress = function () {
    var span = s.offsetHeight - window.innerHeight;
    var p = span > 0 ? -s.getBoundingClientRect().top / span : 0;
    return Math.min(1, Math.max(0, p));
  };
  // scroll position of room k (middle of its slice of the track)
  var topOf = function (k) {
    return s.getBoundingClientRect().top + window.scrollY +
      (s.offsetHeight - window.innerHeight) * (k + 0.5) / n;
  };

  var show = function (k) {
    if (k === last) return;
    last = k;
    figs.forEach(function (f, i) {
      f.classList.toggle('on', i === k);
      f.classList.toggle('past', i < k);
      var v = f.querySelector('video');
      if (!v) return;
      if (i === k && !reduce) {
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () {});
      } else {
        v.pause();
      }
    });
    texts.forEach(function (t, i) { t.classList.toggle('on', i === k); });
    navs.forEach(function (b, i) {
      b.classList.toggle('on', i === k);
      if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    cur.textContent = ('0' + (k + 1)).slice(-2);
  };

  var update = function () {
    var x = progress() * n;
    bars.forEach(function (b, i) {
      b.style.transform = 'scaleX(' + Math.min(1, Math.max(0, x - i)).toFixed(3) + ')';
    });
    if (hint) hint.classList.toggle('gone', x > 0.2);
    show(Math.min(n - 1, Math.floor(x)));
  };

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
  }, { passive: true });
  window.addEventListener('resize', update);

  navs.forEach(function (b, i) {
    b.addEventListener('click', function () {
      window.scrollTo({ top: topOf(i), behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  // deep links from the home page (wohnen.html#ankleide …): the ids sit on
  // figures inside the pinned stage, so jump to that room's scroll slice
  var fromHash = function () {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    for (var i = 0; i < n; i++) {
      if (figs[i].id === id) { window.scrollTo(0, topOf(i)); break; }
    }
  };
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('load', fromHash);
  update();

  // --- room dialog ---
  var dlg = s.querySelector('.room-dialog');
  if (!dlg || !dlg.showModal) return;
  var at = 0;
  var media = dlg.querySelector('.rd-media');
  var no = dlg.querySelector('.rd-no');
  var title = dlg.querySelector('#rd-title');
  var text = dlg.querySelector('.rd-text');

  var fill = function (i) {
    at = (i + n) % n;
    no.textContent = ('0' + (at + 1)).slice(-2) + ' / ' + ('0' + n).slice(-2);
    title.textContent = texts[at].querySelector('h2').textContent;
    text.textContent = texts[at].querySelector('.room-full').textContent;
    media.innerHTML = '';
    var img = figs[at].querySelector('img').cloneNode();
    img.removeAttribute('loading');
    media.appendChild(img);
    var v = figs[at].querySelector('video');
    if (v && !reduce) {
      var c = v.cloneNode(true);
      c.preload = 'auto';
      c.autoplay = true;
      media.appendChild(c);
    }
  };
  var open = function (i) { fill(i); dlg.showModal(); };

  s.querySelectorAll('.room-more').forEach(function (b) {
    b.addEventListener('click', function () { open(+b.dataset.i); });
  });
  s.querySelector('.rooms-media').addEventListener('click', function () { open(last < 0 ? 0 : last); });
  dlg.querySelector('.rd-close').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.rd-prev').addEventListener('click', function () { fill(at - 1); });
  dlg.querySelector('.rd-next').addEventListener('click', function () { fill(at + 1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { media.innerHTML = ''; });
})();
