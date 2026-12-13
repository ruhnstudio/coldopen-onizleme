/* Cold Open · v5 vaka sayfaları · video politikası */
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var DURDUR = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  var OYNAT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';

  /* üst şerit: kaydırınca altındaki bölümün zemin rengini alır */
  var ust = document.querySelector('.ust');
  var logo = ust && ust.querySelector('.ust-isaret img');
  var logoSrc = logo && logo.getAttribute('src');
  function zemin(el) {
    while (el && el.nodeType === 1) {
      var c = getComputedStyle(el).backgroundColor;
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
      el = el.parentElement;
    }
    return 'rgb(27, 23, 20)';
  }
  function plaka() {
    if (!ust) return;
    if (window.scrollY < 8) { ust.classList.remove('plakali'); ust.style.removeProperty('--plaka'); ust.style.removeProperty('--yazi'); if (logo) logo.src = logoSrc; return; }
    var y = Math.round(ust.offsetHeight / 2), liste = document.elementsFromPoint(window.innerWidth / 2, y), el = null;
    for (var i = 0; i < liste.length; i++) {
      if (!ust.contains(liste[i]) && !liste[i].closest('.durdur,.alt-cubuk')) { el = liste[i]; break; }
    }
    var c = zemin(el), m = c.match(/[\d.]+/g) || [27, 23, 20];
    var L = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
    ust.style.setProperty('--plaka', c);
    ust.style.setProperty('--yazi', L > 0.55 ? '#1B1714' : '#E8E6DF');
    ust.classList.add('plakali');
    if (logo) logo.src = L > 0.55 ? logoSrc.replace('kagit', 'kahve') : logoSrc;
  }
  var bekle = false;
  function plakaIstek() { if (bekle) return; bekle = true; requestAnimationFrame(function () { bekle = false; plaka(); }); }
  window.addEventListener('scroll', plakaIstek, { passive: true });
  window.addEventListener('resize', plakaIstek);
  plaka();

  var kok = document.documentElement;
  var videolar = [].slice.call(document.querySelectorAll('video[data-dongu]'));
  var dugme = document.querySelector('.durdur');
  var sakin = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    (navigator.connection && navigator.connection.saveData) ||
    /[?&]sabit=1/.test(location.search);
  if (sakin || !videolar.length || !('IntersectionObserver' in window)) {
    kok.classList.add('sabit');
    return;
  }
  var oran = new Map();
  var elle = false;
  var telefon = matchMedia("(max-width: 760px)");
  function sec() {
    var en = null, enOran = 0.3;
    videolar.forEach(function (v) {
      var o = oran.get(v) || 0;
      if (o >= enOran) { en = v; enOran = o; }
    });
    if (dugme) dugme.hidden = !en;
    videolar.forEach(function (v) {
      if ((v === en || (v.closest(".atolye-secimleri") && oran.get(v) >= 0.3)) && !elle && !document.hidden) {
        if (!v.hasAttribute("src")) {
          var kaynak = v.getAttribute("data-src") || v.getAttribute(telefon.matches ? "data-tel" : "data-masa");
          if (kaynak) v.src = kaynak;
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }
  var gozlem = new IntersectionObserver(function (kayitlar) {
    kayitlar.forEach(function (k) { oran.set(k.target, k.intersectionRatio); });
    sec();
  }, { threshold: [0, 0.15, 0.3, 0.5, 0.75, 1] });
  videolar.forEach(function (v) { gozlem.observe(v); });
  document.addEventListener('visibilitychange', sec);
  if (dugme) {
    dugme.addEventListener('click', function () {
      elle = !elle;
      dugme.setAttribute('aria-pressed', elle ? 'true' : 'false');
      dugme.setAttribute('aria-label', elle ? 'Videoları oynat' : 'Videoları durdur');
      dugme.innerHTML = elle ? OYNAT : DURDUR;
      sec();
    });
  }
})();
