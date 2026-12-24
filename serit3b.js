/* Cold Open · işler şeridi. Altı iş tek film bobininde: kaydırınca bobin çözülür, kareler öne serilir.
   Film siyah beyazdır; öne gelen kare renklenir.
   Kaynak: v11 film şeridi denemesi. dunya(tuval, baglam, secenek) → {guncelle, durdur, boyut, birak, kareAl} */
import * as U from './vendor/three.module.min.js'

const ADET = 6
// kare ve film sayfadaki listeden okunur; sıra tek yerde durur (arac/isler_uret_23ara.py)
const KARELER = [...document.querySelectorAll('.sr-is')].slice(0, ADET).map(a => ({ kare: a.querySelector('img').getAttribute('src'), film: a.dataset.film }))

const tepe = `
uniform float acilma, kayis, kivrim, egim, secilen;
varying vec2 doku;
varying vec3 yer, yon;
vec3 nokta(float t,float v){
  float a=t+kayis;
  float r=3.24+0.21*cos(1.6*t+egim);
  float b=0.40*sin(t*1.12+egim)+0.09;
  vec3 s=vec3(sin(a)*r,0.748*t+0.16*sin(2.0*t+egim),cos(a)*r*0.82);
  vec3 en=vec3(sin(b)*sin(a),cos(b),sin(b)*cos(a));
  s+=en*v*2.62;
  float k=(t*1.38-secilen)*kivrim;
  vec3 galeri=vec3(k,v*4.35+.07*sin(k*.42+egim*.7),-.62*(sqrt(k*k+30.)-5.477));
  // Şeridin uçları son açılır: önce ortadaki kare düzleşir.
  float sira=smoothstep(0.,1.,clamp(acilma*1.7-.7*min(1.,abs(k)/11.),0.,1.));
  return mix(s,galeri,sira);
}
void main(){
  float t=position.x, v=position.y;
  vec3 p=nokta(t,v);
  vec3 boyuna=nokta(t+.006,v)-nokta(t-.006,v);
  vec3 enine=nokta(t,v+.01)-p;
  yon=normalMatrix*normalize(cross(boyuna,enine));
  yer=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(yer,1.);
  doku=vec2(t*1.38+.5,v+.5);
}`

const yuzey = `
uniform sampler2D k0,k1,k2,k3,k4,k5;
uniform float resim[6], sigma[6], kayk[6];
uniform float acilma, oran, isik, mesafe, secilen, bakilan, bakis;
varying vec2 doku;
varying vec3 yer, yon;
float kutu(vec2 p,vec2 boyut,float yuvarla){
  vec2 q=abs(p)-boyut+yuvarla;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-yuvarla;
}
vec2 yerlestir(vec2 uv,float r,float en,float sig,float kay){
  if(sig>.5)return clamp((uv-.5)*max(vec2(en/r,r/en),vec2(1.))+.5,.004,.996);
  vec2 z=min(vec2(en/r,r/en),vec2(1.));
  return (uv-.5)*z+.5+vec2(kay*step(z.x,.999),0.);
}
void main(){
  vec3 kagit=vec3(232.,230.,223.)/255.;
  vec3 buz=vec3(191.,232.,238.)/255.;
  vec3 kahve=vec3(38.,33.,29.)/255.;
  vec3 derin=vec3(27.,23.,20.)/255.;
  float x=doku.x, y=doku.y;
  float uzak=min(y,1.-y);
  vec2 uv=vec2(fract(x),y);
  float kare=mod(floor(x),6.);
  float olcek=max(fwidth(y),.0002);
  float cerceve=kutu(uv-.5,vec2(.487,.393),.011);
  float delik=kutu(vec2((fract(x*8.)-.5)/8.,uzak-.052),vec2(.033,.019),.005);
  if(delik<-.0001)discard;
  vec3 normal=normalize(yon), goz=normalize(-yer);
  vec3 yansima=reflect(-goz,normal);
  float kenar=pow(1.-abs(dot(normal,goz)),3.);
  float parlama=pow(max(0.,dot(yansima,normalize(vec3(-.6+isik,.4,1.)))),22.);
  float cizgi=exp(-abs(yansima.x-.28-isik)*18.);
  float golge=clamp(1.05+(yer.z+mesafe-2.)*.09,.48,1.);
  float asinan=smoothstep(.0,.007,uzak);
  vec3 taban=mix(derin,kagit,.07+.13*abs(normal.y)+.13*parlama*(1.-acilma));
  taban=mix(taban,kagit,.22*(1.-smoothstep(.0,.002+olcek,abs(uzak-.087))));
  taban=mix(taban,kagit,.54*(1.-smoothstep(.001,.002+olcek,abs(uzak-.012))));
  taban=mix(taban,kagit,.48*(1.-smoothstep(.0,.002+olcek,abs(delik))));
  vec3 renk=taban;
  if(cerceve<olcek){
    vec2 p=(uv-.5)/vec2(.974,.786)+.5;
    float en=mix(1.05,oran,acilma);
    vec3 film;
    if(kare<.5)film=texture2D(k0,yerlestir(p,resim[0],en,sigma[0],kayk[0])).rgb;
    else if(kare<1.5)film=texture2D(k1,yerlestir(p,resim[1],en,sigma[1],kayk[1])).rgb;
    else if(kare<2.5)film=texture2D(k2,yerlestir(p,resim[2],en,sigma[2],kayk[2])).rgb;
    else if(kare<3.5)film=texture2D(k3,yerlestir(p,resim[3],en,sigma[3],kayk[3])).rgb;
    else if(kare<4.5)film=texture2D(k4,yerlestir(p,resim[4],en,sigma[4],kayk[4])).rgb;
    else film=texture2D(k5,yerlestir(p,resim[5],en,sigma[5],kayk[5])).rgb;
    film*=1.-.2*dot(p-.5,p-.5);
    // Seçili kare tam ışıkta, komşuları bir durak geride.
    float yakin=1.-smoothstep(.42,.95,abs(x-.5-secilen));
    // Renk baktığınız yerde: bobin siyah beyaz, öne gelen ya da imlecin durduğu kare renkli.
    float renkli=max(yakin*smoothstep(.55,.95,acilma),bakis*(1.-smoothstep(.45,.55,abs(x-.5-bakilan))));
    float gri=dot(film,vec3(.2126,.7152,.0722));
    film=mix(mix(derin,kagit,smoothstep(.02,.96,gri)),film,renkli);
    film*=mix(1.,.62+.38*max(yakin,bakis*step(abs(x-.5-bakilan),.5)),acilma);
    renk=mix(film,taban,smoothstep(-olcek,olcek,cerceve));
  }
  renk=mix(derin,renk,golge);
  renk=mix(renk,kahve,.42*(1.-smoothstep(.0,.3,abs(acilma-.5))));
  renk=mix(renk,buz,(.25*parlama+.16*cizgi+.42*kenar)*(1.-.86*acilma));
  renk=mix(renk,kagit,(1.-asinan)*.88);
  renk+=kagit*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.02;
  gl_FragColor=vec4(renk,1.);
}`

const sinir = (a, b = 0, c = 1) => Math.max(b, Math.min(a, c))
const karistir = (a, b, t) => a + (b - a) * t
const yumusak = x => { x = sinir(x); return x * x * (3 - 2 * x) }

export async function dunya(tuval, baglam, { tel, hata, ilk }) {
  const cizici = new U.WebGLRenderer({ canvas: tuval, context: baglam, alpha: true, antialias: true })
  const sahne = new U.Scene(), kamera = new U.PerspectiveCamera(45, 1, .1, 100)
  const zayif = navigator.hardwareConcurrency <= 4
  const denetim = new AbortController()
  const dinle = (n, tur, f) => n.addEventListener(tur, f, { passive: true, signal: denetim.signal })
  const yukle = new U.TextureLoader()
  const ayar = { resim: { value: [] }, sigma: { value: [] }, kayk: { value: [] } }
  const durgun = [], filmler = []
  await Promise.all(KARELER.map(async (k, i) => {
    const d = await yukle.loadAsync(k.kare)
    d.anisotropy = 4
    durgun[i] = d
    ayar['k' + i] = { value: d }
    ayar.resim.value[i] = d.image.naturalWidth / d.image.naturalHeight
    ayar.sigma.value[i] = k.sig || 0
    ayar.kayk.value[i] = k.kay || 0
  }))
  for (const ad of ['acilma', 'kayis', 'kivrim', 'egim', 'secilen', 'oran', 'isik', 'mesafe', 'bakilan', 'bakis']) ayar[ad] = { value: 0 }
  const geometri = new U.PlaneGeometry(14.5, 1, zayif ? 260 : 480, 10)
  geometri.translate(1.6, 0, 0)
  const malzeme = new U.ShaderMaterial({ uniforms: ayar, vertexShader: tepe, fragmentShader: yuzey, side: U.DoubleSide })
  const serit = new U.Mesh(geometri, malzeme)
  serit.frustumCulled = false
  sahne.add(serit)

  let en = 0, boy = 0, istek = 0, once = 0, sure = 0, donuk = false, acik = false, bitti = false
  let bak = 0, bakHedef = 0, fx = -1, fy = -1
  let a = 0, aHedef = 0, sec = 0, secHedef = 0, hx = 0, hy = 0, x = 0, y = 0, oran = 1, gecikme = 0, sonGecis = 0, mesafe = 9

  // ilk karenin filmi (ilk) sayfadaki beşinci kesmeyle ortaktır: kesmedeyken kilitli, şeritteyken burası oynatır
  KARELER.forEach((k, i) => {
    if (!k.film) return
    const ortak = i === 0 && !!ilk, v = ortak ? ilk : document.createElement('video')
    if (!ortak) { v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'none' }
    const doku = new U.VideoTexture(v)
    filmler.push({ i, dosya: k.film, v, doku, oynuyor: false, ortak, kilit: ortak, red: false })
    const bagla = () => {
      if (bitti) return
      ayar['k' + i].value = doku
      if (ortak && v.videoWidth) ayar.resim.value[i] = v.videoWidth / v.videoHeight
    }
    dinle(v, 'playing', bagla)
    dinle(v, 'error', () => { ayar['k' + i].value = durgun[i]; ayar.resim.value[i] = durgun[i].image.naturalWidth / durgun[i].image.naturalHeight })
    if (ortak && !v.paused && v.readyState > 1) bagla()
  })
  function oynat() {
    for (const f of filmler) {
      if (f.kilit || f.red) continue
      if (f.ortak) f.oynuyor = !f.v.paused
      const istenen = acik && !donuk && !document.hidden && a > .55 && Math.abs(sec - f.i) < .8
      if (istenen === f.oynuyor) continue
      f.oynuyor = istenen
      if (istenen) {
        if (!f.ortak && !f.v.src) f.v.src = f.dosya
        f.v.play().catch(e => { if (e && e.name === 'NotAllowedError') f.red = true; if (!f.ortak) ayar['k' + f.i].value = durgun[f.i] })
      } else f.v.pause()
    }
  }
  dinle(window, 'pointermove', e => { if (e.pointerType !== 'touch') { hx = sinir(e.clientX / en * 2 - 1, -1, 1); hy = sinir(e.clientY / boy * 2 - 1, -1, 1); fx = e.clientX; fy = e.clientY } })
  dinle(document.documentElement, 'pointerleave', () => { hx = hy = 0; fx = fy = -1 })
  dinle(document, 'visibilitychange', () => { oynat(); baslat() })
  dinle(tuval, 'webglcontextlost', hata)

  function boyut() {
    en = tuval.clientWidth; boy = tuval.clientHeight
    if (!en || !boy) return
    oran = Math.min(devicePixelRatio, zayif ? 1 : tel ? 1.5 : 1.6, Math.sqrt(2500000 / (en * boy)))
    cizici.setPixelRatio(oran); cizici.setSize(en, boy, false); ciz()
  }
  function ciz() {
    if (!en || !boy || bitti) return
    const g = yumusak((a - .36) / .6), d = 1 - g, b = en / boy
    const kivrim = 2.86
    // Bobin sahneye yakın girer, dönerken geri çekilir, sonra kareler öne gelir.
    const bobin = karistir(tel ? 12.4 : 9.4, tel ? 15.5 : 12.6, yumusak(a / .42)) * (tel ? 1 : Math.max(1, 1.42 / b))
    const galeri = tel ? 2.86 / (.72 * b * .8284) : 4.35 / (.585 * .8284)
    mesafe = karistir(bobin, galeri, g)
    const yatay = x * (.25 + .75 * d), dikey = y * (.2 + .8 * d)
    kamera.position.set(yatay * .64, dikey * -.46, mesafe)
    kamera.lookAt(0, 0, 0)
    // Bobin başlığın üstünden geçmesin: girişte sağa ve aşağı oturur, dönerken yerine gelir.
    const giris = 1 - yumusak(a / .34)
    kamera.setViewOffset(en, boy, en * (.5 - karistir(tel ? .58 + .06 * giris : .77 + .15 * giris, .5, g)), boy * (.5 - karistir(tel ? .74 + .14 * giris : .66 + .27 * giris, tel ? .5 : .51, g)), en, boy)
    kamera.updateProjectionMatrix()
    serit.rotation.set(
      d * (-.3 + .35 * a) + dikey * .12 * d,
      d * (.42 - 1.1 * a) + yatay * .2 * d,
      d * (.72 - .8 * a) + yatay * .05 * d + Math.sin(sure * .31) * .03 * d
    )
    ayar.mesafe.value = mesafe
    ayar.acilma.value = g
    ayar.kayis.value = 2.6 + 4.6 * a + yatay * .22 + Math.sin(sure * .23) * .12
    ayar.egim.value = sure * .25 + a * 1.4
    ayar.isik.value = yatay * .55 + .14 * Math.sin(sure * .62)
    ayar.secilen.value = sec
    ayar.kivrim.value = kivrim
    ayar.oran.value = kivrim * .974 / (4.35 * .786)
    cizici.render(sahne, kamera)
    oynat()
  }
  // noktanın altındaki kare, şerit boyunca sayılır (eksi olabilir); kare yoksa null
  function altinda(px, py) {
    if (a < .85) return null
    const yari = Math.tan(Math.PI / 8) * mesafe
    if (Math.abs((py / boy - (tel ? .5 : .51)) * 2 * yari) > 1.75) return null
    return Math.round(sec + (px / en * 2 - 1) * yari * en / boy / 2.86)
  }
  function baslat() { if (!istek && acik && !bitti && !document.hidden) istek = requestAnimationFrame(don) }
  function don(z) {
    istek = 0
    if (!acik || bitti || document.hidden) return
    const f = Math.min(.08, (z - once) * .001 || .016)
    if (zayif && f < .031) { baslat(); return }
    once = z
    if (!donuk) sure += f
    if (f > .04) gecikme++; else gecikme = Math.max(0, gecikme - 1)
    if (gecikme > 18 && oran > .85 && z - sonGecis > 2500) { sonGecis = z; oran = Math.max(.85, oran * .8); cizici.setPixelRatio(oran); gecikme = 0 }
    const yak = (p, q, h) => Math.abs(p - q) < .0004 ? q : karistir(p, q, 1 - Math.exp(-h * f))
    const bi = fx < 0 ? null : altinda(fx, fy - tuval.getBoundingClientRect().top)
    bakHedef = bi === null ? 0 : 1
    if (bi !== null && bi !== ayar.bakilan.value) { if (bak > .06) bakHedef = 0; else ayar.bakilan.value = bi }
    bak = yak(bak, bakHedef, bakHedef ? 7 : 16); ayar.bakis.value = bak
    x = yak(x, hx, 4); y = yak(y, hy, 4); a = yak(a, aHedef, 12); sec = yak(sec, secHedef, 9)
    ciz(); baslat()
  }
  return {
    boyut,
    guncelle(yeniA, yeniSec, hemen) {
      aHedef = yeniA; secHedef = yeniSec
      if (hemen || Math.abs(a - aHedef) > .9) { a = aHedef; sec = secHedef; ciz() }
      baslat()
    },
    gor(d) { if (acik === d) return; acik = d; oynat(); if (d) baslat(); else { cancelAnimationFrame(istek); istek = 0 } },
    durdur(d) { donuk = d; oynat() },
    // altı kare serildiğinde ilk karenin ekrandaki yeri (px): kesmeden şeride geçiş buraya iner
    cerceve() {
      const uzak = tel ? 2.86 / (.72 * (en / boy) * .8284) : 4.35 / (.585 * .8284), px = boy / (2 * Math.tan(Math.PI / 8) * uzak)
      return { x: en * .5, y: boy * (tel ? .5 : .51) - .07 * Math.sin((sure * .25 + 1.4) * .7) * px, w: 2.86 * .974 * px, h: 4.35 * .786 * px }
    },
    ortak(d) { for (const f of filmler) if (f.ortak && f.kilit !== d) { f.kilit = d; if (!d) oynat() } },
    // ekrandaki noktanın altındaki iş (0..5), kareler serilmeden -1
    kareAl(px, py) { const i = altinda(px, py); return i === null ? -1 : ((i % ADET) + ADET) % ADET },
    birak() {
      bitti = true; cancelAnimationFrame(istek); denetim.abort()
      for (const f of filmler) { if (!f.ortak) { f.v.pause(); f.v.removeAttribute('src'); f.v.load() } f.doku.dispose() }
      durgun.forEach(d => d.dispose()); malzeme.dispose(); geometri.dispose(); cizici.dispose()
    }
  }
}
