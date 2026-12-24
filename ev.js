/* Cold Open · ana sürüm. Açılış buz halkası buz.js, işler şeridi serit3b.js, ziyaretçi açılışı acilisin.js içindedir */
(function () {
  'use strict';
  var H = document.documentElement;
  var surum = ((document.currentScript || {}).src || '').split('?')[1] || '';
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
  var rm = matchMedia('(prefers-reduced-motion: reduce)');
  var rmIlk = rm.matches;
  dinle(rm, function () { if (rm.matches !== rmIlk) yenidenKur(); });

  // "#sen=Marka" paylaşım bağlantısıdır: seçici değildir, acilisin.js okur
  var senBag = /^#sen=/.test(location.hash);
  var hash = location.hash && location.hash !== '#acilis';
  if (!hash && !donus) { window.scrollTo(0, 0); }

  var gsapVar = !!(window.gsap && window.ScrollTrigger);
  var basladi = false;
  var acildi = false;
  // açılış vuruşu: 1 tam ekran oynuyor, 2 halkaya daralıyor, 0 yok ya da bitti
  var vurus = H.classList.contains('kesitli') && !sakin ? qs('.ac-kesit video') : null;
  var vurusHal = vurus ? 1 : 0;
  if (!vurus) H.classList.remove('kesitli');

  /* ---------- Kelime bölme (harf yok): maskeli yükselme ---------- */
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
  if (gsapVar && !sakin) {
    H.classList.add('gsap-hazir');
    if (qs('.pe-yol')) H.classList.add('kagitli');
    qsa('[data-yuksel]').forEach(function (el) { yukselen.push({ el: el, k: bol(el, true) }); });
  }
  function hazirEkle(liste) { liste.forEach(function (k) { k.classList.add('hazir'); }); }

  /* ---------- Video yöneticisi ---------- */
  var durdu = false;
  var seritGorunur = false;   // işler sahnesi kendi filmlerini yönetir, durdur düğmesi orada da görünür
  var enFazla = masaustu ? 2 : 1;
  var durdurDugme = qs('.durdur');
  if (durdurDugme) durdurDugme.classList.add('yok');
  var videolar = qsa('video').filter(function (v) { return !v.closest('.ac-kesit') && !v.closest('.sr-kesme'); });
  var gorunen = [];
  var filmTimer = null;

  function kaynak(v) {
    return v.getAttribute('data-src') || v.getAttribute(masaustu ? 'data-masa' : 'data-tel');
  }
  function posterYukle(v) {
    // telefonda dikey poster varsa o kullanılır
    var ad = !masaustu && v.hasAttribute('data-poster-tel') ? 'data-poster-tel' : 'data-poster';
    var p = v.getAttribute(ad);
    if (p) { v.setAttribute('poster', p); v.removeAttribute('data-poster'); v.removeAttribute('data-poster-tel'); }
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
    if (fk) return (acildi || (buz && vurusHal !== 1)) && fk.classList.contains('on');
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
    if (durdurDugme) durdurDugme.classList.toggle('yok', uygunlar.length === 0 && !seritGorunur);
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
  var acAd = qs('.ac-ad');                 // halkadaki işin adı: halkayı izler
  var acIsler = qsa('.ac-is');             // sözün altındaki dört iş; sırası film kolonlarının sırasıdır
  var filmKollar = qsa('.film-kol');
  var filmAdlar = qsa('.film-ad');
  // açılış filmleri kesittir: etiket o an ekrandaki işin adını yazar (data-kunye: [[başlangıç sn, ad], ...])
  filmKollar.forEach(function (kol) {
    var v = qs('video', kol), ad = qs('.film-ad', kol), plan = [];
    try { plan = JSON.parse(kol.getAttribute('data-kunye') || '[]'); } catch (e) { plan = []; }
    if (!v || !ad || !plan.length) return;
    kol._yaz = function () {
      var t = v.currentTime || 0, i = 0;
      for (var j = 0; j < plan.length; j++) if (t >= plan[j][0] - 0.04) i = j;
      if (ad.textContent !== plan[i][1]) ad.textContent = plan[i][1];
      if (acAd && kol.classList.contains('on') && acAd.textContent !== plan[i][1]) { acAd.textContent = plan[i][1]; mo.adW = 0; }
    };
    if (v.requestVideoFrameCallback) {
      var kare = function () { kol._yaz(); v.requestVideoFrameCallback(kare); };
      v.requestVideoFrameCallback(kare);
    } else v.addEventListener('timeupdate', kol._yaz);
  });
  // kaydırırken etiket üst şeridin altına girerse çekilir; logo ve menüyle üst üste binmez (jüri raporu 02, madde 4)
  if (window.IntersectionObserver && filmAdlar.length) {
    var adGozcu = new IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) { g.target.classList.toggle('ust-alti', g.intersectionRatio < 1 && g.boundingClientRect.top < 90); });
    }, { rootMargin: '-72px 0px 0px 0px', threshold: [0, 1] });
    filmAdlar.forEach(function (ad) { adGozcu.observe(ad); });
  }
  var h1 = null;
  var duzYol = qs('.ac-halka path');
  var delik = 0.62;                         // film deliğinin dış yarıçapa oranı: logo halkasında 0,62, buz erirken 0,741
  var buz = null, buzTuval = qs('.buz'), buzT = 0, buzSon = 0, tekme = 9;   // buz halkası, geçen süre (sn), son kare, son vuruştan bu yana
  var afisler = filmKollar.map(function () { return null; });
  var acTl = null, acBasladi = false;
  var md = { g: 0, yay: 90, tik: 0 };      // giriş oranı, yay açısı, tık dönüşü
  var mo = { x: 0, y: 0, hx: 0, hy: 0, ic: false, vw: 0, vh: 0, R0: 0, ex: 0, ey: 0, Rs: 0, kol: -1, gor: true, dongu: false, top: 0, engel: [], rk: 1, imza: '', soz: false, adW: 0, kutu: null };

  // kelime değişince beklemesin: dört filmin durağan karesi baştan gelir
  filmKollar.forEach(function (k) { var v = qs('video', k); if (v) posterYukle(v); });

  function mercekOlcu() {
    mo.vw = acSahne.clientWidth; mo.vh = acSahne.clientHeight;
    // H1 satırları sahneye göre ölçülür: mercek bunların üstüne binmez, telefonda hemen altına oturur
    var st = acSahne.getBoundingClientRect(), bas = qs('.ac-soru', acSahne), alt = 0;
    mo.engel = [];
    if (bas) {
      var parca = qsa('.k', bas);
      if (!parca.length) parca = [bas];
      var soz = !masaustu && qs('.ac-soz', acSahne);
      if (soz) parca = parca.concat([soz]);      // telefonda halka alt satırın da altına oturur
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
    var ey = qs('.ac-eylem', acSahne);
    mo.yazi = masaustu && mo.engel.length && ey ? { r: Math.max.apply(null, mo.engel.map(function (g) { return g.r; })) + 24, t: mo.engel[0].t - 24, b: ey.getBoundingClientRect().bottom - st.top + 28 } : null;
    if (masaustu) { mo.R0 = Math.min(mo.vw * 0.17, 250); mo.ex = mo.vw * 0.78; mo.ey = mo.vh * 0.48; }
    else {
      mo.R0 = Math.max(90, Math.min(mo.vw * 0.42, (mo.vh - alt - 110) / 2));
      mo.ex = mo.vw * 0.5; mo.ey = Math.max(mo.vh * 0.56, alt + mo.R0 + 30);
    }
    if (buz) {
      // yerleşim halkanın dış ölçüsüne göre kurulur; film deliği bunun delik katıdır
      var dis = masaustu ? (buz.duz ? Math.min(mo.vw * 0.235, mo.vh * 0.42, 470) : Math.min(mo.vw * 0.214, mo.vh * 0.37, 410)) : Math.max(110, Math.min(mo.vw * 0.437, (mo.vh - alt - 96) / 2));
      mo.R0 = dis * delik;
      mo.ex = mo.vw * (masaustu ? 0.744 : 0.5);
      mo.ey = masaustu ? mo.vh * 0.501 : Math.max(mo.vh * 0.554, alt + dis + 22);
      acSec.style.setProperty('--r', dis.toFixed(0) + 'px');
      acSec.style.setProperty('--mx', mo.ex.toFixed(0) + 'px');
      acSec.style.setProperty('--my', mo.ey.toFixed(0) + 'px');
      buz.boy(mo.vw, mo.vh);
    }
    mo.Rs = Math.hypot(mo.vw / 2, mo.vh / 2) + 24;
    // film kutusu: masaüstünde sahnenin tamamı, telefonda üst şeridin altındaki dikey kare
    var fv = qs('.film-kol video', acSahne);
    mo.kutu = fv ? { x: fv.offsetLeft + fv.offsetWidth / 2, y: fv.offsetTop + fv.offsetHeight / 2, w: fv.offsetWidth, h: fv.offsetHeight } : null;
    filmKollar.forEach(function (k) { if (mo.kutu) k.style.transformOrigin = mo.kutu.x + 'px ' + mo.kutu.y + 'px'; });
    mo.adW = 0;
    mercekIste();
  }
  // imleç başlığa yaklaşınca mercek küçülür (en çok yarıçapın 0,45'ine), yetmezse merkez başlığın dışına itilir
  function kacin(hx, hy) {
    var pay = buz ? 12 : 26, kat = buz ? 1 / delik : 1, Rmin = mo.R0 * (buz ? 0.62 : 0.45), gerek = Rmin * kat + pay, en = Infinity;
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
    return { x: hx, y: hy, k: clamp((en - pay) / kat, Rmin, mo.R0) / mo.R0 };
  }
  // Film halkaya bağlıdır: halka nereye giderse kare de oraya gider ve deliği tam doldurur; kaydırınca tam ekrana büyür.
  // Halka giderken içerik bir nefes geride kalır (en çok 14 px), pencere derinliği verir.
  function filmTasi(cx, cy, R, p, e) {
    var k = mo.kutu;
    if (!k) return;
    var gx = clamp((mo.ex - cx) * 0.05, -14, 14) * (1 - e), gy = clamp((mo.ey - cy) * 0.05, -14, 14) * (1 - e);
    var yw = Math.max(cx - Math.max(0, cx - R), Math.min(mo.vw, cx + R) - cx) + 15 * (1 - e);
    var yh = Math.max(cy - Math.max(0, cy - R), Math.min(mo.vh, cy + R) - cy) + 15 * (1 - e);
    var s = Math.max(yw / (k.w / 2), Math.min(1, yh / (k.h / 2)));
    var fx = kar(cx + gx, k.x, e) - k.x, fy = kar(cy + gy, k.y, e) - k.y;
    var d = p >= 1 ? 'none' : 'translate(' + fx.toFixed(1) + 'px,' + fy.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    filmKollar.forEach(function (f) { if (f.classList.contains('on') || f.classList.contains('eski')) f.style.transform = d; });
  }
  // işin adı halkanın altında durur, ekrandan taşmaz
  function adTasi(cx, cy, dis, p) {
    if (!acAd) return;
    if (!mo.adW) mo.adW = acAd.offsetWidth;
    var x = masaustu ? cx + dis * 0.62 : cx - mo.adW / 2, y = cy + dis * (masaustu ? 0.9 : 1) + (masaustu ? 0 : 8);
    x = clamp(x, 20, mo.vw - mo.adW - 24); y = Math.min(y, mo.vh - (masaustu ? 76 : 74));
    acAd.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    acAd.style.opacity = acildi ? sn(1 - p / 0.06) : 0;
  }
  function mercekKare(t) {
    mo.dongu = false;
    if (!mo.gor) return;
    var r = acSec.getBoundingClientRect();
    mo.top = acSahne.getBoundingClientRect().top;
    // mercek açılışın ilk dörtte birinde tam açılır; kısa bir duruştan sonra Pafta kağıdı üstüne gelir (ölçüler ev.css .kagitli)
    var p = clamp(-r.top / (r.height * (masaustu ? 0.2595 : 0.247)), 0, 1);
    var e = p * p * (3 - 2 * p);
    // hedef: imleç içerideyse imleç, değilse ev konumunda hafif süzülme (videolar durdurulduysa süzülme de durur)
    var suz = durdu ? 0 : 1;
    var hx = mo.ex + Math.sin(t / 1900) * (masaustu ? 14 : 6) * suz;
    var hy = mo.ey + Math.cos(t / 2300) * (masaustu ? 10 : 6) * suz;
    var hk = 1;
    if (buz) { buzKare(t, r, p, hx, hy); return; }
    var imlecte = mo.ic && acildi && !mo.soz;
    if (imlecte) {
      hx = mo.hx; hy = mo.hy - mo.top;
      var w = clamp(1 - p / 0.25, 0, 1);
      if (w > 0 && mo.engel.length) {
        var kc = kacin(hx, hy);
        hx += (kc.x - hx) * w; hy += (kc.y - hy) * w; hk = 1 - (1 - kc.k) * w;
      }
      if (w > 0 && buz && buz.duz) hy = Math.max(hy, (mo.R0 * hk / delik + 74) * w + hy * (1 - w));   // halka menünün üstüne çıkmaz
    }
    mo.x += (hx - mo.x) * 0.12; mo.y += (hy - mo.y) * 0.12;
    mo.rk += (hk - mo.rk) * 0.14;
    var cx = mo.x + (mo.vw / 2 - mo.x) * e;
    var cy = mo.y + (mo.vh / 2 - mo.y) * e;
    var Rb = mo.R0 * md.g * mo.rk;
    var R = Rb + (mo.Rs - Rb) * e;
    filmTasi(cx, cy, R, p, e);
    filmEl.style.clipPath = p >= 1 ? 'none' : 'circle(' + R.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
    // halka: mercekten 14 px dışarıda, 3 px kalem
    var s = (R + 14) / 50;
    mercek.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px) rotate(' + (-25 + md.tik + e * 80).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')';
    mercekYay.style.strokeWidth = (3 / s).toFixed(3);
    mercekYay.style.strokeDasharray = md.yay.toFixed(1) + ' ' + (360 - md.yay).toFixed(1);
    mercek.style.opacity = md.g <= 0 ? 0 : clamp(1 - (p - 0.7) / 0.22, 0, 1);
    if (acildi) {
      acMetin.style.opacity = clamp(1 - p / 0.3, 0, 1); acMetin.style.visibility = p >= 0.3 ? 'hidden' : '';
      acAlt.style.opacity = clamp(1 - p / 0.2, 0, 1);
      if (p > 0.03) acSec.classList.add('oynandi');
    }
    // film etiketleri yalnız film tam açılınca görünür (yarım, kesik etiket olmaz)
    filmEl.classList.toggle('acik', acildi && p >= 0.97);
    // döngü yalnız değişen bir şey varken sürer: mercek hedefe varınca (imleç duruyorsa, film tam açıksa) uyur;
    // imleç, kaydırma, yeniden boyutlanma ve zamanlı hareketler yeniden uyandırır
    var imza = filmEl.style.clipPath + '|' + mercek.style.transform + '|' + mercek.style.opacity + '|' + mercekYay.style.strokeDasharray;
    var ayni = imza === mo.imza;
    mo.imza = imza;
    if ((suz && !imlecte && p < 1) || !ayni) mercekIste();
  }
  /* Buz halkası: logo halkası döner (0–1,5 sn), donar (0,5–1,6), ortasından erir (1,6–2,6), içinden film açılır.
     Sonra imleci ağır ağır izler; değen yer ısınır. Kaydırınca çatlar, parçalanır ve perde tam açılır. */
  function sn(x) { return clamp(x, 0, 1); }
  function egri(x) { x = sn(x); return x * x * (3 - 2 * x); }
  function kar(a, b, k) { return a + (b - a) * k; }
  // Düz halka: buz ile aynı arayüz; hazır logo işaretinin yolunu tam ekran SVG içinde çizer (her ölçüde keskin)
  function duzHalka() {
    return { oldu: true, duz: true, boy: function () {}, isit: function () {}, nefes: function () {},
      ciz: function (o) {
        duzYol.setAttribute('transform', 'translate(' + o.cx.toFixed(1) + ' ' + o.cy.toFixed(1) + ') rotate(' + (o.donus + 25).toFixed(2) + ') scale(' + (o.r / delik / 100).toFixed(4) + ')');
        duzYol.style.visibility = o.p >= 1 ? 'hidden' : '';
      } };
  }
  function vurusBirak() {
    if (vurusHal && vurus) { vurusHal = 0; try { vurus.pause(); } catch (e) {} }
    H.classList.remove('kesitli');
  }
  var vurusT0 = 0;
  function buzKare(t, r, p, hx, hy) {
    if (!buz.oldu) { buzBirak(); return; }
    if (vurusHal === 1) {
      // saat filmin kendisidir: son planın 2. saniyesinde daralma başlar. Film hiç başlamazsa ilk kare durur, 1,8 sn'de geçilir
      if (!vurusT0) vurusT0 = t;
      var gec = (t - vurusT0) / 1000, an = vurus.currentTime || 0;
      if (an >= 1.96 || vurus.ended || (an < 0.05 && gec > 1.8) || gec > 4.6) { vurusHal = 2; acBasladi = true; buzT = 0; buzSon = 0; guncelle(); }
      else { mercekIste(); return; }
    }
    var dt = buzSon ? Math.min(0.05, (t - buzSon) / 1000) : 0.016;
    buzSon = t;
    if (acBasladi && !(durdu && acildi)) buzT += dt;
    tekme += dt;
    var bt = buzT;
    if (h1 && bt > 0.2 && !h1.oldu) { h1.oldu = true; hazirEkle(h1.k); h1.el.classList.add('ciz'); }
    if (vurusHal === 2 && bt >= 0.86) vurusBirak();
    if (!acildi && bt >= (buz.duz ? 0.86 : 2.4)) bitir();
    var metinde = mo.yazi && mo.hx < mo.yazi.r && mo.hy - mo.top > mo.yazi.t && mo.hy - mo.top < mo.yazi.b;
    var imlecte = mo.ic && acildi && !mo.soz && !metinde, hk = 1;      // imleç sözün ve bağlantıların üstündeyken halka yerine döner, hiçbir şeyi örtmez
    if (imlecte) {
      hx = mo.hx; hy = mo.hy - mo.top;
      var w = sn(1 - p / 0.25);
      if (w > 0 && mo.engel.length) {
        var kc = kacin(hx, hy);
        hx += (kc.x - hx) * w; hy += (kc.y - hy) * w; hk = 1 - (1 - kc.k) * w;
      }
    }
    var ex = mo.x, yum = 1 - Math.exp(-dt * (imlecte ? 4.6 : 2.6));
    mo.x += (hx - mo.x) * yum; mo.y += (hy - mo.y) * yum;
    mo.rk += (hk - mo.rk) * (1 - Math.exp(-dt * 6));
    // yana giderken tekerlek gibi yuvarlanır, durunca açıklığı yine sağ üste döner
    mo.yuv = ((mo.yuv || 0) + (mo.x - ex) / mo.R0 * 26) * Math.exp(-dt * 1.7);
    var don = Math.max(sn((bt - 0.5) / 1.1), egri(p * 8)), erime = Math.max(egri(bt - 1.6), egri(p * 6));
    var e = egri(p), m = egri(p * 1.38);
    var cx = kar(mo.x, mo.vw / 2, m), cy = kar(mo.y, mo.vh / 2, e);
    var ic = mo.R0 * mo.rk / delik;                                    // dış yarıçap
    var tam = Math.hypot(mo.vw, mo.vh) * 0.515;
    var R = kar(ic * (buz.duz ? delik : 0.62 + 0.121 * egri(don)), tam, Math.pow(p, 1.48));
    // vuruş biterken perde tersine işler: tam ekrandan halkaya daralır
    var dar = vurusHal === 2 ? Math.pow(1 - sn(bt / 0.84), 2.6) : 0;
    if (dar > 0) { R = R * Math.pow(tam / R, dar); cx = kar(cx, mo.vw / 2, dar); cy = kar(cy, mo.vh / 2, dar); }
    var oturma = buz.duz ? 0.84 : 1.52;                                // halkanın dönüp yerine oturduğu an
    var tik = bt - oturma + 0.06, dinlen = Math.max(0, bt - oturma - 0.08);
    var aci = -25 - (buz.duz ? 210 : 360) * Math.pow(Math.max(0, 1 - bt / oturma), 2.1) + (tik > 0 ? 2.65 * Math.sin(21 * tik) * Math.exp(-9 * tik) : 0) +
      3.4 * Math.sin(dinlen * 0.23) + mo.yuv + 7 * Math.sin(13 * tekme) * Math.exp(-4.6 * tekme) + p * p * 34;
    filmTasi(cx, cy, R, p, e);
    adTasi(cx, cy, ic, p);
    filmEl.style.clipPath = p >= 1 ? 'none' : 'circle(' + (R + 1).toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px)';
    if (!buz.duz) filmEl.style.opacity = egri((don - 0.58) / 0.32).toFixed(3);
    if (acildi) {
      acMetin.style.opacity = sn(1 - p / 0.3); acMetin.style.visibility = p >= 0.3 ? 'hidden' : '';
      acAlt.style.opacity = sn(1 - p / 0.2);
      if (p > 0.03) acSec.classList.add('oynandi');
    }
    var ustte = imlecte && p < 0.1 && Math.hypot(mo.hx - cx, mo.hy - mo.top - cy) < ic;
    if (ustte !== mo.ustte) { mo.ustte = ustte; acSec.classList.toggle('halkada', ustte); }
    filmEl.classList.toggle('acik', acildi && p >= 0.97);
    var st = acSahne.getBoundingClientRect(), kaynaklar = [];
    filmKollar.forEach(function (k, j) {
      if (!k.classList.contains('on')) return;
      var v = qs('video', k), b = v.getBoundingClientRect();
      kaynaklar.push({ el: v.readyState > 1 ? v : afis(j, v), x: b.left - st.left, y: b.top - st.top, w: b.width, h: b.height });
    });
    buz.ciz({ t: bt, cx: cx, cy: cy, r: R, donus: aci, don: don, erime: erime, p: p, kaynaklar: kaynaklar,
      imlec: { x: mo.hx, y: mo.hy - mo.top, etkin: imlecte && p < 0.6 && Math.hypot(mo.hx - cx, mo.hy - mo.top - cy) < ic * 1.25 } });
    var imza = [cx.toFixed(1), cy.toFixed(1), R.toFixed(1), aci.toFixed(1), p.toFixed(3)].join();
    var ayni = imza === mo.imza;
    mo.imza = imza;
    if (p < 1 ? !(durdu && acildi && ayni) : !ayni) mercekIste();
  }
  // video hazır olana kadar merceğin içinde aynı sahnenin durağan karesi görünür
  function afis(j, v) {
    if (!afisler[j]) { posterYukle(v); afisler[j] = new Image(); afisler[j].src = v.getAttribute('poster') || ''; }
    return afisler[j];
  }
  function buzBirak() {
    if (!buz) return;
    buz = null;
    acSec.classList.remove('buzlu');
    ['--r', '--mx', '--my'].forEach(function (a) { acSec.style.removeProperty(a); });
    filmEl.style.opacity = '';
    md.g = 1; md.yay = 320;
    if (acBasladi) bitir();
    mercekOlcu();
  }
  // kağıt filmi tam örtünce mercek ve videolar durur
  function gorTazele() { mo.gor = mo.ekran !== false && !mo.ortulu; mercekIste(); guncelle(); }
  function mercekIste() { if (!mo.dongu && mo.gor) { mo.dongu = true; requestAnimationFrame(mercekKare); } }
  var tikHedef = 0;
  function tikAt() {
    if (buz) { tekme = 0; if (!masaustu) buz.nefes(1); mercekIste(); return; }
    tikHedef += 25;
    gsap.to(md, { tik: tikHedef, duration: 0.55, ease: 'back.out(2.2)', overwrite: 'auto', onUpdate: mercekIste });
  }
  /* Kelime ve film birliktedir: yanan kelimenin işi halkada oynar. Beş saniyede bir sıradakine geçer;
     kelimenin üstüne gelince ya da klavyeyle seçilince o işte durur. Halkaya dokunmak o işin sayfasını açar. */
  var filmSn = 0, filmSonT = 0;
  function filmSec(i, elle) {
    var yeni = filmKollar[i], eski = qs('.film-kol.on');
    if (!yeni || yeni === eski) return;
    var v = qs('video', yeni);
    if (v) { posterYukle(v); try { if (v.currentTime > 0.05) v.currentTime = 0; } catch (e) {} }
    filmKollar.forEach(function (k) { k.classList.toggle('eski', k === eski); k.classList.toggle('on', k === yeni); });
    if (eski) yeni.style.transform = eski.style.transform;
    acIsler.forEach(function (a, n) { a.classList.toggle('on', n === i); });
    if (yeni._yaz) yeni._yaz();
    filmSn = 0; filmSonT = 0;
    if (sakin || !gsapVar) return;
    tikAt();
    guncelle();
    if (elle) mercekIste();
  }
  function filmSira() {
    if (document.hidden || !mo.gor || durdu || mo.soz || scrollY > innerHeight * 0.3) { filmSonT = 0; return; }
    var i = filmKollar.indexOf(qs('.film-kol.on')), v = qs('video', filmKollar[i]), t = v ? v.currentTime : 0;
    filmSn += 0.1;
    if (filmSn > 1.5) { var s = qs('video', filmKollar[(i + 1) % filmKollar.length]); if (s) yukle(s); }   // sıradaki film önceden iner
    // film sonuna geldi (ya da başa sardı): geç. Film inemediyse 7,5 saniyede yine geçer
    if (t > 4.86 || (filmSonT > 4 && t < 1) || filmSn > 7.5) filmSec((i + 1) % filmKollar.length);
    else filmSonT = t;
  }
  function sozKur() {
    acIsler.forEach(function (a, i) {
      function sec() { if (!acildi) return; mo.soz = true; filmSec(i, true); mercekIste(); }
      function birak() { mo.soz = false; mercekIste(); }
      if (ince) { a.addEventListener('mouseenter', sec); a.addEventListener('mouseleave', birak); }
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) sec(); });
      a.addEventListener('blur', birak);
    });
  }
  function bitir() {
    if (acildi) return;
    acildi = true;
    vurusBirak();
    H.classList.add('acildi');
    if (h1) { hazirEkle(h1.k); h1.el.classList.add('ciz'); }
    if (!sakin && gsapVar && filmKollar.length > 1 && !filmTimer) {
      filmTimer = setInterval(filmSira, 100);
      // cümle önce bütün okunur, sonra sıra kelimelere geçer
      setTimeout(function () { acSec.classList.add('sirali'); }, 1500);
    }
    guncelle();
  }
  function hizliAc() {
    if (acildi) return;
    acBasladi = true;
    if (acTl) acTl.progress(1);
    buzT = Math.max(buzT, 2.6);
    bitir();
  }
  function mercekKur() {
    h1 = yukselen.filter(function (y) { return y.el.classList.contains('ac-soru'); })[0] || null;
    sozKur();
    if (sakin || !gsapVar || !acSec || !filmEl || !mercek) { bitir(); return; }
    if (/[?&]buz=1/.test(location.search) && buzTuval && window.BuzHalka) {
      delik = 0.741;
      buz = window.BuzHalka.kur(buzTuval, { dprEnCok: masaustu ? 1.6 : 1.5 });
      if (buz) acSec.classList.add('buzlu');
    }
    if (!buz && duzYol) { delik = 0.62; buz = duzHalka(); acSec.classList.add('duz'); }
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
      new IntersectionObserver(function (es) { mo.ekran = es[0].isIntersecting; gorTazele(); }).observe(acSec);
    }
    addEventListener('scroll', mercekIste, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mercekOlcu);
    // halkaya basmak yanan kelimenin sayfasını açar (düz halka)
    if (buz && buz.duz) acSahne.addEventListener('click', function (e) {
      var a = acSahne.getBoundingClientRect(), bag = qs('.ac-is.on');
      if (!bag || !acildi || e.target.closest('a,button') || scrollY > innerHeight * 0.2 || Math.hypot(e.clientX - a.left - mo.x, e.clientY - a.top - mo.y) > mo.R0 * mo.rk / delik) return;
      bag.click();
    });
    if (buz && !ince) {
      var dokun = function (e) { var a = acSahne.getBoundingClientRect(); if (buz && acildi) { buz.isit(e.clientX - a.left, e.clientY - a.top, 1); acSec.classList.add('oynandi'); mercekIste(); } };
      var sonDokun = 0;
      if (!buz.duz) acSahne.addEventListener('pointerdown', dokun, { passive: true });
      if (!buz.duz) acSahne.addEventListener('pointermove', function (e) { if (e.timeStamp - sonDokun > 70) { sonDokun = e.timeStamp; dokun(e); } }, { passive: true });
    }
    if (hash || donus || (buz && buz.duz && !vurus)) { md.g = 1; md.yay = 320; acBasladi = true; buzT = 2.6; bitir(); mercekIste(); return; }

    if (h1) h1.k.forEach(function (k, i) { k.style.transitionDelay = i * 90 + 'ms'; });
    // telefonda film ilk boyamada yerindedir (yalnız halka çizilir): tarayıcı ilk kareyi en büyük öge sayar, sonradan dönen sahne süreyi şişirmez
    if (!masaustu) { md.g = 1; md.yay = 0; }
    if (!buz) acTl = gsap.timeline({ paused: true, onComplete: bitir, onUpdate: mercekIste });
    if (acTl) acTl.to(md, { g: 1, duration: masaustu ? 1 : 0.8, ease: 'power3.out' }, 0)
      .to(md, { yay: 320, duration: masaustu ? 1.05 : 0.85, ease: 'power2.out' }, 0.12)
      .add(function () { if (h1) { hazirEkle(h1.k); h1.el.classList.add('ciz'); } }, 0.2);
    mercekIste();

    var hazir = { yazi: false, poster: false };
    var t0 = performance.now();
    function dene() {
      if (acBasladi) return;
      var t = performance.now() - t0;
      if ((hazir.yazi && hazir.poster && t > 120) || t > 1600) { acBasladi = true; if (acTl) acTl.play(); else mercekIste(); return; }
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

  /* ---------- WhatsApp: tek soru, hazır mesaj (yalnız iletişim) ---------- */
  var WA = 'https://wa.me/905403120661';
  var BAS = 'Merhaba, Cold Open sitesinden yazıyorum.';
  var SORUN = {
    yeni: 'Yeni açılıyoruz; ilk görüntüyü ve sayfayı kurmak istiyoruz.',
    donmuyor: 'Bakan çok ama yazan ya da sipariş veren az.',
    site: 'Sitemiz eskidi, yenilemek istiyoruz.',
    yetismiyor: 'Düzenli içeriğe yetişemiyoruz.'
  };
  var sorun = '';
  var turMini = qsa('.tur-mini');
  var waMetin = qs('.wa-metin');
  var waBaglar = qsa('[data-wa]');
  function waYaz() {
    var mesaj = BAS + ' ' + (sorun ? SORUN[sorun] + ' Nereden başlayalım?' : 'İşimizi anlatmak istiyorum.'), href = WA + '?text=' + encodeURIComponent(mesaj);
    waBaglar.forEach(function (a) { a.setAttribute('href', href); });
    if (waMetin) waMetin.textContent = mesaj;
  }
  turMini.forEach(function (b) {
    var deger = b.getAttribute('data-sorun');
    b.addEventListener('click', function () {
      sorun = sorun === deger ? '' : deger;
      turMini.forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-sorun') === sorun ? 'true' : 'false'); });
      waYaz();
    });
  });
  waYaz();

  /* ---------- Üst şerit rengi ---------- */
  var ust = qs('.ust');
  var kesitler = qsa('[data-ust]');
  function ustRenk() {
    var y = 30, renk = 'transparent', a = false;
    kesitler.forEach(function (el, i) {
      if (el.classList.contains('pafta') && H.classList.contains('kagitli') && !el.classList.contains('acik')) return;   // kağıt daha açılmadı
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (basladi && esik.matches === masaustu) konumSon = (i === 0 && scrollY < 40) ? null : { i: i, o: (y - r.top) / r.height };
        renk = el.getAttribute('data-ust');
        a = el.hasAttribute('data-acik');
        // kapı açılmadan plaka hala önceki zemindedir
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
      var bitti = false, gecis = null;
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
          var tl = gecis = gsap.timeline({ onComplete: son });
          tl.fromTo(z, { clipPath: 'circle(0px at 50% ' + cy + 'px)' }, { clipPath: 'circle(' + R + 'px at 50% ' + cy + 'px)', duration: dur, ease: 'power2.inOut' }, 0)
            .fromTo(hl, { scale: 0.001, opacity: 1 }, { scale: 1, duration: dur, ease: 'power2.inOut' }, 0)
            .to(hl, { opacity: 0, duration: 0.3, ease: 'none' }, dur * 0.7)
            .to(cocuk, { opacity: 1, duration: 0.6, ease: 'power1.out' }, dur * 0.3);
        }
      });
      // hızlı kaydıran kişi halkayı geçerse zemin hemen tamamlanır; açık yazı açık zeminde kalmaz
      ScrollTrigger.create({ trigger: sec, start: 'top 12%', once: true, onEnter: function () { if (gecis && !bitti) gecis.progress(1); } });
    });
  }

  /* ---------- Pafta kağıdı ----------
     Kapak çiziminin tam ortasından açılan bir daire: çizimin yayları içeriden dışarı doğar, kağıt filmi örter.
     Kaydırmaya bağlıdır, geri kaydırınca geri kapanır. Önündeki halka açık logo halkasıdır (320 derece). */
  function kagitKur() {
    var sec = qs('.pafta'), yol = qs('.pe-yol'), kagit = qs('.pe-kagit'), hl = qs('.pe-halka'), sanat = qs('.pe-kapak .pe-sanat');
    if (!sec || !yol || !kagit || !H.classList.contains('kagitli')) return;
    var yay = qs('circle', hl), c = { x: 0, y: 0, R: 0, boy: 1 }, son = -1, kare = false;
    if (sanat) sanat.classList.add('bekle');
    function olc() {
      var k = kagit.getBoundingClientRect(), s = (sanat || kagit).getBoundingClientRect();
      c.x = s.left - k.left + s.width / 2; c.y = s.top - k.top + s.height / 2;
      c.R = Math.hypot(Math.max(c.x, k.width - c.x), Math.max(c.y, k.height - c.y)) + 30;
      c.boy = yol.offsetHeight * (masaustu ? 46 / 160 : 38 / 148);
      son = -1; ciz();
    }
    function ciz() {
      kare = false;
      var p = clamp(-yol.getBoundingClientRect().top / c.boy, 0, 1);
      if (p === son) return;
      son = p;
      var R = c.R * Math.pow(p, 1.7), s = Math.max(0.001, (R + 14) / 50);
      kagit.style.clipPath = p >= 1 ? 'none' : 'circle(' + R.toFixed(1) + 'px at ' + c.x.toFixed(1) + 'px ' + c.y.toFixed(1) + 'px)';
      hl.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px) rotate(' + (-95 + p * 120).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')';
      yay.style.strokeWidth = (3 / s).toFixed(3);
      hl.style.opacity = p <= 0 || p >= 1 ? 0 : clamp(p / 0.05, 0, 1);
      if (p > 0.24 && sanat && sanat.classList.contains('bekle')) { sanat.classList.remove('bekle'); sanat.classList.add('ciz'); }
      var acik = p >= 0.97, ort = p >= 1;
      if (acik !== sec.classList.contains('acik')) { sec.classList.toggle('acik', acik); ustRenk(); }
      if (ort !== !!mo.ortulu) { mo.ortulu = ort; gorTazele(); }
    }
    function iste() { if (!kare) { kare = true; requestAnimationFrame(ciz); } }
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', olc);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(olc);
    // klavye: kapalı kağıttaki bir bağa odak gelirse kağıt açılır
    sec.addEventListener('focusin', function (e) {
      if (sec.classList.contains('acik') || !kagit.contains(e.target)) return;
      var y = qs('.pe-capa').getBoundingClientRect().top + scrollY;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: 'instant' });
    });
    olc();
  }

  /* ---------- Bölüm girişleri ---------- */
  function girisler() {
    if (sakin || !gsapVar) return;
    yukselen.forEach(function (y) {
      if (y.el.classList.contains('ac-soru')) return;
      y.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 40 : 0) + 'ms'; });
      ScrollTrigger.create({ trigger: y.el, start: 'top 88%', once: true, onEnter: function () { hazirEkle(y.k); } });
    });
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
      var h = e.target.closest && e.target.closest('.serit.serildi .sr-tuval, .sr-is, .kesme.on');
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
  // hedefe varıldıktan sonra sayfa boyu değişirse yerinde tutar; ziyaretçi dokunursa bırakır
  function tuttur(hedef, anlar) {
    var birak = false, olaylar = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
    function dur() { birak = true; olaylar.forEach(function (o) { removeEventListener(o, dur); }); }
    setTimeout(function () { olaylar.forEach(function (o) { addEventListener(o, dur, { passive: true }); }); }, 60);
    anlar.forEach(function (ms) {
      setTimeout(function () { if (!birak && Math.abs(hedef.getBoundingClientRect().top) > 6) hedef.scrollIntoView({ behavior: 'instant', block: 'start' }); }, ms);
    });
  }
  // klavyeyle gelinen bağlantı ekranda kalsın (şeridin yumuşak kaydırması odağı geride bırakabiliyordu)
  function odakGorunsun() {
    document.addEventListener('focusin', function (e) {
      var h = e.target;
      if (!h.matches || !h.matches(':focus-visible') || h.closest('.sr-liste') || h.closest('.sr-kesme') || h.closest('.ust') || h.closest('.pe-kagit') || h.tabIndex < 0) return;
      setTimeout(function () {
        if (document.activeElement !== h) return;
        var r = h.getBoundingClientRect();
        if (r.top > 70 && r.bottom < innerHeight - 8) return;
        var y = Math.max(0, r.top + scrollY - innerHeight * 0.45);
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: 'instant' });
      }, 60);
    });
  }
  function baglantilar() {
    odakGorunsun();
    qsa('a[href^="#"]').forEach(function (a) {
      if (a.getAttribute('href') === '#icerik') return;
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id.length < 2) return;
        var hedef = qs(id);
        if (!hedef) return;
        e.preventDefault();
        hizliAc();
        if (lenis) lenis.scrollTo(hedef, { offset: 0, duration: 1.2 });
        else {
          // uzağa yumuşak kaydırma telefonda yarıda kesiliyordu (sayfa boyu değişince tetikleyiciler yeniden ölçülür): uzak hedefe doğrudan gidilir
          var uzak = Math.abs(hedef.getBoundingClientRect().top) > innerHeight * 2.5;
          hedef.scrollIntoView({ behavior: sakin || uzak ? 'instant' : 'smooth', block: 'start' });
          tuttur(hedef, uzak ? [250, 700, 1400] : [1100, 1800]);
        }
        // klavyeyle gelen, bölümün içinden devam eder
        hedef.tabIndex = -1; hedef.focus({ preventScroll: true });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Yaptığımız işler: beş kesme, sonra 3B film şeridi ----------
     Kaydırma tek doğrudur. Önce beş tam ekran kesme gelir: siyah beyaz durur, bir nefes sonra renklenir, cümlesi düşer.
     Beşinci film geri çekilir, şeridin ilk karesi olur; altı iş sırayla öne gelir. 3B kurulamazsa liste resimli ızgara kalır. */
  function seritKur() {
    var sec = qs('.serit'), yol = qs('.sr-yol'), sahneEl = qs('.sr-sahne'), tuval = qs('.sr-tuval'), isler = qsa('.sr-is');
    var kesmeler = qsa('.sr-kesme .kesme');
    if (!sec || !tuval || !isler.length || kesmeler.length !== 5 || sakin || !gsapVar || !window.WebGL2RenderingContext || innerHeight < 480 || !('IntersectionObserver' in window)) return;
    // duraklar ekran boyunun yüzdesidir; ev.css .canli .sr-yol yüksekliği = TUM + 100
    var ILK = [38, 46, 46, 46, 50], KES = 226, CEK = 50, SER = 130, TUM = 420, BEKLE = 420;
    var dunya = null, istendi = false, onde = -1, kare = false, surukle = null, gorunur = false, yakin = false;
    var film = kesmeler.map(function (k) { return qs('video', k); });
    var son = kesmeler[4], pencere = qs('.kesme-film', son), sonSb = qs('.kesme-sb', son), perde = qs('.kesme-perde', son);
    var kesme = -1, renkte = false, saat = 0, cekik = -1;
    sec.classList.add('canli', 'kesmede');
    function vazgec() {
      if (dunya) try { dunya.birak(); } catch (e) {}
      dunya = null; seritGorunur = false; clearTimeout(saat);
      film.forEach(function (v) { v.pause(); });
      sec.classList.remove('canli', 'serildi', 'hazir', 'kesmede', 'ilk', 'cekiliyor', 'cekildi');
      isler.forEach(function (a) { a.classList.remove('on'); });
      ScrollTrigger.refresh();
    }
    function boy() { return Math.max(1, yol.offsetHeight - sahneEl.offsetHeight); }
    function yerS(s) { return yol.getBoundingClientRect().top + scrollY + boy() * s / TUM; }
    function yer(i) { return yerS(KES + CEK + SER * i / 5); }
    function kesmeYer(i) { var t = 0; for (var j = 0; j < i; j++) t += ILK[j]; return yerS(t + ILK[i] * 0.45); }
    function git(y, hemen) { if (lenis) lenis.scrollTo(y, hemen ? { immediate: true } : { duration: 0.9 }); else window.scrollTo({ top: y, behavior: hemen ? 'auto' : 'smooth' }); }
    function oynatFilm(v) { if (durdu) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function hazirla() { if (!yakin || kesme < 0) return; yukle(film[kesme]); if (film[kesme + 1]) yukle(film[kesme + 1]); }
    function renklen() {
      saat = 0; renkte = true;
      try { film[kesme].currentTime = 0; } catch (e) {}
      oynatFilm(film[kesme]);
      kesmeler[kesme].classList.add('renk');
    }
    function dondur() {   // kesmeyi başa sarar: siyah beyaz, cümlesiz
      clearTimeout(saat); saat = 0; renkte = false;
      if (kesme < 0) return;
      film[kesme].pause(); kesmeler[kesme].classList.remove('renk');
    }
    function kesmeSec(i, oyna, seritte) {
      if (i !== kesme) {
        dondur();
        if (kesme > -1) kesmeler[kesme].classList.remove('on');
        kesme = i; kesmeler[i].classList.add('on');
        sec.classList.toggle('ilk', i === 0);
        hazirla();
      }
      if (seritte) { if (!renkte) { clearTimeout(saat); saat = 0; renkte = true; kesmeler[i].classList.add('renk'); } }   // oynatmaya şerit karar verir
      else if (oyna && !renkte && !saat) saat = setTimeout(renklen, BEKLE);
      else if (oyna && renkte && film[i].paused) oynatFilm(film[i]);
    }
    // beşinci film şeritteki karesinin yerine küçülür; kırpma ve ölçek aynı doğruda gider, kenar boş kalmaz
    function geriCek(k) {
      if (!dunya) k = 0;
      if (k === cekik) return;
      cekik = k;
      sec.classList.toggle('kesmede', k < 0.9);
      sec.classList.toggle('cekiliyor', k > 0.02 && k < 1);
      sec.classList.toggle('cekildi', k >= 1);
      tuval.style.opacity = k <= 0 ? 0 : k >= 0.12 ? '' : (k / 0.12).toFixed(3);
      if (dunya) { dunya.ortak(k < 1); dunya.gor(gorunur && k > 0); }
      if (k <= 0) { pencere.style.clipPath = ''; film[4].style.transform = sonSb.style.transform = ''; perde.style.opacity = 0; return; }
      var c = dunya.cerceve(), e = k * k * (3 - 2 * k), W = sahneEl.clientWidth, ut = pencere.offsetTop, hh = pencere.offsetHeight, A = masaustu ? 16 / 9 : 9 / 16;
      var sl = c.x - c.w / 2, tp = c.y - c.h / 2 - ut;
      pencere.style.clipPath = 'inset(' + [tp, W - sl - c.w, hh - tp - c.h, sl].map(function (n) { return (n * e).toFixed(1) + 'px'; }).join(' ') + ' round ' + (4 * e).toFixed(1) + 'px)';
      var d = 'translate(-50%,-50%) translate(' + ((c.x - W / 2) * e).toFixed(1) + 'px,' + ((c.y - ut - hh / 2) * e).toFixed(1) + 'px) scale(' + kar(1, Math.max(c.w, c.h * A) / film[4].offsetWidth, e).toFixed(4) + ')';
      film[4].style.transform = d; sonSb.style.transform = d;
      perde.style.opacity = (0.13 * e).toFixed(3);
    }
    function olc(hemen) {
      kare = false;
      if (!sec.classList.contains('canli')) return;
      var ust0 = yol.getBoundingClientRect().top, s = clamp(-ust0 / boy(), 0, 1) * TUM, k = clamp((s - KES) / CEK, 0, 1), i = 0, t = 0;
      while (i < 4 && s >= t + ILK[i]) t += ILK[i++];
      kesmeSec(i, gorunur && ust0 < innerHeight * 0.1, !!dunya && k >= 1);
      geriCek(k);
      var q = clamp((s - KES - CEK) / SER, 0, 1) * 5, n = Math.floor(q), f = q - n;
      f = clamp((f - 0.18) / 0.64, 0, 1); f = f * f * (3 - 2 * f);     // her karede kısa bir duruş
      if (dunya) dunya.guncelle(kar(0.5, 1, k), n + f, hemen === true);
      sec.classList.toggle('serildi', !!dunya && k > 0.9);
      var yeni = dunya && k > 0.9 ? Math.round(n + f) : -1;
      if (yeni !== onde) { onde = yeni; isler.forEach(function (el, j) { el.classList.toggle('on', j === yeni); }); }
    }
    function iste() { if (!kare) { kare = true; requestAnimationFrame(olc); } }
    function yukle3b() {
      if (istendi) return;
      istendi = true;
      var gl = tuval.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
      if (!gl) { vazgec(); return; }
      import('./serit3b.js?' + surum).then(function (m) { return m.dunya(tuval, gl, { tel: !masaustu, hata: vazgec, ilk: film[4] }); }).then(function (d) {
        dunya = d;
        dunya.boyut(); cekik = -1; olc(true);
        sec.classList.add('hazir');
        dunya.durdur(durdu);
        dunya.gor(gorunur && cekik > 0);
      }).catch(function (e) { console.warn('serit', e); vazgec(); });
    }
    new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); yakin = true; hazirla(); yukle3b(); } }, { rootMargin: '120% 0px' }).observe(sec);
    new IntersectionObserver(function (es) {
      gorunur = seritGorunur = es[es.length - 1].isIntersecting && sec.classList.contains('canli');
      if (!gorunur) dondur();
      if (dunya) dunya.gor(gorunur && cekik > 0);
      guncelle(); iste();
    }).observe(yol);
    addEventListener('scroll', iste, { passive: true });
    addEventListener('resize', function () { if (dunya) dunya.boyut(); cekik = -1; iste(); });
    if (durdurDugme) durdurDugme.addEventListener('click', function () {
      if (dunya) dunya.durdur(durdu);
      if (kesme > -1 && cekik < 1 && renkte) { if (durdu) film[kesme].pause(); else oynatFilm(film[kesme]); }
    });
    // yana sürükleme sayfayı ilerletir; ortadaki kareye basınca vaka açılır, yandakine basınca o kare öne gelir
    tuval.addEventListener('pointerdown', function (e) { if (e.button) return; surukle = { x: e.clientX, y: e.clientY, s: scrollY, yatay: false }; });
    addEventListener('pointermove', function (e) {
      if (!surukle) return;
      var dx = e.clientX - surukle.x, dy = e.clientY - surukle.y;
      if (!surukle.yatay && Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.2) surukle.yatay = true;
      if (surukle.yatay) git(surukle.s - dx * boy() * SER / 5 / TUM / (innerWidth * (masaustu ? 0.27 : 0.72)), true);
    }, { passive: true });
    addEventListener('pointerup', function (e) {
      var s = surukle; surukle = null;
      if (!s || s.yatay || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 9 || !dunya) return;
      var k = tuval.getBoundingClientRect(), i = dunya.kareAl(e.clientX - k.left, e.clientY - k.top);
      if (i < 0) return;
      if (i === onde) location.href = isler[i].href; else git(yer(i));
    });
    addEventListener('pointercancel', function () { surukle = null; });
    // klavye: odaklanan iş öne gelir
    isler.forEach(function (a, i) { a.addEventListener('focus', function () { if (a.matches(':focus-visible') && sec.classList.contains('canli')) git(yer(i)); }); });
    kesmeler.forEach(function (a, i) { a.addEventListener('focus', function () { if (a.matches(':focus-visible') && sec.classList.contains('canli')) git(kesmeYer(i)); }); });
    iste();
  }

  /* ---------- Başlat ---------- */
  function basla() {
    if (gsapVar) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    seritKur();
    kagitKur();
    kapilarKur();
    girisler();
    kapanisKur();
    imlecKur();
    baglantilar();
    addEventListener('scroll', function () { requestAnimationFrame(ustRenk); }, { passive: true });
    ustRenk();
    if (hash) {
      var h = senBag ? qs('#sen') : qs(location.hash);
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

  // Pafta'nın küçük çizimleri: görününce bir kez çizilir (kapak çizimini kagitKur doğurur)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    var kpIo = new IntersectionObserver(function (l) {
      l.forEach(function (k) {
        if (!k.isIntersecting) return;
        k.target.classList.remove('bekle'); k.target.classList.add('ciz'); kpIo.unobserve(k.target);
      });
    }, { threshold: 0.25 });
    document.querySelectorAll(H.classList.contains('kagitli') ? '.pe-is .pe-sanat' : '.pe-sanat').forEach(function (k) { k.classList.add('bekle'); kpIo.observe(k); });
  }

  // emniyet: betik yarıda kalırsa her şey görünür olsun
  setTimeout(function () { if (!basladi) { H.classList.add('guvenli'); bitir(); } }, 8000);
})();
