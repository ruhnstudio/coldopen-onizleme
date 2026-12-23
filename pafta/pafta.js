/* Pafta yazı sayfası: okuma halkası, dizinde etkin bölüm, kaynak işareti, kaydet kutusu sayacı, ekibine at. */
(function () {
  'use strict';
  var qs = function (s, k) { return (k || document).querySelector(s); };
  var qsa = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };

  /* okuma halkası: yay 0 → 320 derece; halka hiç kapanmaz */
  var halka = qs('.yz-okuma'), yay = qs('.yz-okuma-yay'), metin = qs('.yz-metin');
  var bekliyor = false;
  function ilerleme() {
    bekliyor = false;
    if (!halka || !metin) return;
    var r = metin.getBoundingClientRect();
    var yol = r.height - innerHeight * 0.6;
    var p = yol > 0 ? Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / yol)) : 1;
    yay.style.strokeDasharray = (320 * p).toFixed(1) + ' 360';
    halka.classList.toggle('gorunur', r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.2);
  }
  addEventListener('scroll', function () { if (!bekliyor) { bekliyor = true; requestAnimationFrame(ilerleme); } }, { passive: true });
  addEventListener('resize', ilerleme);
  ilerleme();

  /* dizinde etkin bölüm */
  var baglar = qsa('.yz-dizin a');
  var hedefler = baglar.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  if ('IntersectionObserver' in window && hedefler.length) {
    var gorunen = {};
    var io = new IntersectionObserver(function (kayitlar) {
      kayitlar.forEach(function (k) { gorunen[k.target.id] = k.isIntersecting; });
      var ilk = -1;
      hedefler.forEach(function (h, i) { if (h && gorunen[h.id] && ilk < 0) ilk = i; });
      if (ilk < 0) return;
      baglar.forEach(function (a, i) { a.classList.toggle('etkin', i === ilk); });
    }, { rootMargin: '-18% 0px -62% 0px' });
    hedefler.forEach(function (h) { if (h) io.observe(h); });
  }

  /* kaynak işareti: kenar notu görünmüyorsa (dar ekran) dokununca paragrafın içinde açılır.
     Geniş ekranda not zaten kenarda durur; bağ kaynakçaya iner. */
  qsa('.yz-is a').forEach(function (a) {
    var not = document.getElementById(a.getAttribute('aria-controls'));
    if (!not) return;
    a.addEventListener('click', function (e) {
      var acik = not.classList.contains('acik');
      if (!acik && getComputedStyle(not).display !== 'none') return;
      e.preventDefault();
      not.classList.toggle('acik', !acik);
      a.setAttribute('aria-expanded', acik ? 'false' : 'true');
    });
  });

  /* kaydet kutusu: işaretler bu cihazda kalır */
  qsa('.yz-kutu').forEach(function (kutu) {
    var anahtar = 'pafta:' + location.pathname + '#' + kutu.id;
    var kutular = qsa('input', kutu), say = qs('[data-say]', kutu);
    var kayit = [];
    try { kayit = JSON.parse(localStorage.getItem(anahtar) || '[]'); } catch (e) {}
    function yaz() {
      var d = kutular.map(function (k) { return k.checked ? 1 : 0; });
      if (say) say.textContent = d.reduce(function (a, b) { return a + b; }, 0);
      try { localStorage.setItem(anahtar, JSON.stringify(d)); } catch (e) {}
    }
    kutular.forEach(function (k, i) { k.checked = !!kayit[i]; k.addEventListener('change', yaz); });
    yaz();
  });

  /* ekibine at */
  var soz = qs('#at-soz');
  var kopya = qs('[data-kopyala]');
  if (soz && kopya) {
    if (!navigator.clipboard) kopya.hidden = true;
    kopya.addEventListener('click', function () {
      navigator.clipboard.writeText(soz.textContent.trim() + ' ' + location.href).then(function () {
        var eski = kopya.textContent;
        kopya.textContent = 'Kopyalandı'; kopya.classList.add('oldu');
        setTimeout(function () { kopya.textContent = eski; kopya.classList.remove('oldu'); }, 1800);
      });
    });
  }
  var wa = qs('[data-wa]');
  if (wa && soz) wa.href = 'https://wa.me/?text=' + encodeURIComponent(soz.textContent.trim() + ' ' + location.href);

  /* ==== 23 Ara 2026: kapak çizimi, şekiller, haber bandı ==== */
  var az = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* kapak görününce bir kez çizilir; sayfa geçişiyle geldiyse zaten çizilmiştir */
  if (!az && 'IntersectionObserver' in window) {
    var ucarak = document.documentElement.classList.contains('kapi-gecis');
    try { var gv = JSON.parse(sessionStorage.getItem('co-gecis') || 'null'); if (gv && gv.kapak && Date.now() - gv.t < 5000) ucarak = true; } catch (e) {}
    var kapaklar = qsa('.kp').filter(function (k) { return !(ucarak && k.hasAttribute('data-kapak')); });
    var kio = new IntersectionObserver(function (l) {
      l.forEach(function (k) {
        if (!k.isIntersecting) return;
        k.target.classList.remove('bekle'); k.target.classList.add('ciz'); kio.unobserve(k.target);
      });
    }, { threshold: 0.2 });
    kapaklar.forEach(function (k) { k.classList.add('bekle'); kio.observe(k); });
  }

  /* süre şekli: çubuklar gerçek süresinde dolar, biten başa sarar */
  qsa('.sek-sure').forEach(function (s) {
    if (az) return;
    var cubuk = qsa('[data-sn]', s), yazi = qs('[data-canli]', s), bas = 0, gorunur = false, son = '';
    yazi.hidden = false;
    function sure(n) { n = Math.floor(n); return n < 60 ? n + ' saniye' : Math.floor(n / 60) + ' dakika' + (n % 60 ? ' ' + (n % 60) + ' saniye' : ''); }
    function kare(t) {
      if (!gorunur) return;
      if (!bas) bas = t;
      var g = (t - bas) / 1000;
      cubuk.forEach(function (c) { var n = +c.dataset.sn; c.style.transform = 'scaleX(' + (g % n / n).toFixed(4) + ')'; });
      var k = Math.floor(g / 25), m = 'Bu şekle ' + sure(g) + ' baktınız. ' + (k ? '1930’ların jeneriği ' + k + ' kez bitti, ' : '1930’ların jeneriği bitmek üzere, ') + (g < 343 ? '2020’lerinki sürüyor.' : '2020’lerinki de bitti.');
      if (m !== son) { yazi.textContent = m; son = m; }
      requestAnimationFrame(kare);
    }
    var gizlenen = 0;
    new IntersectionObserver(function (l) {
      var v = l[l.length - 1].isIntersecting;
      if (v && !gorunur) { gorunur = true; if (gizlenen) { bas += performance.now() - gizlenen; } requestAnimationFrame(kare); }
      else if (!v && gorunur) { gorunur = false; gizlenen = performance.now(); }
    }, { threshold: 0.35 }).observe(s);
  });

  /* büyüme şekli: düğme enflasyonu çıkarır, geri koyar */
  qsa('[data-buyume]').forEach(function (b) {
    var n = qs('[data-bu-n]', b), c = qs('[data-bu-c]', b), ad = qs('[data-bu-ad]', b), d = qs('[data-bu-dugme]', b);
    qs('[data-bu-iki]', b).hidden = true; d.hidden = false;
    var su = 37, hedef = 37, is = 0;
    ad.setAttribute('aria-live', 'polite');
    function yaz(v) { n.textContent = v.toFixed(1).replace('.', ','); c.style.width = (v / 37 * 100) + '%'; }
    d.addEventListener('click', function () {
      hedef = hedef === 37 ? 1.6 : 37;
      d.textContent = hedef === 37 ? 'Enflasyonu çıkar' : 'Enflasyonu geri koy';
      ad.textContent = hedef === 37 ? 'Rapordaki ilk sayı, yüzde' : 'Enflasyon çıkınca, yüzde';
      cancelAnimationFrame(is);
      if (az) { su = hedef; yaz(su); return; }
      var ilk = su, t0 = performance.now();
      (function ad2(t) {
        var p = Math.min(1, Math.max(0, (t - t0) / 1100)), e = 1 - Math.pow(1 - p, 3);
        su = ilk + (hedef - ilk) * e; yaz(su);
        if (p < 1) is = requestAnimationFrame(ad2);
      })(t0);
    });
  });

  /* haber bandı. ABONE_ADRES boşken kayıt hazır WhatsApp mesajıyla gelir.
     Adres defteri kurulunca (bulten/KURULUM.md) Apps Script adresi buraya yazılır; form kendiliğinden e-posta kaydına döner. */
  var ABONE_ADRES = '';
  qsa('form[data-haber]').forEach(function (f) {
    var e = qs('input[type=email]', f), not = qs('[data-hb-not]', f), dugme = qs('[data-hb-dugme]', f), durum = qs('[data-hb-durum]', f);
    var acilis = Date.now();
    if (ABONE_ADRES) {
      not.textContent = 'Yeni yazı çıktığında tek e-posta gelir. Her e-postanın altında çıkış bağı bulunur.';
      dugme.textContent = 'Kaydol';
      var o = document.createElement('label'); o.className = 'hb-onay';
      o.innerHTML = '<input type="checkbox" name="riza" value="evet" required><span>Pafta yazıları için bu adrese e-posta gönderilmesini kabul ediyorum.</span>';
      f.insertBefore(o, not);
      var t = document.createElement('input'); t.name = 'web'; t.className = 'hb-tuzak'; t.tabIndex = -1; t.autocomplete = 'off'; t.setAttribute('aria-hidden', 'true'); f.appendChild(t);
    }
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!ABONE_ADRES) {
        location.href = f.action + '?text=' + encodeURIComponent('Pafta’da yeni yazı çıkınca bu adrese e-posta gönderilmesini istiyorum: ' + e.value.trim());
        return;
      }
      var v = new FormData();
      v.append('eposta', e.value.trim()); v.append('riza', 'evet'); v.append('kaynak', f.dataset.haber); v.append('web', f.elements.web.value); v.append('sure', String(Date.now() - acilis));
      dugme.disabled = true; durum.textContent = 'Gönderiliyor.';
      fetch(ABONE_ADRES, { method: 'POST', mode: 'no-cors', body: v }).then(function () {
        durum.textContent = 'Onay e-postası yolda. İçindeki bağa dokununca kayıt tamamlanır.'; f.reset();
      }, function () { durum.textContent = 'Bağlantı kurulamadı, kayıt alınmadı. Birkaç dakika sonra yeniden deneyin.'; }).then(function () { dugme.disabled = false; });
    });
  });
})();
