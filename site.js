/* Cold Open Studio · sürüm 4 */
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

  var hash = location.hash && location.hash !== '#acilis';
  if (!hash) { window.scrollTo(0, 0); }

  /* ---------- Video yöneticisi ---------- */
  var durdu = false;
  var enFazla = masaustu ? 2 : 1;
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
  function guncelle() {
    if (sakin) return;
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
  var durdurDugme = qs('.durdur');
  if (durdurDugme) durdurDugme.addEventListener('click', function () {
    durdu = !durdu;
    durdurDugme.textContent = durdu ? 'Videoları oynat' : 'Videoları durdur';
    durdurDugme.setAttribute('aria-pressed', durdu ? 'true' : 'false');
    guncelle();
  });

  /* ---------- Tür seçimi ---------- */
  var turDugmeler = qsa('.tur');
  var katmanlar = qsa('.katman');
  var kunyeEl = qs('.s1-kunye');
  var waDugme = qs('#wa-dugme');
  var waMetin = qs('.wa-metin');
  var VARSAYILAN = 'Merhaba, Cold Open sitesinden yazıyorum.';
  var VARSAYILAN_ADRES = 'https://wa.me/905403120661?text=Merhaba%2C%20Cold%20Open%20sitesinden%20yaz%C4%B1yorum.';
  var gecerli = 'restoran';
  var secildi = false;
  var timer = null;

  function goster(tur, kullaniciSecti) {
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
      if (a && kunyeEl) {
        var yeniMetin = b.getAttribute('data-kunye');
        if (kunyeEl.innerHTML !== yeniMetin) {
          if (sakin) { kunyeEl.innerHTML = yeniMetin; }
          else { kunyeEl.classList.add('degis'); setTimeout(function () { kunyeEl.innerHTML = yeniMetin; kunyeEl.classList.remove('degis'); }, 220); }
        }
      }
    });
    if (kullaniciSecti) uygula(tur);
  }
  function uygula(tur) {
    var b = turDugmeler.filter(function (x) { return x.getAttribute('data-tur') === tur; })[0];
    var sozcuk = b ? b.getAttribute('data-kelime') : 'mekanım';
    var m = 'Merhaba, Cold Open sitesinden yazıyorum; ' + sozcuk + ' için İlk Sahne hakkında konuşmak istiyorum.';
    if (waMetin) waMetin.textContent = m;
    if (waDugme) waDugme.href = 'https://wa.me/905403120661?text=' + encodeURIComponent(m);
    var kap = qs('.vakalar');
    var vaka = kap && qs('.vaka[data-tur="' + tur + '"]', kap);
    if (vaka && kap.firstElementChild !== vaka) kap.insertBefore(vaka, kap.firstElementChild);
    if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 50);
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
    b.addEventListener('click', function () {
      secildi = true;
      if (timer) { clearInterval(timer); timer = null; }
      goster(b.getAttribute('data-tur'), false);
    });
  });
  var s1 = qs('#acilis');
  if ('IntersectionObserver' in window && s1) {
    new IntersectionObserver(function (es) { s1Gorunur = es[0].isIntersecting; }, { threshold: 0.2 }).observe(s1);
  }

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

  /* ---------- Kapı geçişleri ---------- */
  var panelIlerleme = {};
  function jenerikAyar(panel, p) {
    var disk = qs('.disk', panel), hl = qs('.kapi-halka', panel), kilit = qs('.kilit', panel);
    var r = lerp(14, HYP(), ease(p / 0.5));
    disk.style.setProperty('--r', r + 'px');
    hl.style.opacity = String(1 - clamp((p - 0.18) / 0.22, 0, 1));
    hl.style.transform = 'scale(' + (1 + ease(p / 0.4) * 2) + ')';
    var kp = clamp((p - 0.45) / 0.2, 0, 1);
    kilit.style.opacity = String(kp);
    kilit.style.transform = 'translate(-50%,' + (-50 + (1 - ease(kp)) * 6) + '%)';
    var sp = clamp((p - 0.55) / 0.18, 0, 1);
    qsa('.kose-ic', panel).forEach(function (el, i) {
      var q = clamp(sp * 1.4 - i * 0.12, 0, 1);
      el.style.transform = 'translateY(' + ((1 - ease(q)) * 110) + '%)';
    });
    var hp = clamp((p - 0.72) / 0.16, 0, 1);
    var hk = qs('.ad-hikaye', panel);
    hk.style.opacity = String(hp);
  }
  function kimlikAyar(panel, p) {
    var disk = qs('.disk', panel), hl = qs('.kapi-halka', panel), ust2 = qs('.kimlik-ust', panel);
    disk.style.setProperty('--r', lerp(14, HYP(), ease(p / 0.5)) + 'px');
    hl.style.opacity = String(1 - clamp((p - 0.18) / 0.22, 0, 1));
    hl.style.transform = 'scale(' + (1 + ease(p / 0.4) * 2) + ')';
    var kp = clamp((p - 0.45) / 0.25, 0, 1);
    ust2.style.opacity = String(kp);
    ust2.style.transform = 'translateY(' + (-50 + (1 - ease(kp)) * 8) + '%)';
  }
  function kapilariKur() {
    if (sakin || !window.ScrollTrigger) return;
    var jp = qs('.jenerik-panel'), kp = qs('.kimlik-panel');
    jenerikAyar(jp, 0); kimlikAyar(kp, 0);
    [[jp, jenerikAyar, 'j'], [kp, kimlikAyar, 'k']].forEach(function (x) {
      panelIlerleme[x[2]] = 0;
      ScrollTrigger.create({
        trigger: x[0], start: 'top top', end: 'bottom bottom',
        onUpdate: function (s) { panelIlerleme[x[2]] = s.progress; x[1](x[0], s.progress); ustRenk(); },
        onRefresh: function (s) { panelIlerleme[x[2]] = s.progress; x[1](x[0], s.progress); }
      });
      // başlangıçta panel zaten geçilmişse (örn. #hash) durumu kur
    });
    plakalar.push({ el: jp, f: function () { return panelIlerleme.j > 0.45 ? ['#BFE8EE', true] : ['#26211D', false]; } });
    plakalar.push({ el: kp, f: function () { return panelIlerleme.k > 0.45 ? ['#E8E6DF', true] : ['#256560', false]; } });
  }

  /* ---------- Hizmet kanıt penceresi ---------- */
  function kanitKur() {
    var satirlar = qsa('.hizmet'), kanitlar = qsa('.kanit');
    if (!satirlar.length) return;
    if (!masaustu) {
      kanitlar.forEach(function (k, i) { if (satirlar[i]) satirlar[i].appendChild(k); k.classList.add('on'); });
      return;
    }
    function ac(i) {
      satirlar.forEach(function (s, j) { s.classList.toggle('on', i === j); });
      kanitlar.forEach(function (k, j) { k.classList.toggle('on', i === j); });
      guncelle();
    }
    satirlar.forEach(function (s, i) {
      s.addEventListener('mouseenter', function () { ac(i); });
      s.addEventListener('focusin', function () { ac(i); });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) ac(satirlar.indexOf(e.target)); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      satirlar.forEach(function (s) { io.observe(s); });
    }
    if (!sakin) satirlar.forEach(function (s) { s.style.opacity = s.classList.contains('on') ? '1' : '.45'; });
    // opaklık sınıfa bağlı
    var st = document.createElement('style');
    st.textContent = '@media (min-width:900px){.js:not(.sakin) .hizmet{opacity:.6}.js:not(.sakin) .hizmet.on{opacity:1}}';
    document.head.appendChild(st);
    satirlar.forEach(function (s) { s.style.opacity = ''; });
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

  /* ---------- Kapanış ---------- */
  function kapanisKur() {
    var f = qs('.kapanis');
    var saat = qs('.saat');
    function saatYaz() {
      try {
        saat.textContent = '· ' + new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date());
      } catch (e) {}
    }
    if (saat) { saatYaz(); setInterval(saatYaz, 30000); }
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
    var jp = qs('.jenerik-panel');
    plakalar.push({ el: qs('#acilis'), f: function () { return ['transparent', false]; } });
    plakalar.push({ el: qs('#isler'), f: function () { return ['#26211D', false]; } });
    plakalar.push({ el: qs('#hizmetler'), f: function () { return ['#256560', false]; } });
    plakalar.push({ el: qs('.kimlik-ic'), f: function () { return ['#E8E6DF', true]; } });
    plakalar.push({ el: qs('#yazin'), f: function () { return ['#1B1714', false]; } });
    plakalar.push({ el: qs('.kapanis'), f: function () { return ['#BFE8EE', true]; } });
    kapilariKur();
    kanitKur();
    girisler();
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
    goster('restoran', false);
    if (!window.gsap) bitir();
  }
  lenisKur(basla);
})();
