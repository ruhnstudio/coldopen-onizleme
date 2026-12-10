/* Pafta yazı sayfası: okuma halkası, dizinde etkin bölüm, kaynak işareti, kaydet kutusu sayacı, ekibine at. */
(function () {
  'use strict';
  var qs = function (s, k) { return (k || document).querySelector(s); };
  var qsa = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };

  /* okuma halkası: yay 0 → 320 derece; halka hiç kapanmaz */
  var halka = qs('.yz-okuma'), yay = qs('.yz-okuma-yay'), metin = qs('.yz-metin');
  var bekliyor = false;
  function ilerleme() {
    bekliyor = false;
    if (!halka || !metin) return;
    var r = metin.getBoundingClientRect();
    var yol = r.height - innerHeight * 0.6;
    var p = yol > 0 ? Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / yol)) : 1;
    yay.style.strokeDasharray = (320 * p).toFixed(1) + ' 360';
    halka.classList.toggle('gorunur', r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.2);
  }
  addEventListener('scroll', function () { if (!bekliyor) { bekliyor = true; requestAnimationFrame(ilerleme); } }, { passive: true });
  addEventListener('resize', ilerleme);
  ilerleme();

  /* dizinde etkin bölüm */
  var baglar = qsa('.yz-dizin a');
  var hedefler = baglar.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  if ('IntersectionObserver' in window && hedefler.length) {
    var gorunen = {};
    var io = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) { gorunen[k.target.id] = k.isIntersecting; });
      var ilk = -1;
      hedefler.forEach(function (h, i) { if (h && gorunen[h.id] && ilk < 0) ilk = i; });
      if (ilk < 0) return;
      baglar.forEach(function (a, i) { a.classList.toggle('etkin', i === ilk); });
    }, { rootMargin: '-18% 0px -62% 0px' });
    hedefler.forEach(function (h) { if (h) io.observe(h); });
  }

  /* kaynak işareti: kenar notu görünmüyorsa (dar ekran) dokununca paragrafın içinde açılır.
     Geniş ekranda not zaten kenarda durur; bağ kaynakçaya iner. */
  qsa('.yz-is a').forEach(function (a) {
    var not = document.getElementById(a.getAttribute('aria-controls'));
    if (!not) return;
    a.addEventListener('click', function (e) {
      var acik = not.classList.contains('acik');
      if (!acik && getComputedStyle(not).display !== 'none') return;
      e.preventDefault();
      not.classList.toggle('acik', !acik);
      a.setAttribute('aria-expanded', acik ? 'false' : 'true');
    });
  });

  /* kaydet kutusu: işaretler bu cihazda kalır */
  qsa('.yz-kutu').forEach(function (kutu) {
    var anahtar = 'pafta:' + location.pathname + '#' + kutu.id;
    var kutular = qsa('input', kutu), say = qs('[data-say]', kutu);
    var kayit = [];
    try { kayit = JSON.parse(localStorage.getItem(anahtar) || '[]'); } catch (e) {}
    function yaz() {
      var d = kutular.map(function (k) { return k.checked ? 1 : 0; });
      if (say) say.textContent = d.reduce(function (a, b) { return a + b; }, 0);
      try { localStorage.setItem(anahtar, JSON.stringify(d)); } catch (e) {}
    }
    kutular.forEach(function (k, i) { k.checked = !!kayit[i]; k.addEventListener('change', yaz); });
    yaz();
  });

  /* ekibine at */
  var soz = qs('#at-soz');
  var kopya = qs('[data-kopyala]');
  if (soz && kopya) {
    if (!navigator.clipboard) kopya.hidden = true;
    kopya.addEventListener('click', function () {
      navigator.clipboard.writeText(soz.textContent.trim() + ' ' + location.href).then(function () {
        var eski = kopya.textContent;
        kopya.textContent = 'Kopyalandı'; kopya.classList.add('oldu');
        setTimeout(function () { kopya.textContent = eski; kopya.classList.remove('oldu'); }, 1800);
      });
    });
  }
  var wa = qs('[data-wa]');
  if (wa && soz) wa.href = 'https://wa.me/?text=' + encodeURIComponent(soz.textContent.trim() + ' ' + location.href);
})();
