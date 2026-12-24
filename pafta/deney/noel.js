/* noel: yorumlar ve izleyici testi fotofinişi (24 Ara 2026). */
(function () {
  'use strict';
  if (!window.Deney) return;

  var REKLAMLAR = [
    { ad: 'Coca-Cola', yildiz: 5.9, satis: 1.70 },
    { ad: 'Morrisons', yildiz: 5.9, satis: 1.68 },
    { ad: 'Sainsbury’s', yildiz: 5.9, satis: 1.64 },
    { ad: 'M&S', yildiz: 5.9, satis: 1.58 },
    { ad: 'Aldi', yildiz: 5.9, satis: 1.54 },
    { ad: 'Thatchers', yildiz: 5.9, satis: 1.37 },
    { ad: 'Disney', yildiz: 5.9, satis: 1.34 },
    { ad: 'Barbour', yildiz: 5.9, satis: 1.32 },
    { ad: 'National Lottery', yildiz: 5.9, satis: 0.98 }
  ];

  /* 10 açık halkanın farklı yönlerde duran ağız açıları (hiçbiri kapanmaz) */
  var YORUM_ACI = [-42, 18, -118, 74, -155, 132, -78, 36, -24, 108];
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function eksenHesapla(s) {
    if (s <= 0) return { olcu: 'yildiz', min: 0, max: 5.9, hane: 1, kazanan: 5.9 };
    var t = (s - 1) / 99;
    /* optik yakınlaştırma: 0,00–2,00 ekseninden 1,60–1,72 eksenine pürüzsüz daralma */
    var aralik = 2.0 * Math.pow(0.12 / 2.0, t);
    var oran = 0.85 + (10 / 12 - 0.85) * t;
    var hamMin = 1.70 - aralik * oran;
    var hamMax = hamMin + aralik;
    var min = s === 1 ? 0 : (s === 100 ? 1.60 : Math.round(hamMin * 100) / 100);
    var max = s === 1 ? 2 : (s === 100 ? 1.72 : Math.round(hamMax * 100) / 100);
    if (max <= min + 0.04) max = Math.round((min + 0.12) * 100) / 100;
    return { olcu: 'satis', min: min, max: max, hane: 2, kazanan: 1.70 };
  }

  function svgEl(ad, oz) {
    var el = document.createElementNS(SVG_NS, ad);
    for (var k in oz) el.setAttribute(k, oz[k]);
    return el;
  }

  Deney.tanit('noel', function (kok, arac) {
    var qs = function (s) { return kok.querySelector(s); };
    var ic = qs('.dn-noel-ic');
    var yorumBtn = qs('[data-sec="yorum"]');
    var testBtn = qs('[data-sec="test"]');
    var bastanBtn = qs('[data-bastan]');
    var yorumKap = qs('[data-yorum]');
    var olcuEl = qs('[data-olcu]');
    var solEl = qs('[data-sol]');
    var sagEl = qs('[data-sag]');
    var izgaraEl = qs('[data-izgara]');
    var bitisEl = qs('[data-bitis]');
    var kulvarKap = qs('[data-kulvarlar]');
    var yaklasEl = qs('[data-yaklas]');
    var surgu = qs('[data-surgu]');
    var dolguEl = qs('[data-dolgu]');
    var sonucEl = qs('[data-sonuc]');
    var ekEl = qs('[data-ek]');

    var durum = 'bas'; /* 'bas' | 'yorum' | 'test' */
    var zamanlayicilar = [];
    var halkalar = [];
    var satirlar = [];
    var rafId = 0, gorunur = true;
    var anlikMin = 0, anlikMax = 5.9, hedefMin = 0, hedefMax = 5.9, hedefOlcu = 'yildiz', sonS = 0;

    function temizle() {
      while (zamanlayicilar.length) clearTimeout(zamanlayicilar.pop());
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    /* 10 açık halka oluştur (ağız 44 derece açık, hiç kapanmaz) */
    for (var i = 0; i < 10; i++) {
      var s = svgEl('svg', { 'class': 'dn-noel-halka', viewBox: '-50 -50 100 100', 'aria-hidden': 'true' });
      var g = svgEl('g', { transform: 'rotate(' + YORUM_ACI[i] + ')' });
      /* r=34, -67..+249 = 316 derece açık yay */
      g.appendChild(svgEl('path', { 'class': 'dn-noel-yay', d: 'M13.28 -31.30A34 34 0 1 0 31.30 -13.28' }));
      g.appendChild(svgEl('path', { 'class': 'dn-noel-ic-yay', d: 'M8.59 -20.25A22 22 0 1 0 20.25 -8.59' }));
      s.appendChild(g);
      yorumKap.appendChild(s);
      halkalar.push(s);
    }

    /* 9 fotofiniş kulvarı oluştur */
    REKLAMLAR.forEach(function (r, idx) {
      var li = document.createElement('li');
      li.className = 'dn-noel-kulvar' + (idx === 0 ? ' birinci' : '');
      var ad = document.createElement('span');
      ad.className = 'dn-noel-ad';
      ad.textContent = r.ad;
      var iz = document.createElement('span');
      iz.className = 'dn-noel-iz';
      var serit = document.createElement('span');
      serit.className = 'dn-noel-serit';
      var disi = document.createElement('span');
      disi.className = 'dn-noel-disi-yazi';
      disi.textContent = 'eksen dışı';
      iz.appendChild(serit);
      iz.appendChild(disi);
      var puan = document.createElement('span');
      puan.className = 'dn-noel-puan';
      puan.textContent = arac.tr(r.yildiz, 1);
      li.appendChild(ad);
      li.appendChild(iz);
      li.appendChild(puan);
      kulvarKap.appendChild(li);
      satirlar.push({ li: li, serit: serit, puan: puan, veri: r });
    });

    function izgaraCiz(min, max) {
      var aralik = max - min;
      var adim = aralik > 3 ? 1 : (aralik > 1.2 ? 0.5 : (aralik > 0.45 ? 0.2 : (aralik > 0.18 ? 0.05 : 0.02)));
      var ilk = Math.ceil((min + 1e-6) / adim) * adim;
      var parca = [];
      for (var k = 1; k < 24; k++) {
        parca.push('<span class="dn-noel-tara" style="left:' + (k * 100 / 24).toFixed(2) + '%"></span>');
      }
      for (var v = ilk; v < max - 1e-6; v += adim) {
        var yuz = ((v - min) / aralik) * 100;
        if (yuz > 1 && yuz < 99) parca.push('<span class="dn-noel-ciz" style="left:' + yuz.toFixed(3) + '%"></span>');
      }
      izgaraEl.innerHTML = parca.join('');
    }

    function pistCiz(min, max, olcu, sDeger) {
      var aralik = max - min;
      var hane = olcu === 'yildiz' ? 1 : 2;
      olcuEl.textContent = olcu === 'yildiz' ? 'Yıldız puanı' : 'Kısa vadeli satış puanı';
      solEl.textContent = arac.tr(min, hane);
      sagEl.textContent = arac.tr(max, hane);

      var kazanan = olcu === 'yildiz' ? 5.9 : 1.70;
      var bitisYuz = Math.max(0, Math.min(100, ((kazanan - min) / aralik) * 100));
      bitisEl.style.left = bitisYuz.toFixed(3) + '%';

      izgaraCiz(min, max);

      var disiEsik = Math.round(min * 1000) / 1000 - 0.0005;
      for (var i = 0; i < satirlar.length; i++) {
        var st = satirlar[i];
        var val = olcu === 'yildiz' ? st.veri.yildiz : st.veri.satis;
        st.puan.textContent = arac.tr(val, hane);
        if (olcu === 'satis' && val < disiEsik) {
          st.li.classList.add('disi');
          st.serit.style.width = '0%';
        } else {
          st.li.classList.remove('disi');
          var oran = Math.max(0, Math.min(1, (val - min) / aralik));
          st.serit.style.width = (oran * 100).toFixed(3) + '%';
        }
      }

      /* aria-valuetext ekseni söyler */
      if (sDeger === 0) {
        surgu.setAttribute('aria-valuetext', 'Yıldız puanı, eksen ' + arac.tr(min, 1) + ' ile ' + arac.tr(max, 1) + ' arası');
      } else {
        surgu.setAttribute('aria-valuetext', 'Eksen ' + arac.tr(min, 2) + ' ile ' + arac.tr(max, 2) + ' arası');
      }
    }

    function metinYaz(sDeger) {
      if (durum !== 'test') return;
      if (sDeger === 0) {
        sonucEl.textContent = 'Birinci. Ama yaklaşın.';
        ekEl.textContent = 'İlk 12’deki dokuz reklam aynı puanda: 5,9.';
      } else if (sDeger >= 95) {
        sonucEl.textContent = 'Burun farkı: 1,70’e 1,68.';
        ekEl.textContent = 'Fark büyüdü sandınız. Rakam değişmedi, siz yaklaştınız.';
      } else {
        sonucEl.textContent = 'Birinci. Ama yaklaşın.';
        ekEl.textContent = '';
      }
    }

    function yumusakAdim() {
      rafId = 0;
      if (!gorunur || document.hidden || durum !== 'test') return;
      var dMin = hedefMin - anlikMin, dMax = hedefMax - anlikMax;
      if (Math.abs(dMin) < 0.0012 && Math.abs(dMax) < 0.0012) {
        anlikMin = hedefMin; anlikMax = hedefMax;
        pistCiz(anlikMin, anlikMax, hedefOlcu, sonS);
        return;
      }
      anlikMin += dMin * 0.24;
      anlikMax += dMax * 0.24;
      pistCiz(anlikMin, anlikMax, hedefOlcu, sonS);
      rafId = requestAnimationFrame(yumusakAdim);
    }

    function surguUygula(s, aninda) {
      s = Math.max(0, Math.min(100, Math.round(s)));
      sonS = s;
      surgu.value = String(s);
      dolguEl.style.width = s + '%';
      var e = eksenHesapla(s);
      var olcuDegisti = e.olcu !== hedefOlcu;
      hedefOlcu = e.olcu;
      hedefMin = e.min;
      hedefMax = e.max;

      if (aninda || arac.az || olcuDegisti) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        anlikMin = e.min; anlikMax = e.max;
        pistCiz(anlikMin, anlikMax, hedefOlcu, s);
      } else if (!rafId) {
        rafId = requestAnimationFrame(yumusakAdim);
      }
      metinYaz(s);
    }

    function dugmeGuncelle() {
      yorumBtn.setAttribute('aria-pressed', durum === 'yorum' ? 'true' : 'false');
      testBtn.setAttribute('aria-pressed', durum === 'test' ? 'true' : 'false');
      ic.setAttribute('data-durum', durum);
    }

    function basaDon() {
      temizle();
      durum = 'bas';
      dugmeGuncelle();
      yaklasEl.classList.remove('acik');
      surgu.disabled = true;
      sonS = 0;
      surgu.value = '0';
      dolguEl.style.width = '0%';
      hedefOlcu = 'yildiz'; anlikMin = hedefMin = 0; anlikMax = hedefMax = 5.9;
      pistCiz(0, 5.9, 'yildiz', 0);
      halkalar.forEach(function (h) { h.classList.remove('kizgin', 'tit'); });
      sonucEl.textContent = '';
      ekEl.textContent = '';
    }

    function yorumAc() {
      temizle();
      durum = 'yorum';
      dugmeGuncelle();
      yaklasEl.classList.remove('acik');
      surgu.disabled = true;
      halkalar.forEach(function (h) { h.classList.remove('kizgin', 'tit'); });
      sonucEl.textContent = 'TikTok’ta en beğenilen on yorum. Onda onu eleştiri.';
      ekEl.textContent = '';
      if (arac.az) {
        halkalar.forEach(function (h) { h.classList.add('kizgin'); });
        return;
      }
      halkalar.forEach(function (h, idx) {
        var gec = idx * 95;
        zamanlayicilar.push(setTimeout(function () {
          if (durum !== 'yorum') return;
          h.classList.add('kizgin', 'tit');
        }, gec));
      });
    }

    function testAc(baslangicS, aninda) {
      temizle();
      durum = 'test';
      dugmeGuncelle();
      var s0 = baslangicS == null ? 0 : baslangicS;
      if (aninda || arac.az || s0 > 0) {
        yaklasEl.classList.add('acik');
        surgu.disabled = false;
        surguUygula(s0, true);
        return;
      }
      surguUygula(0, true);
      sonucEl.textContent = 'Birinci.';
      ekEl.textContent = 'İlk 12’deki dokuz reklam aynı puanda: 5,9.';
      yaklasEl.classList.remove('acik');
      surgu.disabled = true;
      zamanlayicilar.push(setTimeout(function () {
        if (durum !== 'test') return;
        sonucEl.textContent = 'Birinci. Ama yaklaşın.';
        yaklasEl.classList.add('acik');
        surgu.disabled = false;
      }, 420));
    }

    yorumBtn.addEventListener('click', yorumAc);
    testBtn.addEventListener('click', function () { testAc(0, false); });
    bastanBtn.addEventListener('click', function () { basaDon(); yorumBtn.focus(); });
    surgu.addEventListener('input', function () {
      if (durum === 'test') surguUygula(Number(surgu.value), false);
    });

    arac.gor(kok, function () {
      gorunur = true;
      if (durum === 'test' && (anlikMin !== hedefMin || anlikMax !== hedefMax) && !rafId) {
        rafId = requestAnimationFrame(yumusakAdim);
      }
    }, function () {
      gorunur = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }, 0.05);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      } else if (gorunur && durum === 'test' && (anlikMin !== hedefMin || anlikMax !== hedefMax)) {
        rafId = requestAnimationFrame(yumusakAdim);
      }
    });

    /* başlangıç: ?sabit=1 için test hali, kaydırıcı ortada (50) */
    if (arac.sabit) testAc(50, true);
    else basaDon();
  });
})();
