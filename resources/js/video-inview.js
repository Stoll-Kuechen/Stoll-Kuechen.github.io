/* Background loops play only while on screen.
   Eight autoplaying 1080p loops decoding at once drain phone batteries and
   stutter scrolling; pausing off-screen ones keeps one or two active. The
   markup keeps `autoplay` so the loops still run without JS. */
(function () {
  // data-inview: loops that should not even start loading until scrolled to.
  // data-hoverplay: hover-to-play on mouse devices (home-motion.js); touch
  // has no hover, so there they fall back to playing while on screen.
  var hoverDevice = window.matchMedia('(hover: hover)').matches;
  var videos = document.querySelectorAll('video[autoplay], video[data-inview]' +
    (hoverDevice ? '' : ', video[data-hoverplay]'));
  if (!videos.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    videos.forEach(function (v) { v.pause(); v.removeAttribute('autoplay'); });
    return;
  }

  if (!('IntersectionObserver' in window)) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var v = entry.target;
      if (entry.isIntersecting) {
        // play() rejects when the browser blocks autoplay (e.g. power saving);
        // the poster stays visible then, which is the intended fallback.
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.pause();
      }
    });
  }, { threshold: 0.15 });

  videos.forEach(function (v) { io.observe(v); });
})();
