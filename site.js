/* Cold Open Studio · sürüm 6 */
(function () {
  'use strict';
  var H = document.documentElement;
  var qs = function (s, k) { return (k || document).querySelector(s); };
  var qsa = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); };

  try { history.scrollRestoration = 'manual'; } catch (e) {}

  var conn = navigator.connection || {};
  var sakin = /[?&]sabit=1/.test(location.search) ||
    matchMedia('(prefers-reduced-motion: reduce)').matches || conn.saveData === true;
  if (sakin) H.classList.add('sakin');
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) H.classList.add('ince');

  var masaustu = matchMedia('(min-width: 900px)').matches;
  var esik = matchMedia('(min-width: 900px)');
  var esikIlk = esik.matches;
  var esikDinle = function () { if (esik.matches !== esikIlk) location.reload(); };
  if (esik.addEventListener) esik.addEventListener('change', esikDinle); else esik.addListener(esikDinle);

  var rm = matchMedia('(prefers-reduced-motion: reduce)');
  var rmIlk = rm.matches;
  var rmDinle = function () { if (rm.matches !== rmIlk) location.reload(); };
  if (rm.addEventListener) rm.addEventListener('change', rmDinle); else if (rm.addListener) rm.addListener(rmDinle);

  var hash = location.hash && location.hash !== '#acilis';
  if (!hash) { window.scrollTo(0, 0); }

  /* ---------- Video yöneticisi ---------- */
  var durdu = false;
  var enFazla = masaustu ? 2 : 1;
  var durdurDugme = qs('.durdur');
  if (durdurDugme) durdurDugme.classList.add('yok');
  var videolar = qsa('video');
  var gorunen = [];

  function kaynak(v) {
    return v.getAttribute('data-src') || v.getAttribute(masaustu ? 'data-masa' : 'data-tel');
  }
  function yukle(v) {
    if (sakin || v.getAttribute('data-yuklendi')) return;
    var k = kaynak(v);
    if (!k) return;
    v.setAttribute('data-yuklendi', '1');
    v.preload = 'auto';
    v.src = k;
  }
  function uygun(v) {
    var kt = v.closest('.katman');
    if (kt && !(kt.classList.contains('on') || kt.classList.contains('son'))) return false;
    var kn = v.closest('.kanit');
    if (kn && v.closest('.h-pencere') && !kn.classList.contains('on')) return false;
    return true;
  }
  function durdurGoster() {
    if (durdurDugme) durdurDugme.classList.toggle('yok', gorunen.length === 0);
  }
  function guncelle() {
    if (sakin) return;
    durdurGoster();
    var vh = innerHeight;
    var adaylar = durdu ? [] : gorunen.filter(function (v) { return uygun(v) && !v.hasAttribute('data-hep'); }).sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.abs(ra.top + ra.height / 2 - vh / 2) - Math.abs(rb.top + rb.height / 2 - vh / 2);
    }).slice(0, enFazla);
    if (!durdu) gorunen.forEach(function (v) { if (v.hasAttribute('data-hep') && adaylar.indexOf(v) < 0) adaylar.push(v); });
    videolar.forEach(function (v) {
      if (adaylar.indexOf(v) > -1) {
        yukle(v);
        if (v.paused && v.getAttribute('data-yuklendi')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      } else if (!v.paused) v.pause();
    });
  }
  if ('IntersectionObserver' in window && !sakin) {
    var yukleIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { if (uygun(e.target)) yukle(e.target); } });
    }, { rootMargin: '100% 0px' });
    var oynaIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = gorunen.indexOf(e.target);
        if (e.isIntersecting && i < 0) gorunen.push(e.target);
        if (!e.isIntersecting && i > -1) gorunen.splice(i, 1);
      });
      guncelle();
    }, { threshold: 0.25 });
    videolar.forEach(function (v) { yukleIO.observe(v); oynaIO.observe(v); });
  }
  function posterYukle(v) {
    var p = v.getAttribute('data-poster');
    if (p) { v.setAttribute('poster', p); v.removeAttribute('data-poster'); }
  }
  if ('IntersectionObserver' in window) {
    var posterIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { posterYukle(e.target); posterIO.unobserve(e.target); } });
    }, { rootMargin: '100% 0px' });
    videolar.forEach(function (v) { if (!v.closest('.katman')) posterIO.observe(v); });
  } else { videolar.forEach(posterYukle); }
  if (durdurDugme) durdurDugme.addEventListener('click', function () {
    durdu = !durdu;
    durdurDugme.textContent = durdu ? 'Videoları oynat' : 'Videoları durdur';
    durdurDugme.setAttribute('aria-label', durdu ? 'Videoları oynat' : 'Videoları durdur');
    durdurDugme.setAttribute('aria-pressed', durdu ? 'true' : 'false');
    guncelle();
  });

  /* ---------- Tür seçimi ---------- */
  var WA = 'https://wa.me/905403120661';
  var VARSAYILAN_MESAJ = 'Merhaba, Cold Open sitesinden yazıyorum.';
  // künye, WhatsApp ön metni ve vaka sırası (12_DONUSUM, 11 §3.5); vaka numaraları V1..V6
  var TURLER = {
    restoran: { kunye: 'Danış · gastronomi filmi', sira: [5, 3, 1, 6, 4, 2],
      mesaj: 'Merhaba, restoranımız için yazıyorum.' },
    otel: { kunye: 'Ruins Luxury Resort · havadan kıyı', sira: [3, 1, 6, 4, 5, 2],
      mesaj: 'Merhaba, otelimiz için yazıyorum.' },
    emlak: { kunye: 'Grand Blanco Villaları · Sunset Vision Group', sira: [4, 3, 5, 6, 1, 2],
      mesaj: 'Merhaba, projemiz için yazıyorum.' },
    atolye: { kunye: 'Sunset Social Club · atölye içeriği', sira: [2, 1, 5, 6, 3, 4],
      mesaj: 'Merhaba, atölyemiz için yazıyorum.' },
    uzaktan: { kunye: 'Dough &amp; Beef · site', sira: [5, 2, 6, 1, 3, 4],
      mesaj: 'Merhaba, başka şehirden yazıyorum.' }
  };
  var turDugmeler = qsa('.tur');
  var turMini = qsa('.tur-mini');
  var katmanlar = qsa('.katman');
  var kunyeEl = qs('.s1-kunye');
  var waMetin = qs('.wa-metin');
  var waBaglar = qsa('[data-wa]');
  var vakaKap = qs('.vakalar');
  var vakalar = qsa('.vaka', vakaKap);
  var gecerli = 'restoran';
  var secildi = false;
  var timer = null;
  var bekleyenSira = null;

  function waYaz(mesaj) {
    var href = WA + '?text=' + encodeURIComponent(mesaj);
    waBaglar.forEach(function (a) { a.setAttribute('href', href); });
    if (waMetin) waMetin.textContent = mesaj;
  }
  function siraUygula(tur) {
    var sira = TURLER[tur].sira;
    vakalar.forEach(function (v) {
      var n = parseInt(v.className.match(/\bv(\d)\b/)[1], 10);
      var i = sira.indexOf(n);
      v.style.order = String(i);
      var no = qs('.vaka-sira', v);
      if (no) no.textContent = '0' + (i + 1) + ' / 06';
    });
    if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
  }
  function islerEkranda() {
    var el = qs('#isler');
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  }
  function siraIstegi(tur) {
    bekleyenSira = tur;
    if (!islerEkranda()) { siraUygula(tur); bekleyenSira = null; }
  }
  function kunyeYaz(metin) {
    if (!kunyeEl || kunyeEl.innerHTML === metin) return;
    if (sakin) { kunyeEl.innerHTML = metin; return; }
    kunyeEl.classList.add('degis');
    setTimeout(function () { kunyeEl.innerHTML = metin; kunyeEl.classList.remove('degis'); }, 220);
  }
  function goster(tur, kullaniciSecti) {
    if (!TURLER[tur]) return;
    var yeni = katmanlar.filter(function (k) { return k.getAttribute('data-tur') === tur; })[0];
    var eski = qs('.katman.on');
    if (yeni && yeni !== eski) {
      katmanlar.forEach(function (k) { k.classList.remove('son'); });
      if (eski) { eski.classList.remove('on'); eski.classList.add('son'); }
      var v = qs('video', yeni); if (v) { posterYukle(v); yukle(v); }
      yeni.classList.add('on');
      setTimeout(function () { if (eski) eski.classList.remove('son'); guncelle(); }, sakin ? 0 : 760);
      guncelle();
    }
    gecerli = tur;
    turDugmeler.forEach(function (b) {
      var a = b.getAttribute('data-tur') === tur;
      b.classList.toggle('gecerli', a);
      b.setAttribute('aria-pressed', a ? 'true' : 'false');
    });
    kunyeYaz(TURLER[tur].kunye);
    if (kullaniciSecti) uygula(tur);
  }
  function uygula(tur) {
    secildi = true;
    if (timer) { clearInterval(timer); timer = null; }
    turMini.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tur') === tur ? 'true' : 'false'); });
    waYaz(TURLER[tur].mesaj);
    siraIstegi(tur);
  }
  function sonraki() {
    var sira = turDugmeler.map(function (b) { return b.getAttribute('data-tur'); });
    goster(sira[(sira.indexOf(gecerli) + 1) % sira.length], false);
  }
  function donguBaslat() {
    if (sakin || secildi || timer) return;
    timer = setInterval(function () { if (!document.hidden && s1Gorunur) sonraki(); }, 4500);
  }
  var s1Gorunur = true;
  turDugmeler.forEach(function (b) {
    b.setAttribute('aria-pressed', b.classList.contains('gecerli') ? 'true' : 'false');
    b.addEventListener('click', function () { goster(b.getAttribute('data-tur'), true); });
  });
  turMini.forEach(function (b) {
    b.addEventListener('click', function () { goster(b.getAttribute('data-tur'), true); });
  });
  var s1 = qs('#acilis');
  if ('IntersectionObserver' in window && s1) {
    new IntersectionObserver(function (es) { s1Gorunur = es[0].isIntersecting; }, { threshold: 0.2 }).observe(s1);
  }
  // İşler ekrandan çıkınca bekleyen sıra uygulanır (kullanıcı kaydırırken oynatılmaz)
  var islerEl = qs('#isler');
  if ('IntersectionObserver' in window && islerEl) {
    new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting && bekleyenSira) { siraUygula(bekleyenSira); bekleyenSira = null; }
    }).observe(islerEl);
  }
  waYaz(VARSAYILAN_MESAJ);

  /* ---------- Açılış kapısı ---------- */
  var perde = qs('.perde');
  var halka = qs('.acilis-halka');
  var halkaYay = halka && qs('circle', halka);
  var acildi = false;
  var HYP = function () { return Math.hypot(innerWidth, innerHeight) / 2 + 20; };

  function bitir() {
    if (acildi) return;
    acildi = true;
    H.classList.add('acildi');
    setTimeout(function () { qsa('.katman video').forEach(posterYukle); }, 600);
    donguBaslat();
    guncelle();
  }
  function hizliAc() { if (!acildi) { if (window.gsap) gsap.killTweensOf(perde); bitir(); } }

  function kapiyiBaslat() {
    if (sakin || !perde || !halkaYay || !window.gsap) { bitir(); return; }
    if (hash) { bitir(); return; }
    var t0 = performance.now();
    var parca = { yazi: 0, poster: 0, video: 0 };
    var v0 = qs('.katman.on video');
    document.fonts && document.fonts.ready.then(function () { parca.yazi = 1; });
    var im = new Image();
    im.onload = im.onerror = function () { parca.poster = 1; };
    im.src = v0 ? v0.getAttribute('poster') : '';
    if (v0) {
      yukle(v0);
      var vok = function () { parca.video = 1; };
      v0.addEventListener('loadeddata', vok, { once: true });
      v0.addEventListener('error', vok, { once: true });
    } else { parca.video = 1; }
    var gosterilen = 0;
    var acik = false;
    function kare() {
      if (acildi || acik) return;
      var t = performance.now() - t0;
      var gercek = parca.yazi * 0.2 + parca.poster * 0.3 + parca.video * 0.5;
      gosterilen += (gercek - gosterilen) * 0.12;
      var uzunluk = 127 + (452 - 127) * clamp(gosterilen, 0, 1);
      halkaYay.style.strokeDasharray = uzunluk + ' 509';
      if (t >= 900 && (gercek >= 1 || t >= 2500)) { acik = true; ac(); return; }
      requestAnimationFrame(kare);
    }
    function ac() {
      halkaYay.style.strokeDasharray = '452 509';
      var o = { p: 0 };
      var r0 = 37;
      gsap.to(o, {
        p: 1, duration: 0.9, ease: 'power3.in',
        onUpdate: function () {
          var r = r0 + o.p * o.p * HYP();
          perde.style.setProperty('--r', r + 'px');
          halka.style.transform = 'scale(' + (r / r0) + ')';
          halka.style.opacity = String(1 - clamp((o.p - 0.55) / 0.35, 0, 1));
        },
        onComplete: bitir
      });
    }
    requestAnimationFrame(kare);
    // emniyet
    setTimeout(function () { if (!acildi && !acik) { acik = true; ac(); } }, 7000);
    setTimeout(function () { if (!acildi) { if (window.gsap) gsap.killTweensOf(o0); bitir(); } }, 10000);
    var o0 = {};
    var atla = function () { if (window.scrollY > 8) { hizliAc(); removeEventListener('scroll', atla); } };
    addEventListener('scroll', atla, { passive: true });
    addEventListener('keydown', function k(e) { if (/^(PageDown|ArrowDown|End| |Tab)$/.test(e.key)) { hizliAc(); removeEventListener('keydown', k); } });
    addEventListener('hashchange', hizliAc);
  }

  /* ---------- Üst şerit rengi ---------- */
  var ust = qs('.ust');
  var plakalar = [];
  function ustRenk() {
    var y = 36, renk = 'transparent', a = false;
    plakalar.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { var s = p.f(); renk = s[0]; a = s[1]; }
    });
    ust.classList.toggle('acik', a);
    ust.style.setProperty('--ustbg', renk);
  }

  /* ---------- Uzaktan: iris geçişi (clip-path, pin yok) ---------- */
  function irisKur() {
    var sec = qs('#uzaktan'), sah = qs('.uzak-sahne'), hl = qs('.uzak-halka');
    if (sakin || !sec || !sah) return;
    var bekle = false;
    function ciz() {
      bekle = false;
      // sahne jeneriğin kuyruğuna taşar (pay); daire bu payın içinde büyür, düz kenar ekrana girmez
      var vh = innerHeight, pay = parseFloat(getComputedStyle(sah).paddingTop) || 0;
      var top = sec.getBoundingClientRect().top + pay;
      var p = clamp((0.85 * vh - top) / (0.7 * vh), 0, 1);
      var e = p * p * (3 - 2 * p);
      var r = e * HYP();
      var cy = Math.max(vh / 2, top + 0.25 * vh) - top + pay;
      if (p >= 1) {
        sah.style.clipPath = 'none';
        hl.style.opacity = '0';
      } else {
        sah.style.clipPath = 'circle(' + r + 'px at 50% ' + cy + 'px)';
        hl.style.top = cy + 'px';
        hl.style.width = hl.style.height = (2 * r) + 'px';
        hl.style.opacity = String(p <= 0 ? 0 : 1 - clamp((p - 0.7) / 0.25, 0, 1));
      }
    }
    function iste() { if (!bekle) { bekle = true; requestAnimationFrame(ciz); } }
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', iste);
    ciz();
  }

  /* ---------- Hizmet kanıt penceresi ---------- */
  function kanitKur() {
    var satirlar = qsa('.hizmet'), kanitlar = qsa('.kanit');
    if (!satirlar.length) return;
    var no = kanitlar.map(function (k) { return parseInt(k.getAttribute('data-i'), 10); });
    if (!masaustu) {
      kanitlar.forEach(function (k, j) { if (satirlar[no[j]]) satirlar[no[j]].appendChild(k); k.classList.add('on'); });
      return;
    }
    // satırın kendi kanıtı yoksa bir önceki satırın görseli kalır
    function kanitIdx(i) {
      var sec = 0;
      no.forEach(function (n, j) { if (n <= i) sec = j; });
      return sec;
    }
    var aktif = -1;
    function ac(i) {
      if (i === aktif || i < 0) return;
      aktif = i;
      var k0 = kanitIdx(i);
      satirlar.forEach(function (s, j) { s.classList.toggle('on', i === j); });
      kanitlar.forEach(function (k, j) { k.classList.toggle('on', k0 === j); });
      var pen = qs('.h-pencere');
      if (pen) { pen.classList.remove('bos'); pen.style.aspectRatio = kanitlar[k0].getAttribute('data-oran') || '4 / 5'; }
      guncelle();
    }
    var bekle = false;
    function olc() {
      bekle = false;
      var orta = innerHeight * 0.5, secim = -1;
      for (var i = 0; i < satirlar.length; i++) {
        var r = satirlar[i].getBoundingClientRect();
        if (r.top <= orta) secim = i;
      }
      if (secim < 0) secim = 0;
      ac(secim);
    }
    function iste() { if (!bekle) { bekle = true; requestAnimationFrame(olc); } }
    satirlar.forEach(function (s, i) {
      s.addEventListener('mouseenter', function () { ac(i); });
      s.addEventListener('focusin', function () { ac(i); });
    });
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', iste);
    olc();
  }

  /* ---------- Başlık girişleri ---------- */
  function girisler() {
    if (sakin || !window.ScrollTrigger || !window.gsap) return;
    qsa('.ac').forEach(function (el) {
      gsap.fromTo(el, { y: 36, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });
  }

  /* ---------- Jenerik: satır satır belirme ---------- */
  function jenerikKur() {
    if (sakin || !window.ScrollTrigger || !window.gsap) return;
    var satirlar = qsa('.j-liste li, .j-alt p');
    gsap.set(satirlar, { opacity: 0, y: 14 });
    satirlar.forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
  }

  /* ---------- Kapanış ---------- */
  function kapanisKur() {
    var f = qs('.kapanis');
    var saatler = qsa('.saat');
    function saatYaz() {
      try {
        var t = '· ' + new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date());
        saatler.forEach(function (e) { e.textContent = t; });
      } catch (e) {}
    }
    if (saatler.length) { saatYaz(); setInterval(saatYaz, 30000); }
    if (sakin || !window.gsap || !('IntersectionObserver' in window)) return;
    var yay = qs('.kapanis-halka circle', f);
    var oynadi = false;
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !oynadi) {
        oynadi = true;
        var o = { u: 452 };
        gsap.timeline().to(o, { u: 509, duration: 0.7, ease: 'power2.inOut', onUpdate: function () { yay.style.strokeDasharray = o.u + ' 509'; } })
          .to(o, { u: 452, duration: 0.7, ease: 'power2.inOut', delay: 0.25, onUpdate: function () { yay.style.strokeDasharray = o.u + ' 509'; } });
      }
    }, { threshold: 0.5 }).observe(f);
  }

  /* ---------- İmleç ---------- */
  function imlecKur() {
    if (!H.classList.contains('ince') || sakin) return;
    var im = qs('.imlec');
    var x = 0, y = 0;
    addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      im.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      var h = e.target.closest && e.target.closest('.vaka-pencere');
      im.classList.toggle('var', !!(h && h.querySelector('video')));
    }, { passive: true });
    document.addEventListener('mouseleave', function () { im.classList.remove('var'); });
  }

  /* ---------- Lenis (yalnız masaüstü) ---------- */
  var lenis = null;
  function lenisKur(cb) {
    if (!masaustu || sakin) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'vendor/lenis.min.js';
    s.onload = function () {
      try {
        lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true });
        lenis.on('scroll', function () { if (window.ScrollTrigger) ScrollTrigger.update(); });
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } catch (e) { lenis = null; }
      cb();
    };
    s.onerror = cb;
    document.head.appendChild(s);
  }

  /* ---------- Bağlantılar ---------- */
  function baglantilar() {
    qsa('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (id === '#icerik' || id.length < 2) return;
      a.addEventListener('click', function (e) {
        var hedef = qs(id);
        if (!hedef) return;
        e.preventDefault();
        hizliAc();
        if (lenis) lenis.scrollTo(hedef, { offset: 0, duration: 1.1 });
        else hedef.scrollIntoView({ behavior: sakin ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Başlat ---------- */
  function basla() {
    if (window.ScrollTrigger && window.gsap) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    plakalar.push({ el: qs('#acilis'), f: function () { return [scrollY > 24 ? '#1B1714' : 'transparent', false]; } });
    plakalar.push({ el: qs('#jenerik'), f: function () { return ['#1B1714', false]; } });
    plakalar.push({ el: qs('#isler'), f: function () { return ['#26211D', false]; } });
    plakalar.push({ el: qs('.uzak-sahne'), f: function () { var s = qs('.uzak-sahne'); return [(sakin || s.style.clipPath === 'none') ? '#256560' : '#1B1714', false]; } });
    plakalar.push({ el: qs('#hizmetler'), f: function () { return ['#E8E6DF', true]; } });
    plakalar.push({ el: qs('#studyo'), f: function () { return ['#1B1714', false]; } });
    plakalar.push({ el: qs('#yazin'), f: function () { return ['#1B1714', false]; } });
    plakalar.push({ el: qs('.kapanis'), f: function () { return ['#BFE8EE', true]; } });
    irisKur();
    kanitKur();
    girisler();
    jenerikKur();
    kapanisKur();
    imlecKur();
    baglantilar();
    addEventListener('scroll', function () { requestAnimationFrame(ustRenk); }, { passive: true });
    ustRenk();
    if (hash) {
      var h = qs(location.hash);
      if (h) setTimeout(function () { h.scrollIntoView(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 60);
    }
    kapiyiBaslat();
    if (sakin) { guncelle(); }
    var m = /[?&]tur=([a-z]+)/.exec(location.search);
    goster(m && TURLER[m[1]] ? m[1] : 'restoran', !!(m && TURLER[m[1]]));
    if (!window.gsap) bitir();
  }
  lenisKur(basla);
})();
