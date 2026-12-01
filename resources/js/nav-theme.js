/* The header takes on whatever is behind it.
   Over video/image sections and dark grounds it is fully transparent with
   light type (data-theme="dark"); over light sections it is filled with
   exactly that section's background colour (data-theme="light", --nav-bg),
   so it blends in instead of sitting on top as a separate bar.
   Transparent only at rest on a top video; once scrolling starts it adopts
   the next section's colour. data-nav-theme="dark|light" on a section
   overrides the detection. */
(function () {
  var header = document.getElementById('site-header');
  if (!header) return;

  var sections = Array.prototype.slice.call(
    document.querySelectorAll('main > section, footer'));
  if (!sections.length) return;

  var parse = function (c) {
    var m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    var p = m[1].split(',').map(function (x) { return parseFloat(x); });
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1, css: c };
  };
  var bodyBg = parse(getComputedStyle(document.body).backgroundColor);

  var themeOf = function (el) {
    if (el.dataset.navTheme) return { theme: el.dataset.navTheme, bg: null };
    // a full-bleed video/photo behind the section reads as dark
    if (el.matches('.hero, .section--media')) return { theme: 'dark', bg: null };
    var bg = parse(getComputedStyle(el).backgroundColor);
    if (!bg || bg.a === 0) bg = bodyBg;
    if (!bg) return { theme: 'light', bg: null };
    var lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
    return lum < 0.5 ? { theme: 'dark', bg: null } : { theme: 'light', bg: bg.css };
  };

  var ticking = false;
  var update = function () {
    ticking = false;
    var probe = header.offsetHeight / 2;
    var under = null;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { under = sections[i]; break; }
    }
    if (!under) return;
    var t = themeOf(under);
    // Transparent only while resting on a video at the very top: as soon as
    // the visitor starts scrolling over one, the header already takes on the
    // colour of the next non-video section it is heading into.
    if (t.theme === 'dark' && window.scrollY > 16 && under.matches('.hero, .section--media')) {
      var idx = sections.indexOf(under);
      for (var k = idx + 1; k < sections.length; k++) {
        if (!sections[k].matches('.hero, .section--media')) { t = themeOf(sections[k]); break; }
      }
    }
    if (header.getAttribute('data-theme') !== t.theme) header.setAttribute('data-theme', t.theme);
    if (t.bg) header.style.setProperty('--nav-bg', t.bg);
  };
  var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
})();
