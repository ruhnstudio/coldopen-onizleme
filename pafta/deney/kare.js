/* kare · yüz hep aynı, yalnız bir önceki plan değişir. Kesmeler sert, döngü yok. */
(function () {
  'use strict';
  if (!window.Deney) return;
  Deney.tanit('kare', function (kok, arac) {
    var PLAN = { // saniye, ad, yüzün aldığı anlam
      yuz: [2.96, 'Yüz'], burger: [2.25, 'Burger', 'Acıkmış gibi.'],
      kopek: [2.42, 'Köpek', 'Birini bekliyor gibi.'], dusus: [2.42, 'Düşüş', 'Kötü haber almış gibi.'],
      bot: [2.42, 'Bot', 'Tatili bitmiş gibi.'], kruvasan: [2.5, 'Kruvasan', 'Diyette gibi.']
    };
    var AYNI = { 'acıktı': 'siz acıktınız', 'özledi': 'siz birini özlediniz', 'korktu': 'haftanız zor geçti' };
    var BOY = 144, GOZ = 192, DUZ = { transform: 'none' }; // şerit gözü, tuval pikseli (4:3)

    function q(s) { return kok.querySelector(s); }
    function qa(s) { return [].slice.call(kok.querySelectorAll(s)); }
    var ekran = q('.kr-ekran'), cift = q('.kr-cift'), serit = q('.kr-serit'), iki = q('.kr-iki'), cizgi = q('.kr-cizgi');
    var soru = q('[data-soru]'), sonuc = q('[data-sonuc]'), cevaplar = q('.kr-cevaplar'), gibi = q('[data-gibi]');
    var raf = qa('.kr-raf button'), yari = qa('.kr-yari canvas');
    var hucre = qa('.kr-hucre').map(function (el) { return { el: el, tuval: el.firstElementChild, ad: '', goz: -1 }; });
    var kat = {}, ust = 1, ustte = 'yuz', cevap = [], klavye, yer = [0, 0];
    var durgun = arac.az || !!(navigator.connection || {}).saveData; // video yok, sabit kare var
    var akan = null, kare = 0, once = 0, ekranda = false, suren = null, ucan = null;
    qa('.kr-kat').forEach(function (el) { kat[el.dataset.kat] = { el: el, img: el.firstElementChild, v: null }; });

    /* saat: yalnız ekran görünürken işler, sekme gizlenince durur */
    function tik(t) {
      var dt = Math.min(100, Math.max(0, t - once));
      once = t; kare = 0;
      if (akan) akan(dt);
      uyan();
    }
    function uyan() { if (akan && !kare && ekranda && !document.hidden) kare = requestAnimationFrame(tik); }
    function kur(fn) { akan = fn; if (!kare) { once = performance.now(); uyan(); } }
    function bitir(sonra) { akan = null; sonra(); }
    function bekle(ms, sonra) { kur(function (dt) { if ((ms -= dt) <= 0) bitir(sonra); }); }
    function durdur() { cancelAnimationFrame(kare); kare = 0; if (suren) suren.pause(); }
    function surdur() {
      if (!ekranda || document.hidden) return;
      if (suren && suren.paused && !suren.ended) oyna(suren);
      if (!kare) { once = performance.now(); uyan(); }
    }
    function sus() { akan = null; if (suren) suren.pause(); if (ucan) ucan.remove(); suren = ucan = null; }

    function kopya(kaynak, en, boy) {
      var c = document.createElement('canvas');
      c.width = en; c.height = boy;
      c.getContext('2d').drawImage(kaynak, 0, 0, en, boy);
      return c;
    }
    /* video örtünün altında başa sarılı bekler */
    function yukle(ad) {
      var k = kat[ad], v;
      if (k.v || durgun) return;
      v = k.v = document.createElement('video');
      v.defaultMuted = v.muted = v.playsInline = true; v.preload = 'auto';
      v.addEventListener('loadeddata', function () { // ilk kare altlık olur, kesmede sabit kare görünmez
        k.el.insertBefore(k.ilk = kopya(v, 960, 720), v);
        ortuAlti(); kucukBas(ad);
      });
      v.src = '../../medya/deney/kare-' + ad + '.mp4';
      k.el.appendChild(v);
    }
    function hazir(ad) { var v = kat[ad].v; return !durgun && !!v && v.readyState > 1; }
    function oyna(v) {
      var s = v.play();
      if (s && s.catch) s.catch(function (e) { // oynamıyorsa sabit kare aynı sürede akar
        if (e.name !== 'NotAllowedError') return;
        durgun = true;
        if (suren === v) { suren = null; kat[ustte].el.classList.add('sabit'); }
      });
    }
    function ortuAlti() {
      for (var a in kat) if (a !== ustte && hazir(a)) {
        kat[a].v.pause();
        if (kat[a].v.currentTime) kat[a].v.currentTime = 0;
        kat[a].el.classList.remove('sabit');
      }
    }
    function hazirOlunca(ad, sonra) {
      var gecen = 0;
      yukle(ad);
      if (durgun) sonra();
      else kur(function (dt) { if ((gecen += dt) > 1600 || durgun || kat[ad].v.readyState > 2) bitir(sonra); });
    }

    /* şerit */
    function olc() { hucre.forEach(function (h) { h.x = h.el.offsetLeft; h.w = h.el.offsetWidth; h.boy = h.el.offsetHeight; }); }
    function cizgiKoy(i, p) { yer = [i, p]; cizgi.style.transform = 'translateX(' + (hucre[i].x + p * hucre[i].w).toFixed(2) + 'px)'; }
    function bas(tuval, kaynak, x) {
      var c = tuval.getContext('2d');
      c.imageSmoothingQuality = 'high';
      if (kaynak.naturalWidth !== 0) c.drawImage(kaynak, 7, 0, 945, 720, x, 0, GOZ - 3, BOY);
    }
    function kapak(ad) { return /dusus|kopek/.test(ad) && kat[ad].ilk || kat[ad].img; } // ikisi ilk karede okunuyor
    function kucukBas(ad) {
      qa('[data-kucuk="' + ad + '"]').forEach(function (t) { t.width = GOZ - 3; t.height = BOY; bas(t, kapak(ad), 0); });
    }
    function filmBas(i, p, kaynak) { // çizgi geçtikçe o anın karesi basılır
      var h = hucre[i], g = Math.min(Math.ceil(h.tuval.width / GOZ) - 1, Math.floor(p * h.tuval.width / GOZ));
      while (h.goz < g) bas(h.tuval, kaynak, ++h.goz * GOZ);
    }
    function parca(i, ad) { // yeni parça, yalnız baş karesi basılı
      var h = hucre[i];
      olc();
      h.ad = ad; h.goz = -1;
      h.tuval.height = BOY;
      h.tuval.width = Math.max(1, Math.round(BOY * h.w / (h.boy || 1)));
      h.el.classList.toggle('bos', !ad);
      if (ad) bas(h.tuval, kapak(ad), 0);
    }
    function tak(ad, kucuk, sonra) { // eski parça kalkar; yenisi soldan ya da raftan gelir
      var h = hucre[0], c = h.tuval, r, s, y, o;
      function otur() {
        if (ucan) ucan.remove();
        ucan = null;
        parca(0, ad);
        if (!kucuk) c.animate([{ transform: 'translateX(-103%)' }, DUZ], { duration: 400, easing: 'cubic-bezier(.25,1.2,.45,1)' });
        hucre[1].el.animate([DUZ, { transform: 'translateX(7px)', offset: .3 }, DUZ], { duration: 380, delay: kucuk ? 0 : 150, easing: 'ease-out' });
        bekle(kucuk ? 110 : 300, sonra);
      }
      if (h.ad === ad) { sonra(); return; }
      if (arac.az || !c.animate) { parca(0, ad); sonra(); return; }
      if (h.ad) c.animate([DUZ, { transform: 'translateY(-106%)' }], { duration: 190, easing: 'cubic-bezier(.6,0,1,.7)' });
      if (!kucuk) { bekle(165, otur); return; }
      r = kucuk.getBoundingClientRect(); s = serit.getBoundingClientRect(); y = r.top - s.top; o = r.height / s.height;
      ucan = serit.appendChild(kopya(kucuk, GOZ - 3, BOY));
      ucan.className = 'kr-ucan';
      ucan.animate([{ translate: r.left - s.left + 'px 0' }, { translate: '0 0' }], { duration: 460, fill: 'both', easing: 'cubic-bezier(.7,0,.2,1)' });
      ucan.animate([
        { transform: 'translateY(' + y + 'px) scale(' + o + ')', easing: 'cubic-bezier(.2,.7,.5,1)' },
        { transform: 'translateY(' + (y - 14) + 'px) scale(' + o * 1.05 + ')', offset: .2, easing: 'cubic-bezier(.45,0,.2,1)' },
        DUZ], { duration: 460, fill: 'both' });
      bekle(165, function () { parca(0, ''); bekle(285, otur); });
    }

    function one(ad, akar) {
      kat[ad].el.classList.toggle('sabit', !akar);
      kat[ad].el.style.zIndex = ++ust; ustte = ad;
      ekran.setAttribute('aria-label', PLAN[ad][1]);
    }
    /* sert kesme: plan üste gelir, süresince akar, son karesinde kalır */
    function plan(ad, i, sonra) {
      var k = kat[ad], v = k.v, akar = hazir(ad), sure = PLAN[ad][0], gecen = 0, toplam = 0, son = -1, durak = 0;
      if (suren) suren.pause();
      suren = akar ? v : null;
      one(ad, akar);
      if (arac.az) {
        filmBas(i, 1, k.img); cizgiKoy(i, i);
        if (i) sonra(); else bekle(sure * 1000, sonra);
        return;
      }
      if (akar) { if (v.currentTime > .06) v.currentTime = 0; oyna(v); }
      kur(function (dt) {
        var p;
        if (toplam < 150 && (toplam += dt) >= 150) ortuAlti();
        if (suren) {
          if (suren.currentTime === son) durak += dt; else { durak = 0; son = suren.currentTime; }
          if (durak > 1500 && !suren.ended) { gecen = son * 1000; suren.pause(); suren = null; } // ağ takıldı: saat sürer
        }
        p = suren ? (suren.ended ? 1 : Math.min(.999, son / sure)) : Math.min(1, (gecen += dt) / 1000 / sure);
        filmBas(i, p, suren || k.img);
        cizgiKoy(i, p);
        if (p >= 1) { suren = null; bitir(sonra); }
      });
    }

    /* söz */
    function sec(b) { raf.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
    function yaz(metin) { soru.classList.remove('kr-buyuk'); soru.textContent = metin; sonuc.hidden = true; }
    function adim(ad) {
      qa('[data-adim]').forEach(function (e) { e.hidden = e.dataset.adim !== ad; });
      var e = document.activeElement, b = ad && q('[data-adim="' + ad + '"] button');
      if (klavye && b && (!e || e === document.body || e.closest('[hidden]'))) b.focus({ preventScroll: true });
    }
    function seyret(on, metin) {
      adim('');
      plan(on, 0, function () {
        plan('yuz', 1, function () {
          cevaplar.className = 'kr-cevaplar';
          qa('[data-cevap]').forEach(function (b) { b.removeAttribute('aria-pressed'); });
          yaz(metin); adim('cevap');
        });
      });
    }
    function buyut(s) { return s[0].toLocaleUpperCase('tr') + s.slice(1); }

    /* 1 · yüzün sabit karesi */
    function basla() {
      sus(); cevap = [];
      cift.hidden = iki.hidden = gibi.hidden = true; serit.hidden = false;
      one('yuz', false);
      yaz('1918’den bir yüz, 2026’dan bir burger.');
      parca(0, 'burger'); parca(1, 'yuz'); cizgiKoy(0, 0);
      adim('bas');
    }
    /* 4 · tek videodan iki tuval: iki yüz aynı saniyede */
    function sonucGoster() {
      var v = kat.yuz.v, akar = hazir('yuz'), sure = 0, a = cevap[0], b = cevap[1];
      function ciz() {
        yari.forEach(function (c) { c.getContext('2d').drawImage(akar ? v : kat.yuz.img, 518 - c.width / 2, 0, c.width, 720, 0, 0, c.width, 720); });
      }
      function ac() {
        cift.hidden = iki.hidden = false; serit.hidden = true;
        kucukBas('burger'); kucukBas('dusus');
        yari.forEach(function (c) { var y = c.parentNode; c.height = 720; c.width = Math.round(720 * y.clientWidth / y.clientHeight); });
        ekran.setAttribute('aria-label', 'Aynı yüz, iki kez');
        q('[data-cevap-1]').textContent = buyut(a);
        q('[data-cevap-2]').textContent = buyut(b);
        soru.textContent = ''; soru.classList.add('kr-buyuk');
        ['Aynı adam. ', 'Aynı saniye.'].forEach(function (s) { soru.appendChild(document.createElement('span')).textContent = s; });
        sonuc.textContent = a === b
          ? 'İki kez “' + a + '” dediniz. Ya kurguya kanmadınız ya da ' + AYNI[a] + '.'
          : 'İlkinde “' + a + '” dediniz, ikincisinde “' + b + '”. Adam ikisinde de aynı adam.';
        sonuc.hidden = false;
        adim('sonuc');
      }
      if (!akar) { ac(); ciz(); return; }
      suren = v; v.currentTime = 0; oyna(v);
      kur(function (dt) {
        sure += dt;
        if (cift.hidden) { if (v.seeking && sure < 500) return; ac(); }
        ciz();
        if (v.ended || sure > 5000) akan = suren = null;
      });
    }
    /* 5 · kurgu masası */
    function masa() {
      sus();
      cift.hidden = iki.hidden = true; serit.hidden = false;
      sec(null);
      yaz('Öne ne koyarsanız onu hissediyor.');
      gibi.textContent = ''; gibi.hidden = false;
      raf.forEach(function (b) { kucukBas(b.dataset.plan); });
      parca(0, ''); filmBas(1, 1, kat.yuz.img); cizgiKoy(0, 0);
      one('yuz', hazir('yuz'));
      adim('masa');
    }
    function koy(b) {
      var ad = b.dataset.plan;
      sus();
      sec(b);
      gibi.textContent = '';
      cizgiKoy(0, 0);
      tak(ad, b.firstElementChild, function () {
        hazirOlunca(ad, function () {
          plan(ad, 0, function () { gibi.textContent = PLAN[ad][2]; plan('yuz', 1, function () {}); });
        });
      });
    }

    // imleç duruyorsa cevap seçili gibi görünmesin
    cevaplar.addEventListener('pointermove', function (e) { if (e.movementX || e.movementY) cevaplar.classList.add('fare'); });
    kok.addEventListener('click', function (e) {
      var b = e.target.closest('button'), is = b && b.dataset.is, az = arac.az;
      if (!b) return;
      klavye = !e.detail;
      if (is === 'oynat') {
        adim('');
        for (var a in PLAN) { yukle(a); if (kat[a].v) { oyna(kat[a].v); kat[a].v.pause(); } } // tıklama hepsinin kilidini açar
        hazirOlunca('burger', function () { seyret('burger', 'Sizce ne hissediyor?'); });
      }
      else if (is === 'bastan') basla();
      else if (is === 'masa') masa();
      else if (b.dataset.plan) koy(b);
      else if (b.dataset.cevap && !cevaplar.classList.contains('verildi')) {
        cevaplar.classList.add('verildi'); b.setAttribute('aria-pressed', 'true');
        cevap.push(b.dataset.cevap);
        if (cevap.length > 1) { bekle(az ? 0 : 620, sonucGoster); return; }
        yaz('Bir daha bakın.');
        bekle(az ? 0 : 420, function () {
          tak('dusus', null, function () { bekle(az ? 0 : 260, function () { seyret('dusus', 'Peki şimdi?'); }); });
        });
      }
    });
    ['burger', 'yuz'].forEach(function (ad, i) {
      kat[ad].img.addEventListener('load', function () { if (hucre[i].ad === ad && hucre[i].goz < 0) bas(hucre[i].tuval, this, 0); });
    });
    addEventListener('resize', function () { if (!serit.hidden) { olc(); cizgiKoy(yer[0], yer[1]); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden) durdur(); else surdur(); });
    basla();
    arac.gor(ekran, function () { ekranda = true; yukle('yuz'); yukle('burger'); surdur(); }, function () { ekranda = false; durdur(); }, .05);
  });
})();
