/* Cold Open · sayfalar arası geçiş (12 Ara 2026)
   1) Tıklanan noktadan açılan daire: yeni sayfa, tıklanan yerden büyüyen bir dairenin içinden gelir.
   2) Ortak öğe: vitrin ya da işler kartının görseli, açılan sayfanın kapağına uçar.
   Belgeler arası View Transition kullanır (Chrome 126+, Safari 18.2+). Desteklemeyen tarayıcıda sayfa olağan açılır.
   Sakin kip (?sabit=1), hareket azaltma ve veri tasarrufu açıkken geçiş atlanır.
   Bu betik <head> içinde, defer olmadan yüklenir: pagereveal ilk boyamadan önce dinlenmeli. */
(function () {
  var d = document.documentElement;
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  function sakinMi() {
    return /[?&]sabit=1/.test(location.search) || (mq && mq.matches) ||
      (navigator.connection && navigator.connection.saveData) || d.classList.contains('sakin');
  }

  // geçiş stilleri: yeni sayfanın belgesinde bulunmaları yeterli, her sayfa bu betiği yükler
  var stil = document.createElement('style');
  stil.textContent =
    '@view-transition{navigation:auto}' +
    'html.kapi-gecis::view-transition-old(root),html.kapi-gecis::view-transition-new(root){animation:none;mix-blend-mode:normal}' +
    '::view-transition-group(is-kapak){animation-duration:.8s;animation-timing-function:cubic-bezier(.65,0,.35,1);z-index:5}' +
    '::view-transition-old(is-kapak),::view-transition-new(is-kapak){height:100%;object-fit:cover;overflow:clip}' +
    '::view-transition-old(is-kapak){animation:co-sol .3s linear both}' +
    '::view-transition-new(is-kapak){animation:none}' +
    '@keyframes co-sol{to{opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}';
  (document.head || d).appendChild(stil);

  var ANAHTAR = 'co-gecis';
  var son = null; // son tıklama: konum ve bağlantı

  function kaydet(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    son = { x: e.clientX, y: e.clientY, a: a, t: Date.now() };
  }
  document.addEventListener('pointerdown', kaydet, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var a = document.activeElement && document.activeElement.closest ? document.activeElement.closest('a[href]') : null;
    if (!a) return;
    var r = a.getBoundingClientRect();
    son = { x: r.left + r.width / 2, y: r.top + r.height / 2, a: a, t: Date.now() };
  }, true);

  // kartın görsel alanı: vitrin, işler kartı ya da hizmet kanıtı
  function kartMedya(a) {
    if (!a) return null;
    return a.querySelector('.vt-medya, .kart-medya') || null;
  }

  // eski sayfa: nereden tıklandığını yaz, kart görseline ortak ad ver
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    if (sakinMi()) { e.viewTransition.skipTransition(); return; }
    var hedef = e.activation && e.activation.entry ? e.activation.entry.url : '';
    var taze = son && Date.now() - son.t < 4000 && son.a && son.a.href === hedef;
    var veri = { x: taze ? son.x : innerWidth / 2, y: taze ? son.y : innerHeight / 2, kapak: false, t: Date.now() };
    var m = taze ? kartMedya(son.a) : null;
    if (m) {
      m.style.viewTransitionName = 'is-kapak';
      veri.kapak = true;
      e.viewTransition.finished.finally(function () { m.style.viewTransitionName = ''; });
    }
    try { sessionStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch (_) {}
  });

  // görünen ilk öğe (masaüstünde video kapak, telefonda dikey görsel)
  function gorunen(seciciler) {
    for (var i = 0; i < seciciler.length; i++) {
      var el = document.querySelector(seciciler[i]);
      if (el && el.getClientRects().length && el.offsetWidth > 0) return el;
    }
    return null;
  }

  // yeni sayfa: daireyi tıklanan yerden aç, kapağı ortak adla eşle
  addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    var veri = null;
    try { veri = JSON.parse(sessionStorage.getItem(ANAHTAR) || 'null'); sessionStorage.removeItem(ANAHTAR); } catch (_) {}
    if (sakinMi()) { e.viewTransition.skipTransition(); return; }
    if (!veri || Date.now() - veri.t > 5000) return; // geri/ileri tuşu: tarayıcının olağan geçişi

    if (veri.kapak) {
      var kapak = null;
      if (location.hash) {
        try { kapak = document.querySelector(location.hash + ' .kart-medya'); } catch (_) {}
      }
      if (!kapak) kapak = gorunen(['[data-kapak]', '.kahraman video', '.kahraman-mobil', '.kahraman img']);
      if (kapak) {
        kapak.style.viewTransitionName = 'is-kapak';
        e.viewTransition.finished.finally(function () { kapak.style.viewTransitionName = ''; });
      }
    }

    var x = veri.x, y = veri.y;
    var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    d.classList.add('kapi-gecis');
    e.viewTransition.ready.then(function () {
      d.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 720, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
    e.viewTransition.finished.finally(function () { d.classList.remove('kapi-gecis'); });
  });
})();
