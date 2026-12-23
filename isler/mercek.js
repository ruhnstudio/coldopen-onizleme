/* Cold Open · İşler sahnesi (23 Ara 2026)
   Film siyah beyaz akar; renk yalnız halkanın içindedir. Halka markanın işaretidir: dış/iç yarıçap 100/62, açıklık 40°, hiç kapanmaz.
   Açıklık her zaman seçili sektörü gösterir. Bağlantıya basınca halka büyür, bütün ekran renge döner ve film sektör sayfasında kaldığı yerden sürer.
   WebGL yoksa ya da sakin kipte: aynı kareler durağan, renk sabit bir dairede (CSS). JavaScript yoksa bağlantılar olduğu gibi çalışır. */
(function () {
  var s = document.querySelector('.mercek'), kok = document.documentElement;
  if (!s) return;
  var ogeler = [].slice.call(s.querySelectorAll('a[data-film]'));
  var tuval = s.querySelector('canvas'), dugme = document.querySelector('.durdur');
  var resimler = [].slice.call(s.querySelectorAll('.mercek-zemin picture'));
  var sakin = kok.classList.contains('sabit'), yol = s.getAttribute('data-yol');
  var tel = matchMedia('(max-width:899px)');
  var filmler = ogeler.map(function (a) { return { ad: a.getAttribute('data-film'), a: a, li: a.closest('li') }; });
  var simdi = 0, onceki = 0;
  var W = 1, H = 1, dpr = 1, yuva = { x: 0, y: 0, r: 100 }, satirlar = [], altSinir = 1e9;

  function ek() { return tel.matches ? '-tel' : '-masa'; }
  function isaretle(i) {
    filmler.forEach(function (f, n) { f.li.classList.toggle('acik', n === i); });
  }
  function hesapla() {
    W = s.offsetWidth; H = s.offsetHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.1e6 / (W * H)));
    if (tel.matches) {
      var liste = s.querySelector('.mercek-liste'), alt = 1e9, ust = 100;
      [].forEach.call(s.querySelectorAll('.mercek-cumle'), function (p) { alt = Math.min(alt, liste.offsetTop + p.offsetTop); });
      yuva = { x: W / 2, y: (ust + alt) / 2, r: Math.max(90, Math.min((alt - ust) / 2 - 14, W * .43)) };
    } else yuva = { x: W * .725, y: H * .455, r: Math.min(H * .315, W * .215) };
    // başlıkların kutuları: halka bunların üstüne binmez, yazının çevresinden dolaşır
    var k = s.getBoundingClientRect();
    satirlar = filmler.map(function (f) { var r = f.a.getBoundingClientRect(); return { x: r.right - k.left + 14, u: r.top - k.top, a: r.bottom - k.top }; });
    altSinir = 1e9;
    [].forEach.call(s.querySelectorAll('.mercek-cumle'), function (p) { altSinir = Math.min(altSinir, p.getBoundingClientRect().top - k.top); });
    s.style.setProperty('--mx', yuva.x + 'px'); s.style.setProperty('--my', yuva.y + 'px'); s.style.setProperty('--mr', yuva.r + 'px');
  }

  /* ---------- basit kip: durağan kareler, renk sabit dairede ---------- */
  function basit() {
    kok.classList.remove('mercek-gl'); s.classList.add('basit'); s.classList.remove('cizildi', 'aciliyor');
    hesapla(); isaretle(simdi);
    function sec(i) {
      if (i === simdi) return;
      simdi = i; isaretle(i);
      resimler.forEach(function (p) {
        p.querySelector('source').srcset = yol + filmler[i].ad + '-tel.webp';
        p.querySelector('img').src = yol + filmler[i].ad + '-masa.webp';
      });
    }
    filmler.forEach(function (f, i) {
      f.a.addEventListener('pointerenter', function () { sec(i); });
      f.a.addEventListener('focus', function () { sec(i); });
    });
    addEventListener('resize', hesapla);
  }
  if (sakin) { basit(); return; }

  /* ---------- WebGL ---------- */
  var gl = null;
  try { gl = tuval.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) {}
  if (!gl) { basit(); return; }

  var KOSE = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var PIKSEL = [
    'precision highp float;',
    'uniform vec2 uR,uC;uniform sampler2D uA,uB;',
    'uniform float uAa,uBa,uG,uMax,uY,uAci,uBuy,uPx,uKoyu;',
    'const float PI=3.14159265;const vec3 BUZ=vec3(.749,.910,.933);',
    'vec2 kap(vec2 p,float a){float s=uR.x/uR.y;vec2 u=p/uR;return s>a?vec2(u.x,(u.y-.5)*a/s+.5):vec2((u.x-.5)*s/a+.5,u.y);}',
    // film(p): iki film arasındaki geçiş, halkanın ortasından yayılan dalgadır
    'vec3 film(vec2 p){',
    '  if(uG>=1.)return texture2D(uA,kap(p,uAa)).rgb;',
    '  vec2 v=p-uC;float d=length(v),e=(uG*uMax-d)/uPx;',
    '  vec2 q=p-v/max(d,1.)*exp(-e*e/3600.)*(1.-uG)*30.*uPx;',
    '  return mix(texture2D(uB,kap(q,uBa)).rgb,texture2D(uA,kap(q,uAa)).rgb,smoothstep(-.75,.75,e));}',
    'void main(){',
    '  vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);',
    '  vec2 v=p-uC;float d=length(v);vec2 n=v/max(d,.001);',
    '  float disk=smoothstep(-.7*uPx,.7*uPx,uY-d);',
    '  vec3 renk=vec3(0.);',
    '  if(disk<1.){',
    '    float g=dot(film(p),vec3(.2126,.7152,.0722));',
    '    g=uKoyu*(1.-exp(-2.*pow(g,1.3)))/.8647;',
    '    renk=g*vec3(1.03,1.,.965);',
    '  }',
    '  if(disk>0.){',
    '    vec2 pi=uC+v/uBuy;',
    '    vec3 ic=film(pi);',
    '    float ri=uY*.62,bw=(uY-ri)*.5;',
    '    float yon=mod(atan(v.y,v.x)-uAci+PI,2.*PI)-PI;',
    '    float a1=d-ri,a2=uY-d,a3=(abs(yon)-.34907)*d;',
    '    float ed=min(min(a1,a2),a3);',
    '    float cam=smoothstep(-.7*uPx,.7*uPx,ed);',
    '    if(cam>0.){',
    '      vec2 N;',
    '      if(a3<min(a1,a2))N=vec2(n.y,-n.x)*sign(yon);else if(a1<a2)N=-n;else N=n;',
    '      float t=clamp(ed/bw,0.,1.);',
    '      float k=pow(1.-t,2.1);',
    '      vec2 o=-N*k*bw*1.75;',
    '      vec3 c=vec3(film(pi+o*.90).r,film(pi+o).g,film(pi+o*1.10).b);',
    '      float isik=dot(N,normalize(vec2(-.55,-.83)));',
    '      c=c*(1.-.26*k*max(-isik,0.));',
    '      c=mix(c,BUZ,.07+.42*pow(k,2.4));',
    '      c+=vec3(.95,1.,1.)*(.62*pow(max(isik,0.),3.)*smoothstep(.02,.10,t)*(1.-smoothstep(.10,.30,t)));',
    '      c+=BUZ*.20*pow(max(-isik,0.),4.)*smoothstep(.01,.06,t)*(1.-smoothstep(.06,.16,t));',
    '      ic=mix(ic,c,cam);',
    '    }',
    '    renk=mix(renk,ic,disk);',
    '  }',
    '  gl_FragColor=vec4(renk,1.);',
    '}'].join('\n');
  function golge(tur, k) { var g = gl.createShader(tur); gl.shaderSource(g, k); gl.compileShader(g); return g; }
  var prog = gl.createProgram();
  gl.attachShader(prog, golge(gl.VERTEX_SHADER, KOSE)); gl.attachShader(prog, golge(gl.FRAGMENT_SHADER, PIKSEL));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { basit(); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'a'));
  var U = {};
  ['uR', 'uC', 'uA', 'uB', 'uAa', 'uBa', 'uG', 'uMax', 'uY', 'uAci', 'uBuy', 'uPx', 'uKoyu'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  s.classList.add('gl');

  function doku(f, kaynak) {
    if (!f.tex) {
      f.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    } else gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, kaynak);
    f.oran = (kaynak.videoWidth || kaynak.naturalWidth) / (kaynak.videoHeight || kaynak.naturalHeight);
    f.hazir = true;
  }
  function kareYukle(f, bitti) {
    if (f.resim) { if (f.hazir && bitti) bitti(); return; }
    f.resim = new Image();
    f.resim.onload = function () { if (!f.hazir) doku(f, f.resim); if (bitti) bitti(); istek(); };
    f.resim.onerror = function () { if (bitti && !f.hazir) basit(); };
    f.resim.src = yol + f.ad + ek() + '.webp';
  }
  function videoKur(f) {
    if (f.v) return f.v;
    var v = f.v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'auto'; v.src = yol + f.ad + ek() + '.mp4';
    if (v.requestVideoFrameCallback) (function dinle() { v.requestVideoFrameCallback(function () { f.yeni = true; if (f.v === v) dinle(); }); })();
    return v;
  }
  function videolar() {
    var oynasin = gorunur && !durdu && !document.hidden;
    filmler.forEach(function (f, i) {
      if (!f.v) return;
      if (oynasin && (i === simdi || (i === onceki && G < 1))) { if (f.v.paused) { var p = f.v.play(); if (p && p.catch) p.catch(function () {}); } }
      else if (!f.v.paused) f.v.pause();
    });
  }

  /* ---------- durum ---------- */
  var c = { x: 0, y: 0, vx: 0, vy: 0 }, hedef = { x: 0, y: 0 }, izle = false;
  var aci = 2.6, va = 0, G = 1, dolu = 1, doluHedef = 0, doluBas = 0, doluBasDeger = 1, doluSure = 1200;
  var gorunur = true, durdu = false, son = 0, dongu = 0, birikim = 0, dokunma = 0, giden = null, kilit = false;

  function sec(i) {
    if (i === simdi || giden) return;
    onceki = G < .3 ? onceki : simdi; simdi = i; G = 0; birikim = 0;
    isaretle(i);
    kareYukle(filmler[i]); videoKur(filmler[i]);
    videolar(); istek();
  }
  function istek() { if (!dongu) { dongu = requestAnimationFrame(kare); } }
  function yumusak(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function doldur(h, sure) { doluHedef = h; doluBasDeger = dolu; doluBas = performance.now(); doluSure = sure; istek(); }

  function kare(t) {
    dongu = 0;
    var dt = son ? Math.min(.034, (t - son) / 1000) : .016; son = t;
    var f = filmler[simdi], b = filmler[onceki], hareket = false;

    // halka: yerine ya da imlece yumuşak yay ile gider
    var hx = izle ? hedef.x : yuva.x, hy = izle ? hedef.y : yuva.y, sert = izle ? 170 : 74, son2 = izle ? 25 : 15.5;
    c.vx += ((hx - c.x) * sert - c.vx * son2) * dt; c.vy += ((hy - c.y) * sert - c.vy * son2) * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    // açıklık seçili başlığı gösterir (pusula yayı)
    var r = f.a.getBoundingClientRect(), k = s.getBoundingClientRect();
    var bx = tel.matches ? r.left - k.left + Math.min(r.width, 160) * .6 : Math.min(r.right - k.left, c.x - 40), by = r.top - k.top + r.height / 2;
    if (!tel.matches && c.x < r.right - k.left) bx = r.left - k.left + r.width / 2;
    var ha = Math.atan2(by - c.y, bx - c.x), fark = Math.atan2(Math.sin(ha - aci), Math.cos(ha - aci));
    va += (fark * 58 - va * 10.5) * dt; aci += va * dt;
    if (Math.abs(c.vx) + Math.abs(c.vy) > .4 || Math.abs(hx - c.x) + Math.abs(hy - c.y) > .3 || Math.abs(va) > .002 || Math.abs(fark) > .002) hareket = true;

    if (dolu !== doluHedef) {
      var q = Math.max(0, Math.min(1, (t - doluBas) / doluSure));
      dolu = doluBasDeger + (doluHedef - doluBasDeger) * yumusak(q);
      if (q >= 1) { dolu = doluHedef; if (doluHedef === 0) s.classList.remove('aciliyor'); }
      hareket = true;
    }
    if (G < 1 && f.hazir) { G = Math.min(1, G + dt / .72); hareket = true; if (G === 1) videolar(); }

    [f, b].forEach(function (o, i) {
      if (i && G >= 1) return;
      var v = o.v;
      if (v && v.readyState >= 2 && (o.yeni || (!v.requestVideoFrameCallback && v.currentTime !== o.sonAn))) { o.yeni = false; o.sonAn = v.currentTime; doku(o, v); }
    });
    if (!f.hazir && !b.hazir) { istek(); return; }
    ciz(f.hazir ? f : b, b.hazir ? b : f);

    // kendi kendine sıradaki sektöre geçer; üzerine gelen varsa bekler
    if (!durdu && !kilit && !izle && dolu === 0 && t > dokunma) {
      birikim += dt;
      if (birikim > 3 && !filmler[(simdi + 1) % filmler.length].v) { kareYukle(filmler[(simdi + 1) % filmler.length]); videoKur(filmler[(simdi + 1) % filmler.length]); }
      if (birikim > 5.4) sec((simdi + 1) % filmler.length);
    }
    if (gorunur && !document.hidden && (!durdu || hareket)) istek(); else son = 0;
  }

  function ciz(f, b) {
    var g = G < 1 ? 1 - Math.pow(1 - G, 2.4) : 1;
    var enUzak = Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y));
    var R = yuva.r + (enUzak / .62 * 1.04 - yuva.r) * dolu;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.uniform2f(U.uR, tuval.width, tuval.height); gl.uniform2f(U.uC, c.x * dpr, c.y * dpr);
    gl.uniform1f(U.uAa, f.oran); gl.uniform1f(U.uBa, b.oran); gl.uniform1f(U.uG, g); gl.uniform1f(U.uMax, enUzak * dpr * 1.02);
    gl.uniform1f(U.uY, R * dpr); gl.uniform1f(U.uAci, aci); gl.uniform1f(U.uBuy, 1 + .07 * (1 - dolu)); gl.uniform1f(U.uPx, dpr); gl.uniform1f(U.uKoyu, .40);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!s.classList.contains('cizildi')) s.classList.add('cizildi');
  }

  function olc(ilk) {
    var eskiW = W; hesapla();
    tuval.width = Math.round(W * dpr); tuval.height = Math.round(H * dpr); gl.viewport(0, 0, tuval.width, tuval.height);
    if (ilk || eskiW !== W) { c.x = yuva.x; c.y = yuva.y; c.vx = c.vy = 0; }
    istek();
  }

  /* ---------- açılış: ekran renkli başlar, renk halkanın içine çekilir ---------- */
  s.classList.add('aciliyor'); isaretle(0); olc(true);
  kareYukle(filmler[0], function () {
    videoKur(filmler[0]); videolar();
    ciz(filmler[0], filmler[0]);
    setTimeout(function () { s.classList.add('basla'); doldur(0, 1250); }, 420);
  });

  /* ---------- fare, parmak, klavye ---------- */
  filmler.forEach(function (f, i) {
    f.a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { kilit = true; izle = false; sec(i); } });
    f.a.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { kilit = false; birikim = 0; } });
    f.a.addEventListener('focus', function () { if (f.a.matches(':focus-visible')) { kilit = true; izle = false; sec(i); } });
    f.a.addEventListener('blur', function () { kilit = false; birikim = 0; });
    f.a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); git(i);
    });
  });
  function sinirla(n) {
    if (tel.matches) return { x: n.x, y: Math.min(n.y, altSinir - 12 - yuva.r * .5) };
    var y = Math.max(H * .2, Math.min(n.y, Math.max(yuva.y, altSinir - 12 - yuva.r))), x = n.x;
    satirlar.forEach(function (q) { var u = y < q.u ? q.u - y : y > q.a ? y - q.a : 0; if (u < yuva.r) x = Math.max(x, q.x + Math.sqrt(yuva.r * yuva.r - u * u)); });
    return { x: x, y: y };
  }
  function yerel(e) { var k = s.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; }
  s.addEventListener('pointermove', function (e) {
    if (giden || dolu > .5) return;
    if (e.pointerType === 'mouse') {
      if (e.target.closest('a')) { izle = false; return; }
      hedef = yerel(e); izle = hedef.y > 64; hedef = sinirla(hedef); istek();
    } else if (basili) { hedef = yerel(e); hedef.y -= 46; hedef = sinirla(hedef); dokunma = performance.now() + 9000; istek(); }
  }, { passive: true });
  s.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { izle = false; birikim = 0; istek(); } });
  var basili = false;
  s.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' || e.target.closest('a')) return;
    basili = true; izle = true; hedef = yerel(e); hedef.y -= 46; hedef = sinirla(hedef); dokunma = performance.now() + 9000; istek();
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (o) { addEventListener(o, function () { if (basili) { basili = false; izle = false; istek(); } }, { passive: true }); });
  s.addEventListener('click', function (e) {
    if (e.target.closest('a,button') || giden || tel.matches) return;
    var y = yerel(e); if (Math.hypot(y.x - c.x, y.y - c.y) <= yuva.r) git(simdi);
  });

  /* ---------- sektöre giriş: halka büyür, film öbür sayfada aynı kareden sürer ---------- */
  function git(i) {
    if (giden) return;
    if (i !== simdi) { sec(i); G = Math.max(G, .55); }
    var f = filmler[i]; giden = f; izle = false; hedef = { x: c.x, y: c.y };
    s.classList.add('gidiyor');
    doldur(1, 460);
    setTimeout(function () {
      var kopya = null, an = f.v ? f.v.currentTime : 0;
      try {
        var k = document.createElement('canvas'), g = tel.matches ? 450 : 1100; k.width = g; k.height = Math.round(g / f.oran);
        k.getContext('2d').drawImage(f.v && f.v.readyState >= 2 ? f.v : f.resim, 0, 0, k.width, k.height); kopya = k.toDataURL('image/jpeg', .74);
      } catch (e) {}
      try { sessionStorage.setItem('co-film', JSON.stringify({ ad: f.ad + ek(), an: an, t: Date.now(), kare: kopya })); } catch (e) {}
      kok.classList.add('doldu');
      location.href = f.a.href;
    }, 470);
  }
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    giden = null; kok.classList.remove('doldu'); s.classList.remove('gidiyor'); dolu = 1; son = 0;
    videolar(); doldur(0, 1000);
  });

  /* ---------- görünürlük ve durdur ---------- */
  new IntersectionObserver(function (k) { gorunur = k[k.length - 1].isIntersecting; if (gorunur) { son = 0; istek(); } videolar(); }).observe(s);
  document.addEventListener('visibilitychange', function () { son = 0; videolar(); if (!document.hidden) istek(); });
  document.addEventListener('co-durdur', function (e) { durdu = e.detail; videolar(); son = 0; istek(); });
  var olcumZ = 0;
  addEventListener('resize', function () { clearTimeout(olcumZ); olcumZ = setTimeout(function () {
    // telefonda adres çubuğu açılıp kapanınca yalnız yükseklik değişir: 100svh sabit kaldığı için tuval yeniden kurulmaz
    if (s.offsetWidth === W && s.offsetHeight === H) return;
    olc();
  }, 120); });
  tel.addEventListener && tel.addEventListener('change', function () {
    filmler.forEach(function (f) { if (f.v) { f.v.pause(); f.v.removeAttribute('src'); f.v.load(); } f.v = null; f.resim = null; f.hazir = false; f.yeni = false; });
    G = 1; onceki = simdi; olc(true); kareYukle(filmler[simdi], function () { videoKur(filmler[simdi]); videolar(); });
  });
  tuval.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gorunur = false; cancelAnimationFrame(dongu); basit(); });
})();
