/* etiket: salça kavanozunun arkası (24 Ara 2026) */
(function () {
  'use strict';
  if (!window.Deney) return;
  Deney.tanit('etiket', function (kok, arac) {
    var SORU = [['Fikir kimden?', 'fikir'], ['Metni kim yazdı?', 'metin'], ['Çekimi kim yaptı?', 'çekim'],
      ['Görseli kim üretti?', 'görsel'], ['Kurguyu kim yaptı?', 'kurgu'], ['Ses kimin?', 'ses']];
    var SEC = ['İnsan', 'Birlikte', 'Yapay zeka', 'Yok'];
    var SON = 'Serin ve dürüst yerde saklayın.';
    var PI = Math.PI, N = 14, FM = Math.asin(138 / 160); // etiket: ±138 birim, silindir yarıçapı 160
    function $(s) { return kok.querySelector('.dn-etiket-' + s); }
    function e(tag, cls, metin) {
      var n = document.createElement(tag);
      n.className = cls || ''; n.textContent = metin || ''; return n;
    }
    var kv = $('kv'), on = $('on'), arka = $('arka'), tur = $('tur'), dolgu = $('dolgu'), tirtik = $('tirtik');
    var liste = $('liste'), kim = $('kim'), alt = $('alt'), soru = $('soru'), ic = $('icerik'), geri = $('geri'), ara = $('ara'), duyuru = $('duyuru');
    var DOLGU = dolgu.getAttribute('d');
    // adım: 0 ön yüz · 1–6 sorular · 7 araç · 8 yapan · 9 hazır
    var cevap = [], aracAd = '', yapan = '', aracSoruldu = false, adim = 0, donus = null, kilit = 0;
    if (arac.az) kok.classList.add('dn-az');

    /* kavanoz döner: yay, sönüm, silindir */
    var aci = 0, hiz = 0, hedef = 0, raf = 0, t0 = 0, gorunur = true, serit = [], gen = 0, tut = null, birakma = -1e9;
    function seritKur() { // iki yüz dikey şeritlere bölünür
      tur.textContent = ''; serit = []; gen = on.offsetWidth;
      [on, arka].forEach(function (yuz) {
        for (var k = 0; k < N; k++) {
          var s = e('div', 'dn-etiket-serit'), c = yuz.cloneNode(true);
          s.style.width = gen / N + 3 + 'px'; c.style.width = gen + 'px'; c.style.left = -k * gen / N + 'px';
          s.appendChild(c); tur.appendChild(s); serit.push(s);
        }
      });
    }
    function yaz(durdu) {
      var d = '', x = [], i, j, k, a, b, u;
      for (i = 0; i < 44; i++) { a = aci + i * PI / 22; if (Math.cos(a) > 0.05) d += 'M' + (180 + 121 * Math.sin(a)).toFixed(1) + ' 19V52'; }
      tirtik.setAttribute('d', d);
      dolgu.setAttribute('d', DOLGU.replace('Q180 90', 'Q180 ' + (90 + Math.min(28, hiz * hiz * 0.4)).toFixed(1)));
      on.classList.toggle('acik', !!durdu && Math.cos(aci) > 0); arka.classList.toggle('acik', !!durdu && Math.cos(aci) < 0);
      if (durdu) { tur.textContent = ''; serit = []; return; }
      if (!serit.length) seritKur();
      for (j = 0; j < 2; j++) {
        a = aci + j * PI; a -= 2 * PI * Math.round(a / 2 / PI);
        b = Math.min(1, Math.abs(Math.sin(a)) / 0.3); b = Math.cos(a) < 0 ? 1 : b * b * (3 - 2 * b); // dururken düz
        for (k = 0; k <= N; k++) {
          u = 2 * k / N - 1;
          x[k] = ((1 - b) * 138 * u + b * 160 * Math.sin(Math.max(-PI / 2, Math.min(PI / 2, a + FM * u)))) * gen / 276;
        }
        for (k = 0; k < N; k++) serit[j * N + k].style.transform = 'translateX(' + x[k].toFixed(2) + 'px) scaleX(' + ((x[k + 1] - x[k]) * N / gen).toFixed(4) + ')';
      }
    }
    function dur() { cancelAnimationFrame(raf); raf = 0; hiz = 0; aci = hedef; yaz(true); }
    function adimla(t) {
      var dt = Math.min(0.033, Math.max(0, t - t0) / 1000); t0 = t;
      hiz += (-44 * (aci - hedef) - 7.4 * hiz) * dt; aci += hiz * dt;
      if (Math.abs(aci - hedef) < 0.012 && Math.abs(hiz) < 0.08) return dur();
      yaz(); raf = requestAnimationFrame(adimla);
    }
    function don(h) {
      hedef = h;
      if (arac.az || !gorunur) return dur();
      if (!raf && (Math.abs(aci - hedef) > 0.01 || hiz)) { t0 = performance.now(); raf = requestAnimationFrame(adimla); }
    }
    function enYakin(a) { var y = adim ? PI : 0; return y + 2 * PI * Math.round((a - y) / 2 / PI); }

    // elle çevirme: tutup sürükleyin, fırlatın
    kv.addEventListener('pointerdown', function (ev) {
      if (!ev.button && !tut) tut = { id: ev.pointerId, x: ev.clientX, a: aci, px: ev.clientX, t: ev.timeStamp };
    });
    kv.addEventListener('pointermove', function (ev) {
      if (!tut || ev.pointerId !== tut.id) return;
      var R = kv.clientWidth * 160 / 360, x = ev.clientX;
      if (!tut.s) {
        if (Math.abs(x - tut.x) < 6) return;
        tut.s = true; tut.x = tut.px = x; tut.a = aci; tut.t = ev.timeStamp; hiz = 0;
        cancelAnimationFrame(raf); raf = 0; kv.setPointerCapture(tut.id);
      }
      aci = tut.a + (x - tut.x) / R;
      if (ev.timeStamp > tut.t) { hiz = 0.5 * hiz + 500 * (x - tut.px) / R / (ev.timeStamp - tut.t); tut.px = x; tut.t = ev.timeStamp; }
      yaz();
    });
    function birak(ev) {
      if (!tut || ev.pointerId !== tut.id) return;
      var s = tut.s, bekledi = ev.timeStamp - tut.t > 90; tut = null;
      if (!s) return;
      birakma = performance.now();
      hiz = bekledi ? 0 : Math.max(-18, Math.min(18, hiz));
      var p = aci + hiz * 0.3, k = Math.round(p / PI);
      if (!adim && k % 2) go(1, false, k * PI); else don(enYakin(p));
    }
    kv.addEventListener('pointerup', birak);
    kv.addEventListener('pointercancel', birak);
    kv.addEventListener('click', function (ev) {
      if (performance.now() - birakma < 80) { ev.stopPropagation(); ev.preventDefault(); } else if (!adim) go(1, true);
    }, true);

    /* etiketin metni */
    function aracGerek() { return /birlikte|zeka/.test(cevap); }
    function icindekiler() { return SORU.map(function (q, i) { return cevap[i] && cevap[i] !== 'yok' ? q[1] + ' (' + cevap[i] + ')' : ''; }).filter(Boolean); }
    function kimler() { return [aracAd && aracGerek() ? 'Kullanılan araç: ' + aracAd : '', yapan ? 'Yapan: ' + yapan : ''].filter(Boolean); }
    function altSatir() {
      var v = cevap.filter(function (c, i) { return c !== 'yok' && cevap.indexOf(c) === i; });
      return !v[0] ? '' : v[1] || v[0] === 'birlikte' ? 'Eser miktarda yapay zeka içerebilir.' : v[0] === 'insan' ? 'Katkısız. Anneniz gurur duyar.' : 'Yüzde yüz makine. Düğmeye insan bastı.';
    }
    function metin() {
      return ['İçindekiler: ' + (icindekiler().join(', ') || 'boş') + '.'].concat(kimler(), altSatir() || [], SON).join('\n');
    }
    function oge(kap, yazi, s, yeni) { // etikette dokunulabilir satır
      var b = e('button', 'dn-etiket-oge' + (yeni ? ' dn-etiket-yeni' : '') + (s === adim ? ' dn-etiket-simdi' : ''), yazi);
      b.type = 'button'; b.setAttribute('aria-label', yazi.replace(/[,.]$/, '') + ', değiştir');
      b.onclick = function () { if (s === adim) return; if (donus == null) donus = adim; go(s, true); };
      kap.appendChild(b);
    }
    function etiketCiz(yeni) {
      var l = icindekiler(), n = 0, bos = 0, a;
      liste.textContent = ''; liste.appendChild(e('b', '', 'İçindekiler:'));
      SORU.forEach(function (q, i) {
        if (!cevap[i]) { bos++; liste.appendChild(e('i', adim === i + 1 ? 'dn-etiket-simdi' : '')); }
        else if (cevap[i] !== 'yok') { n++; oge(liste, l[n - 1] + (n === l.length && cevap.filter(Boolean).length === 6 ? '.' : ','), i + 1, yeni === i); }
      });
      if (!l.length && !bos) liste.appendChild(e('span', '', 'boş.'));
      kim.textContent = '';
      if (aracGerek() && (aracAd || adim === 7)) oge(kim, 'Kullanılan araç: ' + aracAd, 7);
      if (yapan || adim === 8) oge(kim, 'Yapan: ' + yapan, 8);
      a = bos ? '' : altSatir(); alt.textContent = a; alt.hidden = !a;
      sigdir(); if (serit.length) seritKur();
    }
    function sigdir() { // taşarsa yazı küçülür
      var f = 1; arka.style.setProperty('--ef', 1);
      while (arka.scrollHeight > arka.clientHeight + 1 && f > 0.6) { f -= 0.03; arka.style.setProperty('--ef', f.toFixed(2)); }
    }

    /* adımlar */
    function go(s, odak, h, yeni) {
      var eski = adim; adim = s;
      kilit = performance.now() + (s > 1 && s < 7 && eski < 7 ? 230 : 420); // çift dokunuş bir sonrakine geçmesin
      render(odak); etiketCiz(yeni);
      don(h != null ? h : enYakin(aci) + ((s === 9 && eski === 8) || (s === 1 && eski === 9 && !cevap.length) ? 2 * PI : 0));
    }
    function ileri(yeni) {
      if (performance.now() < kilit) return;
      if (adim === 7) aracSoruldu = true;
      var s = donus == null ? adim + 1 : donus; donus = null;
      if (s > 6 && aracGerek() && !aracSoruldu) s = 7; else if (s === 7 && !aracGerek()) s = 8;
      go(s, true, null, yeni);
    }
    geri.onclick = function () { donus = null; go(adim === 8 && !aracGerek() ? 6 : adim - 1, true); };
    function dugme(yazi, fn, ek) {
      var b = e('button', 'dn-dugme' + (ek ? '' : ' dolu'), yazi);
      b.type = 'button'; b.onclick = function () { fn(b); }; return b;
    }
    var secenek = e('div', 'dn-etiket-secenekler');
    secenek.setAttribute('role', 'group'); secenek.setAttribute('aria-labelledby', 'dn-etiket-soru');
    SEC.forEach(function (o) {
      var b = e('button', 'dn-etiket-sec', o); b.type = 'button'; b.value = o.toLocaleLowerCase('tr');
      b.onclick = function () {
        var i = adim - 1; cevap[i] = b.value;
        b.classList.remove('dn-etiket-bas'); void b.offsetWidth; b.classList.add('dn-etiket-bas');
        ileri(i);
      };
      secenek.appendChild(b);
    });
    function girdi(yer, deger, cb) {
      var k = e('div', 'dn-etiket-girdi'), i = e('input');
      i.type = 'text'; i.maxLength = 28; i.placeholder = yer; i.value = deger; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done';
      i.setAttribute('aria-labelledby', 'dn-etiket-soru');
      i.oninput = function () { cb(i.value.replace(/\s+/g, ' ').trim()); etiketCiz(); };
      i.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) ileri(); } };
      k.appendChild(i); k.appendChild(dugme('Tamam', ileri)); return k;
    }
    function render(odak) {
      var s, f, k = adim > 0 && adim < 7;
      geri.style.visibility = adim ? '' : 'hidden';
      ara.hidden = !(adim === 1 && !cevap.length);
      if (!k || ic.firstChild !== secenek) ic.textContent = '';
      if (k) {
        s = SORU[adim - 1][0]; if (!ic.firstChild) ic.appendChild(secenek);
        SEC.forEach(function (o, n) {
          var b = secenek.children[n], p = cevap[adim - 1] === b.value;
          b.setAttribute('aria-pressed', p); if (p) f = b;
        });
      } else if (!adim) {
        s = 'Önünde “insan yapımı” yazıyor.'; ic.appendChild(dugme('Arkasını çevirin', function () { go(1, true); }));
      } else if (adim === 7) {
        s = 'Hangi araç?'; ic.appendChild(girdi('Boş geçebilirsiniz', aracAd, function (v) { aracAd = v; }));
      } else if (adim === 8) {
        s = 'Kim yaptı?'; ic.appendChild(girdi('Adınız ya da markanız', yapan, function (v) { yapan = v; }));
      } else {
        s = 'Etiketiniz hazır. Kavanoza da yakıştı.';
        k = e('div', 'dn-dugmeler dn-etiket-eylem');
        k.appendChild(dugme('Görseli indirin', png));
        k.appendChild(dugme('Metni kopyalayın', function (b) { arac.kopyala(metin(), b); }, 1));
        k.appendChild(dugme('Baştan', function () { cevap = []; aracAd = yapan = ''; aracSoruldu = false; go(1, true); }, 1));
        ic.appendChild(k);
      }
      soru.textContent = ''; soru.appendChild(e('span', 'dn-etiket-gel', s));
      if (!odak) return;
      duyuru.textContent = (ara.hidden ? '' : ara.textContent + ' ') + s;
      f = f || ic.querySelector('input,button');
      if (!ic.contains(document.activeElement) && !(f.tagName === 'INPUT' && matchMedia('(pointer:coarse)').matches)) f.focus({ preventScroll: true });
    }
    ic.addEventListener('click', function (ev) { if (performance.now() < kilit) { ev.stopPropagation(); ev.preventDefault(); } }, true);
    kok.addEventListener('keydown', function (ev) { if (ev.repeat && ev.target.tagName === 'BUTTON' && /^( |Enter)$/.test(ev.key)) ev.preventDefault(); });

    /* PNG 1080×1350: aynı dizgi */
    function png() {
      Promise.all([400, 700].map(function (k) { return document.fonts.load(k + ' 40px "Geist Mono"'); })).then(ciz, ciz);
    }
    function ciz() {
      var c = e('canvas'), x = c.getContext('2d'), W = c.width = 1080, H = c.height = 1350, kahve = arac.renk('kahve');
      var ef = parseFloat(arka.style.getPropertyValue('--ef')) || 1, B = 58 * ef, K = 43 * ef, sol = 116, en = W - 2 * sol, y = 100, l = icindekiler();
      function yazi(t, boy, kalin) { // sözcük sözcük sarar
        var s = '';
        function bas() { y += boy * 1.24; x.fillText(s, sol, y - boy * 0.27); }
        x.font = (kalin ? 700 : 400) + ' ' + boy + 'px "Geist Mono","Geist Mono Yedek",monospace';
        t.split(' ').forEach(function (w) { if (s && x.measureText(s + ' ' + w).width > en) { bas(); s = w; } else s += (s && ' ') + w; });
        bas();
      }
      x.fillStyle = arac.renk('kagit'); x.fillRect(0, 0, W, H);
      x.fillStyle = x.strokeStyle = kahve; x.lineWidth = 2.5; x.strokeRect(56, 56, W - 112, H - 176);
      yazi('İçindekiler:', B, 1);
      (l.length ? l : ['boş']).forEach(function (s, i) { yazi(s + (i < l.length - 1 ? ',' : '.'), B); });
      y += B * 0.42; kimler().forEach(function (s) { yazi(s, K); });
      y += B * 0.42; if (altSatir()) yazi(altSatir(), B);
      y = H - 152 - K * 1.24; x.fillRect(sol, y - K * 0.45, en, 2); yazi(SON, K);
      x.textAlign = 'right'; x.font = '400 28px "Geist Mono","Geist Mono Yedek",monospace'; x.fillText('coldopen.tr', W - 56, H - 62);
      arac.indir(c, 'icindekiler.png');
    }

    document.fonts.ready.then(sigdir);
    addEventListener('resize', function () { sigdir(); if (serit.length && on.offsetWidth !== gen) seritKur(); });
    go(0); dur();
    arac.gor(kv, function () { gorunur = true; }, function () { gorunur = false; if (raf) dur(); }, 0.05);
    if (!arac.az) arac.gor(kv, function () { // iyice görününce hafifçe sallanır: tutulup çevrilebilir
      setTimeout(function () { if (!adim && !raf && !tut) { hiz = 4.2; don(0); } }, 350);
    }, 0, 0.7);
  });
})();
