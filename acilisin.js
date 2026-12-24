/* Cold Open · Sizin açılışınız. Ziyaretçi markasının adını buz halkasının içinde görür, eritir, filmini indirir.
   Ad ve fotoğraf tarayıcıda kalır; hiçbir istek gönderilmez. */
(function () {
  'use strict';
  var sec = document.getElementById('sen');
  if (!sec) return;
  var qs = function (s) { return sec.querySelector(s); };
  var kadraj = qs('.sen-kadraj'), yaziT = qs('.sen-yazi'), buzT = qs('.sen-buz'), girdi = qs('.sen-ad'), durum = qs('.sen-durum');
  var son = qs('.sen-son'), ufle = qs('.sen-ufle'), foto = qs('.sen-foto'), dosya = qs('.sen-dosya');
  var filmD = qs('.sen-film'), kartD = qs('.sen-kart'), bagD = qs('.sen-bag'), wa = qs('.sen-wa');
  var KAHVE = '#26211D', KAGIT = '#E8E6DF', DERIN = '#1B1714';
  var sakin = matchMedia('(prefers-reduced-motion:reduce)').matches || /[?&]sabit=1/.test(location.search);
  var sinir = function (x) { return Math.max(0, Math.min(1, x)); };
  var egri = function (x) { x = sinir(x); return x * x * (3 - 2 * x); };
  var karis = function (a, b, k) { return a + (b - a) * k; };
  // adres yazısı, etiket ve bağlantı ada giremez
  function temiz(s) { return String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} &.'’+!-]/gu, '').replace(/\s+/g, ' ').slice(0, 32); }

  var c = yaziT.getContext('2d'), icerik = document.createElement('canvas'), ic = icerik.getContext('2d');
  var w = 0, h = 0, d = 1, buz = null, resim = null, ad = '', kurulu = false;
  var faz = 'don', t0 = 0, isi = 0, acT = 0, gorunur = false, istek = 0, once = 0, sure = 0, imlec = { x: 0, y: 0, etkin: false }, basili = false;
  var kayit = null, sonCizim = null, taban = 0;

  function boyut() {
    w = kadraj.clientWidth; h = kadraj.clientHeight;
    if (!w || !h) return;
    d = Math.min(devicePixelRatio || 1, 2);
    [yaziT, icerik].forEach(function (k) { k.width = Math.round(w * d); k.height = Math.round(h * d); });
    if (buz) buz.boy(w, h);
    sonCizim = null;
  }

  // adı en çok üç satıra böler, verilen genişliğe sığan en büyük ölçüyü bulur
  function dizgi(k, metin, en, boy) {
    var s = metin.split(' '), secenek = [[metin]];
    if (s.length > 1) for (var i = 1; i < s.length; i++) secenek.push([s.slice(0, i).join(' '), s.slice(i).join(' ')]);
    if (s.length > 2) for (i = 1; i < s.length - 1; i++) for (var j = i + 1; j < s.length; j++) secenek.push([s.slice(0, i).join(' '), s.slice(i, j).join(' '), s.slice(j).join(' ')]);
    var iyi = null;
    k.font = '600 100px Geist, system-ui, sans-serif';
    secenek.forEach(function (sat) {
      var g = Math.max.apply(null, sat.map(function (x) { return k.measureText(x).width; })) || 1;
      var o = Math.min(100 * en / g, boy / (sat.length * .96));
      if (!iyi || o > iyi.o) iyi = { o: o, sat: sat };
    });
    return iyi;
  }

  // buzun ardındaki sahne: kağıt üstünde marka adı ya da ziyaretçinin kendi fotoğrafı
  function sahneCiz(p) {
    var k = ic;
    k.setTransform(d, 0, 0, d, 0, 0);
    k.fillStyle = KAGIT; k.fillRect(0, 0, w, h);
    var renk = KAHVE;
    if (resim) {
      var o = Math.max(w / resim.width, h / resim.height) * (1.08 - .08 * p);
      k.drawImage(resim, (w - resim.width * o) / 2, (h - resim.height * o) / 2, resim.width * o, resim.height * o);
      k.fillStyle = 'rgba(27,23,20,.42)'; k.fillRect(0, 0, w, h);
      renk = KAGIT;
    }
    var metin = ad || 'Markanız', b = dizgi(k, metin, w * karis(.56, .84, p), h * karis(.2, .4, p)), n = b.sat.length;
    k.font = '600 ' + b.o + 'px Geist, system-ui, sans-serif';
    if ('letterSpacing' in k) k.letterSpacing = (-b.o * .035) + 'px';
    k.textAlign = 'center'; k.textBaseline = 'alphabetic'; k.fillStyle = renk;
    b.sat.forEach(function (s, i) { k.fillText(s, w / 2, h / 2 + b.o * (.35 + (i - (n - 1) / 2) * .96)); });
    if ('letterSpacing' in k) k.letterSpacing = '0px';
  }

  // tek kare: içerik halkanın içine kırpılır, üstüne buz çizilir
  function kare(s) {
    var R = Math.min(w * .445, h * .3), icR = R * (.62 + .121 * egri(s.don));
    var r = karis(icR, Math.hypot(w, h) * .515, Math.pow(s.p, 1.48));
    var imza = [ad, !!resim, s.p.toFixed(4), w].join();
    if (imza !== sonCizim) { sahneCiz(egri(s.p)); sonCizim = imza; }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = KAHVE; c.fillRect(0, 0, w, h);
    var gor = egri((s.don - .5) / .3);
    if (gor > 0) {
      c.save();
      c.globalAlpha = gor;
      if (s.p < 1) { c.beginPath(); c.arc(w / 2, h / 2, r + 1, 0, 6.2832); c.clip(); }
      c.drawImage(icerik, 0, 0, w, h);
      c.restore();
    }
    if (buz) buz.ciz({ t: s.t, cx: w / 2, cy: h / 2, r: r, donus: s.aci, don: s.don, erime: s.erime, p: s.p, imlec: s.imlec, kaynaklar: [{ el: icerik, x: 0, y: 0, w: w, h: h }] });
    if (kayit) kayit.kare(s);
  }

  function halkaAci(t, p) {
    var tik = t - 1.46;
    return -25 - 360 * Math.pow(Math.max(0, 1 - t / 1.52), 2.1) + (tik > 0 ? 2.65 * Math.sin(21 * tik) * Math.exp(-9 * tik) : 0) + 3.4 * Math.sin(Math.max(0, t - 1.6) * .23) + p * p * 34;
  }

  function don(z) {
    istek = 0;
    if ((!gorunur && !kayit) || !w) return;
    var f = Math.min(.05, (z - once) / 1000 || .016);
    once = z; sure += f;
    if (kayit) { kayit.ilerle(); basla(); return; }
    if (faz === 'don') {
      if (basili) isi += f * .5;
      if (isi >= 1) { faz = 'ac'; acT = 0; mikKapat(); }
      else if (isi > 0 && !basili) isi = Math.max(0, isi - f * .05);     // dokunulmayınca yavaşça geri donar
    } else if (faz === 'ac') {
      acT += f;
      if (acT > 1.75) { faz = 'acik'; bitti(); }
    }
    taban += ((ad ? .56 : 0) * sinir(sure - 1.6) - taban) * .06;      // ad yazılınca buzun arkasında belirir
    var p = faz === 'acik' ? 1 : (faz === 'ac' ? egri(acT / 1.7) : 0);
    kare({ t: sure, don: sinir((sure - .3) / 1.1), erime: Math.max(taban + (1 - taban) * egri(isi), egri(p * 6)), p: p, aci: halkaAci(sure, p), imlec: imlec });
    if (faz !== 'acik') basla();
  }
  function basla() { if (!sakin && !istek && kurulu && (gorunur || kayit)) istek = requestAnimationFrame(don); }

  function soyle(s) { durum.textContent = s; }
  var odakla = false;      // ziyaretçi düğmeyle erittiyse odak, gizlenen düğmeden sonuca geçer
  function bitti() {
    son.hidden = false; sec.classList.add('bitti');
    var o = document.activeElement;
    if (odakla && (!o || o === document.body || sec.contains(o))) (filmD.hidden ? kartD : filmD).focus({ preventScroll: true });
    odakla = false;
    soyle(ad ? 'Açılışınız hazır.' : 'Şimdi adınızı yazın, açılış sizin olsun.');
  }
  function dondur() {
    if (kayit) return;
    faz = 'don'; isi = 0; sure = 0; taban = 0; odakla = false; son.hidden = true; sec.classList.remove('bitti'); mikKapat();
    soyle(IPUCU);
    basla();
  }
  function erit() { if (kayit || faz !== 'don') return; isi = 1; soyle('Buz eriyor…'); if (buz) buz.isit(w / 2, h / 2, 1); basla(); }
  var IPUCU = matchMedia('(pointer:coarse)').matches ? 'Halkaya basılı tutun ya da parmağınızla ovun.' : 'Halkayı imleçle ovun ya da basılı tutun.';

  /* ---------- dokunma ve imleç ---------- */
  var sonX = 0, sonY = 0;
  function konum(e) { var b = kadraj.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  function icinde(k) { return Math.hypot(k.x - w / 2, k.y - h / 2) < Math.min(w * .5, h * .33); }
  kadraj.addEventListener('pointerdown', function (e) {
    var k = konum(e);
    if (faz !== 'don' || !icinde(k)) return;
    basili = true; sonX = k.x; sonY = k.y; imlec.x = k.x; imlec.y = k.y; imlec.etkin = true;
    if (buz) buz.isit(k.x, k.y, 1);
    basla();
  });
  kadraj.addEventListener('pointermove', function (e) {
    var k = konum(e), var0 = imlec.etkin;
    imlec.etkin = icinde(k); imlec.x = k.x; imlec.y = k.y;
    if (var0 && imlec.etkin && faz === 'don') isi += Math.hypot(k.x - sonX, k.y - sonY) / (Math.min(w * .445, h * .3) * (e.pointerType === 'touch' ? 9 : 16));
    sonX = k.x; sonY = k.y;
    basla();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (o) { kadraj.addEventListener(o, function (e) { basili = false; if (o !== 'pointerup' || e.pointerType === 'touch') imlec.etkin = false; }); });

  /* ---------- üfleme: yalnız düğmeye basınca, yalnız ses şiddeti ---------- */
  var mik = null;
  function mikKapat() { if (!mik) return; clearInterval(mik.say); mik.akis.getTracks().forEach(function (i) { i.stop(); }); mik.ses.close(); mik = null; ufle.textContent = 'Üfleyerek eritin'; }
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext && !sakin) ufle.hidden = false;
  ufle.addEventListener('click', function () {
    if (mik) { mikKapat(); soyle(IPUCU); return; }
    if (faz !== 'don') dondur();
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (akis) {
      var ses = new (window.AudioContext || window.webkitAudioContext)(), a = ses.createAnalyser(), v = new Float32Array(1024), bas = Date.now();
      a.fftSize = 1024; ses.createMediaStreamSource(akis).connect(a);
      ufle.textContent = 'Bırakın';
      soyle('Mikrofona üfleyin.');
      mik = { akis: akis, ses: ses, say: setInterval(function () {
        a.getFloatTimeDomainData(v);
        var g = 0; for (var i = 0; i < v.length; i++) g += v[i] * v[i];
        g = Math.sqrt(g / v.length);
        if (g > .045 && faz === 'don') { isi += Math.min(.05, g * .22); if (buz) buz.isit(w / 2 + (Math.random() - .5) * w * .4, h / 2 + (Math.random() - .5) * w * .4, .8); basla(); }
        if (Date.now() - bas > 20000) { mikKapat(); soyle(IPUCU); }
      }, 50) };
    }).catch(function () { soyle('Mikrofon açılamadı. ' + IPUCU); });
  });

  /* ---------- ad, fotoğraf, yeniden ---------- */
  function adYaz(s, girdiye) {
    ad = temiz(s).trim();
    if (girdiye) girdi.value = ad;
    sonCizim = null;
    wa.href = 'https://wa.me/905403120661?text=' + encodeURIComponent(ad ? 'Merhaba, ben ' + ad + '. Sitenizde açılışımızı erittim, gerçeğini konuşalım.' : 'Merhaba, açılışımızı konuşalım.');
    if (faz === 'acik') kare({ t: sure, don: 1, erime: 1, p: 1, aci: 0, imlec: imlec });
  }
  girdi.addEventListener('input', function () { if (faz === 'acik' && !sakin) dondur(); adYaz(girdi.value); if (sakin) sabitKur(); basla(); });
  qs('.sen-form').addEventListener('submit', function (e) { e.preventDefault(); girdi.blur(); if (sakin) return; kadraj.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); odakla = true; erit(); });
  qs('.sen-bastan').addEventListener('click', function () { dondur(); qs('.sen-erit').focus({ preventScroll: true }); });
  foto.addEventListener('click', function () {
    if (resim) { resim = null; foto.textContent = 'Kendi fotoğrafınızı koyun'; sonCizim = null; if (sakin) sabitKur(); else dondur(); return; }
    dosya.click();
  });
  dosya.addEventListener('change', function () {
    var f = dosya.files[0]; dosya.value = '';
    if (!f) return;
    createImageBitmap(f).then(function (b) {
      // büyük fotoğraf küçültülür, dosya belleği doldurmaz
      var o = Math.min(1, 1600 / Math.max(b.width, b.height)), k = document.createElement('canvas');
      k.width = Math.round(b.width * o); k.height = Math.round(b.height * o);
      k.getContext('2d').drawImage(b, 0, 0, k.width, k.height);
      resim = k; foto.textContent = 'Fotoğrafı kaldırın'; sonCizim = null;
      if (sakin) sabitKur(); else dondur();
    }).catch(function () { soyle('Bu dosya açılamadı. JPG ya da PNG deneyin.'); });
  });

  /* ---------- çıktı: 720×1280, altı saniye ---------- */
  function birlesik(k, en, boy) {
    k.drawImage(yaziT, 0, 0, en, boy);
    if (buz) k.drawImage(buzT, 0, 0, en, boy);
    k.font = '400 22px "Geist Mono", ui-monospace, monospace';
    k.textAlign = 'center'; k.textBaseline = 'alphabetic';
    var acikZemin = !resim && faz2p > .9;
    k.fillStyle = acikZemin ? KAHVE : KAGIT;
    k.fillText('coldopen.tr', en / 2, boy - 64);
  }
  var faz2p = 1;
  function dosyaAdi(uz) { return (ad || 'acilis').toLocaleLowerCase('tr').replace(/\s+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '') + '-cold-open.' + uz; }
  function ver(blob, uz) {
    var f = new File([blob], dosyaAdi(uz), { type: blob.type });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f] }).then(function () { soyle('Hazır.'); }).catch(function (e) { if (e.name !== 'AbortError') indir(f); });
    } else indir(f);
  }
  function indir(f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000); soyle('İndirildi: ' + f.name); }
  function bicim() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
    return ['video/mp4;codecs=avc1.4D401F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (b) { return MediaRecorder.isTypeSupported(b); })[0] || null;
  }
  var tur = bicim();
  if (!tur || sakin) filmD.hidden = true;
  filmD.addEventListener('click', function () {
    if (kayit || !buz) return;
    var k = document.createElement('canvas'); k.width = 720; k.height = 1280;
    var kc = k.getContext('2d'), akis = k.captureStream(30), par = [], bas = performance.now(), kd;
    kd = new MediaRecorder(akis, { mimeType: tur, videoBitsPerSecond: 9000000 });
    kd.ondataavailable = function (e) { if (e.data.size) par.push(e.data); };
    kd.onstop = function () {
      akis.getTracks().forEach(function (i) { i.stop(); });
      kayit = null; faz = 'acik'; filmD.disabled = false;
      ver(new Blob(par, { type: tur.split(';')[0] }), /mp4/.test(tur) ? 'mp4' : 'webm');
    };
    filmD.disabled = true;
    kayit = {
      kare: function (s) { faz2p = s.p; birlesik(kc, 720, 1280); faz2p = 1; },
      ilerle: function () {
        var t = (performance.now() - bas) / 1000, p = egri((t - 2.7) / 1.5);
        soyle('Film hazırlanıyor, ' + Math.max(0, Math.ceil(6 - t)) + ' saniye.');
        kare({ t: t, don: sinir((t - .3) / 1.1), erime: Math.max(egri((t - 1.7) / 1), egri(p * 6)), p: p, aci: halkaAci(t, p), imlec: { x: 0, y: 0, etkin: false } });
        if (t >= 6 && kd.state === 'recording') kd.stop();
      }
    };
    kd.start(500);
    basla();
  });
  kartD.addEventListener('click', function () {
    var k = document.createElement('canvas'); k.width = 1080; k.height = 1920;
    var o = k.getContext('2d');
    if (!sakin) kare({ t: sure, don: 1, erime: 1, p: 1, aci: 0, imlec: imlec });
    o.scale(1.5, 1.5); birlesik(o, 720, 1280);
    k.toBlob(function (b) { ver(b, 'png'); }, 'image/png');
  });
  bagD.addEventListener('click', function () {
    var u = location.origin + location.pathname + '#sen=' + encodeURIComponent(ad);
    var ol = function () { soyle('Bağlantı kopyalandı. Açan kişi adı buzun içinde görür.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(ol, function () { soyle(u); }); else soyle(u);
  });

  // hareket istemeyen ya da WebGL'siz tarayıcı: ad açık hâliyle durur, görsel indirilir
  function sabitKur() { faz = 'acik'; son.hidden = false; kare({ t: 9, don: 1, erime: 1, p: 1, aci: -25, imlec: imlec }); }

  function kur() {
    if (kurulu) return;
    kurulu = true;
    if (!sakin && window.BuzHalka) buz = window.BuzHalka.kur(buzT, { dprEnCok: 1.6 });
    if (!buz) sakin = true;
    boyut();
    if (sakin) {
      ufle.hidden = true; filmD.hidden = true; qs('.sen-bastan').hidden = true; qs('.sen-erit').hidden = true;
      qs('.sen-satir').textContent = 'Markanızın adını yazın, açılış karenizi indirin.';
      soyle('');
      sabitKur();
      return;
    }
    soyle(IPUCU);
    basla();
  }
  addEventListener('resize', function () { if (!kurulu || kayit) return; boyut(); if (sakin) sabitKur(); else if (faz === 'acik') kare({ t: sure, don: 1, erime: 1, p: 1, aci: 0, imlec: imlec }); else basla(); });

  var m = /^#sen=(.*)$/.exec(location.hash);
  if (m) { try { adYaz(decodeURIComponent(m[1]), true); } catch (e) {} } else adYaz('');
  new IntersectionObserver(function (es) {
    gorunur = es[0].isIntersecting;
    if (!gorunur) { mikKapat(); return; }
    (document.fonts ? document.fonts.load('600 100px Geist') : Promise.resolve()).then(function () { sonCizim = null; kur(); basla(); });
  }, { rootMargin: '15% 0px' }).observe(kadraj);
})();
