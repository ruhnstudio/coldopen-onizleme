/* Cold Open · sürüm 10 (16 Ara 2026: sade ana sayfa)
   Açılış tek Ruins çerçevesi; ardından film bandı, seçme kareler. Hareket ölçülü:
   kelime belirmesi (data-yuksel), halka kapı (yalnız iletişim), videolar yalnız görünürken oynar. */
(function () {
  'use strict';
  var H = document.documentElement;
  var qs = function (s, k) { return (k || document).querySelector(s); };
  var qsa = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };

  var conn = navigator.connection || {};
  var sakin = /[?&]sabit=1/.test(location.search) ||
    matchMedia('(prefers-reduced-motion: reduce)').matches || conn.saveData === true;
  if (sakin) H.classList.add('sakin');

  /* Kırılım ya da hareket ayarı değişince sayfa yeniden yüklenir (video kaynağı ve kelime bölme kipe bağlı) */
  function dinle(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }
  var esik = matchMedia('(min-width: 900px)');
  var masaustu = esik.matches;
  dinle(esik, function () { if (esik.matches !== masaustu) location.reload(); });
  var rm = matchMedia('(prefers-reduced-motion: reduce)');
  var rmIlk = rm.matches;
  dinle(rm, function () { if (rm.matches !== rmIlk) location.reload(); });

  var gsapVar = !!(window.gsap && window.ScrollTrigger);
  var basladi = false;

  /* ---------- Kelime bölme (harf yok): maskeli yükselme ---------- */
  function bol(el) {
    var out = [];
    (function yuru(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/([ \t\n]+)/).forEach(function (p) {
            if (!p) return;
            if (/^[ \t\n]+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'), i = document.createElement('span');
            w.className = 'k'; i.className = 'k-i'; i.textContent = p;
            w.appendChild(i); out.push(i);
            frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.namespaceURI !== 'http://www.w3.org/2000/svg') yuru(c);
      });
    })(el);
    return out;
  }
  var yukselen = [];
  if (gsapVar && !sakin) {
    H.classList.add('gsap-hazir');
    qsa('[data-yuksel]').forEach(function (el) { yukselen.push({ el: el, k: bol(el) }); });
  }

  /* ---------- Videolar ----------
     Her video bir .vm çerçevesindedir: altta afiş (img), üstte video. Yalnız görünürken oynar;
     duraklat düğmesi (aria-pressed) ziyaretçinin kararını tutar. Hareket azaltma açıkken video
     kendiliğinden oynamaz: afiş kalır, düğme "oynat" işlevi görür. */
  var videolar = qsa('.vm video').map(function (v) {
    var cer = v.closest('.vm'), dugme = qs('.vd', cer);
    return { v: v, cer: cer, dugme: dugme, gorunur: false, durdu: sakin };
  });
  function kaynak(v) { return v.getAttribute('data-src') || v.getAttribute(masaustu ? 'data-masa' : 'data-tel'); }
  function yukle(o) {
    if (o.v.getAttribute('data-yuklendi')) return true;
    var k = kaynak(o.v);
    if (!k) return false;
    o.v.setAttribute('data-yuklendi', '1');
    o.v.preload = 'auto';
    o.v.src = k;
    return true;
  }
  function durumYaz(o) {
    if (!o.dugme) return;
    o.dugme.setAttribute('aria-pressed', o.durdu ? 'true' : 'false');
    o.dugme.setAttribute('aria-label', o.durdu && sakin && !o.v.getAttribute('data-yuklendi') ? 'Videoyu oynat' : 'Videoyu duraklat');
  }
  function guncelle(o) {
    if (o.gorunur && !o.durdu) {
      if (!yukle(o)) return;
      var p = o.v.play();
      if (p && p.catch) p.catch(function () {});
    } else if (!o.v.paused) o.v.pause();
  }
  videolar.forEach(function (o) {
    o.v.addEventListener('playing', function () { o.cer.classList.add('oynuyor'); });
    if (o.dugme) {
      durumYaz(o);
      o.dugme.addEventListener('click', function () {
        o.durdu = !o.durdu;
        // sakin kipte ilk oynatma ziyaretçinin kendi isteğidir
        if (!o.durdu && sakin) o.dugme.setAttribute('aria-label', 'Videoyu duraklat');
        durumYaz(o);
        if (!o.durdu && sakin) o.gorunur = true;
        guncelle(o);
      });
    }
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var o = videolar.filter(function (x) { return x.v === e.target; })[0];
        if (!o) return;
        o.gorunur = e.isIntersecting;
        if (!sakin) guncelle(o);
      });
    }, { threshold: 0.25 });
    videolar.forEach(function (o) { io.observe(o.v); });
  }
  // arka sekmede oynatma boşa gitmesin
  document.addEventListener('visibilitychange', function () {
    videolar.forEach(function (o) { if (document.hidden) { if (!o.v.paused) o.v.pause(); } else if (!sakin) guncelle(o); });
  });

  /* ---------- Üst şerit rengi ---------- */
  var ust = qs('.ust');
  var kesitler = qsa('[data-ust]');
  function ustRenk() {
    var y = 30, renk = 'transparent', a = false;
    kesitler.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        renk = el.getAttribute('data-ust');
        a = el.hasAttribute('data-acik');
        // kapı açılmadan plaka hala önceki zemindedir
        if (el.classList.contains('plaka') && H.classList.contains('kapili') && !el.classList.contains('acik')) {
          renk = getComputedStyle(el).getPropertyValue('--onceki').trim() || renk;
          a = renk.toUpperCase() !== '#26211D' && renk.toUpperCase() !== '#1B1714';
        }
      }
    });
    // kaydırınca açılış videosunun üstünde menü okunur kalsın: yarı saydam kahve
    if (renk === 'transparent' && window.scrollY > 24) renk = 'rgba(38,33,29,.72)';
    ust.classList.toggle('acik', a);
    ust.style.setProperty('--ustbg', renk);
  }

  /* ---------- Halka kapı: iletişim plakası (clip-path: circle, bir kez, zamanlı) ---------- */
  function kapilarKur() {
    if (sakin || !gsapVar) return;
    H.classList.add('kapili');
    qsa('.plaka').forEach(function (sec) {
      var z = qs('.zemin', sec), hl = qs('.zemin-halka', sec);
      var cocuk = Array.prototype.filter.call(sec.children, function (c) { return c !== z && c !== hl; });
      var bitti = false;
      function son() {
        if (bitti) return;
        bitti = true;
        sec.classList.add('acik');
        gsap.set(cocuk, { clearProps: 'opacity' });
        gsap.set([z, hl], { clearProps: 'all' });
        ustRenk();
      }
      if (sec.getBoundingClientRect().top < innerHeight * 0.7) { sec.classList.add('acik'); return; }
      ScrollTrigger.create({
        trigger: sec, start: 'top 72%', once: true,
        onEnter: function () {
          var vh = innerHeight;
          if (sec.getBoundingClientRect().top < vh * 0.3) { son(); return; }
          var cy = Math.round(vh * 0.18);
          var R = Math.round(Math.hypot(sec.offsetWidth / 2, vh * 1.1) + 40);
          var dur = masaustu ? 1.1 : 0.7;
          hl.style.width = hl.style.height = (2 * R) + 'px';
          hl.style.marginLeft = hl.style.marginTop = (-R) + 'px';
          hl.style.top = cy + 'px';
          var tl = gsap.timeline({ onComplete: son });
          tl.fromTo(z, { clipPath: 'circle(0px at 50% ' + cy + 'px)' }, { clipPath: 'circle(' + R + 'px at 50% ' + cy + 'px)', duration: dur, ease: 'power2.inOut' }, 0)
            .fromTo(hl, { scale: 0.001, opacity: 1 }, { scale: 1, duration: dur, ease: 'power2.inOut' }, 0)
            .to(hl, { opacity: 0, duration: 0.3, ease: 'none' }, dur * 0.7)
            .to(cocuk, { opacity: 1, duration: 0.6, ease: 'power1.out' }, dur * 0.3);
        }
      });
    });
  }

  /* ---------- Başlık girişleri: kelime kelime yükselir, el çizgisi bir kez çizilir ---------- */
  function girisler() {
    if (sakin || !gsapVar) return;
    yukselen.forEach(function (y) {
      y.k.forEach(function (k, i) { k.style.transitionDelay = (masaustu ? i * 45 : i * 25) + 'ms'; });
      ScrollTrigger.create({ trigger: y.el, start: 'top 88%', once: true, onEnter: function () {
        y.k.forEach(function (k) { k.classList.add('hazir'); });
        y.el.classList.add('ciz');
      } });
    });
  }

  /* ---------- Alt bilgi: saat ve işaretin tek tıkı ---------- */
  function kapanisKur() {
    var f = qs('.kapanis');
    var saatler = qsa('.saat');
    function saatYaz() {
      try {
        var t = '· ' + new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }).format(new Date());
        saatler.forEach(function (e) { e.textContent = t; });
      } catch (e) {}
    }
    if (saatler.length) { saatYaz(); setInterval(saatYaz, 30000); }
    if (!f || !('IntersectionObserver' in window)) { if (f) f.classList.add('gorundu'); return; }
    new IntersectionObserver(function (es, o) {
      if (es[0].isIntersecting) { f.classList.add('gorundu'); o.disconnect(); }
    }, { threshold: 0.4 }).observe(f);
  }

  /* ---------- Sayfa içi bağlantılar ---------- */
  function baglantilar() {
    qsa('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (!id || id.length < 2 || id === '#icerik') return;
      a.addEventListener('click', function (e) {
        var hedef = qs(id);
        if (!hedef) return;
        e.preventDefault();
        hedef.scrollIntoView({ behavior: sakin ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', id);
      });
    });
  }

  /* ---------- Başlat ---------- */
  function basla() {
    if (gsapVar) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
    }
    kapilarKur();
    girisler();
    kapanisKur();
    baglantilar();
    addEventListener('scroll', function () { requestAnimationFrame(ustRenk); }, { passive: true });
    ustRenk();
    basladi = true;
    if (gsapVar) addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
  try { basla(); } catch (e) { H.classList.add('guvenli'); }

  // emniyet: betik yarıda kalırsa her şey görünür olsun
  setTimeout(function () { if (!basladi) H.classList.add('guvenli'); }, 8000);
})();
