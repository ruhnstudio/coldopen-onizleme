/* Cold Open · İşler, sektör ve yeni vaka sayfalarının ortak betiği (23 Ara 2026): üst şerit, durdur, sektör filmi, kare sırası, film bölümleri, film penceresi, renk açılan kareler */
(function () {
  var kok = document.documentElement, sakin = kok.classList.contains('sabit');
  var tel = matchMedia('(max-width:899px)'), fare = matchMedia('(hover:hover) and (pointer:fine)');
  var G = 'IntersectionObserver' in window, durdu = false, pencere = false, dinleyen = [];
  function hepsi(q, k) { return [].slice.call((k || document).querySelectorAll(q)); }
  function oynat(v) { if (!v.getAttribute('src')) v.src = v.getAttribute('data-src'); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function dur(v) { if (v.getAttribute('src')) v.pause(); }
  function canli(v) { v.addEventListener('playing', function () { v.classList.add('canli'); }); }
  function akar() { return !durdu && !pencere && !document.hidden && !sakin; }
  function duyur() { dinleyen.forEach(function (f) { f(); }); }

  /* üst şerit: İşler sahnesinin başında saydam, kaydırınca düz zemin */
  var ust = document.querySelector('.ust');
  if (ust && document.querySelector('.mercek')) {
    var ustBak = function () { ust.classList.toggle('seffaf', scrollY < 20); };
    addEventListener('scroll', ustBak, { passive: true }); ustBak();
  }

  /* durdur */
  var dugme = document.querySelector('.durdur');
  var DURDUR = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  var OYNAT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
  if (dugme) {
    dugme.addEventListener('click', function () {
      durdu = !durdu;
      dugme.setAttribute('aria-pressed', durdu ? 'true' : 'false'); dugme.setAttribute('aria-label', durdu ? 'Hareketi başlat' : 'Hareketi durdur');
      dugme.innerHTML = durdu ? OYNAT : DURDUR;
      document.dispatchEvent(new CustomEvent('co-durdur', { detail: durdu })); duyur();
    });
    if (G) {
      var gor = new Set();
      var gz = new IntersectionObserver(function (k) { k.forEach(function (o) { gor[o.isIntersecting ? 'add' : 'delete'](o.target); }); dugme.hidden = !gor.size; });
      hepsi('.mercek,.sk,.pn,.mk,.fb-izgara').forEach(function (a) { gz.observe(a); });
    }
  }
  document.addEventListener('visibilitychange', duyur);

  /* sektör filmi: İşler sahnesinden gelindiyse aynı kareden sürer */
  (function () {
    var v = document.querySelector('.sk>video'); if (!v || sakin || !G) return;
    var gorunur = false, gelen = window.coFilm; canli(v);
    function guncelle() {
      if (!gorunur || !akar()) { dur(v); return; }
      if (!v.getAttribute('src')) {
        v.src = v.getAttribute(tel.matches ? 'data-tel' : 'data-masa');
        if (gelen) v.addEventListener('loadedmetadata', function () { v.currentTime = Math.min(gelen.an, Math.max(0, v.duration - .1)); }, { once: true });
      }
      oynat(v);
    }
    dinleyen.push(guncelle);
    new IntersectionObserver(function (k) { gorunur = k[k.length - 1].intersectionRatio > .15; guncelle(); }, { threshold: [0, .15, .5] }).observe(v);
  })();

  /* kare sırası: baktığınız kare açılır, renklenir ve oynar */
  var sirada = null;
  (function () {
    var b = document.querySelector('.pn'); if (!b) return;
    var sira = b.querySelector('.pn-sira'), li = hepsi('li', sira), alt = hepsi('.pn-kunye', b), simdi = -1, gorunur = false;
    var film = li.map(function (l) { var v = l.querySelector('video'); canli(v); return v; });
    function guncelle() { film.forEach(function (v, i) { if (i === simdi && gorunur && akar()) oynat(v); else dur(v); }); }
    function sec(i) {
      if (i === simdi || !li[i]) return;
      simdi = i;
      li.forEach(function (l, n) { l.classList.toggle('renkli', n === i); });
      alt.forEach(function (a, n) { a.classList.toggle('acik', n === i); });
      guncelle();
    }
    function ortala(i, yumusak) { if (tel.matches) sira.scrollTo({ left: li[i].offsetLeft - sira.offsetLeft - (sira.clientWidth - li[i].offsetWidth) / 2, behavior: yumusak ? 'smooth' : 'auto' }); }
    sirada = { li: li, sec: function (i) { sec(i); ortala(i); } };
    var bekle = 0;
    li.forEach(function (l, i) {
      l.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !tel.matches) { clearTimeout(bekle); bekle = setTimeout(function () { sec(i); }, 70); } });
      l.addEventListener('focusin', function () { sec(i); });
    });
    sira.addEventListener('pointerleave', function () { clearTimeout(bekle); });
    var ist = 0;
    sira.addEventListener('scroll', function () {
      if (ist || !tel.matches) return;
      ist = requestAnimationFrame(function () {
        ist = 0; var m = innerWidth / 2, en = 0, d = 1e9;
        li.forEach(function (l, i) { var r = l.getBoundingClientRect(), x = Math.abs((r.left + r.right) / 2 - m); if (x < d) { d = x; en = i; } });
        sec(en);
      });
    }, { passive: true });
    if (G) new IntersectionObserver(function (k) { gorunur = k[k.length - 1].isIntersecting; guncelle(); }, { threshold: .25 }).observe(sira);
    dinleyen.push(guncelle);
    function adres() { for (var i = 0; i < li.length; i++) if ('#' + li[i].id === location.hash) { sec(i); ortala(i); return true; } return false; }
    if (!adres()) sec(0);
    addEventListener('hashchange', adres);
    hepsi('.pn-izle', b).forEach(function (a, i) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; var d = li[i].querySelector('.pn-dugme'); if (!d) return; e.preventDefault(); d.focus({ preventScroll: true }); d.click(); }); });
  })();

  /* film bölümleri: ekrana gelen film oynar */
  (function () {
    var film = hepsi('.fb-film video'); if (!film.length || !G || sakin) return;
    film.forEach(function (v) {
      var gorunur = false; canli(v);
      function guncelle() { if (gorunur && akar()) oynat(v); else dur(v); }
      dinleyen.push(guncelle);
      new IntersectionObserver(function (k) { gorunur = k[k.length - 1].intersectionRatio >= .4; guncelle(); }, { threshold: [0, .4, .8] }).observe(v);
    });
  })();

  /* film penceresi: data-tam taşıyan her bağlantı (betik yoksa bağlantı filmin dosyasını açar) */
  (function () {
    var kutu = document.querySelector('.izle'), acan = hepsi('a[data-tam]'); if (!kutu || !kutu.showModal || !acan.length) return;
    var orta = kutu.querySelector('.izle-orta'), yazi = kutu.querySelector('.izle-alt p'), sonraki = kutu.querySelector('.izle-sonraki'), an = 0;
    function goster(i) {
      an = (i + acan.length) % acan.length; var d = acan[an], v = document.createElement('video');
      v.controls = v.loop = v.muted = v.playsInline = true; v.poster = d.querySelector('img').src; v.src = d.getAttribute('data-tam');
      v.setAttribute('aria-label', d.getAttribute('data-ad')); if (!sakin) v.autoplay = true;
      orta.textContent = ''; orta.appendChild(v); yazi.textContent = d.getAttribute('data-ad') + (d.getAttribute('data-not') ? '. ' + d.getAttribute('data-not') : '');
    }
    sonraki.hidden = acan.length < 2;
    acan.forEach(function (a, i) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); goster(i); kutu.showModal(); pencere = true; duyur(); }); });
    kutu.querySelector('.izle-kapat').addEventListener('click', function () { kutu.close(); });
    sonraki.addEventListener('click', function () { goster(an + 1); });
    kutu.addEventListener('click', function (e) { if (e.target === orta) kutu.close(); });
    kutu.addEventListener('keydown', function (e) { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowRight') goster(an + 1); if (e.key === 'ArrowLeft') goster(an - 1); });
    kutu.addEventListener('close', function () { orta.textContent = ''; pencere = false; if (sirada) sirada.sec(an); duyur(); });
  })();

  /* logo şeridi: halka farenin ya da parmağın altına gelir, şerit o sırada yavaşlar; ekranda değilken durur */
  (function () {
    var s = document.querySelector('.ls'); if (!s || sakin) return;
    var bant = hepsi('.ls-bant', s), gorunur = !G, hedef = .5, simdi = .5, hiz = 1, istenen = 1, kare = 0, kaymalar = [], uzak = 0;
    function guncelle() { s.classList.toggle('akar', gorunur && akar()); }
    dinleyen.push(guncelle);
    /* iki bant aynı anda başlar: mercekteki logo, altındaki logonun tam büyütülmüşüdür */
    if (bant[0].getAnimations) { kaymalar = bant.map(function (b) { return b.getAnimations()[0]; }).filter(Boolean); }
    function adim() {
      kare = 0; simdi += (hedef - simdi) * .14; hiz += (istenen - hiz) * .1;
      if (Math.abs(hedef - simdi) < .0004) simdi = hedef; if (Math.abs(istenen - hiz) < .01) hiz = istenen;
      s.style.setProperty('--lx', (simdi * 100).toFixed(3) + '%');
      kaymalar.forEach(function (a) { a.playbackRate = hiz; });
      if (simdi !== hedef || hiz !== istenen) kare = requestAnimationFrame(adim);
    }
    function git(e) {
      var r = s.getBoundingClientRect(), pay = Math.min(.5, r.height / 2 / r.width);
      hedef = Math.max(pay, Math.min(1 - pay, (e.clientX - r.left) / r.width)); istenen = .3; clearTimeout(uzak);
      if (!kare) kare = requestAnimationFrame(adim);
    }
    function don() { clearTimeout(uzak); uzak = setTimeout(function () { hedef = .5; istenen = 1; if (!kare) kare = requestAnimationFrame(adim); }, 260); }
    s.addEventListener('pointermove', git); s.addEventListener('pointerdown', git);
    ['pointerleave', 'pointercancel', 'pointerup'].forEach(function (o) { s.addEventListener(o, function (e) { if (o !== 'pointerup' || e.pointerType !== 'mouse') don(); }); });
    if (G) {
      new IntersectionObserver(function (k, g) { if (!k[k.length - 1].isIntersecting) return; g.disconnect(); hepsi('img', s).forEach(function (i) { i.loading = 'eager'; }); }, { rootMargin: '900px' }).observe(s);
      new IntersectionObserver(function (k) { gorunur = k[k.length - 1].isIntersecting; guncelle(); }).observe(s);
    } else guncelle();
  })();

  /* renk açılan kareler: vakalar, sıradaki sektör */
  (function () {
    var isler = hepsi('.ac-is'); if (!isler.length) return;
    isler.forEach(function (a) {
      var kare = a.querySelector('.ac'); if (!kare) return;
      var i = kare.querySelector('img'), sar = document.createElement('span'); sar.className = 'rk'; sar.setAttribute('aria-hidden', 'true');
      var k = i.cloneNode(); k.alt = ''; i.classList.add('sb'); sar.appendChild(k); var v = kare.querySelector('video'); if (v) sar.appendChild(v); kare.appendChild(sar);
    });
    function yer(a, e) {
      var k = a.querySelector('.ac') || a, r = k.getBoundingClientRect(), x = e ? Math.max(0, Math.min(r.width, e.clientX - r.left)) : r.width / 2, y = e ? Math.max(0, Math.min(r.height, e.clientY - r.top)) : r.height / 2;
      a.style.setProperty('--ix', x + 'px'); a.style.setProperty('--iy', y + 'px');
      a.style.setProperty('--ir', Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 'px');
    }
    function film(a, oynasin) { var v = a.querySelector('video[data-src]'); if (!v || sakin) return; if (oynasin && akar()) oynat(v); else dur(v); }
    function ac(a, e) { yer(a, e); void a.offsetWidth; a.classList.add('renkli'); film(a, true); }
    function kapat(a, e) { yer(a, e); a.classList.remove('renkli'); film(a, false); }
    dinleyen.push(function () { isler.forEach(function (a) { film(a, a.classList.contains('renkli')); }); });
    isler.forEach(function (a) {
      var v = a.querySelector('video[data-src]'); if (v) canli(v);
      a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') ac(a, e); });
      a.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') kapat(a, e); });
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) ac(a); });
      a.addEventListener('blur', function () { kapat(a); });
    });
    /* parmakla gezerken renk ekranın ortasındaki satıra gelir */
    if (fare.matches) return;
    var ist = 0, kartlar = isler;
    function ortadaki() {
      ist = 0; var m = innerHeight * .46, satir = [], d = 1e9;
      kartlar.forEach(function (a) { var r = (a.querySelector('.ac') || a).getBoundingClientRect(), u = Math.abs((r.top + r.bottom) / 2 - m); if (r.bottom < 0 || r.top > innerHeight) return; if (u < d - 6) { d = u; satir = [a]; } else if (Math.abs(u - d) <= 6) satir.push(a); });
      kartlar.forEach(function (a) { var ol = satir.indexOf(a) >= 0 && d < innerHeight * .34; if (ol !== a.classList.contains('renkli')) (ol ? ac : kapat)(a); });
    }
    addEventListener('scroll', function () { if (!ist) ist = requestAnimationFrame(ortadaki); }, { passive: true }); ortadaki();
  })();
})();
