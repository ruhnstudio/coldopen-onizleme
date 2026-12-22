/* Cold Open · v5 vaka sayfaları · video politikası */
(function () {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var DURDUR = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  var OYNAT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';

  /* üst şerit: kaydırınca altındaki bölümün zemin rengini alır */
  var ust = document.querySelector('.ust');
  var logo = ust && ust.querySelector('.ust-isaret img');
  var logoSrc = logo && logo.getAttribute('src');
  function zemin(el) {
    while (el && el.nodeType === 1) {
      var c = getComputedStyle(el).backgroundColor;
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
      el = el.parentElement;
    }
    return 'rgb(27, 23, 20)';
  }
  function plaka() {
    if (!ust) return;
    if (window.scrollY < 8) { ust.classList.remove('plakali'); ust.style.removeProperty('--plaka'); ust.style.removeProperty('--yazi'); if (logo) logo.src = logoSrc; return; }
    var y = Math.round(ust.offsetHeight / 2), liste = document.elementsFromPoint(window.innerWidth / 2, y), el = null;
    for (var i = 0; i < liste.length; i++) {
      if (!ust.contains(liste[i]) && !liste[i].closest('.durdur,.alt-cubuk')) { el = liste[i]; break; }
    }
    var c = zemin(el), m = c.match(/[\d.]+/g) || [27, 23, 20];
    var L = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
    ust.style.setProperty('--plaka', c);
    ust.style.setProperty('--yazi', L > 0.55 ? '#1B1714' : '#E8E6DF');
    ust.classList.add('plakali');
    if (logo) logo.src = L > 0.55 ? logoSrc.replace('kagit', 'kahve') : logoSrc;
  }
  var bekle = false;
  function plakaIstek() { if (bekle) return; bekle = true; requestAnimationFrame(function () { bekle = false; plaka(); }); }
  window.addEventListener('scroll', plakaIstek, { passive: true });
  window.addEventListener('resize', plakaIstek);
  plaka();

  var kok = document.documentElement;
  var videolar = [].slice.call(document.querySelectorAll('video[data-dongu]'));
  var dugme = document.querySelector('.durdur');
  var sakin = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    (navigator.connection && navigator.connection.saveData) ||
    /[?&]sabit=1/.test(location.search);
  if (sakin || !videolar.length || !('IntersectionObserver' in window)) {
    kok.classList.add('sabit');
    return;
  }
  var oran = new Map();
  var elle = false;
  var telefon = matchMedia("(max-width: 760px)");
  function sec() {
    var en = null, enOran = 0.3;
    videolar.forEach(function (v) {
      var o = oran.get(v) || 0;
      if (o >= enOran) { en = v; enOran = o; }
    });
    if (dugme) dugme.hidden = !en;
    videolar.forEach(function (v) {
      if ((v === en || (v.closest(".atolye-secimleri,.bakis") && oran.get(v) >= 0.3)) && !elle && !document.hidden) {
        if (!v.hasAttribute("src")) {
          var kaynak = v.getAttribute("data-src") || v.getAttribute(telefon.matches ? "data-tel" : "data-masa");
          if (kaynak) v.src = kaynak;
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }
  var gozlem = new IntersectionObserver(function (kayitlar) {
    kayitlar.forEach(function (k) { oran.set(k.target, k.intersectionRatio); });
    sec();
  }, { threshold: [0, 0.15, 0.3, 0.5, 0.75, 1] });
  videolar.forEach(function (v) { gozlem.observe(v); });
  document.addEventListener('visibilitychange', sec);
  if (dugme) {
    dugme.addEventListener('click', function () {
      elle = !elle;
      dugme.setAttribute('aria-pressed', elle ? 'true' : 'false');
      dugme.setAttribute('aria-label', elle ? 'Videoları oynat' : 'Videoları durdur');
      dugme.innerHTML = elle ? OYNAT : DURDUR;
      sec();
    });
  }
})();

/* master · bir bakışta: kareler görünce açılır, dokununca büyür (betiksiz: bağlantı kareyi açar) */
(function () {
  var b = document.querySelector('.bakis');
  if (!b) return;
  var kareler = [].slice.call(b.querySelectorAll('.bk'));
  var sakin = document.documentElement.classList.contains('sabit');
  if (!sakin && 'IntersectionObserver' in window) {
    b.classList.add('kur');
    var g = new IntersectionObserver(function (k) {
      if (!k.some(function (o) { return o.isIntersecting; })) return;
      g.disconnect(); b.classList.add('yandi');
      setTimeout(function () { b.classList.add('bitti'); }, 1500);
    }, { threshold: .12 });
    g.observe(b);
  }
  if (!window.HTMLDialogElement) return;
  var d = document.createElement('dialog');
  d.className = 'buyut';
  d.setAttribute('aria-label', 'Büyük görüntü');
  d.innerHTML = '<p class="kunye buyut-no" aria-live="polite"></p><button type="button" class="buyut-kapat">Kapat</button>' +
    '<div class="buyut-sahne"></div><div class="buyut-alt"><p class="kunye"></p><div class="buyut-dug">' +
    '<button type="button" data-y="-1">← Önceki</button><button type="button" data-y="1">Sonraki →</button></div></div>';
  document.body.appendChild(d);
  var sahne = d.querySelector('.buyut-sahne'), yazi = d.querySelector('.buyut-alt p'), no = d.querySelector('.buyut-no'), i = 0;
  function goster(n) {
    i = (n + kareler.length) % kareler.length;
    var a = kareler[i], ic = a.firstElementChild, film = a.classList.contains('bk-film');
    var y = document.createElement(film ? 'video' : 'img');
    y.width = +a.dataset.w; y.height = +a.dataset.h;
    if (film) { y.muted = y.loop = y.playsInline = true; y.poster = ic.poster; y.controls = sakin; if (!sakin) y.autoplay = true; }
    else y.alt = ic.alt;
    y.src = a.href;
    sahne.replaceChildren(y);
    yazi.textContent = film ? ic.getAttribute('aria-label') : ic.alt;
    no.textContent = (i + 1) + ' / ' + kareler.length;
  }
  function gecisle(f, a) {
    if (sakin || !document.startViewTransition) { f(); return; }
    var y = a.firstElementChild; y.style.viewTransitionName = 'bk-buyut';
    var t = document.startViewTransition(function () { y.style.viewTransitionName = ''; f(); if (d.open && sahne.firstChild) sahne.firstChild.style.viewTransitionName = 'bk-buyut'; });
    t.finished.finally(function () { if (sahne.firstChild) sahne.firstChild.style.viewTransitionName = ''; });
  }
  kareler.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      gecisle(function () { goster(n); d.showModal(); }, a);
    });
  });
  d.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (t && t.dataset.y) goster(i + +t.dataset.y);
    else if (t || e.target === sahne) d.close();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') goster(i + 1); else if (e.key === 'ArrowLeft') goster(i - 1);
  });
  var x0 = null;
  sahne.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  sahne.addEventListener('pointerup', function (e) {
    if (x0 !== null && Math.abs(e.clientX - x0) > 50) goster(i + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });
  d.addEventListener('close', function () { sahne.replaceChildren(); kareler[i].focus({ preventScroll: true }); });
})();
