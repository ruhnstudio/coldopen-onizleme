import * as U from './vendor/three.module.min.js?v=1216d'
import {ayaz} from './ayaz.js?v=1216d'

// Şeridin boyuna koordinatı tur açısı, enine koordinatı filmin genişliğidir.
// Kamera yaklaşınca aynı yüzey bobinden çözülüp kesitlerin önüne serilir.
const tepe = `
uniform float acilma, kayis, kivrim, egim, secilen, oran;
varying vec2 doku;
varying vec3 yer, yon;
vec3 nokta(float t,float v){
  float a=t+kayis;
  float r=3.24+0.21*cos(1.6*t+egim);
  float b=0.40*sin(t*1.12+egim)+0.09;
  vec3 s=vec3(sin(a)*r,0.748*t+0.16*sin(2.0*t+egim),cos(a)*r*0.82);
  vec3 en=vec3(sin(b)*sin(a),cos(b),sin(b)*cos(a));
  s+=en*v*2.62;
  float q=t*1.38+0.5;
  float k=(q-.5-secilen)*kivrim;
  // Yalnız kameraya bakan tek yay. Üst üste binen arka turları dışarı taşı.
  vec3 galeri=vec3(k,v*4.35+.10*(1.-cos(k*.4)),-.53*(sqrt(k*k+25.)-5.));
  return mix(s,galeri,acilma);
}
void main(){
  float t=position.x;
  float v=position.y;
  vec3 p=nokta(t,v);
  // Çizgilerin ışığı köşeden köşeye kesintisiz taşınır.
  vec3 boyuna=nokta(t+.006,v)-nokta(t-.006,v);
  vec3 enine=nokta(t,v+.01)-p;
  yon=normalMatrix*normalize(cross(boyuna,enine));
  yer=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(yer,1.);
  doku=vec2(t*1.38+.5,v+.5);
}`
const yuzey = `
uniform sampler2D deniz, mutfak, iskele, damga, koy, gece, kart;
uniform float acilma, oran, isik, kayma, mesafe;
uniform vec2 piksel;
uniform vec3 maske;
uniform bool dikey;
varying vec2 doku;
varying vec3 yer, yon;
vec2 sigdir(vec2 uv,float resim,float pencere){
  return (uv-.5)*min(vec2(pencere/resim,resim/pencere),vec2(1.))+.5;
}
float kutu(vec2 p,vec2 boyut,float yuvarla){
  vec2 q=abs(p)-boyut+yuvarla;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-yuvarla;
}
void main(){
  vec3 kagit=vec3(232.,230.,223.)/255.;

  vec3 kahve=vec3(38.,33.,29.)/255.;
  vec3 derin=vec3(27.,23.,20.)/255.;
  float x=doku.x+kayma*(1.-acilma);
  float y=doku.y;
  float uzak=min(y,1.-y);
  vec2 uv=vec2(fract(x),y);
  float kare=mod(floor(x),4.);
  if(acilma<.5 && (x>3. || x< -2.))kare=mod(floor(x)+2.,4.);
  
  float olcek=max(fwidth(y),.0002);
  float cerceve=kutu(uv-.5,vec2(.487,.393),.011);
  float delik=kutu(vec2((fract(x*8.)-.5)/8.,uzak-.052),vec2(.033,.019),.005);
  if(delik<-.0001)discard;
  vec3 normal=normalize(yon);
  vec3 goz=normalize(-yer);
  vec3 yansima=reflect(-goz,normal);
  float kenar=pow(1.-abs(dot(normal,goz)),3.);
  float parlama=pow(max(0.,dot(yansima,normalize(vec3(-.6+isik,.4,1.)))),22.);
  float cizgi=exp(-abs(yansima.x-.28-isik)*18.);
  float golge=clamp(1.05+(yer.z+mesafe-2.)*.09,.48,1.);
  float asinan=smoothstep(.0,.007,uzak);
  vec3 taban=mix(derin,kagit,.07+.13*abs(normal.y)+.13*parlama);
  taban=mix(taban,kagit,.22*(1.-smoothstep(.0,.002+olcek,abs(uzak-.087))));
  float cift=1.-smoothstep(.001,.002+olcek,abs(uzak-.012));
  taban=mix(taban,kagit,.54*cift);
  float baski=1.-smoothstep(.0,.002+olcek,abs(delik));
  taban=mix(taban,kagit,.48*baski);
  vec3 renk=taban;
  if(cerceve<olcek){
    vec2 p=(uv-.5)/vec2(.974,.786)+.5;
    float en=mix(1.05,oran,acilma);
    vec2 dik=sigdir(p,.5625,en);
    vec3 film;
    if(acilma<.5){
      if(floor(x)==-1.)film=texture2D(iskele,dik).rgb;
      else if(floor(x)==-4. || floor(x)==4.)film=texture2D(koy,dik).rgb;
      else if(kare<.5)film=texture2D(deniz,dik-vec2(0.,.12)).rgb;
      else if(kare<1.5)film=texture2D(mutfak,dik).rgb;
      else if(kare<2.5)film=texture2D(iskele,dik).rgb;
      else film=texture2D(damga,sigdir(p,2.388,en)).rgb;
    }else{
      if(kare<.5)film=texture2D(koy,dik).rgb;
      else if(kare<1.5)film=texture2D(gece,sigdir(p,1.5,en)).rgb;
      else if(kare<2.5)film=texture2D(iskele,dik).rgb;
      else {
        // Kartvizit dikey alana bütünüyle sığar, kenarlarda kâğıt rengi sürer.
        vec2 kagitAlani=(p-.5)*max(vec2(en/1.54,1.54/en),vec2(1.))+.5;
        film=texture2D(kart,clamp(kagitAlani,.002,.998)).rgb;
      }
    }
    film*=1.-.25*dot(p-.5,p-.5);
    renk=mix(film,taban,smoothstep(-olcek,olcek,cerceve));
  }
  renk=mix(derin,renk,golge);
  renk=mix(renk,kahve,.78*(1.-smoothstep(.0,.29,abs(acilma-.5))));
  renk=mix(renk,kagit,(.25*parlama+.16*cizgi+.42*kenar)*(1.-.8*acilma));
  renk=mix(renk,kagit,(1.-asinan)*.88);
  renk+=kagit*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.026;
  // Film metnin altında çekilir. Tuval ve buz tamponunda aynı örtücülük kullanılır.
  vec2 ekran=gl_FragCoord.xy/piksel;
  float eksen=dikey ? 1.-ekran.y : ekran.x;
  float orta=dikey ? .42+.24*maske.z : .46+.12*maske.z-.12*maske.y;
  float bas=dikey ? .34+.19*maske.z : .36;
  float son=dikey ? .58+.37*maske.z : .51;
  float saydamlik=mix(maske.x,1.,smoothstep(bas,max(bas+.001,orta),eksen));
  saydamlik*=1.-maske.y*smoothstep(min(orta,son-.001),son,eksen);
  gl_FragColor=vec4(renk*saydamlik,saydamlik);
}`

const bul=s=>document.querySelector(s)
const sinir=(a,b=0,c=1)=>Math.max(b,Math.min(a,c))
const karistir=(a,b,t)=>a+(b-a)*t
function yumusak(x){x=sinir(x);return x*x*(3-2*x)}
export async function dunya(tuval,baglam,dar,hata){
  const cizici=new U.WebGLRenderer({canvas:tuval,context:baglam,alpha:true,antialias:true})
  const sahne=new U.Scene(), kamera=new U.PerspectiveCamera(45,1,.1,100)
  const zayif=navigator.hardwareConcurrency<=4||navigator.connection?.saveData
  let buz=null,buzAcik=false,boyutDegisti=true,dusuk=!!zayif
  const denetim=new AbortController()
  function dinle(nesne,tur,islev){nesne.addEventListener(tur,islev,{passive:true,signal:denetim.signal})}
  const yukle=new U.TextureLoader()
  const dokular={},ayar={},filmler=[]
  const yol='medya/'
  const kaynaklar={
    deniz:'sahne-mekan-poster.webp',mutfak:'sahne-mutfak-poster.webp',
    iskele:'ruins-hava-dikey-poster.webp',damga:'showreel/reel-poster.webp',
    koy:'danis-dikey-poster.webp',gece:'es-cubells/ec-08-sahne-isigi-eller.webp',
    kart:'../isler/meral-ceylan/g/kartvizit.webp'
  }
  const girdiler=Object.entries(kaynaklar)
  for(let sira=0;sira<girdiler.length;sira+=3)await Promise.all(girdiler.slice(sira,sira+3).map(async([ad,dosya])=>{
    const doku=await yukle.loadAsync(yol+dosya)
    doku.anisotropy=4
    dokular[ad]=doku
    ayar[ad]={value:doku}
  }))
  for(const ad of ['acilma','kayis','kivrim','egim','secilen','oran','isik','kayma','mesafe'])ayar[ad]={value:0}
  ayar.maske={value:new U.Vector3()}
  ayar.piksel={value:new U.Vector2()}
  ayar.dikey={value:false}
  const geometri=new U.PlaneGeometry(12.5,1,zayif?210:440,10)
  const malzeme=new U.ShaderMaterial({uniforms:ayar,vertexShader:tepe,fragmentShader:yuzey,side:U.DoubleSide})
  const serit=new U.Mesh(geometri,malzeme)
  serit.frustumCulled=false
  sahne.add(serit)
  const isler=bul('#isler'), baslik=bul('.secim p')
  const adlar=[...isler.querySelectorAll('figcaption')]
  let en=0,boy=0,simdi=0,hedef=0,once=0,sure=0,istek=0,donuk=false,bitti=false
  let hedefX=0,hedefY=0,x=0,y=0,secili=0,kesit=0,hizmet=0,odak=0,dokunus=null
  let oran=1,gecikme=0,sonGecis=0,menuAcik=false
  const etkin=()=>!bitti&&!menuAcik&&!document.hidden&&hedef<5
  function baslat(){if(!istek&&etkin()&&!donuk)istek=requestAnimationFrame(canlandir)}
  function film(ad,dosya,goster){
    const video=document.createElement('video')
    video.muted=true;video.defaultMuted=true;video.loop=true
    video.playsInline=true;video.preload='none'
    // Dikey kıyı filmindeki ilk plan, şehir kesmesine girmeden yavaşça döner.
    if(ad==='deniz'){
      video.defaultPlaybackRate=video.playbackRate=.36
      const plan=()=>{
        if(bitti)return
        if(video.currentTime>.91)video.currentTime=.025
        video.requestVideoFrameCallback?.(plan)
      }
      if(video.requestVideoFrameCallback)plan()
      else dinle(video,'timeupdate',plan)
    }
    const doku=new U.VideoTexture(video)
    filmler.push({ad,dosya,video,doku,goster,oynuyor:false})
    dinle(video,'playing',()=>{if(!bitti)ayar[ad].value=doku})
    dinle(video,'error',()=>{ayar[ad].value=dokular[ad]})
  }
  const kiyi=dar.matches||zayif?'sahne-mekan-tel.mp4':'sahne-mekan-masa.mp4'
  film('deniz',kiyi,()=>simdi<3.47)
  if(!dar.matches&&!zayif)film('mutfak','sahne-mutfak-masa.mp4',()=>simdi<2.55)
  film('koy','danis-dikey-dongu.mp4',()=>simdi>3.66&&Math.abs(kesit)<.65)
  film('iskele','ruins-hava-dikey.mp4',()=>simdi>3.66&&Math.abs(Math.abs(kesit)-2)<.65)
  function oynat(){
    for(const f of filmler){
      const acik=etkin()&&!donuk&&f.goster()&&simdi<4.78
      if(acik===f.oynuyor)continue
      f.oynuyor=acik
      if(acik){
        if(!f.video.src)f.video.src=yol+f.dosya
        f.video.play().catch(()=>{if(f.oynuyor)ayar[f.ad].value=dokular[f.ad]})
      }else{f.video.pause();if(!donuk && simdi<3.5 && ['iskele','koy'].includes(f.ad))ayar[f.ad].value=dokular[f.ad]}
    }
  }
  function sec(yon){
    secili+=yon
    const i=(secili%4+4)%4
    baslik.replaceChildren(...[...adlar[i].childNodes].map(n=>n.cloneNode(true)))
    if(Math.abs(secili)>=4){
      const fark=4*Math.sign(secili)
      secili-=fark;kesit-=fark
    }
    if(donuk){kesit=secili;ciz()}
  }
  sec(0)
  isler.querySelectorAll('button').forEach((d,i)=>dinle(d,'click',()=>sec(i?1:-1)))
  dinle(isler,'pointerdown',e=>{if(!e.target.closest('a,button'))dokunus=e.clientX})
  dinle(isler,'pointerup',e=>{
    if(dokunus!==null&&Math.abs(e.clientX-dokunus)>32)sec(e.clientX<dokunus?1:-1)
    dokunus=null
  })
  dinle(isler,'pointercancel',()=>{dokunus=null})
  function sil(e,yeni,nokta=e){
    if(!buzAcik||donuk||!etkin()||e.target.closest?.('a,button,header'))return
    buz.dokun(nokta.clientX,nokta.clientY,e.timeStamp,yeni)
  }
  // Tarayıcı kaydırmayı devralınca işaretçi olayları kesilebilir.
  dinle(window,'touchmove',e=>{if(e.touches.length===1)sil(e,false,e.touches[0])})
  dinle(window,'pointermove',e=>{
    if(e.pointerType!=='touch')sil(e,false)
    hedefX=sinir(e.clientX/en*2-1,-1,1);hedefY=sinir(e.clientY/boy*2-1,-1,1)
  })
  dinle(window,'pointerdown',e=>{sil(e,true);hedefX=e.clientX/en*2-1;hedefY=e.clientY/boy*2-1})
  dinle(document.documentElement,'pointerleave',()=>{hedefX=hedefY=0})
  document.querySelectorAll('li').forEach((li,i)=>dinle(li,'pointerenter',()=>{hizmet=(i-3)*.24}))
  dinle(bul('ol'),'pointerleave',()=>{hizmet=0})
  dinle(document,'visibilitychange',()=>{oynat();baslat()})
  dinle(tuval,'webglcontextlost',hata)

  function boyut(){
    tuval.dataset.konum='';en=tuval.clientWidth;boy=tuval.clientHeight
    if(!en||!boy)return
    oran=Math.min(devicePixelRatio,dusuk?1:dar.matches?1.15:1.6,Math.sqrt(2300000/(en*boy)))
    cizici.setPixelRatio(oran)
    cizici.setSize(en,boy,false)
    boyutDegisti=true
    ciz()
  }
  function ciz(fark=0){
    if(!en||!boy||bitti)return
    const mobil=dar.matches,kes=sinir(simdi,0,4)
    const i=Math.min(3,Math.floor(kes))
    // İlk kaydırmada bobini yana taşı. Son dilimde yalnızca yönünü tamamla.
    const t=i===0 ? .85*yumusak(kes/.58)+.15*yumusak(kes) : yumusak(kes-i)
    const deger=d=>karistir(d[i],d[i+1],t)
    const galeri=yumusak((kes-3.18)/.65)
    if(tuval.dataset.bolum!==String(Math.round(kes)))tuval.dataset.bolum=Math.round(kes)
    const onceBuz=buzAcik
    buzAcik=!dusuk&&hedef<.5
    if(buzAcik){
      buz??=ayaz(cizici)
      if(boyutDegisti){
        buz.boyutla(en,boy,mobil)
        boyutDegisti=false
      }else if(!onceBuz)buz.sifirla()
    }
    if(onceBuz!==buzAcik||!tuval.dataset.buz)tuval.dataset.buz=buzAcik?'acik':'kapali'
    const agirlik=n=>yumusak(1-Math.abs(n-kes)*1.85)
    const biz=yumusak((hedef-.135)/.19)*(1-yumusak((hedef-1.2)/.29))
    ayar.dikey.value=mobil
    ayar.maske.value.set(1-agirlik(2)-(1-yumusak(kes/.35)),biz,agirlik(2))
    if(buzAcik)ayar.piksel.value.copy(buz.piksel)
    else cizici.getDrawingBufferSize(ayar.piksel.value)
    if(tuval.dataset.konum!==kes.toFixed(3))tuval.dataset.konum=kes.toFixed(3)
    const uzaklik=deger(mobil?[11.4,11.3,14.6,28.5,10.2]:[9.95,9.3,11.6,22.7,10.4])
    const gecis=i===1?Math.sin(Math.PI*t):0
    const yay=i===0?Math.sin(Math.PI*t):0
    const boyutOrani=en/boy
    const duzelt=mobil?Math.max(1,.79/boyutOrani):Math.max(1,1.42/boyutOrani)
    const z=karistir(uzaklik*duzelt,uzaklik,galeri)-gecis*4.5+yay*(mobil?2.2:1.65)
    const kaydirX=deger(mobil?[.53,.47,.56,.697,.5]:[.732,.14,.857,.816,.5])
    const kaydirY=deger(mobil?[.625,.276,.846,.665,.487]:[.492,.53,.50,.527,.492])
    const sapma=(1-galeri)*Math.min(1,Math.abs(kes-3)*1.5+.1)
    const yatay=x*sapma,dikey=y*sapma
    kamera.position.set(yatay*.64,dikey*-.46,z)
    kamera.lookAt(0,0,0)
    kamera.setViewOffset(en,boy,en*(.5-kaydirX),boy*(.5-kaydirY)+Math.max(0,simdi-4)*boy,en,boy)
    kamera.updateProjectionMatrix()
    serit.rotation.set(
      deger([-.5,.56,-.22,-.32,0])+dikey*.18+gecis*.82,
      deger([-.12,-.34,.61,-.12,0])+yay*.21+yatay*.27+gecis*.85,
      deger([.34,-.5,1.09,.34,0])+yatay*.066+gecis*.65+Math.sin(sure*.31)*.037*sapma
    )
    ayar.mesafe.value=z
    ayar.acilma.value=galeri
    ayar.kayis.value=deger([0,1.9,3.85,6.28,6.28])+yatay*.25+odak*.6+Math.sin(sure*.23)*.12
    ayar.egim.value=sure*.25+kes*.7
    ayar.kayma.value=yatay*.56+odak+Math.sin(sure*.32)*.105
    ayar.isik.value=yatay*.55+.14*Math.sin(sure*.62)
    ayar.secilen.value=kesit
    ayar.kivrim.value=mobil?Math.min(5.3,boyutOrani*6.45):Math.min(6.3,boyutOrani*4.28)
    ayar.oran.value=ayar.kivrim.value/(4.35*.8)
    if(buzAcik)buz.ciz(sahne,kamera,hedef*2,fark)
    else cizici.render(sahne,kamera)
    oynat()
  }
  function canlandir(zaman){
    istek=0
    if(!etkin()||donuk)return
    const fark=Math.min(.08,(zaman-once)*.001||.016)
    if(zayif&&fark<.031){baslat();return}
    once=zaman;sure+=fark
    if(fark>.04)gecikme++;else gecikme=Math.max(0,gecikme-1)
    if(gecikme>18&&(!dusuk||oran>.85)&&zaman-sonGecis>2500){
      dusuk=true
      buz?.birak();buz=null
      sonGecis=zaman;oran=Math.min(oran,Math.max(.85,oran*.8));cizici.setPixelRatio(oran);gecikme=0
    }
    const yaklas=(a,b,h)=>Math.abs(a-b)<.0005?b:karistir(a,b,1-Math.exp(-h*fark))
    x=yaklas(x,hedefX,5);y=yaklas(y,hedefY,5);odak=yaklas(odak,hizmet,5)
    simdi=yaklas(simdi,hedef,15);kesit=yaklas(kesit,secili,8)
    ciz(fark);baslat()
  }
  function guncelle(konum,ilk=false){
    const disarida=hedef>=5
    hedef=konum
    if(ilk||donuk||disarida||Math.abs(simdi-hedef)>.8)simdi=hedef
    if(!etkin()){oynat();cancelAnimationFrame(istek);istek=0;return}
    if(donuk||ilk)ciz()
    baslat()
  }
  function durdur(durum){
    donuk=durum
    if(donuk){cancelAnimationFrame(istek);istek=0;kesit=secili;simdi=hedef;ciz()}
    oynat();baslat()
  }
  function menuDegisti(acik){
    menuAcik=acik
    oynat();baslat()
  }
  function birak(){
    bitti=true
    cancelAnimationFrame(istek);denetim.abort()
    for(const f of filmler){f.video.pause();f.video.removeAttribute('src');f.video.load();f.doku.dispose()}
    Object.values(dokular).forEach(d=>d.dispose())
    buz?.birak()
    malzeme.dispose();geometri.dispose();cizici.dispose()
  }
  return {guncelle,durdur,boyut,birak,menuDegisti}
}
