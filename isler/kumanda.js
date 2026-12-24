/* Cold Open · İşler sahnesi (24 Ara 2026): ekran televizyon, altı sektör altı kanal, adlar kumanda. */
(function () {
  var s = document.querySelector('.tv'); if (!s) return;
  var kok = document.documentElement, sakin = kok.classList.contains('sabit'), tel = matchMedia('(max-width:899px)');
  var ekran = s.querySelector('.tv-ekran'), yazi = s.querySelector('.tv-soz span'), no = s.querySelector('.tv-no'), yol = s.getAttribute('data-yol');
  var K = [].map.call(s.querySelectorAll('.km-liste a'), function (a) {
    var d = document.createElement('span'); d.className = 'km-dolu'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = a.innerHTML; a.appendChild(d);
    return { a: a, li: a.parentNode, ad: a.getAttribute('data-film'), soz: a.getAttribute('data-soz'), kare: null, v: null, ek: '' };
  });
  K[0].kare = ekran.querySelector('.tv-kare');
  var simdi = 0, oto = !sakin, gorunur = true, durdu = false, giden = false, renkZ = 0, basili = 0, bekle = 0, tur = 'mouse';
  function ek() { return tel.matches ? '-tel' : '-masa'; }
  function akar() { return gorunur && !durdu && !document.hidden && !sakin; }
  function kare(k) {
    if (k.kare) return k.kare;
    var p = document.createElement('picture'); p.className = 'tv-kare';
    p.innerHTML = '<source media="(max-width:899px)" srcset="' + yol + k.ad + '-tel.webp"><img src="' + yol + k.ad + '-masa.webp" alt="" width="1600" height="900" decoding="async">';
    ekran.appendChild(p); return (k.kare = p);
  }
  function film(k) {
    if (sakin) return null; if (k.v && k.ek === ek()) return k.v;
    if (k.v) { k.v.pause(); k.v.remove(); }
    var v = document.createElement('video'); v.className = 'tv-film'; v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'auto'; v.tabIndex = -1; k.ek = ek(); v.src = yol + k.ad + k.ek + '.mp4'; ekran.appendChild(v); return (k.v = v);
  }
  function oynat() {
    s.classList.toggle('dursun', !akar());
    var v = film(K[simdi]); if (!v) return;
    if (!akar()) { v.pause(); return; }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  /* önce siyah beyaz kare gelir, film hazır olunca renk açılır; tuşun dolması da o anda başlar */
  function renklen() {
    var k = K[simdi], v = k.v;
    function ac() { if (K[simdi] !== k) return; if (v) v.classList.add('renk'); if (oto) s.classList.add('oto'); }
    s.classList.add('renk');
    if (!v) return; if (v.readyState > 2 && !v.paused) ac(); else v.addEventListener('playing', ac, { once: true });
    if (oto) { var n = K[(simdi + 1) % K.length]; kare(n); film(n); }
  }
  function kanal(i, elle) {
    if (elle && oto) { oto = false; s.classList.remove('oto'); }
    if (i === simdi) return;
    var k = K[i]; kare(k); simdi = i;
    K.forEach(function (x, n) {
      x.li.classList.toggle('acik', n === i); if (x.kare) x.kare.classList.toggle('acik', n === i);
      if (x.v) { x.v.classList.remove('renk'); if (n !== i) x.v.pause(); }
    });
    s.classList.remove('renk', 'oto'); yazi.textContent = k.soz; ekran.href = k.a.href;
    no.textContent = i + 1; no.classList.remove('bak'); void no.offsetWidth; no.classList.add('bak');
    if (k.v && k.v.readyState) k.v.currentTime = 0;
    oynat(); clearTimeout(renkZ); renkZ = setTimeout(renklen, sakin ? 0 : 360);
  }
  /* açarken kumanda aşağı iner; film sektör sayfasında aynı kareden sürer */
  function git(i) {
    if (giden) return; giden = true; kanal(i, true);
    if (sakin) { location.href = K[i].a.href; return; }
    s.classList.add('gidiyor'); kok.classList.add('doldu'); setTimeout(function () { birak(K[i]); }, 340);
  }
  function birak(k) {
    var v = k.v, canli = v && v.readyState > 1 && v.classList.contains('renk'), kaynak = canli ? v : k.kare.querySelector('img'), kopya = null;
    if (v) v.pause();
    try {
      var c = document.createElement('canvas'), en = kaynak.videoWidth || kaynak.naturalWidth, boy = kaynak.videoHeight || kaynak.naturalHeight;
      c.width = tel.matches ? 640 : 1440; c.height = Math.round(c.width * boy / en); c.getContext('2d').drawImage(kaynak, 0, 0, c.width, c.height); kopya = c.toDataURL('image/jpeg', .82);
    } catch (e) {}
    try { sessionStorage.setItem('co-film', JSON.stringify({ ad: k.ad + ek(), an: canli ? v.currentTime : 0, t: Date.now(), kare: kopya })); } catch (e) {}
    location.href = k.a.href;
  }
  function duz(e) { return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey); }
  s.addEventListener('pointerdown', function (e) { tur = e.pointerType; basili = simdi; }, true);
  K.forEach(function (k, i) {
    k.a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; clearTimeout(bekle); bekle = setTimeout(function () { kanal(i, true); }, 90); });
    k.a.addEventListener('pointerleave', function () { clearTimeout(bekle); });
    k.a.addEventListener('focus', function () { if (k.a.matches(':focus-visible')) kanal(i, true); });
    /* parmakla ilk dokunuş kanalı değiştirir, açık kanala dokununca işler açılır */
    k.a.addEventListener('click', function (e) { if (!duz(e)) return; e.preventDefault(); if (tur !== 'mouse' && e.detail && i !== basili) { kanal(i, true); return; } git(i); });
  });
  ekran.addEventListener('click', function (e) { if (!duz(e)) return; e.preventDefault(); git(simdi); });
  addEventListener('keydown', function (e) {
    /* rakam tuşu yalnız odak ya da fare televizyondayken çalışır */
    if (!gorunur || !duz(e) || document.querySelector('dialog[open]') || !(s.contains(e.target) || e.target === document.body && s.matches(':hover'))) return;
    var n = +e.key; if (n >= 1 && n <= K.length) kanal(n - 1, true);
  });
  s.addEventListener('animationend', function (e) { if (e.animationName === 'km-doldur' && oto) kanal((simdi + 1) % K.length); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (g) { gorunur = g[g.length - 1].intersectionRatio > .3; kok.classList.toggle('tv-acik', gorunur); oynat(); }, { threshold: [0, .3, .6] }).observe(s);
  document.addEventListener('visibilitychange', oynat);
  document.addEventListener('co-durdur', function (e) { durdu = e.detail; oynat(); });
  if (tel.addEventListener) tel.addEventListener('change', function () { oynat(); clearTimeout(renkZ); renkZ = setTimeout(renklen, 360); });
  addEventListener('pageshow', function (e) { if (!e.persisted) return; giden = false; kok.classList.remove('doldu'); s.classList.remove('gidiyor'); oynat(); });
  addEventListener('load', function () { setTimeout(function () { K.forEach(kare); }, 1200); });
  oynat(); renkZ = setTimeout(renklen, sakin ? 0 : 700);
})();
