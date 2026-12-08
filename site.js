/* Cold Open Studio · sürüm 7 */
(function () {
  'use strict';
  var H = document.documentElement;
  var qs = function (s, k) { return (k || document).querySelector(s); };
  var qsa = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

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

  var gsapVar = !!(window.gsap && window.ScrollTrigger);
  var basladi = false;

  /* ---------- Kelime bölme (harf yok): maskeli yükselme ve manifesto yanması ---------- */
  function bol(el, maske) {
    var out = [];
    (function yuru(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/([ \t\n]+)/).forEach(function (p) {
            if (!p) return;
            if (/^[ \t\n]+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            if (maske) {
              var i = document.createElement('span');
              w.className = 'k'; i.className = 'k-i'; i.textContent = p;
              w.appendChild(i); out.push(i);
            } else { w.className = 'kelime'; w.textContent = p; out.push(w); }
            frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) yuru(c);
      });
    })(el);
    return out;
  }
  var yukselen = [];   // [{el, kelimeler}]
  var mfKelime = [];
  if (gsapVar && !sakin) {
    H.classList.add('gsap-hazir');
    qsa('[data-yuksel]').forEach(function (el) { yukselen.push({ el: el, k: bol(el, true) }); });
    qsa('.mf-s').forEach(function (el) { mfKelime.push({ el: el, k: bol(el, false) }); });
  }

  /* ---------- Video yöneticisi ---------- */
  var durdu = false;
  var enFazla = masaustu ? 2 : 1;
  var durdurDugme = qs('.durdur');
  if (durdurDugme) durdurDugme.classList.add('yok');
  var videolar = qsa('video');
  var gorunen = [];
  var timer = null;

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
    var cp = v.closest('.cip');
    if (cp && (!masaustu || !cp.classList.contains('canli'))) return false;
    var kn = v.closest('.kanit');
    if (kn && v.closest('.h-pencere') && !(kn.classList.contains('on') || kn.classList.contains('son'))) return false;
    return true;
  }
  function hafifYap() {
    // iOS düşük güç gibi: oynatma reddedildi; poster kalır, döngü durur
    H.classList.add('hafif');
    if (timer) { clearInterval(timer); timer = null; }
  }
  function durdurGoster() {
    if (durdurDugme) durdurDugme.classList.toggle('yok', gorunen.length === 0);
  }
  function guncelle() {
    if (sakin) return;
    durdurGoster();
    var vh = innerHeight;
    var adaylar = durdu ? [] : gorunen.filter(function (v) { return uygun(v); }).sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.abs(ra.top + ra.height / 2 - vh / 2) - Math.abs(rb.top + rb.height / 2 - vh / 2);
    }).slice(0, enFazla);
    videolar.forEach(function (v) {
      if (adaylar.indexOf(v) > -1) {
        yukle(v);
        if (v.paused && v.getAttribute('data-yuklendi')) {
          var p = v.play();
          if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && v.closest('.katman')) hafifYap(); });
        }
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
    videolar.forEach(function (v) {
      yukleIO.observe(v); oynaIO.observe(v);
      v.addEventListener('loadeddata', guncelle);
    });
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

  /* ---------- Açılış sahneleri: daire pencerede dönüş, halka "tık" ---------- */
  var katmanlar = qsa('.katman');
  var halkaSvg = qs('.s1-halka');
  var tikAci = 0;
  var s1Gorunur = true;
  function sahneGoster(i) {
    var yeni = katmanlar[i];
    var eski = qs('.katman.on');
    if (!yeni || yeni === eski) return;
    katmanlar.forEach(function (k) { k.classList.remove('son'); });
    if (eski) { eski.classList.remove('on'); eski.classList.add('son'); }
    var v = qs('video', yeni); if (v) { posterYukle(v); yukle(v); }
    yeni.classList.add('on');
    if (!sakin) setTimeout(sonrakiHazirla, 3200);
    if (halkaSvg && !sakin) { tikAci += 25; halkaSvg.style.transform = 'rotate(' + tikAci + 'deg)'; }
    setTimeout(function () { if (eski) eski.classList.remove('son'); guncelle(); }, sakin ? 0 : 860);
    guncelle();
  }
  // gizli sahnenin posteri geçişten hemen önce iner (açılış yükünü hafif tutar)
  function sonrakiHazirla() {
    var i = katmanlar.indexOf(qs('.katman.on'));
    var v = qs('video', katmanlar[(i + 1) % katmanlar.length]);
    if (v) posterYukle(v);
  }
  function sonrakiSahne() {
    var i = katmanlar.indexOf(qs('.katman.on'));
    sahneGoster((i + 1) % katmanlar.length);
  }
  function donguBaslat() {
    if (sakin || timer) return;
    setTimeout(sonrakiHazirla, 3200);
    timer = setInterval(function () { if (!document.hidden && s1Gorunur) sonrakiSahne(); }, 4500);
  }
  var s1 = qs('#acilis');
  if ('IntersectionObserver' in window && s1) {
    new IntersectionObserver(function (es) { s1Gorunur = es[0].isIntersecting; }, { threshold: 0.2 }).observe(s1);
  }

  /* ---------- WhatsApp: tür düğmeleri (yalnız iletişim) ---------- */
  var WA = 'https://wa.me/905403120661';
  var MESAJ = {
    '': 'Merhaba, Cold Open sitesinden yazıyorum. İşimizi anlatmak istiyorum.',
    restoran: 'Merhaba, Cold Open sitesinden yazıyorum. Restoranımız için çekim ve içerik düşünüyoruz; mekanı ve işimizi anlatmak istiyorum.',
    otel: 'Merhaba, Cold Open sitesinden yazıyorum. Otelimiz için çekim ve içerik düşünüyoruz; tesisi ve sezon planımızı anlatmak istiyorum.',
    emlak: 'Merhaba, Cold Open sitesinden yazıyorum. Projemiz için film ve fotoğraf çekimi düşünüyoruz; projeyi ve yerini anlatmak istiyorum.',
    atolye: 'Merhaba, Cold Open sitesinden yazıyorum. Atölyelerimizi ya da uzmanlık alanımızı anlatan videolar düşünüyoruz; işimizi anlatmak istiyorum.',
    uzaktan: 'Merhaba, Cold Open sitesinden yazıyorum. Başka şehirden yazıyoruz; markamız için site, kimlik ya da kurgu işi düşünüyoruz, durumumuzu anlatmak istiyorum.'
  };
  var turMini = qsa('.tur-mini');
  var waMetin = qs('.wa-metin');
  var waBaglar = qsa('[data-wa]');
  function waYaz(mesaj) {
    var href = WA + '?text=' + encodeURIComponent(mesaj);
    waBaglar.forEach(function (a) { a.setAttribute('href', href); });
    if (waMetin) waMetin.textContent = mesaj;
  }
  function turSec(tur) {
    if (!(tur in MESAJ) || !tur) return;
    turMini.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tur') === tur ? 'true' : 'false'); });
    waYaz(MESAJ[tur]);
  }
  turMini.forEach(function (b) {
    b.addEventListener('click', function () { turSec(b.getAttribute('data-tur')); });
  });
  waYaz(MESAJ['']);

  /* ---------- Açılış: daire pencere, halka, H1 ---------- */
  var acildi = false;
  var acilisTl = null;
  var acilisBasla = null;
  function hazirEkle(liste) { liste.forEach(function (k) { k.classList.add('hazir'); }); }
  function bitir() {
    if (acildi) return;
    acildi = true;
    H.classList.add('acildi');
    var h1 = yukselen.filter(function (y) { return y.el.classList.contains('s1-soru'); })[0];
    if (h1) hazirEkle(h1.k);
    donguBaslat();
    guncelle();
  }
  function hizliAc() {
    if (acildi) return;
    if (acilisTl) { if (acilisBasla) acilisBasla(); acilisTl.progress(1); }
    bitir();
  }
  function acilisKur() {
    var penc = qs('.s1-pencere');
    var yay = halkaSvg && qs('circle', halkaSvg);
    var alt = qs('.s1-alt');
    var h1 = yukselen.filter(function (y) { return y.el.classList.contains('s1-soru'); })[0];
    if (sakin || !gsapVar || !penc || !yay || !h1 || hash) { bitir(); return; }

    var v0 = qs('.katman.on video');
    if (v0) yukle(v0);
    var C = 2 * Math.PI * 48;
    var o = { a: C * 0.25 };
    h1.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 40 : 0) + 'ms'; });

    acilisTl = gsap.timeline({ paused: true, onComplete: bitir });
    acilisTl.fromTo(penc, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(50% at 50% 50%)', duration: masaustu ? 0.9 : 0.7, ease: 'power3.out' })
      .add(function () { halkaSvg.style.opacity = '1'; yay.style.strokeDasharray = o.a + ' ' + (C - o.a); }, '>0.1')
      .to(o, { a: C * 0.889, duration: masaustu ? 1 : 0.8, ease: 'power2.out', onUpdate: function () { yay.style.strokeDasharray = o.a + ' ' + (C - o.a); } }, '>')
      .add(function () { hazirEkle(h1.k); }, '<0.3')
      .to(alt, { opacity: 1, duration: 0.7, ease: 'power2.out' }, '<0.5');

    var basladiTl = false;
    acilisBasla = function () { if (!basladiTl) { basladiTl = true; acilisTl.play(); } };
    var hazir = { yazi: false, poster: false };
    var t0 = performance.now();
    function dene() {
      if (basladiTl) return;
      var t = performance.now() - t0;
      if ((hazir.yazi && hazir.poster && t > 150) || t > 1800) { acilisBasla(); return; }
      requestAnimationFrame(dene);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { hazir.yazi = true; }); else hazir.yazi = true;
    var im = new Image();
    im.onload = im.onerror = function () { hazir.poster = true; };
    im.src = v0 ? (v0.getAttribute('poster') || '') : '';
    if (!im.src) hazir.poster = true;
    requestAnimationFrame(dene);

    // emniyet
    setTimeout(function () { if (!acildi) hizliAc(); }, 7000);
    var atla = function () { if (window.scrollY > 8) { hizliAc(); removeEventListener('scroll', atla); } };
    addEventListener('scroll', atla, { passive: true });
    addEventListener('keydown', function k(e) { if (/^(PageDown|ArrowDown|End| |Tab)$/.test(e.key)) { hizliAc(); removeEventListener('keydown', k); } });
    addEventListener('hashchange', hizliAc);
  }

  /* ---------- Üst şerit rengi ---------- */
  var ust = qs('.ust');
  var kesitler = qsa('[data-ust]');
  function ustRenk() {
    var y = 36, renk = 'transparent', a = false;
    kesitler.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        renk = el.getAttribute('data-ust');
        a = el.hasAttribute('data-acik');
        if (el.id === 'acilis') renk = scrollY > 24 ? '#1B1714' : 'transparent';
      }
    });
    ust.classList.toggle('acik', a);
    ust.style.setProperty('--ustbg', renk);
  }

  /* ---------- Halka kapı: plaka değişimi (clip-path: circle, bir kez, zamanlı) ---------- */
  function kapilarKur() {
    if (sakin || !gsapVar) return;
    H.classList.add('kapili');
    qsa('.plaka').forEach(function (sec) {
      var z = qs('.zemin', sec), hl = qs('.zemin-halka', sec);
      var cocuk = Array.prototype.filter.call(sec.children, function (c) { return c !== z && c !== hl; });
      var bitti = false;
      function son() {
        if (bitti) return;
        bitti = true;
        sec.classList.add('acik');
        gsap.set(cocuk, { clearProps: 'opacity' });
        gsap.set([z, hl], { clearProps: 'all' });
      }
      if (sec.getBoundingClientRect().top < innerHeight * 0.7) { sec.classList.add('acik'); return; }
      ScrollTrigger.create({
        trigger: sec, start: 'top 72%', once: true,
        onEnter: function () {
          var vh = innerHeight;
          if (sec.getBoundingClientRect().top < vh * 0.3) { son(); return; }
          var cy = Math.round(vh * 0.18);
          var R = Math.round(Math.hypot(sec.offsetWidth / 2, vh * 1.1) + 40);
          var dur = masaustu ? 1.1 : 0.7;
          hl.style.width = hl.style.height = (2 * R) + 'px';
          hl.style.marginLeft = hl.style.marginTop = (-R) + 'px';
          hl.style.top = cy + 'px';
          var tl = gsap.timeline({ onComplete: son });
          tl.fromTo(z, { clipPath: 'circle(0px at 50% ' + cy + 'px)' }, { clipPath: 'circle(' + R + 'px at 50% ' + cy + 'px)', duration: dur, ease: 'power2.inOut' }, 0)
            .fromTo(hl, { scale: 0.001, opacity: 1 }, { scale: 1, duration: dur, ease: 'power2.inOut' }, 0)
            .to(hl, { opacity: 0, duration: 0.3, ease: 'none' }, dur * 0.7)
            .to(cocuk, { opacity: 1, duration: 0.6, ease: 'power1.out' }, dur * 0.3);
        }
      });
    });
  }

  /* ---------- Hizmet penceresi: aktif satırın görseli halka maskesiyle değişir ---------- */
  function kanitKur() {
    var satirlar = qsa('.hizmet'), kanitlar = qsa('.kanit');
    if (!satirlar.length) return;
    var no = kanitlar.map(function (k) { return parseInt(k.getAttribute('data-i'), 10); });
    if (!masaustu) {
      kanitlar.forEach(function (k, j) { if (satirlar[no[j]]) satirlar[no[j]].appendChild(k); k.classList.add('on'); });
      return;
    }
    function kanitIdx(i) {
      var sec = 0;
      no.forEach(function (n, j) { if (n <= i) sec = j; });
      return sec;
    }
    var aktif = -1;
    function ac(i) {
      if (i === aktif || i < 0) return;
      aktif = i;
      var yeni = kanitlar[kanitIdx(i)];
      var eski = qs('.kanit.on');
      satirlar.forEach(function (s, j) { s.classList.toggle('on', i === j); });
      if (yeni !== eski) {
        kanitlar.forEach(function (k) { k.classList.remove('son'); });
        if (eski) { eski.classList.remove('on'); eski.classList.add('son'); }
        var v = qs('video', yeni); if (v) { posterYukle(v); yukle(v); }
        yeni.classList.add('on');
        setTimeout(function () { if (eski) eski.classList.remove('son'); guncelle(); }, sakin ? 0 : 1000);
      }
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

  /* ---------- Bölüm girişleri ---------- */
  function girisler() {
    if (sakin || !gsapVar) return;
    // kelime yükselmesi (bir kez)
    yukselen.forEach(function (y) {
      if (y.el.classList.contains('s1-soru')) return;
      y.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 40 : 0) + 'ms'; });
      ScrollTrigger.create({ trigger: y.el, start: 'top 88%', once: true, onEnter: function () { hazirEkle(y.k); } });
    });
    // manifesto: kelime kelime yanar
    var tum = [];
    mfKelime.forEach(function (m) { tum = tum.concat(m.k); });
    // çipler: kelimeler arasında, görününce 0,6 → 1 ölçekle girer; masaüstünde yalnız bir çipin videosu oynar
    var cipler = qsa('.mf .cip');
    cipler.forEach(function (c) {
      ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true,
        onEnter: function () { gsap.fromTo(c, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: 'power3.out' }); } });
    });
    var vc = [];   // video çipleri: {el, lo, hi} kelime dizini aralığı
    if (masaustu && tum.length) {
      mfKelime.forEach(function (m, li) {
        var lo0 = tum.indexOf(m.k[0]), son = tum.indexOf(m.k[m.k.length - 1]);
        var vs = qsa('.cip', m.el).filter(function (c) { return qs('video', c); });
        vs.forEach(function (c, k) {
          var a = lo0 + Math.floor(k * (son - lo0 + 1) / vs.length);
          vc.push({ el: c, lo: a, hi: 0, satir: li, son: son });
        });
      });
      vc.forEach(function (c, k) {
        var sonraki = vc[k + 1];
        var sonSatir = mfKelime[Math.min(c.satir + 1, mfKelime.length - 1)];
        c.hi = sonraki ? sonraki.lo : tum.indexOf(sonSatir.k[sonSatir.k.length - 1]) + 1;
      });
    }
    function cipSec(p) {
      if (!vc.length) return;
      var T = (tum.length - 1) * 0.1 + 0.5, cur = Math.floor(p * T / 0.1);
      var degisti = false;
      vc.forEach(function (c) {
        var on = p > 0 && p < 1 && cur >= c.lo && cur < c.hi;
        if (on !== c.el.classList.contains('canli')) { c.el.classList.toggle('canli', on); degisti = true; }
      });
      if (degisti) guncelle();
    }
    if (tum.length) {
      if (masaustu) {
        gsap.to(tum, { opacity: 1, ease: 'none', duration: 0.5, stagger: 0.1,
          scrollTrigger: { trigger: '.mf', start: 'top 78%', end: 'bottom 58%', scrub: 0.5,
            onUpdate: function (st) { cipSec(st.progress); }, onLeave: function () { cipSec(1); }, onLeaveBack: function () { cipSec(0); } } });
      } else {
        mfKelime.forEach(function (m) {
          ScrollTrigger.create({ trigger: m.el, start: 'top 88%', once: true,
            onEnter: function () { gsap.to(m.k, { opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power1.out' }); } });
        });
      }
    }
    // neden: vurgu sözcüğü buza döner
    ScrollTrigger.create({ trigger: '#neden', start: 'top 45%', once: true, onEnter: function () { qs('#neden').classList.add('vurgulu'); } });
    // nasıl: dört çizgi çizilir
    qsa('.adimlar li').forEach(function (li) {
      ScrollTrigger.create({ trigger: li, start: 'top 88%', once: true, onEnter: function () { li.classList.add('gorundu'); } });
    });
  }

  /* ---------- Jenerik: satır satır belirme ---------- */
  function jenerikKur() {
    if (sakin || !gsapVar) return;
    var satirlar = qsa('.j-liste li, .j-alt p');
    gsap.set(satirlar, { opacity: 0, y: 14 });
    satirlar.forEach(function (el) {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
  }

  /* ---------- Alt bilgi ---------- */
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
    if (!masaustu || sakin || !gsapVar) { cb(); return; }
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
    if (gsapVar) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    kapilarKur();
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
    acilisKur();
    if (sakin) { guncelle(); }
    var m = /[?&]tur=([a-z]+)/.exec(location.search);
    if (m) turSec(m[1]);
    if (!window.gsap) bitir();
    basladi = true;
    if (gsapVar) addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
  lenisKur(basla);

  // emniyet: betik yarıda kalırsa her şey görünür olsun
  setTimeout(function () { if (!basladi) { H.classList.add('guvenli'); bitir(); } }, 9000);
})();
