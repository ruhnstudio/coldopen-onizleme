/* Cold Open · Paketler (24 Ara 2026): beş cümleden biri seçilir, yanında gerçek örneği ve hazır mesajı açılır */
(function () {
  var kok = document.documentElement, sakin = kok.classList.contains('sabit'), durdu = false;
  var tel = matchMedia('(max-width:899px)'), fare = matchMedia('(hover:hover) and (pointer:fine)');
  function hepsi(q, k) { return [].slice.call((k || document).querySelectorAll(q)); }
  var haller = hepsi('.hal').map(function (h) {
    return { ad: h.querySelector('.panel').getAttribute('data-ad'), baslik: h.querySelector('.soz'), dugme: h.querySelector('.soz button'), panel: h.querySelector('.panel') };
  });
  var acik = null, zaman = [];

  /* film: yalnız açık panelde ve ekrandayken oynar */
  function oynat(v) {
    if (sakin || durdu || document.hidden) return;
    if (!v.getAttribute('src')) { v.src = v.getAttribute('data-src'); v.addEventListener('playing', function () { v.classList.add('canli'); }); }
    var s = v.play(); if (s && s.catch) s.catch(function () {});
  }
  function dur(v) { if (v.getAttribute('src')) v.pause(); }
  var gorunen = new Set(), gozcu = 'IntersectionObserver' in window && new IntersectionObserver(function (k) {
    k.forEach(function (o) { if (o.isIntersecting) { gorunen.add(o.target); if (uygun(o.target)) oynat(o.target); } else { gorunen.delete(o.target); dur(o.target); } });
  }, { threshold: .25 });
  function uygun(v) { return !v.closest('.tek') || !fare.matches || v.closest('.tek').matches(':hover,:focus-visible'); }
  function yenile() { gorunen.forEach(function (v) { if (uygun(v)) oynat(v); else dur(v); }); }
  if (gozcu) hepsi('video[data-src]').forEach(function (v) { gozcu.observe(v); });
  hepsi('.tek').forEach(function (t) {
    var v = t.querySelector('video'); if (!v) return;
    function gir() { if (fare.matches) oynat(v); }
    function cik() { if (fare.matches) { dur(v); v.classList.remove('canli'); } }
    t.addEventListener('pointerenter', gir); t.addEventListener('pointerleave', cik);
    t.addEventListener('focus', gir); t.addEventListener('blur', cik);
    v.addEventListener('playing', function () { v.classList.add('canli'); });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) gorunen.forEach(dur); else yenile(); });

  /* karşılama: sorular gelir, cevaplar gider; kimse dokunmaz */
  function sohbet(p) {
    var u = p.querySelector('.sohbet'); if (!u) return;
    var s = hepsi('.soh', u);
    zaman.forEach(clearTimeout); zaman = [];
    s.forEach(function (x) { x.classList.remove('geldi', 'yaziyor', 'yanit'); });
    if (sakin || durdu) { u.classList.remove('oynuyor'); return; }
    u.classList.add('oynuyor');
    var an = [250, 900, 2300, 3100];
    s.forEach(function (x, i) {
      zaman.push(setTimeout(function () { x.classList.add('geldi'); }, an[i]));
      zaman.push(setTimeout(function () { x.classList.add('yaziyor'); }, an[i] + 650));
      zaman.push(setTimeout(function () { x.classList.remove('yaziyor'); x.classList.add('yanit'); }, an[i] + 1650));
    });
  }

  /* vitrin: dokunulan parça düzelir, teşhisi alta yazılır; beşi bitince ışık yanar */
  var vt = document.querySelector('.vt'), vtSaat = 0;
  function vtYaz(m, n) { var k = vt.parentNode; k.querySelector('.vt-not').textContent = m; k.querySelector('.vt-say').textContent = n + '/5'; }
  function vtKur() {
    clearTimeout(vtSaat); vt.classList.remove('yandi');
    hepsi('.vt-p', vt).forEach(function (b) { b.classList.remove('tamam'); b.removeAttribute('aria-disabled'); b.tabIndex = 0; });
    vtYaz('Beş şey dağınık. Dokunun, toparlansın.', 0);
  }
  if (vt) {
    vtKur();
    vt.addEventListener('click', function (e) {
      var b = e.target.closest('.vt-p'); if (!b || b.classList.contains('tamam')) return;
      b.classList.add('tamam'); b.setAttribute('aria-disabled', 'true');
      var kalan = hepsi('.vt-p:not(.tamam)', vt);
      vtYaz(b.getAttribute('data-not'), 5 - kalan.length);
      if (b.classList.contains('vt-duyuru')) { if (document.activeElement === b && kalan[0]) kalan[0].focus({ preventScroll: true }); b.tabIndex = -1; }
      if (!kalan.length) vtSaat = setTimeout(function () { vt.classList.add('yandi'); vtYaz('Toplandı. Kedi bizden.', 5); }, 1500);
    });
  }

  function ac(h, ek) {
    ek = ek || {};
    if (acik === h && !ek.zorla) return;
    var yer = ek.tut ? h.dugme.getBoundingClientRect().top : 0;
    haller.forEach(function (x) {
      var a = x === h;
      x.dugme.setAttribute('aria-expanded', a ? 'true' : 'false');
      x.panel.classList.toggle('acik', a); x.panel.classList.remove('kes');
      var w = x.panel.querySelector('.p-git .dugme');
      if (a) w.id = 'wa-dugme'; else w.removeAttribute('id');
    });
    acik = h;
    if (!h) return;
    durdurKoy();
    if (!ek.sessiz) { void h.panel.offsetWidth; h.panel.classList.add('kes'); }
    if (ek.tut) { var f = h.dugme.getBoundingClientRect().top - yer; if (Math.abs(f) > 1) scrollBy({ top: f, behavior: 'instant' }); }
    sohbet(h.panel); if (vt && h.panel.contains(vt)) vtKur();
    requestAnimationFrame(yenile);
  }
  function kapat(h) {
    h.dugme.setAttribute('aria-expanded', 'false'); h.panel.classList.remove('acik', 'kes');
    h.panel.querySelector('.p-git .dugme').removeAttribute('id'); acik = null; durdurKoy();
  }
  haller.forEach(function (h) {
    h.dugme.addEventListener('click', function () {
      if (acik === h) { if (tel.matches) kapat(h); return; }
      ac(h, { tut: tel.matches });
      if (history.replaceState) history.replaceState(null, '', '#' + h.ad);
    });
  });

  /* adresle gelen: paket, tek iş ya da sektör; hazır mesaj ona göre değişir */
  var MESAJ = {
    'kimlik': 'Merhaba, logo ve kurumsal kimlik lazım. Anlatayım.', 'web-sitesi': 'Merhaba, web sitesi lazım. Anlatayım.',
    'masa-karekodu': 'Merhaba, masalara karekod kartı lazım. Anlatayım.', 'reklam': 'Merhaba, reklam filmi lazım. Anlatayım.',
    'etkinlik': 'Merhaba, bir gecemiz çekilecek. Anlatayım.', 'gayrimenkul': 'Merhaba, konut filmi lazım. Anlatayım.',
    'uzman': 'Merhaba, konuşacağım bir video lazım. Anlatayım.', 'yapay-zeka': 'Merhaba, yapay zekayla bir film lazım. Anlatayım.',
    'restoran': 'Merhaba, masa ve rezervasyon sorularına yetişemiyoruz.', 'emlak': 'Merhaba, ilan sorularına yetişemiyoruz.',
    'mali-musavir': 'Merhaba, evrak takibine yetişemiyoruz.', 'oto-servis': 'Merhaba, “araç hazır mı” sorularına yetişemiyoruz.'
  };
  function mesajYaz(p, m) {
    var w = p.querySelector('.p-git .dugme');
    w.href = 'https://wa.me/905403120661?text=' + encodeURIComponent(m);
    p.querySelector('.mesaj-ic').textContent = m;
  }
  function adresten(ilk) {
    var ad = decodeURIComponent(location.hash.slice(1)), el = ad && document.getElementById(ad);
    var p = el && (el.closest('.panel') || (el.classList.contains('soz') && el.nextElementSibling));
    if (!p) return false;
    var h = haller.filter(function (x) { return x.panel === p; })[0];
    hepsi('.isaret').forEach(function (x) { x.classList.remove('isaret'); });
    ac(h, { zorla: true });
    if (el !== h.baslik) { el.classList.add('isaret'); if (MESAJ[ad]) mesajYaz(p, MESAJ[ad]); }
    var hedef = tel.matches ? h.baslik : document.querySelector('.durum');
    function git() { hedef.scrollIntoView({ block: 'start', behavior: 'instant' }); if (el !== h.baslik && tel.matches && el.classList.contains('tek')) el.parentNode.scrollLeft = el.offsetLeft - 20; }
    git(); if (ilk) addEventListener('load', git, { once: true });
    return true;
  }

  /* durdur: açık sahnenin sağ altında; yalnız kendi kendine oynayan bir şey varsa */
  var d = document.querySelector('.durdur');
  function durdurKoy() {
    if (!d) return;
    var p = acik && acik.panel, v = p && p.querySelector('video[data-src]');
    var dongu = !!v && (!v.closest('.tek') || !fare.matches);
    d.hidden = !dongu;
    if (dongu) p.querySelector('.sahne-kap').appendChild(d);
  }
  if (d) {
    var DUR = d.innerHTML, OYNA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
    d.hidden = true;
    d.addEventListener('click', function () {
      durdu = !durdu;
      d.setAttribute('aria-pressed', durdu ? 'true' : 'false');
      d.innerHTML = durdu ? OYNA : DUR;
      if (durdu) gorunen.forEach(dur); else yenile();
    });
  }

  haller.forEach(function (h) { h.dugme.setAttribute('aria-expanded', 'false'); });
  if (!adresten(true) && !tel.matches) ac(haller[0]);
  addEventListener('hashchange', function () { adresten(false); });
  var gec = function () { if (!tel.matches && !acik) ac(haller[0], { sessiz: true }); };
  if (tel.addEventListener) tel.addEventListener('change', gec);
})();
