/* Cold Open · v7 · Projeler: sektör filtresi, kart açılışı, video politikası */
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var kok = document.documentElement;
  var sakin = kok.classList.contains('sabit');
  var izgara = document.getElementById('izgara');
  var kartlar = [].slice.call(izgara.querySelectorAll('.kart'));
  var durum = document.getElementById('durum');
  var dugmeler = [].slice.call(document.querySelectorAll('.filtre button'));
  var tel = window.matchMedia('(max-width:899px)');

  /* ---------- kart açılışı: görününce bir kez ---------- */
  if (!sakin && 'IntersectionObserver' in window) {
    kok.classList.add('gozlem');
    var goz = new IntersectionObserver(function (k) {
      k.forEach(function (o) {
        if (o.isIntersecting) { o.target.classList.add('gor'); goz.unobserve(o.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    kartlar.forEach(function (c) { goz.observe(c); });
  }

  /* ---------- video politikası ---------- */
  var elle = false;
  var uzerinde = null, bekleme = null, merkez = null, bekliyor = false;
  var dugme = document.querySelector('.durdur');
  var DURDUR = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  var OYNAT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';

  function kaynak(v) {
    return v.getAttribute(tel.matches && v.dataset.tel ? 'data-tel' : (v.dataset.masa ? 'data-masa' : 'data-src'));
  }
  function oynat(v) {
    if (!v.getAttribute('src')) {
      v.setAttribute('src', kaynak(v));
      v.addEventListener('playing', function ac() { v.parentNode.classList.add('canli'); v.removeEventListener('playing', ac); });
    }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function dur(v) {
    if (!v.getAttribute('src')) return;
    v.pause();
    v.parentNode.classList.remove('canli');
    v.removeAttribute('src');
    v.load();
  }
  function videoOf(kart) { return kart ? kart.querySelector('video') : null; }

  function guncelle() {
    var maks = tel.matches ? 1 : 2, isteK = [];
    if (!elle && !document.hidden && !sakin) {
      if (uzerinde) isteK.push(uzerinde);
      if (merkez && isteK.indexOf(merkez) < 0) isteK.push(merkez);
    }
    isteK = isteK.slice(0, maks);
    kartlar.forEach(function (c) {
      var v = videoOf(c);
      if (!v) return;
      if (isteK.indexOf(c) >= 0) oynat(v); else dur(v);
    });
  }
  function merkeziBul() {
    var vh = window.innerHeight, en = null, enMesafe = 1e9;
    kartlar.forEach(function (c) {
      if (c.hidden || !videoOf(c)) return;
      var r = c.querySelector('.kart-medya').getBoundingClientRect();
      if (r.bottom < vh * 0.3 || r.top > vh * 0.7) return;
      var m = Math.abs((r.top + r.bottom) / 2 - vh / 2);
      if (m < enMesafe) { enMesafe = m; en = c; }
    });
    if (en !== merkez) { merkez = en; guncelle(); }
  }
  function istek() {
    if (bekliyor || sakin) return;
    bekliyor = true;
    requestAnimationFrame(function () { bekliyor = false; merkeziBul(); });
  }

  if (!sakin) {
    kartlar.forEach(function (c) {
      if (!videoOf(c)) return;
      c.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(bekleme);
        bekleme = setTimeout(function () { uzerinde = c; guncelle(); }, 150);
      });
      c.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(bekleme);
        if (uzerinde === c) { uzerinde = null; guncelle(); }
      });
      c.addEventListener('focusin', function () { uzerinde = c; guncelle(); });
      c.addEventListener('focusout', function () { if (uzerinde === c) { uzerinde = null; guncelle(); } });
    });
    window.addEventListener('scroll', istek, { passive: true });
    window.addEventListener('resize', istek);
    document.addEventListener('visibilitychange', guncelle);
    /* durdur yalnız videolu ızgara görünürken durur: altbilgideki dev yazıya binmez */
    if (dugme && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (k) {
        dugme.hidden = !k[k.length - 1].isIntersecting;
      }, { threshold: 0 }).observe(izgara);
    }
    if (dugme) {
      dugme.addEventListener('click', function () {
        elle = !elle;
        dugme.setAttribute('aria-pressed', elle ? 'true' : 'false');
        dugme.setAttribute('aria-label', elle ? 'Videoları oynat' : 'Videoları durdur');
        dugme.innerHTML = elle ? OYNAT : DURDUR;
        guncelle();
      });
    }
    istek();
  }

  /* ---------- sektör filtresi: yalnız opaklık ---------- */
  var sayac = 0;
  function sec(s) {
    dugmeler.forEach(function (d) { d.setAttribute('aria-pressed', d.dataset.s === s ? 'true' : 'false'); });
    var id = ++sayac;
    function uygula() {
      if (id !== sayac) return;
      var n = 0;
      kartlar.forEach(function (c) {
        // bir kart birden çok alana girebilir (ör. "atolye kimlik")
        var ok = s === 'hepsi' || (' ' + c.dataset.sektor + ' ').indexOf(' ' + s + ' ') > -1;
        c.hidden = !ok;
        if (ok) { n++; c.classList.add('gor'); }
      });
      izgara.setAttribute('data-f', s);
      izgara.classList.toggle('suzulu', s !== 'hepsi');
      izgara.classList.remove('solar');
      if (durum) durum.textContent = n + ' proje gösteriliyor';
      merkez = null; uzerinde = null; guncelle(); istek();
    }
    if (sakin) { uygula(); return; }
    izgara.classList.add('solar');
    setTimeout(uygula, 400);
  }
  dugmeler.forEach(function (d) { d.addEventListener('click', function () { sec(d.dataset.s); }); });
})();
