/* tahmin: 100 açık halka, sürükle ve tahmin et (24 Ara 2026). */
(function () {
  'use strict';
  if (!window.Deney) return;

  var SORULAR = [
    { metin: '100 kişiden kaçı e-\u2060posta kullanıyor?', tr: 44, ab: 82 },
    { metin: '100 kişiden kaçı sosyal ağda?', tr: 83, ab: 71 },
    { metin: 'En az on çalışanı olan 100 işletmeden kaçının web sitesi var?', tr: 56, ab: 79 }
  ];

  function tohumlu(s) {
    s = s >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  Deney.tanit('tahmin', function (kok, arac) {
    var qs = function (s) { return kok.querySelector(s); };
    var ic = qs('.dn-tahmin-ic'), soruEl = qs('[data-soru]'), altEl = qs('[data-alt]');
    var sayiEl = qs('[data-sayi]'), tuval = qs('[data-tuval]'), surgu = qs('[data-surgu]');
    var surguSatir = qs('[data-surgu-satir]'), dolguEl = qs('[data-dolgu]'), isaretEl = qs('[data-isaret]');
    var sonucEl = qs('[data-sonuc]'), ileriBtn = qs('[data-ileri]');
    var izler = [].slice.call(kok.querySelectorAll('[data-iz]'));
    if (!tuval || !tuval.getContext) return;
    var ctx = tuval.getContext('2d');
    var cKahve = arac.renk('kahve'), cPetrol = arac.renk('petrol');

    var rnd = tohumlu(20261224), halkalar = [];
    for (var i = 0; i < 100; i++) {
      halkalar.push({
        aci: rnd() * Math.PI * 2,
        agiz: (46 + rnd() * 14) * Math.PI / 180,
        durum: 0, hedef: 0, gecikme: 0, w: 0, vw: 0, don: 0, vdon: 0
      });
    }

    var soruNo = 0, evre = 'tahmin', tahmin = 50, hatalar = [];
    var suruk = false, ptrId = null, gorunur = true, rafId = 0, sonT = 0;
    var en = 0, boy = 0, dpr = 1, sutun = 20, satir = 5, hw = 0, hh = 0, px = 0, py = 0, rH = 18;

    function izYaz() {
      izler.forEach(function (el, k) {
        el.classList.toggle('etkin', evre !== 'ozet' && k === soruNo);
        el.classList.toggle('bitti', evre === 'ozet' || k < soruNo);
      });
    }

    function surguYaz(deg, isr) {
      surgu.value = String(deg);
      surgu.setAttribute('aria-valuetext', '100’de ' + deg);
      dolguEl.style.width = deg + '%';
      if (isr == null) isaretEl.classList.remove('gorunur');
      else { isaretEl.style.left = isr + '%'; isaretEl.classList.add('gorunur'); }
    }

    function boyutla() {
      var r = tuval.getBoundingClientRect();
      if (!r.width) return;
      en = r.width;
      sutun = en >= 620 ? 20 : 10;
      satir = sutun === 20 ? 5 : 10;
      hw = en / sutun;
      var ideal = Math.round(hw * satir);
      var ust = sutun === 20 ? 330 : Math.min(316, Math.round(en * 0.9));
      var alt = sutun === 20 ? 200 : 256;
      boy = Math.max(alt, Math.min(ust, ideal));
      tuval.style.height = boy + 'px';
      hh = boy / satir;
      rH = Math.max(8, Math.min(hw, hh) * 0.41);
      px = (en - sutun * hw) / 2;
      py = (boy - satir * hh) / 2;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      tuval.width = Math.round(en * dpr);
      tuval.height = Math.round(boy * dpr);
      ciz();
    }

    function hedefle(fn, bas, adimMs, ani) {
      var aninda = ani || arac.az;
      for (var i = 0; i < 100; i++) {
        var h = halkalar[i], d = fn(i), deg = d !== h.hedef;
        h.hedef = d;
        if (aninda) {
          h.durum = d; h.gecikme = 0; h.w = d === 0 ? 0 : (d === 2 ? 0.55 : 1);
          h.vw = 0; h.don = 0; h.vdon = 0;
        } else if (deg) {
          var mes = bas == null ? 0 : Math.abs(i - bas);
          h.gecikme = adimMs ? mes * adimMs : 0;
          if (!h.gecikme) {
            h.durum = d;
            h.vw += d === 0 ? -4.2 : 5.4;
            h.vdon += (i % 2 ? 1 : -1) * 0.42;
          }
        }
      }
      if (aninda) ciz(); else canlandir();
    }

    function tahminKur(yeni, ani) {
      yeni = Math.max(0, Math.min(100, Math.round(yeni)));
      if (yeni === tahmin && !ani) return;
      tahmin = yeni;
      sayiEl.textContent = String(tahmin);
      surguYaz(tahmin, null);
      hedefle(function (i) { return i < tahmin ? 1 : 0; }, null, 0, ani);
    }

    function soruKur(no, bas, ani) {
      soruNo = no; evre = 'tahmin'; tahmin = bas == null ? 50 : bas;
      ic.classList.remove('kilitli', 'ozet');
      surguSatir.classList.remove('kilitli');
      surgu.disabled = false;
      soruEl.textContent = SORULAR[no].metin;
      altEl.textContent = 'Türkiye için tahmin edin.';
      sonucEl.textContent = '';
      ileriBtn.textContent = 'Cevabı gösterin';
      sayiEl.textContent = String(tahmin);
      surguYaz(tahmin, null);
      izYaz();
      hedefle(function (i) { return i < tahmin ? 1 : 0; }, null, 0, ani || arac.az);
    }

    function trGoster(ani) {
      var s = SORULAR[soruNo], fark = Math.abs(tahmin - s.tr);
      evre = 'tr'; hatalar[soruNo] = fark;
      ic.classList.add('kilitli');
      surguSatir.classList.add('kilitli');
      surgu.disabled = true;
      surguYaz(tahmin, s.tr);
      altEl.textContent = '';
      sonucEl.textContent = fark === 0
        ? 'Türkiye’de ' + s.tr + '. Tam bildiniz.'
        : 'Türkiye’de ' + s.tr + '. Siz ' + tahmin + ' dediniz.';
      ileriBtn.textContent = 'Avrupa Birliği’ne bakın';
      if (ani || arac.az) sayiEl.textContent = String(s.tr);
      else arac.say(sayiEl, tahmin, s.tr, 520, 0);

      hedefle(function (i) {
        if (tahmin >= s.tr) return i < s.tr ? 1 : (i < tahmin ? 2 : 0);
        return i < tahmin ? 1 : (i < s.tr ? 3 : 0);
      }, tahmin, 14, ani);
    }

    function abGoster(ani) {
      var s = SORULAR[soruNo];
      evre = 'ab'; altEl.textContent = '';
      surguYaz(s.ab, s.tr);
      sonucEl.textContent = 'Avrupa Birliği’nde ' + s.ab + '.';
      ileriBtn.textContent = soruNo < SORULAR.length - 1 ? 'Sıradaki soru' : 'Sonucu görün';
      if (ani || arac.az) sayiEl.textContent = String(s.ab);
      else arac.say(sayiEl, s.tr, s.ab, 540, 0);
      hedefle(function (i) { return i < s.ab ? 1 : 0; }, s.tr, 13, ani);
    }

    function ozetGoster() {
      var top = 0;
      for (var k = 0; k < SORULAR.length; k++) top += hatalar[k] || 0;
      evre = 'ozet';
      ic.classList.add('kilitli', 'ozet');
      surguSatir.classList.add('kilitli');
      surgu.disabled = true;
      surguYaz(Math.min(100, top), null);
      izYaz();
      soruEl.textContent = 'Üç soruda toplam ' + top + ' puan şaştınız.';
      altEl.textContent = '';
      sonucEl.textContent = top <= 20
        ? 'Siz bu ülkede yaşıyorsunuz, belli.'
        : (top <= 50 ? 'Fena değil. Yabancı rehber daha çok şaşardı.' : 'Olsun. Rehberi yazan da buralı değil.');
      ileriBtn.textContent = 'Baştan';
      if (arac.az) sayiEl.textContent = String(top);
      else arac.say(sayiEl, SORULAR[2].ab, top, 560, 0);
      var g = Math.min(100, top);
      hedefle(function (i) { return i < g ? 2 : 0; }, 0, 9, false);
    }

    function canlandir() {
      if (rafId || !gorunur || document.hidden) return;
      sonT = performance.now();
      rafId = requestAnimationFrame(adim);
    }

    function adim(t) {
      rafId = 0;
      if (!gorunur || document.hidden) return;
      var dt = Math.min(0.05, Math.max(0.001, (t - sonT) / 1000)), ms = dt * 1000, aktif = false;
      sonT = t;
      for (var i = 0; i < 100; i++) {
        var h = halkalar[i];
        if (h.gecikme > 0) {
          h.gecikme -= ms;
          if (h.gecikme <= 0) {
            h.gecikme = 0; h.durum = h.hedef;
            h.vw += h.durum === 0 ? -4.5 : 6.2;
            h.vdon += (i % 2 ? 1 : -1) * 0.55;
          }
          aktif = true;
        }
        var hw0 = h.durum === 0 ? 0 : (h.durum === 2 ? 0.55 : 1);
        h.vw += ((hw0 - h.w) * 190 - h.vw * 18) * dt;
        h.w += h.vw * dt;
        if (h.w < 0) { h.w = 0; h.vw *= -0.25; }
        h.vdon += ((0 - h.don) * 150 - h.vdon * 15) * dt;
        h.don += h.vdon * dt;
        if (Math.abs(hw0 - h.w) > 0.004 || Math.abs(h.vw) > 0.01 || Math.abs(h.don) > 0.004 || Math.abs(h.vdon) > 0.01) aktif = true;
        else { h.w = hw0; h.vw = 0; h.don = 0; h.vdon = 0; }
      }
      ciz();
      if (aktif) rafId = requestAnimationFrame(adim);
    }

    function ciz() {
      if (!en || !boy) return;
      ctx.save(); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, en, boy); ctx.lineCap = 'butt';
      var ince = Math.max(1.4, rH * 0.1), kalin = Math.max(3.6, rH * 0.34);
      for (var i = 0; i < 100; i++) {
        var h = halkalar[i];
        var cx = px + (i % sutun + 0.5) * hw, cy = py + (Math.floor(i / sutun) + 0.5) * hh;
        var bas = h.aci + h.don, son = bas + (Math.PI * 2 - h.agiz);
        if (h.durum === 0 && h.w < 0.06) {
          ctx.beginPath(); ctx.setLineDash([]); ctx.strokeStyle = cKahve; ctx.globalAlpha = 0.24;
          ctx.lineWidth = ince; ctx.arc(cx, cy, rH - ince * 0.5, bas, son); ctx.stroke();
        } else if (h.durum === 2) {
          var k2 = Math.max(2, rH * 0.17) * (0.4 + 0.6 * Math.min(1.2, h.w / 0.55));
          var p2 = (Math.PI * 2 - h.agiz) * (rH - k2 * 0.5) / 11;
          ctx.beginPath(); ctx.setLineDash([p2 * 0.44, p2 * 0.56]); ctx.strokeStyle = cPetrol; ctx.globalAlpha = 0.96;
          ctx.lineWidth = k2; ctx.arc(cx, cy, rH - k2 * 0.5, bas, son); ctx.stroke();
          ctx.beginPath(); ctx.setLineDash([]); ctx.strokeStyle = cKahve; ctx.globalAlpha = 0.26;
          ctx.lineWidth = Math.max(1, ince * 0.8); ctx.arc(cx, cy, rH * 0.52, bas, son); ctx.stroke();
        } else if (h.durum === 3) {
          var k3 = ince + (kalin - ince) * Math.min(1.18, h.w), r3 = rH - k3 * 0.5 - 1.5;
          var p3 = (Math.PI * 2 - h.agiz) * r3 / 7;
          ctx.beginPath(); ctx.setLineDash([p3 * 0.68, p3 * 0.32]); ctx.strokeStyle = cKahve; ctx.globalAlpha = 0.95;
          ctx.lineWidth = k3 * 0.88; ctx.arc(cx, cy, r3, bas, son); ctx.stroke();
          ctx.beginPath(); ctx.setLineDash([]); ctx.strokeStyle = cPetrol; ctx.globalAlpha = 0.95;
          ctx.lineWidth = Math.max(1.4, ince * 1.1); ctx.arc(cx, cy, rH - 0.7, bas, son); ctx.stroke();
        } else {
          var w = Math.max(0, Math.min(1.2, h.w)), kal = ince + (kalin - ince) * w;
          ctx.beginPath(); ctx.setLineDash([]); ctx.strokeStyle = cKahve; ctx.globalAlpha = 0.24 + 0.76 * Math.min(1, w);
          ctx.lineWidth = kal; ctx.arc(cx, cy, Math.max(2, rH - kal * 0.5), bas, son); ctx.stroke();
        }
      }
      ctx.restore();
    }

    function noktadan(cx, cy) {
      var r = tuval.getBoundingClientRect(), x = cx - r.left - px, y = cy - r.top - py;
      var col = Math.floor(x / hw), row = Math.floor(y / hh);
      if (row < 0) return 0;
      if (row >= satir) return 100;
      if (row === 0 && x < hw * 0.22) return 0;
      return Math.max(0, Math.min(100, row * sutun + Math.max(0, Math.min(sutun - 1, col)) + 1));
    }

    tuval.addEventListener('pointerdown', function (e) {
      if (evre !== 'tahmin' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      suruk = true; ptrId = e.pointerId;
      if (e.pointerType !== 'touch' && tuval.setPointerCapture) { try { tuval.setPointerCapture(e.pointerId); } catch (err) {} }
      tahminKur(noktadan(e.clientX, e.clientY), false);
    });
    tuval.addEventListener('pointermove', function (e) {
      if (!suruk || evre !== 'tahmin' || (ptrId != null && e.pointerId !== ptrId)) return;
      tahminKur(noktadan(e.clientX, e.clientY), false);
    });
    function bitir(e) { if (ptrId != null && e && e.pointerId !== ptrId) return; suruk = false; ptrId = null; }
    tuval.addEventListener('pointerup', bitir);
    tuval.addEventListener('pointercancel', bitir);

    surgu.addEventListener('input', function () { if (evre === 'tahmin') tahminKur(Number(surgu.value), false); });
    ileriBtn.addEventListener('click', function () {
      if (evre === 'tahmin') trGoster(false);
      else if (evre === 'tr') abGoster(false);
      else if (evre === 'ab') { if (soruNo < SORULAR.length - 1) soruKur(soruNo + 1, 50, false); else ozetGoster(); }
      else { hatalar = []; soruKur(0, 50, false); }
    });

    arac.gor(kok, function () { gorunur = true; boyutla(); canlandir(); }, function () {
      gorunur = false; if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }, 0.05);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
      else if (gorunur) { sonT = performance.now(); canlandir(); }
    });
    if ('ResizeObserver' in window) new ResizeObserver(boyutla).observe(tuval);
    else window.addEventListener('resize', boyutla);

    boyutla();
    if (arac.sabit) { soruKur(0, 70, true); trGoster(true); }
    else soruKur(0, 50, true);
  });
})();
