/* kol: altı çekiş, altı köşeli şişe (24 Ara 2026). Kol, şerit ve kepenk tek fizik döngüsünde. */
(function () {
  'use strict';
  if (!window.Deney) return;

  var OZELLIK = 'köşeli şişe,altın boyun,kehribar ışık,Paris,mermer,çiçek'.split(',');
  var TARIH = '<i> · 24 Aralık 2026</i>', AI = 'Yapay zekanın çizdiği köşeli, altın boyunlu', PS = ' parfüm şişesi';
  // [görsel, model, satır, özellikler, alt metin]; görsel 0: kepenk iner
  var CEKIS = [
    [1, 'Nano Banana 3', 'Üstünde Paris yazıyor. Biz demedik.', '111111', AI + PS],
    [2, 'GPT Image 2.6', 'Slogan da yazmış: “Kalıcı, etkileyici, eşsiz.”', '110111', AI + ', kırmızı' + PS],
    [0, 'Üçüncü model', 'Bu kareyi göstermiyoruz. Şişe, bildiğiniz bir markanınkine fazla benziyordu.', '111000', 'Pencere kapalı'],
    [3, 'FLUX 3.1', 'Paris yazmamış. Tebrik ettik.', '111011', AI + PS + ', yanında gül'],
    [4, 'Kling Image 4.0', 'Yine Paris. Uçak bileti bizden değil.', '111101', AI + PS + ', yanında mum'],
    [5, 'Grok Image 2.0', '“Zerafetin” yazmış. Zarafet gitmiş, Paris kalmış.', '111110', AI + ', siyah kapaklı' + PS]
  ];
  var BOY = [11, 9, 9, 12, 10, 14]; // çekiş başına akan kare
  var HALKA = '<svg class="k-h" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="81" pathLength="360" stroke-dasharray="320 40" transform="rotate(-25)"/></svg>';
  var YAY = 'cubic-bezier(.25,1.5,.45,1)', RAD = Math.PI / 180;

  Deney.tanit('kol', function (kok, arac) {
    function al(s) { return kok.querySelector(s); }
    function hepsi(s) { return [].slice.call(kok.querySelectorAll(s)); }
    function kutu(e) { return e.getBoundingClientRect(); }
    function ad(metin) { pencere.setAttribute('aria-label', metin); }
    var az = arac.az, sahne = al('.k-sahne'), makine = al('.k-makine'), pencere = al('.k-pencere'), kepenk = al('.k-kepenk'), cubuk = al('.k-cubuk'),
      topuz = al('.k-top'), mil = al('.k-mil'), tut = al('.k-tut'), soru = al('.dn-soru'), alt = al('.k-alt'), kunye = al('.k-kunye'),
      satir = al('.k-satir'), dugme = al('.k-cek'), kare = [0].concat(hepsi('.k-serit img')), jeton = hepsi('.k-jeton'), halka = [], sayi = [];
    if (az) sahne.classList.add('duran');

    OZELLIK.forEach(function (oz, r) { // çetele: altı özellik, altı çekiş
      var li = al('.k-fis ul').appendChild(document.createElement('li'));
      li.innerHTML = '<span>' + oz + '</span>' + HALKA.repeat(6) + '<b></b>'; li.style.setProperty('--g', r * 55 + 'ms');
      halka.push(li.querySelectorAll('.k-h')); sayi.push(li.lastChild);
    });
    jeton.forEach(function (b, j) { b.insertAdjacentHTML('afterbegin', HALKA); b.addEventListener('click', function () { jetonAt(j); }); });
    // fikirler düğmenin üstünde yazılı: [görsel, model, yazılan cümle, -, alt metin]
    var FIKIR = jeton.map(function (b, j) { var v = b.dataset; return [6 + j, v.model, v.cumle, 0, v.alt]; });

    var asama = 0, secili = -1, mesgul = false, elde = false, dokundu = false, kilit = 0; // asama: 0..5 çekiş, 6 bitti, 7 fikir
    var t = 0, tv = 0, tutus = null, oto = 0;                 // kol: 0 dik, 1 sonuna kadar inik
    var p = 0, v = 0, d = null, dizi = [0], dolgu = 2;        // şerit: p hücre konumu, d süren dönüş
    var k = 1, kv = 0, kyon = 0, vurunca = null;              // kepenk: 1 kapalı, 0 açık
    var s = 0, sv = 0, raf = 0, son = 0, gorunur = !window.IntersectionObserver; // s: gövdenin sarsıntısı

    /* çizim */
    function hucre(i) { // i. hücrede hangi görsel var; 0 boş
      if (dizi[i] == null) {
        if (d && i === d.n) dizi[i] = d.is[0];
        else {
          do { dolgu = dolgu % 5 + 1; } while (dolgu === dizi[i - 1] || (d && i + 1 === d.n && dolgu === d.is[0]));
          dizi[i] = dolgu;
        }
      }
      return dizi[i];
    }
    function gergi() { return Math.max(0, t) * 0.05; } // kol inerken şerit geri kurulur
    function ciz() {
      var c = d ? 0 : gergi(), q = p - c, a = Math.floor(q), acik = {}, i, g;
      for (i = Math.max(0, a); i < a + 2; i++) if (Math.abs(q - i) < 0.999 && (g = hucre(i))) {
        kare[g].style.transform = 'translateY(' + ((q - i) * 103).toFixed(2) + '%)'; acik[g] = 1;
      }
      for (g = 1; g < 9; g++) kare[g].style.visibility = acik[g] ? 'visible' : 'hidden';
      kepenk.style.transform = 'translateY(' + ((k - 1 - (kyon ? 0 : k * c)) * 101).toFixed(2) + '%)';
      makine.style.transform = 'translateY(' + s.toFixed(2) + 'px)';
      // çubuk okura doğru iner: ortada kısalır, top büyür, göbekteki halka döner
      var der = 12 + 88 * t, sn = Math.sin(der * RAD), x = 7 + 11 * sn, y = topY(t), ux = x - 7, uy = y - 64, L = Math.sqrt(ux * ux + uy * uy), z = 0.8 + 0.56 * sn;
      function n(g, h, m) { return (g - uy / L * m).toFixed(2) + ' ' + (h + ux / L * m).toFixed(2); }
      cubuk.setAttribute('d', 'M' + n(7, 64, 1.25) + 'L' + n(x, y, z) + 'L' + n(x, y, -z) + 'L' + n(7, 64, -1.25) + 'z');
      topuz.setAttribute('cx', x); topuz.setAttribute('cy', y); topuz.setAttribute('r', 5.7 + 1.14 * sn);
      mil.setAttribute('transform', 'rotate(' + (der * 1.6 - 60) + ' 7 64)');
    }
    function topY(x) { return 64 - 50 * Math.cos((12 + 88 * x) * RAD); }

    /* fizik */
    function fizik(dt) {
      if (oto) { // düğmeyle: kol hızlanarak iner, dipte bir an bekler
        oto += dt; t = Math.min(1, Math.pow((oto - 1) / 0.34, 2));
        if (oto > 1.42) { oto = 0; atesle(); }
      } else if (!tutus) { tv += (-420 * t - 16 * tv) * dt; t += tv * dt; if (Math.abs(t) < 0.001 && Math.abs(tv) < 0.02) t = tv = 0; }
      if (d) serit(dt);
      if (kyon > 0) { // kepenk düşer, seker
        kv += 11 * dt; k += kv * dt;
        if (k >= 1) { k = 1; sv += kv * 26; kv *= -0.24; if (vurunca) { vurunca(); vurunca = null; } if (kv > -0.2) kv = kyon = 0; }
      } else if (kyon < 0) { kv -= 16 * dt; k += kv * dt; if (k <= 0) k = kv = kyon = 0; }
      sv += (-900 * s - 26 * sv) * dt; s += sv * dt; if (Math.abs(s) < 0.02 && Math.abs(sv) < 1) s = sv = 0;
    }
    function serit(dt) {
      var kalan = d.n - 0.5 - p; d.s += dt;
      if (!d.yay) {
        if (d.n < 900 && kalan < 3 && !kare[d.is[0]].complete) d.n++; // görsel gelene kadar döner
        v = Math.min(12 * Math.min(1, d.s / 0.12), Math.sqrt(4 + 22 * Math.max(0, kalan))); // sürtünmeyle ağırlaşır
        p += v * dt; if (kalan <= 0) d.yay = true;
        if (d.n > 900 && d.s > 0.8 && !kyon) kapat(function () { var is = d.is; bosalt(); indi(is); });
      } else { // yay yakalar, hafif taşar
        v += (-170 * (p - d.n) - 15 * v) * dt; p += v * dt;
        if (!d.indi && p >= d.n) { d.indi = true; sv += 70; indi(d.is); }
        if (Math.abs(p - d.n) < 0.001 && Math.abs(v) < 0.02) { p = d.n; d = null; }
      }
    }
    function kapat(sonra) { vurunca = sonra; kv = 0; kyon = 1; }
    function bosalt() { d = null; p = 0; dizi = [0]; }
    function adim(z) {
      raf = 0; if (!gorunur) return;
      var dt = Math.min(0.034, Math.max(0.001, (z - son) / 1000)) / 4; son = z;
      for (var i = 0; i < 4; i++) fizik(dt);
      ciz();
      if (!raf && (tutus || oto || d || kyon || t || tv || s || sv)) raf = requestAnimationFrame(adim);
    }
    function uyan() { if (!raf && gorunur && !az) { son = performance.now(); raf = requestAnimationFrame(adim); } }

    /* yazı */
    function oyna(el, kareler, sure, yumusat, gecik) { if (!az && el.animate) el.animate(kareler, { duration: sure, easing: yumusat, delay: gecik || 0, fill: 'backwards' }); }
    function dus(el, metin, gecik) { // yazı da şerit gibi yukarıdan düşer
      if (el.textContent === metin) return;
      el.textContent = metin;
      oyna(el, [{ transform: 'translateY(-.8em)', clipPath: 'inset(80% 0 -20%)' }, { transform: 'none', clipPath: 'inset(-20% 0)' }], 480, YAY, gecik);
    }
    function dugmeYaz(metin, dolu) { dugme.textContent = metin; dugme.classList.toggle('dolu', dolu); kilit = performance.now() + (az ? 0 : 450); }
    function cetele() { // çekilen sütunlar kalınlaşır, toplam koddan sayılır
      OZELLIK.forEach(function (_, r) {
        for (var c = 0, n = 0; c < 6; c++) {
          var dolu = c < asama && CEKIS[c][3][r] === '1'; if (dolu) n++;
          halka[r][c].setAttribute('class', 'k-h' + (dolu ? ' var' : c < asama ? ' yok' : ''));
        }
        sayi[r].textContent = asama ? n : '';
      });
    }

    /* akış */
    function indi(is) { // şerit durdu ya da kepenk indi
      mesgul = false; ad(is[4]);
      kunye.innerHTML = is[1] + (asama < 6 ? TARIH : ''); oyna(kunye, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 380, 'steps(18)');
      dus(satir, is[2], 140);
      if (asama === 7) { dus(soru, 'Aynı makine. Bu kez içine bir fikir attık.'); alt.textContent = ''; return; }
      asama++; cetele();
      if (asama === 6) { mesgul = true; if (az) sonSoz(); else setTimeout(sonSoz, 1100); }
    }
    function sonSoz() {
      mesgul = false; sahne.classList.add('bitti');
      dus(soru, 'Altı çekiş, altı köşeli şişe.'); dus(alt, 'Kasa hep kazanır. Şişe hep köşeli.', 260);
      dugmeYaz('Bu kez fikir koyun', true);
      for (var c = 0; c < 6; c++) oyna(halka[0][c], [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], 900, YAY, 200 + c * 90);
    }
    function fikreGec() {
      asama = 7; sec(-1); sahne.classList.add('fikirde'); dugmeYaz('Baştan', false);
      jeton.forEach(function (b, i) { oyna(b, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, YAY, i * 80); });
      jeton[0].focus({ preventScroll: true });
    }
    function bastan() {
      if (d) d.indi = true; // yarım kalan dönüş yazı yazmasın
      asama = oto = 0; mesgul = elde = false; sahne.classList.remove('bitti', 'fikirde'); cetele();
      kunye.textContent = satir.textContent = alt.textContent = ''; ad('Pencere kapalı');
      dus(soru, 'Kolu çekin.'); dugmeYaz('Kolu çekin', true);
      if (az) { k = 1; bosalt(); ciz(); } else { kapat(bosalt); uyan(); }
    }
    function atesle() { // kol bırakıldı: şerit fırlar
      if (asama === 6) { fikreGec(); return; }
      if (asama === 7 && !elde) sec((secili + 1) % 3);
      elde = false;
      var is = asama === 7 ? FIKIR[secili] : CEKIS[asama];
      if (az) { k = is[0] ? 0 : 1; bosalt(); dizi = [is[0]]; ciz(); indi(is); return; }
      p -= gergi(); k -= k * gergi(); mesgul = true; vurunca = null;
      d = { is: is, n: is[0] ? Math.round(p) + (BOY[asama] || 11) : 999, s: 0 };
      if (k > 0) { kv = 0; kyon = -1; }
      uyan();
    }
    function otoCek() { if (az) atesle(); else { mesgul = true; oto = 1; uyan(); } }
    function sec(i) { secili = i; jeton.forEach(function (b, j) { b.setAttribute('aria-pressed', i === j); }); }
    function jetonAt(i) { // halka yarığa uçar, sonra kol iner
      if (mesgul || tutus) return;
      elde = true; sec(az ? i : -1);
      if (az) { atesle(); return; }
      mesgul = true;
      var h = jeton[i].firstChild, A = kutu(h), B = kutu(al('.k-yarik')), R = kutu(kok),
        w = A.width, dx = B.left + B.width / 2 - A.left - w / 2, dy = B.top + B.height / 2 - A.top - w / 2, kareler = [], u = h.cloneNode(true), j, q;
      u.setAttribute('class', 'k-ucan'); u.style.width = w + 'px'; kok.appendChild(u);
      for (j = 0; j < 21; j++) { // eğik atış; yarığa girerken yan döner
        q = j / 20;
        kareler.push({ transform: 'translate(' + (A.left - R.left + dx * q) + 'px,' + (A.top - R.top + dy * q - (240 + Math.abs(dy)) * q * (1 - q)) + 'px) scale(' + (1 - 0.35 * q) + ') scaleX(' + (q > 0.75 ? 3.7 - q * 3.6 : 1) + ') rotate(' + -300 * q + 'deg)' });
      }
      h.style.visibility = 'hidden';
      u.animate(kareler, { duration: 620, fill: 'both' }).onfinish = function () {
        u.remove(); h.style.visibility = ''; if (asama === 7) { sec(i); otoCek(); }
      };
    }
    dugme.addEventListener('click', function () {
      dokundu = true;
      if (performance.now() < kilit) return;
      if (asama === 7) bastan(); else if (!mesgul && !tutus) { if (asama === 6) fikreGec(); else otoCek(); }
    });

    /* kolu elle çekmek */
    function koyver(e) {
      if (!tutus || e.pointerId !== tutus.id) return;
      var kisa = az || tutus.en < 6; tutus = null; tut.classList.remove('tutuldu');
      if (e.type !== 'pointerup') uyan(); else if (kisa) otoCek(); else if (t > 0.66) atesle(); else uyan();
    }
    tut.addEventListener('pointerdown', function (e) {
      if (e.button || mesgul) return;
      dokundu = true; e.preventDefault(); tut.setPointerCapture(e.pointerId); tut.classList.add('tutuldu');
      tutus = { id: e.pointerId, y: e.clientY, y0: topY(t), b: 100 / makine.offsetHeight, en: 0 }; tv = 0; uyan();
    });
    tut.addEventListener('pointermove', function (e) {
      if (!tutus || e.pointerId !== tutus.id) return;
      if (e.pointerType === 'mouse' && !e.buttons) { koyver(e); return; } // tuş dışarıda bırakılmış
      var y = tutus.y0 + (e.clientY - tutus.y) * tutus.b, dip = topY(1);
      tutus.en = Math.max(tutus.en, Math.abs(e.clientY - tutus.y));
      if (!az) t = y > dip ? 1.05 - 0.05 * Math.exp((dip - y) / 12) : (Math.acos(Math.min(Math.cos(12 * RAD), (64 - y) / 50)) / RAD - 12) / 88;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (o) { tut.addEventListener(o, koyver); });

    /* görünürlük; dokunulmadıysa kol iki kez kendini hatırlatır */
    arac.gor(kok, function () { gorunur = true; uyan(); }, function () { gorunur = false; }, 0);
    var hatir = az ? 0 : 1;
    arac.gor(makine, function () {
      if (hatir) [1300, 5600].forEach(function (ms) { setTimeout(function () { if (!dokundu) { tv = 5.2; uyan(); } }, ms); });
      hatir = 0;
    }, null, 0.6);
    cetele(); ciz();
    if (arac.sabit) atesle();
  });
})();
