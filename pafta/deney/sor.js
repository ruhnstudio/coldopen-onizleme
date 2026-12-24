/* sor: fiş basan makine (24 Ara 2026). Soru hiçbir yere gitmez, kura burada çekilir. */
(function () {
  'use strict';
  if (!window.Deney) return;
  Deney.tanit('sor', function (kok, arac) {
    var AD = ['Karşı dükkan', 'Sizin marka', 'Eski ortağınız', 'Eniştenizin yeri'];
    var SANS = [0.815, 0.11, 0.05, 0.025]; // iki cevabın farklı isimle başlama ihtimali: 0,32
    var SON = 40, PI = Math.PI;
    function $(s) { return kok.querySelector('.dn-sor-' + s); }
    var girdi = $('ad'), bir = $('bir'), sekiz = $('sekiz'), gec = $('gec'), sonuc = $('sonuc'), ek = $('ek'), kutu = $('kutu'), adlar = $('adlar').children;
    var tuval = kutu.firstChild, x = tuval.getContext('2d');
    var KAHVE = arac.renk('kahve'), KAGIT = arac.renk('kagit'), BUZ = arac.renk('buz');
    var SANSF = '"Geist","Geist Yedek",system-ui,sans-serif', MONO = '"Geist Mono","Geist Mono Yedek",monospace';
    var tohum = 18;
    function rast() { return arac.sabit ? (tohum = (tohum * 16807) % 2147483647) / 2147483647 : Math.random(); }

    // fis: {k sütun, i sıra, no deneme, faz 0 basılıyor · 1 düşüyor · 2 yerinde, t}
    var fis, say, kol, n, sira, basan, toplu, bekle, onceki;
    var ornek = false, ot = 0, supur = 0, mesaj = null, gorunur = true, raf = 0, t0 = 0;
    var W = 0, H = 0, dar, ara, cw, pw, ph, taban, tepe, S0, adimBoy = 0;
    function sifirla() {
      fis = []; say = [0, 0, 0, 0]; kol = say.map(function () { return { d: 0, v: 0 }; });
      n = sira = bekle = supur = 0; basan = null; toplu = false; onceki = -1; adimBoy = S0;
    }

    /* ölçü */
    function olc() {
      var o = Math.min(2, window.devicePixelRatio || 1), w = kutu.clientWidth, h = kutu.clientHeight;
      if (!w || !h) return;
      W = w; H = h; tuval.width = Math.round(W * o); tuval.height = Math.round(H * o); x.setTransform(o, 0, 0, o, 0, 0);
      dar = W < 560; ara = dar ? 10 : 24; cw = (W - 3 * ara) / 4; taban = H - 2;
      pw = Math.min(dar ? 178 : 398, W - 2 * cw - 12); ph = dar ? 50 : 100; tepe = dar ? 34 : 84;
      S0 = Math.min(dar ? 25 : 56, (taban - tepe) / 8.6);
      adimBoy = hedefBoy(); ciz();
    }
    function hedefBoy() { return Math.min(S0, (taban - tepe) / Math.max(1, Math.max.apply(0, say))); }
    function sutun(k) { return k * (cw + ara) + cw / 2; }
    function yer(f) { return taban - (f.i + 0.5) * adimBoy; }
    function kis(p) { return p < 0 ? 0 : p > 1 ? 1 : p; }
    function yumusak(p) { p = kis(p); return p * p * (3 - 2 * p); }

    /* çizim */
    function kagit(cx, cy, w, h, aci, f, yazi, dis) {
      var i, m = Math.max(4, Math.round(w / (dar ? 9 : 11))), sen = f && f.k === 1, y = h / 2 - dis;
      x.save(); x.translate(cx, cy); x.rotate(aci);
      x.beginPath(); x.moveTo(-w / 2, -h / 2); x.lineTo(w / 2, -h / 2); x.lineTo(w / 2, y);
      if (dis > 0.3) for (i = m * 2 - 1; i > 0; i--) x.lineTo(-w / 2 + w * i / m / 2, i % 2 ? y + dis : y);
      x.lineTo(-w / 2, y); x.closePath();
      x.fillStyle = sen ? BUZ : KAHVE; x.fill();
      if (sen) { x.lineWidth = 1.6; x.strokeStyle = KAHVE; x.stroke(); }
      if (f) {
        x.fillStyle = sen ? KAHVE : KAGIT; x.textBaseline = 'middle'; x.textAlign = 'left';
        if (yazi > 0.02) {
          var s = dar ? 20 : 42, ad = AD[f.k];
          x.globalAlpha = yazi;
          do { x.font = '600 ' + s + 'px ' + SANSF; s--; } while (x.measureText(ad).width > w - (dar ? 22 : 44) && s > 9);
          x.fillText(ad, -w / 2 + (dar ? 11 : 22), dar ? 6 : 13);
          x.font = '400 ' + (dar ? 11 : 15) + 'px ' + MONO; x.fillText(f.no + '. deneme', -w / 2 + (dar ? 11 : 23), dar ? -13 : -26);
        }
        if (yazi < 1 && h > 13) {
          x.globalAlpha = (1 - yazi) * (sen ? 0.8 : 0.72); x.font = '400 ' + (dar ? 11 : 13) + 'px ' + MONO;
          x.fillText(f.no, -w / 2 + (dar ? 7 : 11), 0.5);
        }
      }
      x.restore();
    }
    function ciz() {
      if (!W) return;
      var i, p, q, h, bos = adimBoy > 12 ? 3 : adimBoy > 7 ? 2 : 1, cek = kis(ot / 0.42), alt = (cek * cek + supur * supur) * (H + 20);
      x.clearRect(0, 0, W, H);
      x.save(); x.beginPath(); x.rect(-4, -40, W + 8, taban + 40); x.clip();
      // 71 cevap: 25 birinci, 44 listede, 2 yok
      if (ot > 0.2) for (i = 0; i < 71; i++) {
        p = kis((ot - 0.22 - i * 0.009) / 0.42); if (!p) continue;
        p = 1 + 1.5 * Math.pow(p - 1, 3) + 0.5 * Math.pow(p - 1, 2);
        h = (taban - 6) * (i < 25 ? 1 : i < 69 ? 0.55 : 0.13) * p; q = W / 71;
        x.globalAlpha = i < 25 ? 1 : i < 69 ? 0.62 : 0.4; x.fillStyle = KAHVE;
        x.fillRect(i * q, taban - h, q * (i < 25 ? 0.64 : i < 69 ? 0.34 : 0.26), h);
      }
      x.globalAlpha = 1;
      if (alt < H + 20) {
        fis.forEach(function (f) {
          if (f.faz < 2) return;
          var c = kol[f.k];
          kagit(sutun(f.k), yer(f) + c.d * (f.i + 1) / say[f.k] + alt, cw - 1.6, adimBoy - bos, 0, f, 0, 0);
        });
        x.font = '600 ' + (dar ? 25 : 64) + 'px ' + SANSF; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = KAHVE;
        say.forEach(function (s, k) { if (s) x.fillText(s, sutun(k) - cw / 2 - (dar ? 1 : 3), taban - s * adimBoy + kol[k].d - (dar ? 6 : 14) + alt); });
      }
      x.restore();
      x.fillStyle = KAHVE; x.fillRect(0, taban, W, 2);
      // makinenin ağzı ve içindeki kağıt
      q = 1 - kis(ot / 0.3);
      if (q > 0) {
        x.save(); x.globalAlpha = q;
        x.save(); x.beginPath(); x.rect(0, 4, W, H); x.clip();
        if (basan && basan.faz === 0) kagit(W / 2, 4 + ph * (cikis(basan) - 0.5), pw, ph, 0, basan, 1, dar ? 3 : 6);
        else if (n < SON) kagit(W / 2, 4 - ph / 2 + (dar ? 7 : 16), pw, ph, 0, null, 0, dar ? 3 : 6);
        x.restore();
        x.beginPath(); x.rect(W / 2 - pw / 2 - (dar ? 9 : 22), 0, pw + (dar ? 18 : 44), dar ? 4 : 8); x.fillStyle = KAHVE; x.fill();
        x.restore();
      }
      fis.forEach(function (f) {
        if (f.faz !== 1) return;
        var u = kis(f.t / f.T), m = yumusak(u * 1.15), a = 4 + ph / 2, b = yer(f), yon = sutun(f.k) < W / 2 ? -1 : 1;
        kagit(W / 2 + (sutun(f.k) - W / 2) * (0.25 * u + 0.75 * yumusak(u)), a + (b - a) * u * u, pw + (cw - 1.6 - pw) * m, ph + (adimBoy - bos - ph) * m,
          yon * 0.2 * Math.sin(PI * u) * (1 - 0.35 * u), f, 1 - kis(u * 2.2), (dar ? 3 : 6) * (1 - m));
      });
    }
    function cikis(f) { // yazıcı gibi satır satır iter
      var p = kis(f.t / f.bas), k;
      if (f.hizli) return yumusak(p);
      k = Math.min(5, Math.floor(p * 6)); return (k + yumusak((p * 6 - k) * 1.7)) / 6;
    }

    /* akış */
    function kura() { var r = rast(), k = 0; while (k < 3 && r >= SANS[k]) r -= SANS[k++]; return k; }
    function yeni() {
      var k = kura(), f = { k: k, i: say[k] + fis.filter(function (g) { return g.k === k && g.faz < 2; }).length, no: ++n, faz: 0, t: 0 };
      f.ilk = k === 1 && !fis.some(function (g) { return g.k === 1; });
      f.hizli = toplu && !f.ilk; f.bas = f.hizli ? 0.13 : 0.46; f.dur = f.ilk ? 0.75 : f.hizli ? 0.05 : 0.38;
      fis.push(f); return f;
    }
    function kondu(f) {
      f.faz = 2; say[f.k]++;
      var ayni = onceki === f.k; onceki = f.k;
      if (!sira && !basan && !fis.some(function (g) { return g.faz < 2; })) bitti(f, ayni);
      else if (f.ilk) { yaz(ilkSoz(f.no)); bekle = 1.5; }
    }
    function bitti(f, ayni) {
      var k = f.k, no = f.no, ilk = f.ilk && !toplu; toplu = false;
      if (no >= 8) gec.hidden = false;
      yaz(ilk ? ilkSoz(no) : no >= 8 ? rapor : function () {
        if (no === 1) return 'Birinci: ' + AD[k] + '. Bir daha sorsanız belki siz olursunuz.' + (k === 2 ? ' Canınız sıkılmasın.' : '');
        if (k === 1) return 'Yine siz. Alışmayın.';
        return (ayni ? 'Yine ' : 'Bu sefer ') + AD[k] + '.' + (k === 2 && say[2] === 1 ? ' Canınız sıkılmasın.' : '');
      });
      if (n >= SON) kagitBitti();
    }
    function ilkSoz(no) { return function () { return (no === 1 ? 'İlk' : no + '.') + ' denemede birinci oldunuz. Ekran görüntüsü alıp satabilirsiniz. Satmayın.'; }; }
    function rapor() {
      return n + ' kez sordunuz. İşte rapor bu: ' + [0, 1, 2, 3].filter(function (k) { return say[k]; })
        .sort(function (a, b) { return say[b] - say[a] || a - b; }).map(function (k) { return AD[k] + '\u00a0' + say[k]; }).join(', ') + '.';
    }
    function yaz(fn) { mesaj = fn; if (!ornek) { sonuc.textContent = fn ? fn() : ''; ek.textContent = ''; } }
    function kagitBitti() {
      var odak = document.activeElement === bir;
      bir.disabled = true; bir.textContent = 'Kağıt bitti. Rapor hazır.'; sekiz.textContent = 'Baştan';
      if (odak) sekiz.focus({ preventScroll: true });
    }
    function sor(adet) {
      adet = Math.min(adet, SON - n - sira); if (adet < 1 || supur) return;
      if (ornek) goster(false);
      sira += adet; if (sira > 1) toplu = true;
      if (arac.az || !gorunur) hepsi(); else uyan();
    }
    function hepsi() { // canlandırma yok: hepsi yerine konur
      basan = null; bekle = 0; adimBoy = hedefBoy();
      fis.filter(function (f) { return f.faz < 2; }).forEach(kondu);
      while (sira) { sira--; kondu(yeni()); }
      kol.forEach(function (c) { c.d = c.v = 0; }); ot = ornek ? 2 : 0;
      if (supur) sifirla();
      adimBoy = hedefBoy(); ciz();
    }
    function bastan() {
      yaz(null); gec.hidden = true; if (ornek) goster(false);
      bir.disabled = false; bir.textContent = 'Bir kez sorun'; sekiz.textContent = '8 kez sorun'; bir.focus({ preventScroll: true });
      if (arac.az || !gorunur) { sifirla(); ciz(); } else { supur = 0.01; uyan(); }
    }
    function goster(o) {
      ornek = o; kok.classList.toggle('dn-sor-ornek', o); gec.textContent = o ? 'Geri dönün' : 'Gerçek örneğe bakın';
      if (o) { sonuc.textContent = 'Bir hastane, 71 cevap. 69’unda listede, 25’inde birinci.'; ek.textContent = 'Listede olmak başka, birinci olmak başka.'; } else yaz(mesaj);
      if (arac.az || !gorunur) { ot = o ? 2 : 0; ciz(); } else uyan();
    }

    /* saat */
    function uyan() { if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(kare); } }
    function kare(t) {
      var dt = Math.min(0.034, Math.max(0, t - t0) / 1000), hareket = false, h;
      t0 = t; raf = 0;
      if (ornek ? ot < 1.3 : ot > 0) { ot = ornek ? Math.min(1.3, ot + dt) : Math.max(0, Math.min(0.6, ot) - dt * 1.4); hareket = true; }
      if (supur) { supur += dt * 2.6; hareket = true; if (supur >= 1) sifirla(); }
      if (bekle > 0) { bekle -= dt; hareket = true; }
      if (sira && !basan && bekle <= 0 && !ot && !supur) { sira--; basan = yeni(); }
      if (basan) {
        basan.t += dt; hareket = true;
        if (basan.t > basan.bas + basan.dur) { h = basan; basan = null; h.faz = 1; h.t = 0; h.T = Math.sqrt(2 * Math.max(60, yer(h) - ph / 2) / 3600); }
      }
      fis.slice().forEach(function (f) {
        if (f.faz !== 1) return;
        f.t += dt; hareket = true;
        if (f.t >= f.T) { kondu(f); if (kol[f.k]) kol[f.k].v = Math.min(420, 170 + 26 * say[f.k]); }
      });
      kol.forEach(function (c) {
        if (Math.abs(c.d) < 0.05 && Math.abs(c.v) < 3) { c.d = c.v = 0; return; }
        c.v += (-900 * c.d - 26 * c.v) * dt; c.d += c.v * dt; hareket = true;
      });
      h = hedefBoy(); if (Math.abs(h - adimBoy) > 0.02) { adimBoy += (h - adimBoy) * (1 - Math.exp(-dt * 10)); hareket = true; } else adimBoy = h;
      ciz(); if (hareket || sira) uyanik();
    }
    function uyanik() { if (!raf) raf = requestAnimationFrame(kare); }

    girdi.oninput = function () { AD[1] = girdi.value.replace(/\s+/g, ' ').trim() || 'Sizin marka'; adlar[1].textContent = AD[1]; ciz(); };
    girdi.onchange = function () { if (mesaj && !ornek && sonuc.textContent !== mesaj()) yaz(mesaj); };
    girdi.onkeydown = function (ev) { if (ev.key === 'Enter' && !ev.repeat && !ev.isComposing) { ev.preventDefault(); if (matchMedia('(pointer:coarse)').matches) girdi.blur(); sor(1); } };
    bir.onclick = function () { sor(1); };
    sekiz.onclick = function () { if (n >= SON) bastan(); else sor(8); };
    gec.onclick = function () { goster(!ornek); };

    gec.hidden = true; S0 = 30; sifirla(); olc(); adimBoy = hedefBoy();
    if ('ResizeObserver' in window) new ResizeObserver(olc).observe(kutu); else addEventListener('resize', olc);
    Promise.all(['600 30px "Geist"', '400 13px "Geist Mono"'].map(function (f) { return document.fonts.load(f, 'ğışİ1'); })).then(ciz, ciz);
    if (arac.sabit) { toplu = true; sira = 8; hepsi(); }
    arac.gor(kutu, function () { gorunur = true; }, function () { gorunur = false; if (raf) { cancelAnimationFrame(raf); raf = 0; hepsi(); } }, 0.02);
  });
})();
