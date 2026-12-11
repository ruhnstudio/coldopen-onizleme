/* Cold Open Studio · sürüm 8 */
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
  var ince = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (ince) H.classList.add('ince');

  /* Kırılım ya da hareket ayarı değişince sayfa yeniden kurulur (kurulumların hepsi kipe bağlı: DOM taşıma,
     kelime bölme, kırılıma göre video kaynağı, Lenis). Yeniden kurulurken okunan yer kaybolmaz:
     bölüm ve bölüm içi oran oturum belleğine yazılır, açılış atlanır, aynı yere dönülür. */
  var KONUM = 'co-konum';
  var konumSon = null, donus = null;
  try {
    var kz = sessionStorage.getItem(KONUM);
    if (kz) { sessionStorage.removeItem(KONUM); kz = JSON.parse(kz); if (kz && typeof kz.i === 'number') donus = kz; }
  } catch (e) {}
  function yenidenKur() {
    try { if (konumSon) sessionStorage.setItem(KONUM, JSON.stringify(konumSon)); } catch (e) {}
    location.reload();
  }
  function dinle(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }
  var esik = matchMedia('(min-width: 900px)');
  var masaustu = esik.matches;
  dinle(esik, function () { if (esik.matches !== masaustu) yenidenKur(); });
  // hizmet önizlemesi yalnız 1200 px ve üstünde kurulur (görseller önizleme kutusuna taşınır)
  var genis = matchMedia('(min-width: 1200px)');
  var genisIlk = genis.matches;
  dinle(genis, function () { if (ince && !sakin && genis.matches !== genisIlk) yenidenKur(); });
  var rm = matchMedia('(prefers-reduced-motion: reduce)');
  var rmIlk = rm.matches;
  dinle(rm, function () { if (rm.matches !== rmIlk) yenidenKur(); });

  var hash = location.hash && location.hash !== '#acilis';
  if (!hash && !donus) { window.scrollTo(0, 0); }

  var gsapVar = !!(window.gsap && window.ScrollTrigger);
  var basladi = false;
  var acildi = false;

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
        } else if (c.nodeType === 1 && c.namespaceURI !== 'http://www.w3.org/2000/svg') yuru(c);
      });
    })(el);
    return out;
  }
  var yukselen = [];
  var mfKelime = [];
  if (gsapVar && !sakin) {
    H.classList.add('gsap-hazir');
    qsa('[data-yuksel]').forEach(function (el) { yukselen.push({ el: el, k: bol(el, true) }); });
    qsa('.mf-s').forEach(function (el) { mfKelime.push({ el: el, k: bol(el, false) }); });
  }
  function hazirEkle(liste) { liste.forEach(function (k) { k.classList.add('hazir'); }); }

  /* ---------- Video yöneticisi ---------- */
  var durdu = false;
  var enFazla = masaustu ? 2 : 1;
  var durdurDugme = qs('.durdur');
  if (durdurDugme) durdurDugme.classList.add('yok');
  var videolar = qsa('video');
  var gorunen = [];
  var filmTimer = null;
  var onizAcik = false;

  function kaynak(v) {
    return v.getAttribute('data-src') || v.getAttribute(masaustu ? 'data-masa' : 'data-tel');
  }
  function posterYukle(v) {
    var p = v.getAttribute('data-poster');
    if (p) { v.setAttribute('poster', p); v.removeAttribute('data-poster'); }
  }
  function yukle(v) {
    if (sakin || v.getAttribute('data-yuklendi')) return;
    var k = kaynak(v);
    if (!k) return;
    posterYukle(v);
    v.setAttribute('data-yuklendi', '1');
    v.preload = 'auto';
    v.src = k;
  }
  function uygun(v) {
    var fk = v.closest('.film-kol');
    if (fk) return acildi && (masaustu ? !!((mo.maske >> filmKollar.indexOf(fk)) & 1) : fk.classList.contains('on'));
    var hk = v.closest('.hz-kanit');
    if (hk) return onizAcik && hk.classList.contains('on');
    return true;
  }
  function hafifYap() {
    // iOS düşük güç gibi: oynatma reddedildi; poster kalır, döngü durur
    H.classList.add('hafif');
    if (filmTimer) { clearInterval(filmTimer); filmTimer = null; }
  }
  function guncelle() {
    if (sakin) return;
    var vh = innerHeight;
    // açılış filmi merceğin (clip-path) arkasındadır; küçük mercekte görünürlük oranı eşiğin altına düşer.
    // Bu yüzden film videoları oranla değil, açılış bölümünün ekranda olmasıyla sayılır.
    var uygunlar = videolar.filter(function (v) { return v.closest('.film') ? (mo && mo.gor) : gorunen.indexOf(v) > -1; }).filter(uygun);
    if (durdurDugme) durdurDugme.classList.toggle('yok', uygunlar.length === 0);
    var film = uygunlar.filter(function (v) { return v.closest('.film'); });
    var adaylar = durdu ? [] : film.length ? film : uygunlar.sort(function (a, b) {
      var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return Math.abs(ra.top + ra.height / 2 - vh / 2) - Math.abs(rb.top + rb.height / 2 - vh / 2);
    }).slice(0, enFazla);
    videolar.forEach(function (v) {
      if (adaylar.indexOf(v) > -1) {
        yukle(v);
        if (v.paused && v.getAttribute('data-yuklendi')) {
          var p = v.play();
          if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && v.closest('.film')) hafifYap(); });
        }
      } else if (!v.paused) v.pause();
    });
  }
  if ('IntersectionObserver' in window && !sakin) {
    var yukleIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && uygun(e.target)) yukle(e.target); });
    }, { rootMargin: '60% 0px' });
    var oynaIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var i = gorunen.indexOf(e.target);
        if (e.isIntersecting && i < 0) gorunen.push(e.target);
        if (!e.isIntersecting && i > -1) gorunen.splice(i, 1);
      });
      guncelle();
    }, { threshold: 0.2 });
    videolar.forEach(function (v) {
      yukleIO.observe(v); oynaIO.observe(v);
      v.addEventListener('loadeddata', guncelle);
    });
  }
  if ('IntersectionObserver' in window) {
    var posterIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { posterYukle(e.target); posterIO.unobserve(e.target); } });
    }, { rootMargin: '80% 0px' });
    videolar.forEach(function (v) { if (!v.closest('.film')) posterIO.observe(v); });
  } else { videolar.forEach(posterYukle); }
  if (durdurDugme) durdurDugme.addEventListener('click', function () {
    durdu = !durdu;
    durdurDugme.setAttribute('aria-pressed', durdu ? 'true' : 'false');
    guncelle();
    mercekIste();
  });

  /* ---------- 1 Açılış: açık halka mercek ----------
     Film kahve yüzeyin altında durur. Mercek masaüstünde imleci izler, telefonda süzülür;
     kaydırınca tam ekrana açılır. Halka hiçbir durumda kapanmaz: yay en çok 320 derecedir. */
  var acSec = qs('#acilis');
  var acSahne = qs('.ac-sahne');
  var filmEl = qs('.film');
  var mercek = qs('.mercek');
  var mercekYay = mercek && qs('circle', mercek);
  var acMetin = qs('.ac-metin');
  var acAlt = qs('.ac-alt');
  var filmKollar = qsa('.film-kol');
  var filmAdlar = qsa('.film-ad');
  var h1 = null;
  var acTl = null, acBasladi = false;
  var md = { g: 0, yay: 90, tik: 0 };      // giriş oranı, yay açısı, tık dönüşü
  var mo = { x: 0, y: 0, hx: 0, hy: 0, ic: false, vw: 0, vh: 0, R0: 0, ex: 0, ey: 0, Rs: 0, kol: -1, gor: true, dongu: false, top: 0, engel: [], rk: 1, imza: '', maske: 0 };

  // masaüstünde üç sütunun posteri de gerekir (mercek iki sütunu birden gösterir)
  if (masaustu) filmKollar.forEach(function (k) { var v = qs('video', k); if (v) posterYukle(v); });

  function mercekOlcu() {
    mo.vw = acSahne.clientWidth; mo.vh = acSahne.clientHeight;
    // H1 satırları sahneye göre ölçülür: mercek bunların üstüne binmez, telefonda hemen altına oturur
    var st = acSahne.getBoundingClientRect(), bas = qs('.ac-soru', acSahne), alt = 0;
    mo.engel = [];
    if (bas) {
      var parca = qsa('.k', bas);
      if (!parca.length) parca = [bas];
      parca.map(function (w) { return w.getBoundingClientRect(); })
        .filter(function (r) { return r.width > 0; })
        .sort(function (a, b) { return a.top - b.top; })
        .forEach(function (r) {
          var son = mo.engel[mo.engel.length - 1];
          var t = r.top - st.top, b = r.bottom - st.top, l = r.left - st.left, sag = r.right - st.left;
          if (son && t < son.t + (son.b - son.t) / 2) { son.l = Math.min(son.l, l); son.r = Math.max(son.r, sag); son.b = Math.max(son.b, b); }
          else mo.engel.push({ l: l, t: t, r: sag, b: b });
          alt = Math.max(alt, b);
        });
    }
    if (masaustu) { mo.R0 = Math.min(mo.vw * 0.17, 250); mo.ex = mo.vw * 0.78; mo.ey = mo.vh * 0.48; }
    else {
      mo.R0 = Math.max(90, Math.min(mo.vw * 0.42, (mo.vh - alt - 110) / 2));
      mo.ex = mo.vw * 0.5; mo.ey = Math.max(mo.vh * 0.56, alt + mo.R0 + 30);
    }
    mo.Rs = Math.hypot(mo.vw / 2, mo.vh / 2) + 24;
    mercekIste();
  }
  // imleç başlığa yaklaşınca mercek küçülür (en çok yarıçapın 0,45'ine), yetmezse merkez başlığın dışına itilir
  function kacin(hx, hy) {
    var pay = 26, Rmin = mo.R0 * 0.45, gerek = Rmin + pay, en = Infinity;
    for (var tur = 0; tur < 3; tur++) {
      var qx = 0, qy = 0, ic = null;
      en = Infinity;
      mo.engel.forEach(function (e) {
        var x = clamp(hx, e.l, e.r), y = clamp(hy, e.t, e.b), d = Math.hypot(hx - x, hy - y);
        if (d < en) { en = d; qx = x; qy = y; ic = d < 0.5 ? e : null; }
      });
      if (en >= gerek) break;
      if (ic) hx = ic.r + gerek;                 // satırın içindeyse sağındaki boşluğa
      else { hx = qx + (hx - qx) / en * gerek; hy = qy + (hy - qy) / en * gerek; }
      en = gerek;
    }
    return { x: hx, y: hy, k: clamp(en - pay, Rmin, mo.R0) / mo.R0 };
  }
  function mercekKare(t) {
    mo.dongu = false;
    if (!mo.gor) return;
    var r = acSec.getBoundingClientRect();
    mo.top = acSahne.getBoundingClientRect().top;
    var yol = r.height - mo.vh;
    var p = yol > 0 ? clamp(-r.top / (yol * 0.72), 0, 1) : 0;
    var e = p * p * (3 - 2 * p);
    // hedef: imleç içerideyse imleç, değilse ev konumunda hafif süzülme (videolar durdurulduysa süzülme de durur)
    var suz = durdu ? 0 : 1;
    var hx = mo.ex + Math.sin(t / 1900) * (masaustu ? 14 : 6) * suz;
    var hy = mo.ey + Math.cos(t / 2300) * (masaustu ? 10 : 6) * suz;
    var hk = 1;
    var imlecte = mo.ic && acildi;
    if (imlecte) {
      hx = mo.hx; hy = mo.hy - mo.top;
      var w = clamp(1 - p / 0.25, 0, 1);
      if (w > 0 && mo.engel.length) {
        var kc = kacin(hx, hy);
        hx += (kc.x - hx) * w; hy += (kc.y - hy) * w; hk = 1 - (1 - kc.k) * w;
      }
    }
    mo.x += (hx - mo.x) * 0.12; mo.y += (hy - mo.y) * 0.12;
    mo.rk += (hk - mo.rk) * 0.14;
    var cx = mo.x + (mo.vw / 2 - mo.x) * e;
    var cy = mo.y + (mo.vh / 2 - mo.y) * e;
    var Rb = mo.R0 * md.g * mo.rk;
    var R = Rb + (mo.Rs - Rb) * e;
    filmEl.style.clipPath = p >= 1 ? 'none' : 'circle(' + R.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
    // halka: mercekten 14 px dışarıda, 3 px kalem
    var s = (R + 14) / 50;
    mercek.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px) rotate(' + (-25 + md.tik + e * 80).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')';
    mercekYay.style.strokeWidth = (3 / s).toFixed(3);
    mercekYay.style.strokeDasharray = md.yay.toFixed(1) + ' ' + (360 - md.yay).toFixed(1);
    mercek.style.opacity = md.g <= 0 ? 0 : clamp(1 - (p - 0.7) / 0.22, 0, 1);
    if (acildi) {
      acMetin.style.opacity = clamp(1 - p / 0.3, 0, 1);
      acAlt.style.opacity = clamp(1 - p / 0.2, 0, 1);
      if (p > 0.03) acSec.classList.add('oynandi');
    }
    // masaüstü: yalnız merceğin değdiği sütunların videosu yüklenir ve oynar
    if (masaustu) {
      var maske = 0;
      [0, 0.29, 0.58, 1].forEach(function (b, i, a) { if (i < 3 && cx + R > b * mo.vw && cx - R < a[i + 1] * mo.vw) maske |= 1 << i; });
      if (maske !== mo.maske) { mo.maske = maske; guncelle(); }
    }
    // film etiketleri yalnız film tam açılınca görünür (yarım, kesik etiket olmaz)
    filmEl.classList.toggle('acik', acildi && p >= 0.97);
    // masaüstü: mercek bir filmden ötekine geçince halka bir tık döner
    if (masaustu && acildi && p < 0.5) {
      var kol = cx < mo.vw * 0.29 ? 0 : (cx < mo.vw * 0.58 ? 1 : 2);
      if (mo.kol > -1 && kol !== mo.kol) tikAt();
      mo.kol = kol;
    }
    // döngü yalnız değişen bir şey varken sürer: mercek hedefe varınca (imleç duruyorsa, film tam açıksa) uyur;
    // imleç, kaydırma, yeniden boyutlanma ve zamanlı hareketler yeniden uyandırır
    var imza = filmEl.style.clipPath + '|' + mercek.style.transform + '|' + mercek.style.opacity + '|' + mercekYay.style.strokeDasharray;
    var ayni = imza === mo.imza;
    mo.imza = imza;
    if ((suz && !imlecte && p < 1) || !ayni) mercekIste();
  }
  function mercekIste() { if (!mo.dongu && mo.gor) { mo.dongu = true; requestAnimationFrame(mercekKare); } }
  var tikHedef = 0;
  function tikAt() {
    tikHedef += 25;
    gsap.to(md, { tik: tikHedef, duration: 0.55, ease: 'back.out(2.2)', overwrite: 'auto', onUpdate: mercekIste });
  }
  // telefon: sahneler sırayla döner, her dönüşte halka bir tık atar
  function filmSonraki() {
    var i = filmKollar.indexOf(qs('.film-kol.on'));
    var yeni = filmKollar[(i + 1) % filmKollar.length];
    var v = qs('video', yeni); if (v) posterYukle(v);
    filmKollar.forEach(function (k) { k.classList.toggle('on', k === yeni); });
    tikAt();
    guncelle();
  }
  function bitir() {
    if (acildi) return;
    acildi = true;
    H.classList.add('acildi');
    if (h1) { hazirEkle(h1.k); h1.el.classList.add('ciz'); }
    if (!sakin && gsapVar && !masaustu && filmKollar.length > 1 && !filmTimer) {
      filmTimer = setInterval(function () { if (!document.hidden && mo.gor && !durdu && scrollY < innerHeight * 0.5) filmSonraki(); }, 4600);
    }
    guncelle();
  }
  function hizliAc() {
    if (acildi) return;
    if (acTl) { acBasladi = true; acTl.progress(1); }
    bitir();
  }
  function mercekKur() {
    h1 = yukselen.filter(function (y) { return y.el.classList.contains('ac-soru'); })[0] || null;
    if (sakin || !gsapVar || !acSec || !filmEl || !mercek) { bitir(); return; }
    mercekOlcu();
    mo.x = mo.ex; mo.y = mo.ey;
    addEventListener('resize', mercekOlcu);
    if (ince) {
      addEventListener('mousemove', function (e) {
        if (!mo.ic && acildi) acSec.classList.add('oynandi');
        mo.ic = true; mo.hx = e.clientX; mo.hy = e.clientY;
        mercekIste();
      }, { passive: true });
      document.addEventListener('mouseleave', function () { mo.ic = false; mercekIste(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { mo.gor = es[0].isIntersecting; mercekIste(); guncelle(); }).observe(acSec);
    }
    addEventListener('scroll', mercekIste, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mercekOlcu);
    if (hash || donus) { md.g = 1; md.yay = 320; bitir(); mercekIste(); return; }

    if (h1) h1.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 45 : i * 25) + 'ms'; });
    // telefonda film ilk boyamada yerindedir (yalnız halka çizilir): tarayıcı ilk kareyi en büyük öge sayar, sonradan dönen sahne süreyi şişirmez
    if (!masaustu) { md.g = 1; md.yay = 0; }
    acTl = gsap.timeline({ paused: true, onComplete: bitir, onUpdate: mercekIste });
    acTl.to(md, { g: 1, duration: masaustu ? 1 : 0.8, ease: 'power3.out' }, 0)
      .to(md, { yay: 320, duration: masaustu ? 1.05 : 0.85, ease: 'power2.out' }, 0.12)
      .add(function () { if (h1) { hazirEkle(h1.k); h1.el.classList.add('ciz'); } }, 0.2);
    mercekIste();

    var hazir = { yazi: false, poster: false };
    var t0 = performance.now();
    function dene() {
      if (acBasladi) return;
      var t = performance.now() - t0;
      if ((hazir.yazi && hazir.poster && t > 120) || t > 1600) { acBasladi = true; acTl.play(); return; }
      requestAnimationFrame(dene);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { hazir.yazi = true; }); else hazir.yazi = true;
    var v0 = qs('.film-kol.on video');
    var im = new Image();
    im.onload = im.onerror = function () { hazir.poster = true; };
    im.src = v0 ? (v0.getAttribute('poster') || '') : '';
    if (!v0 || !v0.getAttribute('poster')) hazir.poster = true;
    requestAnimationFrame(dene);

    // emniyet
    setTimeout(function () { if (!acildi) hizliAc(); }, 6000);
    var atla = function () { if (window.scrollY > 8) { hizliAc(); removeEventListener('scroll', atla); } };
    addEventListener('scroll', atla, { passive: true });
    addEventListener('keydown', function k(e) { if (/^(PageDown|ArrowDown|End| |Tab)$/.test(e.key)) { hizliAc(); removeEventListener('keydown', k); } });
    addEventListener('hashchange', hizliAc);
  }

  /* ---------- WhatsApp: tür düğmeleri (yalnız iletişim) ---------- */
  var WA = 'https://wa.me/905403120661';
  var MESAJ = {
    '': 'Merhaba, Cold Open sitesinden yazıyorum. İşimizi anlatmak istiyorum.',
    restoran: 'Merhaba, Cold Open sitesinden yazıyorum. Restoranımız için çekim ve içerik düşünüyoruz; mekanı ve işimizi anlatmak istiyorum.',
    otel: 'Merhaba, Cold Open sitesinden yazıyorum. Otelimiz için çekim ve içerik düşünüyoruz; tesisi ve sezon planımızı anlatmak istiyorum.',
    emlak: 'Merhaba, Cold Open sitesinden yazıyorum. Projemiz için film ve fotoğraf çekimi düşünüyoruz; projeyi ve yerini anlatmak istiyorum.',
    atolye: 'Merhaba, Cold Open sitesinden yazıyorum. Atölyelerimizi ya da uzmanlık alanımızı anlatan videolar düşünüyoruz; işimizi anlatmak istiyorum.',
    web: 'Merhaba, Cold Open sitesinden yazıyorum. Markamız için web sitesi düşünüyoruz; işimizi ve şimdiki sitemizi anlatmak istiyorum.',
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

  /* ---------- Üst şerit rengi ---------- */
  var ust = qs('.ust');
  var kesitler = qsa('[data-ust]');
  function ustRenk() {
    var y = 30, renk = 'transparent', a = false;
    kesitler.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (basladi && esik.matches === masaustu && genis.matches === genisIlk) konumSon = (i === 0 && scrollY < 40) ? null : { i: i, o: (y - r.top) / r.height };
        renk = el.getAttribute('data-ust');
        a = el.hasAttribute('data-acik');
        // kapı açılmadan plaka hâlâ önceki zemindedir
        if (el.classList.contains('plaka') && H.classList.contains('kapili') && !el.classList.contains('acik')) {
          renk = getComputedStyle(el).getPropertyValue('--onceki').trim() || renk;
          a = renk.toUpperCase() !== '#26211D' && renk.toUpperCase() !== '#1B1714';
        }
      }
    });
    // hareketli kipte açılış yapışkandır: film şeridin altına kadar uzanır; şerit düz, yarı saydam kahve olur
    // (kahve zeminde görünmez, filmin üstünde menü okunur kalır: en açık karede karşıtlık yaklaşık 4,6:1)
    if (renk === 'transparent' && scrollY > 24) renk = H.classList.contains('gsap-hazir') ? 'rgba(38,33,29,.72)' : '#26211D';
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
        ustRenk();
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

  /* ---------- Bölüm girişleri ---------- */
  function girisler() {
    if (sakin || !gsapVar) return;
    yukselen.forEach(function (y) {
      if (y.el.classList.contains('ac-soru')) return;
      y.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 40 : 0) + 'ms'; });
      ScrollTrigger.create({ trigger: y.el, start: 'top 88%', once: true, onEnter: function () { hazirEkle(y.k); } });
    });
    // manifesto: kelime kelime yanar; çipler kelimelerin arasında büyüyerek girer
    var tum = [];
    mfKelime.forEach(function (m) { tum = tum.concat(m.k); });
    qsa('.mf .cip').forEach(function (c) {
      ScrollTrigger.create({ trigger: c, start: 'top 90%', once: true,
        onEnter: function () { gsap.fromTo(c, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: 'power3.out' }); } });
    });
    if (tum.length) {
      if (masaustu) {
        gsap.to(tum, { opacity: 1, ease: 'none', duration: 0.5, stagger: 0.1,
          scrollTrigger: { trigger: '.mf', start: 'top 78%', end: 'bottom 58%', scrub: 0.5 } });
      } else {
        mfKelime.forEach(function (m) {
          ScrollTrigger.create({ trigger: m.el, start: 'top 88%', once: true,
            onEnter: function () { gsap.to(m.k, { opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power1.out' }); } });
        });
      }
    }
    // nasıl: dört çizgi çizilir
    qsa('.adimlar li').forEach(function (li) {
      ScrollTrigger.create({ trigger: li, start: 'top 88%', once: true, onEnter: function () { li.classList.add('gorundu'); } });
    });
    // perde başlıkları: numaranın yanındaki çizgi çizilir
    qsa('.perde-bas').forEach(function (b) {
      ScrollTrigger.create({ trigger: b, start: 'top 86%', once: true, onEnter: function () { b.classList.add('gorundu'); } });
    });
    // vitrin: kareler alttan açılır
    qsa('.vt-medya').forEach(function (m, i) {
      gsap.set(m, { clipPath: 'inset(100% 0 0 0)' });
      gsap.to(m, { clipPath: 'inset(0% 0 0 0)', duration: 1, delay: masaustu ? i * 0.12 : 0, ease: 'power3.out',
        scrollTrigger: { trigger: m, start: 'top 88%', once: true } });
    });
    // web: masaüstü ekranı soldan açılır, telefon yerine oturur
    var masa = qs('.ol-is-masa'), tel = qs('.ol-is-tel');
    if (masa && tel) {
      gsap.fromTo(masa, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none',
        scrollTrigger: { trigger: '.ol-is', start: 'top 88%', end: 'top 40%', scrub: 0.4 } });
      gsap.fromTo(tel, { y: 70 }, { y: 0, ease: 'none',
        scrollTrigger: { trigger: '.ol-is', start: 'top 95%', end: 'top 30%', scrub: 0.4 } });
    }
    // ölçüm ayracı ve alt bilgi işareti
    var ay = qs('.ol-ayrac');
    if (ay) {
      gsap.set(ay, { clipPath: 'inset(0 -40% 100% -40%)' });
      gsap.to(ay, { clipPath: 'inset(0 -40% 0% -40%)', duration: 1.1, ease: 'power2.out', scrollTrigger: { trigger: ay, start: 'top 80%', once: true } });
    }
  }

  /* ---------- Perde 1 Film: aynı üç kare, iki sıra ----------
     Ziyaretçi sırayı kendi kurar: "Sırayı çevir" düğmesi, ok tuşları ya da sürükleme. Cümle dizilime bağlıdır:
     1-2-3 ve 3-2-1 için sayfadaki iki cümle; öteki dizilimlerde cümle alanı boş kalır, yalnız rakam dizisi yazılır.
     Hareketli kipte sahne yapışır (CSS sticky) ve ziyaretçi dokunmadıysa kaydırma sırayı bir kez çevirir.
     Sakin kipte hareket yok, düğme ve tuşlar yine çalışır. Betiksiz kipte iki cümle de durağan yazılır. */
  function siraKur() {
    var sec = qs('.sira');
    if (!sec) return;
    var liste = qs('.sira-kareler', sec), k = qsa('.sira-k', sec), s1 = qs('.sira-s1', sec), s2 = qs('.sira-s2', sec),
      son = qs('.sira-son', sec), sozler = qs('.sira-sozler', sec), dugme = qs('.sira-cevir', sec), duyuru = qs('.sira-duyuru', sec);
    if (!liste || k.length < 3 || !s1 || !s2 || !son || !sozler || !dugme) return;
    var hareketli = !sakin && gsapVar;
    var canli = hareketli && innerHeight >= (masaustu ? 560 : 640);
    var dizilim = k.slice(), elle = false;

    // görseller bölüme bir ekran kala istenir ve çözülür: kareler boş kutu olarak açılmaz
    var gorseller = qsa('img', liste);
    function onYukle() { gorseller.forEach(function (im) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); }); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { onYukle(); io.disconnect(); } }, { rootMargin: '100% 0px' }).observe(sec);
    }

    var s3 = document.createElement('p'), s3k = document.createElement('span');
    s3.className = 'sira-s sira-s3'; s3k.className = 'kunye';
    s3.appendChild(s3k); sozler.appendChild(s3);
    sec.classList.add('etkin');
    if (canli) sec.classList.add('canli');
    dugme.hidden = false;
    k.forEach(function (li, i) {
      li.setAttribute('data-no', String(i + 1));
      li.tabIndex = 0;
      li.setAttribute('aria-describedby', 'sira-ipucu');
      var im = qs('img', li); if (im) im.draggable = false;
    });
    function anahtar() { return dizilim.map(function (li) { return li.getAttribute('data-no'); }); }
    function sozYaz(duyur) {
      var a = anahtar(), key = a.join('');
      var hangi = key === '123' ? s1 : (key === '321' ? s2 : s3);
      s3k.textContent = a.join(' · ');
      [s1, s2, s3].forEach(function (x) { x.classList.toggle('on', x === hangi); });
      dugme.classList.toggle('dondu', key === '321');
      if (duyur && duyuru) {
        var ku = qs('.kunye', hangi).textContent;
        duyuru.textContent = (ku + ' ' + hangi.textContent.slice(ku.length)).replace(/\s+/g, ' ').trim();
      }
    }
    // yeni dizilime geçiş: önce ölç, DOM'u sırala, sonra farkı sıfıra indir (hareketli kipte)
    function diz(yeni) {
      var odak = document.activeElement;
      var ilk = k.map(function (li) { return li.getBoundingClientRect(); });
      if (gsapVar) { gsap.killTweensOf(k, 'x,y'); gsap.set(k, { x: 0, y: 0 }); }
      dizilim = yeni;
      dizilim.forEach(function (li) { liste.appendChild(li); });
      if (odak && odak !== document.activeElement && k.indexOf(odak) > -1) odak.focus({ preventScroll: true });
      if (hareketli) k.forEach(function (li, i) {
        var r = li.getBoundingClientRect();
        var dx = ilk[i].left - r.left, dy = ilk[i].top - r.top;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) gsap.fromTo(li, { x: dx, y: dy }, { x: 0, y: 0, duration: 0.75, ease: 'power3.inOut', overwrite: 'auto' });
      });
      sozYaz(elle);
    }
    function komsuyla(li, yon) {
      var i = dizilim.indexOf(li), j = i + yon;
      if (j < 0 || j >= dizilim.length) return;
      var y = dizilim.slice();
      y[i] = y[j]; y[j] = li;
      elle = true; diz(y);
    }
    dugme.addEventListener('click', function () { elle = true; diz(dizilim.slice().reverse()); });
    k.forEach(function (li) {
      li.addEventListener('keydown', function (e) {
        // yatay dizilimde sol/sağ, telefonun dikey diziliminde yukarı/aşağı
        var yon = masaustu ? (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0) : (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
        if (!yon || e.target !== li) return;
        e.preventDefault();
        komsuyla(li, yon);
      });
    });
    // sürükleme: yalnız yatay dizilimde (telefonda dikey sürükleme sayfayı kaydırır)
    if (masaustu && gsapVar && window.PointerEvent) {
      sec.classList.add('surukle');
      var tut = null;
      liste.addEventListener('pointerdown', function (e) {
        var li = e.target.closest && e.target.closest('.sira-k');
        if (!li || e.button) return;
        tut = { li: li, x0: e.clientX, id: e.pointerId, oynadi: false };
      });
      addEventListener('pointermove', function (e) {
        if (!tut || e.pointerId !== tut.id) return;
        var dx = e.clientX - tut.x0;
        if (!tut.oynadi) {
          if (Math.abs(dx) < 8) return;
          tut.oynadi = true;
          tut.li.classList.add('tutuldu');
          gsap.killTweensOf(tut.li, 'x,y');
          try { tut.li.setPointerCapture(tut.id); } catch (er) {}
        }
        gsap.set(tut.li, { x: dx, y: 0 });
      });
      var birak = function (e) {
        if (!tut || e.pointerId !== tut.id) return;
        var t = tut; tut = null;
        t.li.classList.remove('tutuldu');
        if (!t.oynadi) return;
        var r = t.li.getBoundingClientRect(), orta = r.left + r.width / 2, j = 0;
        var oteki = dizilim.filter(function (x) { return x !== t.li; });
        oteki.forEach(function (o) { var q = o.getBoundingClientRect(); if (orta > q.left + q.width / 2) j++; });
        oteki.splice(j, 0, t.li);
        elle = true; diz(oteki);
      };
      addEventListener('pointerup', birak);
      addEventListener('pointercancel', birak);
    }
    sozYaz(false);
    if (!canli) return;
    gsap.set(k, { clipPath: 'inset(0 0 100% 0)' });
    gsap.set(sozler, { autoAlpha: 0 });
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 55%', once: true } })
      .to(k, { clipPath: 'inset(0 0 0% 0)', duration: 0.7, stagger: 0.22, ease: 'power3.out' })
      .to(sozler, { autoAlpha: 1, duration: 0.6, ease: 'power2.out' }, '-=0.3');
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom',
      onUpdate: function (st) {
        var pr = st.progress;
        if (!elle) {
          var hedef = pr > 0.4 ? '321' : '123';
          if (anahtar().join('') !== hedef) diz(pr > 0.4 ? k.slice().reverse() : k.slice());
        }
        son.classList.toggle('var', pr > 0.6);
        son.classList.toggle('ciz', pr > 0.68);
      } });
  }

  /* ---------- Perde halkası: dört perde boyunca açık halka dolar (en çok 320°, kapanmaz) ----------
     Üst şeritte durur; yanında perdenin sırası ve adı yazar, tıklanınca o perdenin başına gider. */
  function perdeHalkaKur() {
    var kap = qs('.perdeler'), hl = qs('.perde-halka');
    if (!kap || !hl || sakin || !gsapVar) return;
    var yay = qs('.ph-yay', hl), ad = qs('.ph-ad', hl), perdeler = qsa('.perde', kap);
    function yaz(i) {
      var b = qs('h2', perdeler[i]);
      var isim = b ? b.textContent.replace(/\s+/g, ' ').trim().replace(/\.$/, '') : '';
      ad.textContent = (i + 1) + ' / ' + perdeler.length + ' · ' + isim;
      hl.setAttribute('href', '#' + perdeler[i].id);
      hl.setAttribute('aria-label', 'Perde ' + ad.textContent);
    }
    yaz(0);
    ScrollTrigger.create({ trigger: kap, start: 'top 55%', end: 'bottom 45%',
      onToggle: function (st) { hl.classList.toggle('var', st.isActive); },
      onUpdate: function (st) { yay.style.strokeDasharray = (320 * st.progress).toFixed(1) + ' 360'; } });
    perdeler.forEach(function (pr, i) {
      ScrollTrigger.create({ trigger: pr, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (st) { if (st.isActive) yaz(i); } });
    });
  }

  /* ---------- Hizmetler: imleci izleyen önizleme (yalnız masaüstü, ince imleç) ---------- */
  function onizlemeKur() {
    var kutu = qs('.onizleme'), ic = qs('.oniz-ic'), liste = qs('.hz-liste'), satirlar = qsa('.hz');
    if (!kutu || !liste || !satirlar.length || !genisIlk || !ince || sakin || !('IntersectionObserver' in window)) return;
    var figs = [], kuruldu = false;
    var y = 0, hy = 0, aktif = -1, dongu = false, kondu = false;
    function kur() {
      if (kuruldu) return;
      kuruldu = true;
      satirlar.forEach(function (s) { var f = qs('.hz-kanit', s); figs.push(f); if (f) ic.appendChild(f); });
    }
    // kutu listenin sağındaki ayrılmış sütunda durur; yatayda sabittir, dikeyde imleci izler ve listenin dışına taşmaz
    function kare() {
      var lr = liste.getBoundingClientRect();
      var W = kutu.offsetWidth, B = kutu.offsetHeight;
      var tx = lr.right - W;
      var ustS = Math.max(lr.top, 80), altS = Math.min(lr.bottom, innerHeight - 8);
      var ty = clamp(hy - B / 2, ustS, Math.max(ustS, altS - B));
      // listenin görünen kısmı kutudan kısaysa kutu listenin altındaki içeriğe taşar: o sürece gösterilmez
      if (aktif > -1) kutu.classList.toggle('var', !!figs[aktif] && altS - ustS >= B);
      if (!kondu) { y = ty; kondu = true; }
      y += (ty - y) * 0.16;
      kutu.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      if (aktif > -1 || Math.abs(ty - y) > 0.5) requestAnimationFrame(kare); else dongu = false;
    }
    function ac(i) {
      kur();
      aktif = i;
      onizAcik = i > -1;
      figs.forEach(function (f, j) { if (f) f.classList.toggle('on', i === j); });
      kutu.classList.toggle('var', i > -1 && !!figs[i]);
      var v = i > -1 && figs[i] && qs('video', figs[i]);
      if (v) yukle(v);
      guncelle();
      if (!dongu) { dongu = true; requestAnimationFrame(kare); }
    }
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { kur(); io.disconnect(); } }, { rootMargin: '40% 0px' }).observe(liste);
    var hx = 0;
    satirlar.forEach(function (s, i) {
      s.addEventListener('mouseenter', function (e) { hx = e.clientX; hy = e.clientY; if (aktif < 0) kondu = false; ac(i); });
      s.addEventListener('mousemove', function (e) { hx = e.clientX; hy = e.clientY; }, { passive: true });
    });
    liste.addEventListener('mouseleave', function () { ac(-1); });
    addEventListener('scroll', function () { if (aktif > -1) { var el = document.elementFromPoint(hx, hy); if (!el || !el.closest || !el.closest('.hz')) ac(-1); } }, { passive: true });
  }

  /* ---------- Web kanıtı: sayfa ziyaretçinin cihazında ölçülür ----------
     Sayılar tarayıcının kendi ölçüm arayüzlerinden gelir; ölçülemeyen "yok" yazılır, uydurulmaz. */
  function olcumKur() {
    var sec = qs('.olcum');
    if (!sec || !window.performance || !performance.getEntriesByType) return;
    var el = {}, bi = {};
    qsa('[data-olc]', sec).forEach(function (e) { el[e.getAttribute('data-olc')] = e; });
    qsa('[data-birim]', sec).forEach(function (e) { bi[e.getAttribute('data-birim')] = e; });
    var destek = (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes) || [];
    var lcp = null, cls = 0;
    var lcpVar = destek.indexOf('largest-contentful-paint') > -1;
    var clsVar = destek.indexOf('layout-shift') > -1;
    try {
      // LCP tanımı gereği ilk etkileşimde (kaydırma, dokunma, tuş) kilitlenir
      var kilit = false, kilitle = function () { kilit = true; };
      ['scroll', 'pointerdown', 'keydown'].forEach(function (o) { addEventListener(o, kilitle, { once: true, passive: true, capture: true }); });
      if (lcpVar) new PerformanceObserver(function (l) { var es = l.getEntries(); if (es.length && (!kilit || lcp == null)) { lcp = es[es.length - 1].startTime; yazIste(); } })
        .observe({ type: 'largest-contentful-paint', buffered: true });
      if (clsVar) new PerformanceObserver(function (l) { var once = cls; l.getEntries().forEach(function (e) { if (!e.hadRecentInput) cls += e.value; }); if (cls !== once) yazIste(); })
        .observe({ type: 'layout-shift', buffered: true });
    } catch (e) {}
    // ilk ekranın yükü: sayfa yüklenince bir kez alınır; sonradan tembel yüklenenler sayılmaz
    function topla() {
      var nav = performance.getEntriesByType('navigation')[0];
      var rs = performance.getEntriesByType('resource');
      var akt = 0, govde = 0, video = 0, n = 1, alan = {};
      if (nav) { akt += nav.transferSize || 0; govde += nav.encodedBodySize || 0; }
      rs.forEach(function (r) {
        n++;
        try { alan[new URL(r.name).host] = 1; } catch (e) {}
        var t = r.transferSize || 0, g = r.encodedBodySize || 0;
        if (/\.mp4(\?|$)/.test(r.name)) video += Math.max(t, g);
        else { akt += t; govde += g; }
      });
      var onbellek = akt < govde * 0.5;
      return { onbellek: onbellek, b: onbellek ? govde : akt, video: video, n: n, alan: alan };
    }
    var ilk = null;
    function ilkAl() { setTimeout(function () { if (!ilk) { ilk = topla(); yazIste(); } }, 400); }
    if (document.readyState === 'complete') ilkAl(); else addEventListener('load', ilkAl);
    function sayi(x, hane) { return x.toLocaleString('tr-TR', { minimumFractionDigits: hane, maximumFractionDigits: hane }); }
    function yaz() {
      var fcpE = performance.getEntriesByName('first-contentful-paint')[0];
      var sn = lcp != null ? lcp : (fcpE ? fcpE.startTime : null);
      if (sn != null) {
        el.lcp.textContent = sayi(sn / 1000, 2);
        bi.lcp.textContent = lcp != null ? 'saniye · en büyük öge (LCP)' : 'saniye · ilk çizim (FCP)';
      } else { el.lcp.textContent = 'yok'; bi.lcp.textContent = 'bu tarayıcı ölçmüyor'; }

      var o = ilk || topla();
      var onbellek = o.onbellek, b = o.b, video = o.video, n = o.n, alan = o.alan;
      if (b > 0) {
        el.kb.textContent = Math.round(b / 1024).toLocaleString('tr-TR');
        bi.kb.textContent = 'KB · video hariç' + (onbellek ? ' · önbellekten' : '') + (video > 0 ? ' · video ' + sayi(video / 1048576, 1) + ' MB' : '');
      } else { el.kb.textContent = 'yok'; bi.kb.textContent = 'bu tarayıcı ölçmüyor'; }
      el.istek.textContent = String(n);
      var alanSay = Object.keys(alan).length;
      bi.istek.textContent = alanSay <= 1 ? 'istek · hepsi bu alan adından' : 'istek · ' + alanSay + ' alan adından';
      if (clsVar) { el.cls.textContent = sayi(cls, 2); bi.cls.textContent = 'puan · sıfır en iyisi'; }
      else { el.cls.textContent = 'yok'; bi.cls.textContent = 'bu tarayıcı ölçmüyor'; }
    }
    var gorunur = false, bekliyor = false;
    function yazIste() {
      if (!gorunur || bekliyor) return;
      bekliyor = true;
      requestAnimationFrame(function () { bekliyor = false; yaz(); });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { gorunur = es[0].isIntersecting; if (gorunur) yaz(); }, { rootMargin: '20% 0px' }).observe(sec);
    } else { gorunur = true; addEventListener('load', yaz); }
  }

  /* ---------- Kimlik: yatay seri (yalnız masaüstü; ötekilerde yerel yatay kaydırma) ---------- */
  function seriKur() {
    var sec = qs('.seri'), serit = qs('.seri-serit');
    if (!sec || !serit || sakin || !gsapVar || !masaustu || innerHeight < 560) return;
    function kay() { return Math.max(0, serit.offsetWidth - sec.clientWidth); }
    function boy() { sec.style.setProperty('--seri-boy', Math.round(innerHeight + kay() * 0.5) + 'px'); }
    boy();
    ScrollTrigger.addEventListener('refreshInit', boy);
    gsap.to(serit, { x: function () { return -kay(); }, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true } });
  }

  /* ---------- Alt bilgi: saat ve işaretin tek tıkı ---------- */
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
    if (!f || !('IntersectionObserver' in window)) { if (f) f.classList.add('gorundu'); return; }
    new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { f.classList.add('gorundu'); io.disconnect(); }
    }, { threshold: 0.4 }).observe(f);
  }

  /* ---------- İmleç: açılabilen medya üstünde "aç" ---------- */
  function imlecKur() {
    if (!ince || sakin) return;
    var im = qs('.imlec');
    if (!im) return;
    addEventListener('mousemove', function (e) {
      im.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      var h = e.target.closest && e.target.closest('.vt-is');
      im.classList.toggle('var', !!h);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { im.classList.remove('var'); });
    addEventListener('scroll', function () { im.classList.remove('var'); }, { passive: true });
  }

  /* ---------- Lenis (yalnız masaüstü) ---------- */
  var lenis = null;
  function lenisKur(cb) {
    if (!masaustu || sakin || !gsapVar) { cb(); return; }
    var bitti = false;
    var son = function () { if (!bitti) { bitti = true; cb(); } };
    var s = document.createElement('script');
    s.src = 'vendor/lenis.min.js';
    s.onload = function () {
      try {
        lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true });
        lenis.on('scroll', function () { if (window.ScrollTrigger) ScrollTrigger.update(); });
        gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
        gsap.ticker.lagSmoothing(0);
      } catch (e) { lenis = null; }
      son();
    };
    s.onerror = son;
    setTimeout(son, 2500);
    document.head.appendChild(s);
  }

  /* ---------- Bağlantılar ---------- */
  function baglantilar() {
    qsa('a[href^="#"]').forEach(function (a) {
      if (a.getAttribute('href') === '#icerik') return;
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');   // perde halkasının adresi perdeye göre değişir
        if (!id || id.length < 2) return;
        var hedef = qs(id);
        if (!hedef) return;
        e.preventDefault();
        hizliAc();
        if (lenis) lenis.scrollTo(hedef, { offset: 0, duration: 1.2 });
        else hedef.scrollIntoView({ behavior: sakin ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Vitrin: telefonda yatay kaydırma izi (kaçıncı kartta olduğunu gösteren üç çizgi) ---------- */
  function vitrinIzKur() {
    var liste = qs('.vt-liste'), iz = qs('.vt-iz');
    if (!liste || !iz || masaustu) return;
    var cizgiler = qsa('i', iz);
    function guncelle() {
      var kalan = liste.scrollWidth - liste.clientWidth;
      var n = cizgiler.length;
      var k = kalan > 0 ? Math.round(liste.scrollLeft / kalan * (n - 1)) : 0;
      cizgiler.forEach(function (c, j) { c.classList.toggle('on', j === k); });
    }
    liste.addEventListener('scroll', function () { requestAnimationFrame(guncelle); }, { passive: true });
    guncelle();
  }

  /* ---------- Başlat ---------- */
  function basla() {
    if (gsapVar) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    siraKur();
    seriKur();
    vitrinIzKur();
    kapilarKur();
    girisler();
    perdeHalkaKur();
    onizlemeKur();
    olcumKur();
    kapanisKur();
    imlecKur();
    baglantilar();
    addEventListener('scroll', function () { requestAnimationFrame(ustRenk); }, { passive: true });
    ustRenk();
    if (hash) {
      var h = qs(location.hash);
      if (h) setTimeout(function () { h.scrollIntoView(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 60);
    }
    mercekKur();
    // kırılım değişimiyle yeniden kurulduysa okunan yere dön
    if (donus && kesitler[donus.i]) setTimeout(function () {
      if (gsapVar) ScrollTrigger.refresh();
      var kr = kesitler[donus.i].getBoundingClientRect();
      var hedefY = Math.max(0, Math.round(kr.top + scrollY + clamp(donus.o, 0, 1) * kr.height - 30));
      if (lenis) lenis.scrollTo(hedefY, { immediate: true, force: true }); else window.scrollTo(0, hedefY);
      if (gsapVar) ScrollTrigger.update();
      ustRenk();
    }, 80);
    var m = /[?&]tur=([a-z]+)/.exec(location.search);
    if (m) turSec(m[1]);
    basladi = true;
    if (gsapVar) {
      addEventListener('load', function () { ScrollTrigger.refresh(); });
      // sayfa boyu sonradan değişirse (yazı tipi, geç yüklenen görsel) tetikleyiciler yeniden ölçülür
      if (window.ResizeObserver) {
        var sonBoy = document.documentElement.scrollHeight, bz = null;
        new ResizeObserver(function () {
          var b = document.documentElement.scrollHeight;
          if (Math.abs(b - sonBoy) < 4) return;
          sonBoy = b; clearTimeout(bz);
          bz = setTimeout(function () { ScrollTrigger.refresh(); }, 200);
        }).observe(document.body);
      }
    }
  }
  lenisKur(basla);

  // emniyet: betik yarıda kalırsa her şey görünür olsun
  setTimeout(function () { if (!basladi) { H.classList.add('guvenli'); bitir(); } }, 8000);
})();
