/* piksel: çay bardağı, kare kare açılır (24 Ara 2026) */
(function () {
  'use strict';
  if (!window.Deney) return;
  Deney.tanit('piksel', function (kok, arac) {
    var SEV = [[4, 5], [8, 10], [12, 15], [16, 20], [24, 30], [48, 60]], TAM = 6;
    var $ = function (s) { return kok.querySelector(s); };
    var tuval = $('.dn-piksel-tuval'), g = tuval.getContext('2d'), foto = $('.dn-piksel-foto');
    var soru = $('.dn-piksel-soru'), sayN = $('.dn-piksel-n'), sayBir = $('.dn-piksel-bir'), oku = $('.dn-piksel-oku');
    var alan = $('.dn-piksel-alan'), metin = $('.dn-piksel-metin');
    var kaynak = null, kat = [], lvl = 0, raf = 0, mod = 'tani', cayKaynak = null, cayKat = null, kendi = null, gecici = null;
    var cetvel, aralik, dosya, sayi = 20;
    soru.setAttribute('aria-live', 'polite');

    function tv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function adet(i) { return i === TAM ? 0 : SEV[i][0] * SEV[i][1]; }
    // yarılaya yarılaya alan ortalaması
    function indir(c, w, h) {
      var s = c, t, x;
      while (s.width / 2 >= w && s.height / 2 >= h) {
        t = tv(s.width >> 1, s.height >> 1); x = t.getContext('2d'); x.imageSmoothingQuality = 'high';
        x.drawImage(s, 0, 0, t.width, t.height); s = t;
      }
      t = tv(w, h); x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h); return t;
    }
    function katlar(k) {
      var a = SEV.map(function (d) { return indir(k, d[0], d[1]); });
      a.push(indir(k, 480, 600)); return a;
    }
    function kirp(im, en) { // 4:5 ortadan kırp, en çok 1600
      var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, sw = iw, sh = iw * 1.25;
      if (sh > ih) { sh = ih; sw = ih * 0.8; }
      var k = Math.min(1, en / Math.max(sw, sh)), c = tv(Math.round(sw * k), Math.round(sh * k));
      c.getContext('2d').drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height); return c;
    }
    function boyut() {
      var d = Math.min(devicePixelRatio || 1, 2), w = tuval.clientWidth, h = tuval.clientHeight;
      if (!w) return;
      tuval.width = Math.round(w * d); tuval.height = Math.round(h * d);
    }
    function dur(i) {
      if (!kaynak) return;
      g.imageSmoothingEnabled = i === TAM;
      g.drawImage(i === TAM ? kaynak : kat[i], 0, 0, tuval.width, tuval.height);
    }
    function veri(c, W, H) {
      var t = tv(W, H), x = t.getContext('2d'); x.imageSmoothingEnabled = false;
      x.drawImage(c, 0, 0, W, H); return x.getImageData(0, 0, W, H);
    }
    function ease(p) { return 1 - Math.pow(1 - p, 3); }
    // hücreler yerinde ikiye açılır, her biri kendi rengine yürür
    function gec(fc, ti) {
      cancelAnimationFrame(raf);
      var tc = kat[ti];
      if (arac.az || !fc || !tuval.width) { dur(ti); return; }
      var tam = fc.width > 48 || tc.width > 48, W = tam ? 480 : 48, H = tam ? 600 : 60;
      var a = veri(fc, W, H), b = veri(tc, W, H), o = g.createImageData(W, H), od = o.data;
      var gc = tv(W, H), gx = gc.getContext('2d'), sw = W / 48, t0 = performance.now(), DUR = 520;
      (function kare(t) {
        var p = Math.min(1, (t - t0) / DUR), i, x, y, d, e, n = 0;
        for (y = 0; y < H; y++) for (x = 0; x < W; x++, n += 4) {
          d = ((x / sw | 0) + (y / sw | 0)) / 108;
          e = ease(Math.max(0, Math.min(1, (p - d * 0.5) / 0.5)));
          for (i = 0; i < 3; i++) od[n + i] = a.data[n + i] + (b.data[n + i] - a.data[n + i]) * e;
          od[n + 3] = 255;
        }
        gx.putImageData(o, 0, 0); g.imageSmoothingEnabled = false;
        g.drawImage(gc, 0, 0, tuval.width, tuval.height);
        if (p < 1) raf = requestAnimationFrame(kare); else dur(ti);
      })(t0);
    }
    function sayim(i, yumusak) {
      var son = i === TAM ? 0 : adet(i);
      if (i === TAM) {
        sayN.textContent = 'Tam'; sayBir.textContent = 'fotoğraf'; oku.textContent = 'Tam fotoğraf';
      } else {
        sayBir.textContent = 'kare'; oku.textContent = arac.tr(son) + ' kare';
        arac.say(sayN, yumusak ? sayi : son, son, yumusak ? 420 : 0);
      }
      sayi = son || sayi;
    }
    function git(i, yumusak) {
      var onceki = kat[lvl]; lvl = i; sayim(i, yumusak);
      gec(onceki, i);
    }

    function dugme(ad, ana, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = ana ? 'dn-piksel-ana' : 'dn-piksel-ikinci'; b.textContent = ad;
      b.addEventListener('click', fn); alan.appendChild(b); return b;
    }
    function yaz(sorum, satirlar, kendiSoru) {
      soru.textContent = sorum; soru.className = 'dn-soru dn-piksel-soru' + (kendiSoru ? ' kendi' : '');
      metin.textContent = '';
      satirlar.forEach(function (s) { var p = document.createElement('p'); p.textContent = s; p.className = 'dn-piksel-gel'; metin.appendChild(p); });
    }
    function odak(b) { if (b && !matchMedia('(pointer:coarse)').matches) b.focus(); else if (b) b.focus({ preventScroll: true }); }

    function basla() {
      mod = 'tani'; kendi = null; cetvel.hidden = true; alan.textContent = '';
      kaynak = cayKaynak; kat = cayKat; lvl = 0; sayi = 20; sayim(0, false);
      cancelAnimationFrame(raf); dur(0);
      yaz('Bu ne?', []);
      dugme('Biraz daha açın', true, daha); dugme('Tanıdım', false, tanidim);
    }
    function daha() {
      if (lvl >= TAM) return;
      git(lvl + 1, true);
      if (lvl === TAM) sonuc(true);
    }
    function tanidim() { var n = adet(lvl); git(TAM, true); sonuc(false, n); }
    function sonuc(hepsi, n) {
      mod = 'sonuc'; alan.textContent = '';
      var ikinci = 'Aşağıdaki krakerin de başına geldi.', ilk;
      if (hepsi) ilk = 'Hepsini açtınız, şimdi içebilirsiniz.';
      else {
        var i = SEV.findIndex(function (d) { return d[0] * d[1] === n; });
        ilk = arac.tr(n) + ' karede tanıdınız. ' + (i <= 1 ? 'Siz çaycı olabilirsiniz.' : i <= 3 ? 'Üstünde tek harf yoktu, şekil ve renk yetti.' : 'Olsun, çay soğumadı.');
      }
      yaz('Çay.', [ilk, ikinci]);
      var b = dugme('Kendi paketinizi deneyin', true, function () { dosya.click(); });
      dugme('Baştan', false, basla);
      odak(b);
    }

    function kendiKur() {
      mod = 'kendi'; alan.textContent = ''; cetvel.hidden = false;
      aralik.value = 0; aralik.setAttribute('aria-valuetext', '20 kare');
      yaz('Bunu birine gösterin. Tanırsa paketi iyi yapmışsınız.', [], true);
      dugme('Görseli indirin', true, png);
      dugme('Başka fotoğraf', false, function () { dosya.click(); });
      dugme('Çaya dönün', false, basla);
    }
    function yukle(f) {
      if (!f) return;
      if (!/^image\//.test(f.type)) { yaz('Bu dosya açılamadı.', ['Başka bir fotoğraf deneyin.']); return; }
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(u);
        var onceki = kat[lvl];
        kendi = kirp(im, 1600); kaynak = kendi; kat = katlar(kendi); lvl = 0; sayi = 20;
        var ilk = mod !== 'kendi'; kendiKur(); sayim(0, false); gec(onceki, 0);
        if (ilk) odak(aralik);
      };
      im.onerror = function () { URL.revokeObjectURL(u); yaz('Bu dosya açılamadı.', ['Başka bir fotoğraf deneyin.']); };
      im.src = u;
    }
    function png() {
      var W = 1080, H = 1350, c = tv(W, H), x = c.getContext('2d');
      var yuk = document.fonts ? Promise.all([document.fonts.load('700 72px Geist'), document.fonts.load('400 26px "Geist Mono"')]) : Promise.resolve();
      yuk.then(function () {
        x.fillStyle = arac.renk('buz'); x.fillRect(0, 0, W, H);
        x.imageSmoothingEnabled = lvl === TAM;
        x.drawImage(lvl === TAM ? kaynak : kat[lvl], 90, 60, 900, 1125);
        x.fillStyle = arac.renk('kahve'); x.textBaseline = 'alphabetic';
        x.font = '700 76px Geist, Arial, sans-serif'; x.textAlign = 'left'; x.fillText('Tanıdın mı?', 90, 1286);
        x.font = '400 26px "Geist Mono", monospace'; x.textAlign = 'right'; x.fillText('coldopen.tr', 990, 1286);
        arac.indir(c, 'tanidin-mi.png');
      });
    }

    // sahne
    cetvel = document.createElement('div'); cetvel.className = 'dn-piksel-cetvel'; cetvel.hidden = true;
    aralik = document.createElement('input'); aralik.type = 'range'; aralik.min = 0; aralik.max = TAM; aralik.step = 1; aralik.value = 0;
    aralik.setAttribute('aria-label', 'Kare sayısı');
    var tik = document.createElement('div'); tik.className = 'dn-piksel-tik'; tik.setAttribute('aria-hidden', 'true');
    for (var k = 0; k <= TAM; k++) { var ti = document.createElement('i'); ti.style.setProperty('--k', k); tik.appendChild(ti); }
    cetvel.appendChild(aralik); cetvel.appendChild(tik); alan.parentNode.insertBefore(cetvel, alan);
    aralik.addEventListener('input', function () {
      var i = +aralik.value; if (i === lvl) return;
      git(i, true); aralik.setAttribute('aria-valuetext', i === TAM ? 'Tam fotoğraf' : arac.tr(adet(i)) + ' kare');
    });
    dosya = document.createElement('input'); dosya.type = 'file'; dosya.accept = 'image/*'; dosya.hidden = true; dosya.className = 'dn-piksel-dosya';
    dosya.addEventListener('change', function () { yukle(dosya.files[0]); dosya.value = ''; });
    kok.appendChild(dosya);
    if (window.ResizeObserver) new ResizeObserver(function () { var d = Math.min(devicePixelRatio || 1, 2); if (Math.round(tuval.clientWidth * d) === tuval.width) return; boyut(); dur(lvl); }).observe(tuval);

    function hazir() {
      cayKaynak = kirp(foto, 1600); cayKat = katlar(cayKaynak); boyut(); basla();
    }
    if (foto.complete && foto.naturalWidth) hazir(); else { foto.addEventListener('load', hazir); }
  });
})();
