/* Pafta denemeleri: ortak kit (24 Ara 2026). Ağ yok, kayıt yok, kitaplık yok. */
(function () {
  'use strict';
  var sabit = /[?&]sabit=1/.test(location.search);
  var az = sabit || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tr(n, h) { return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: h || 0, maximumFractionDigits: h || 0 }); }
  function say(el, a, b, ms, h) {
    cancelAnimationFrame(el._say || 0);
    if (az || !ms) { el.textContent = tr(b, h); return; }
    var t0 = performance.now();
    (function adim(t) {
      var p = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - p, 3);
      el.textContent = tr(a + (b - a) * e, h);
      if (p < 1) el._say = requestAnimationFrame(adim);
    })(t0);
  }
  function gor(el, girince, cikinca, esik) {
    if (!('IntersectionObserver' in window)) { girince(); return; }
    new IntersectionObserver(function (l) {
      if (l[l.length - 1].isIntersecting) girince(); else if (cikinca) cikinca();
    }, { threshold: esik == null ? 0.3 : esik }).observe(el);
  }
  function kopyala(metin, dugme) {
    var eski = dugme.dataset.eski || (dugme.dataset.eski = dugme.textContent);
    function bitti(t) { dugme.textContent = t; clearTimeout(dugme._z); dugme._z = setTimeout(function () { dugme.textContent = eski; }, 1800); }
    if (!navigator.clipboard) { bitti('Kopyalanamadı'); return; }
    navigator.clipboard.writeText(metin).then(function () { bitti('Kopyalandı'); }, function () { bitti('Kopyalanamadı'); });
  }
  function indir(tuval, ad) {
    tuval.toBlob(function (b) {
      if (!b) return;
      var u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    }, 'image/png');
  }
  function renk(ad) { return getComputedStyle(document.documentElement).getPropertyValue('--' + ad).trim(); }
  var arac = { az: az, sabit: sabit, tr: tr, say: say, gor: gor, kopyala: kopyala, indir: indir, renk: renk };
  window.Deney = { arac: arac, tanit: function (ad, fn) {
    [].forEach.call(document.querySelectorAll('[data-deney="' + ad + '"]'), function (kok) {
      if (kok.classList.contains('canli')) return;
      kok.classList.add('canli');
      try { fn(kok, arac); } catch (e) { kok.classList.remove('canli'); console.error(e); }
    });
  } };
})();
