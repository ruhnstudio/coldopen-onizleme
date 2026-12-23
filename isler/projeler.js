/* Cold Open · v9 · Projeler: kart açılışı, video politikası */
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var kok = document.documentElement;
  var sakin = kok.classList.contains('sabit');
  var izgara = document.getElementById('izgara');
  var kartlar = [].slice.call(izgara.querySelectorAll('.kart'));
  var tel = window.matchMedia('(max-width:899px)');
  var dizinKip = window.matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');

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
      if (!videoOf(c) || (dizinKip.matches && c.classList.contains('s'))) return;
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
      c.addEventListener('co-ac', function () { uzerinde = c; guncelle(); });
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
})();

/* master · işler dizini: satırın görüntüsü imleci izler (fare varsa); klavyede ve #bağlantıda satırın sağında durur */
(function () {
  var d = document.querySelector('.dizin'), kok = document.documentElement;
  if (!d || kok.classList.contains('sabit')) return;
  var mq = matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine)');
  var satirlar = [].slice.call(d.querySelectorAll('.kart.s'));
  var acik = null, sonX = -1, sonY = -1, klavye = false, hx = 0, hy = 0, x = 0, y = 0, dongu = 0;
  satirlar.forEach(function (c) {
    var i = c.querySelector('.kart-medya img');
    if (i && +i.getAttribute('width') > +i.getAttribute('height')) c.classList.add('genis');
  });
  function sinir() {
    var m = acik && acik.querySelector('.kart-medya');
    if (!m) return;
    var w = m.offsetWidth, h = m.offsetHeight;
    hx = Math.max(12, Math.min(innerWidth - w - 12, hx));
    hy = Math.max(68, Math.min(innerHeight - h - 12, hy));
  }
  function yaz() {
    x += (hx - x) * .16; y += (hy - y) * .16;
    d.style.setProperty('--x', x.toFixed(1) + 'px'); d.style.setProperty('--y', y.toFixed(1) + 'px');
    dongu = Math.abs(hx - x) + Math.abs(hy - y) > .3 ? requestAnimationFrame(yaz) : 0;
  }
  function git() { if (!dongu) dongu = requestAnimationFrame(yaz); }
  function ac(c, atla) {
    if (acik === c) return;
    if (acik) acik.classList.remove('acik');
    acik = c;
    d.classList.toggle('uzerinde', !!c);
    if (!c) return;
    c.classList.add('acik');
    if (atla) { sinir(); x = hx; y = hy; }
  }
  function imlec(e) {
    sonX = e.clientX; sonY = e.clientY; klavye = false;
    var m = acik && acik.querySelector('.kart-medya');
    if (!m) return;
    var w = m.offsetWidth;
    hx = e.clientX + 36 + w > innerWidth - 12 ? e.clientX - w - 36 : e.clientX + 36;
    hy = e.clientY - m.offsetHeight / 2;
    sinir(); git();
  }
  d.addEventListener('pointerover', function (e) {
    if (!mq.matches || e.pointerType !== 'mouse') return;
    var c = e.target.closest('.kart.s'), bos = !acik;
    if (!c) return;
    ac(c); imlec(e);
    if (bos) { x = hx; y = hy; git(); }
  });
  d.addEventListener('pointermove', function (e) { if (mq.matches && e.pointerType === 'mouse') imlec(e); }, { passive: true });
  d.addEventListener('pointerleave', function () { ac(null); });
  function yanda(c) {
    klavye = true;
    var r = c.getBoundingClientRect(), m = c.querySelector('.kart-medya');
    hx = innerWidth * .6; hy = r.top + r.height / 2 - (m ? m.offsetHeight / 2 : 0);
  }
  d.addEventListener('focusin', function (e) {
    if (!mq.matches || !e.target.matches(':focus-visible')) return;
    var c = e.target.closest('.kart.s'); if (c) { yanda(c); ac(c, true); git(); }
  });
  d.addEventListener('focusout', function () { ac(null); });
  /* ana sayfadaki şeritten gelen: isler/#ruins gibi */
  function hedef() {
    var c = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!c || !c.matches('.kart.s') || !mq.matches) return;
    c.scrollIntoView({ block: 'center' });
    yanda(c); ac(c, true); git();
    c.dispatchEvent(new Event('co-ac'));
  }
  addEventListener('hashchange', hedef);
  requestAnimationFrame(hedef);
  /* sayfa kayınca imlecin altında başka satır kalır: önizleme onu izler, satır yoksa kapanır */
  addEventListener('scroll', function () {
    if (!acik) return;
    if (klavye) { var r = acik.getBoundingClientRect(); if (Math.abs(r.top - innerHeight / 2) > innerHeight * .4) ac(null); else { yanda(acik); git(); } return; }
    var n = document.elementFromPoint(sonX, sonY), c = n && n.closest('.dizin .kart.s');
    if (c) ac(c); else ac(null);
  }, { passive: true });
})();

/* FILM */
(function () {
  var f = document.querySelector('[data-film]');
  if (!f) return;
  var v = f.querySelector('video'), ad = f.querySelector('[data-ad]'), tur = f.querySelector('[data-tur]');
  var dugme = document.querySelector('.durdur'), tel = matchMedia('(max-width:899px)'), plan = [], simdi = -1, gorunur = false;
  try { plan = JSON.parse(f.querySelector('[data-plan]').textContent)[tel.matches ? 'tel' : 'masa'] || []; } catch (e) {}
  if (document.documentElement.classList.contains('sabit') || !('IntersectionObserver' in window)) return;
  function yaz() {
    var i = 0;
    for (var k = 0; k < plan.length; k++) if (v.currentTime >= plan[k].b) i = k;
    if (i === simdi || !plan[i]) return;
    simdi = i; ad.textContent = plan[i].ad; tur.textContent = plan[i].tur;
  }
  function guncelle() {
    var dur = dugme && dugme.getAttribute('aria-pressed') === 'true';
    if (gorunur && !dur && !document.hidden) {
      if (!v.getAttribute('src')) v.src = v.getAttribute(tel.matches ? 'data-tel' : 'data-masa');
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    } else v.pause();
  }
  v.addEventListener('playing', function () { v.parentNode.classList.add('canli'); yaz(); });
  v.addEventListener('timeupdate', yaz);
  if (dugme) dugme.addEventListener('click', function () { setTimeout(guncelle, 0); });
  document.addEventListener('visibilitychange', guncelle);
  new IntersectionObserver(function (k) { gorunur = k[k.length - 1].intersectionRatio >= .2; guncelle(); }, { threshold: [0, .2, .5] }).observe(v.parentNode);
})();
/* /FILM */
