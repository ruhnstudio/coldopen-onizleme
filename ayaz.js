// Aynı çizicide bir defa üretilen kristal dokusu, iki iz tamponu ve son geçiş.
import * as U from './vendor/three.module.min.js?v=1216d'

const kose=`
varying vec2 konum;
void main(){
  konum=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`

// Camın iğneleri sabit. Gürültüyü ve hücreleri yalnızca boyut değişince hesapla.
const kristal=`
varying vec2 konum;
uniform vec2 boyut;
float tohum(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float gurultu(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(tohum(i),tohum(i+vec2(1.,0.)),f.x),
             mix(tohum(i+vec2(0.,1.)),tohum(i+1.),f.x),f.y);
}
float fbm(vec2 p){
  float toplam=0.,agirlik=.5;
  for(int i=0;i<4;i++){
    toplam+=agirlik*gurultu(p);
    p=p*2.03+17.1;
    agirlik*=.5;
  }
  return toplam;
}
vec3 vor(vec2 p){
  vec2 i=floor(p),f=fract(p);
  float ilk=9.,ikinci=9.,kimlik=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(float(x),float(y));
    vec2 r=g+vec2(tohum(i+g),tohum(i+g+31.7))-f;
    float d=dot(r,r);
    if(d<ilk){ikinci=ilk;ilk=d;kimlik=tohum(i+g+7.3);}
    else if(d<ikinci)ikinci=d;
  }
  return vec3(sqrt(ilk),sqrt(ikinci),kimlik);
}
vec3 igne(vec2 p,float aci,vec2 olcek){
  float c=cos(aci),s=sin(aci);
  return vor(mat2(c,s,-s,c)*p/olcek);
}
void main(){
  vec2 p=konum*boyut;
  float iri=fbm(p/260.);
  float ince=fbm(p/34.+iri*2.7);
  vec2 bukum=p+(vec2(ince,fbm(p/41.+5.3))-.5)*13.;
  vec3 a=igne(bukum,.62,vec2(260.,26.));
  vec3 b=igne(bukum+413.,-.94,vec2(180.,20.));
  vec3 c=igne(bukum+91.,2.2,vec2(90.,9.));
  float secim=smoothstep(.4,.6,iri);
  vec3 hucre=mix(a,b,secim);
  float damar=1.-smoothstep(.0,.06,hucre.y-hucre.x);
  float kilcal=1.-smoothstep(.0,.09,c.y-c.x);
  float yuz=mix(a.z,b.z,step(.5,secim));
  float ton=.055+yuz*.112+damar*(.085+ince*.12)+kilcal*.065*iri;
  gl_FragColor=vec4(yuz,ince,ton,c.z);
}`

const silme=`
varying vec2 konum;
uniform sampler2D onceki;
uniform vec4 firca;
uniform vec2 boyut;
uniform float soguma,yaricap;
void main(){
  float kalan=max(0.,texture2D(onceki,konum).r-soguma);
  vec2 yol=firca.zw-firca.xy;
  vec2 p=konum*boyut-firca.xy;
  float t=clamp(dot(p,yol)/max(dot(yol,yol),.0001),0.,1.);
  float sil=1.-smoothstep(yaricap*.27,yaricap,length(p-yol*t));
  gl_FragColor=vec4(max(kalan,sil),0.,0.,1.);
}`

const birlesim=`
varying vec2 konum;
uniform sampler2D sahne,iz,cam;
uniform vec2 boyut,merkez;
uniform float yaricap,cozulme;
const vec3 kahve=vec3(38.,33.,29.)/255.;
const vec3 buz=vec3(191.,232.,238.)/255.;
vec3 film(vec2 p){
  vec4 ornek=texture2D(sahne,p);
  return ornek.rgb+kahve*(1.-ornek.a);
}
// İşaretin iç çapı dış çapın %62'si. 25° ile 65° arası yaydan daima çıkarılır.
float halka(vec2 p,float dalga){
  float uzak=length(p);
  float yon=dot(p,vec2(.70710678))/max(uzak,.001);
  float yay=1.-smoothstep(cos(radians(20.5)),cos(radians(19.5)),yon);
  float ilerleme=smoothstep(0.,1.,cozulme);
  float genislik=yaricap*.19+ilerleme*length(boyut)*.79;
  float sinir=abs(uzak-yaricap*.81)-genislik+dalga;
  return yay*(1.-smoothstep(-1.5,1.5,sinir));
}
void main(){
  vec4 d=texture2D(cam,konum);
  vec2 p=konum*boyut;
  float dalga=(d.g-.5)*(7.+cozulme*180.)+(d.r-.5)*(3.+cozulme*44.);
  float acik=halka(p-merkez,dalga);
  float silinen=smoothstep(.12,.56,texture2D(iz,konum).r+(d.g-.5)*.21+(d.r-.5)*.1);
  // Açıklığı daraltmadan, kalan buzu son bölümde bir bütün olarak söndür.
  float kalinlik=(1.-max(acik,silinen))*(1.-smoothstep(.47,1.,cozulme));
  vec3 net=film(konum);
  if(kalinlik<.001){gl_FragColor=vec4(net,1.);return;}
  vec2 kirilma=(vec2(d.r,fract(d.r*7.31))-.5)*19.+(vec2(d.a,d.g)-.5)*8.;
  vec3 bulanik=vec3(0.);
  float tane=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  for(int i=0;i<7;i++){
    float aci=float(i)*2.39996+tane*6.28318;
    vec2 sapma=vec2(cos(aci),sin(aci))*sqrt((float(i)+.5)/7.)*min(18.,boyut.x*.029);
    bulanik+=film(konum+(kirilma+sapma)/boyut);
  }
  bulanik/=7.;
  float aydinlik=dot(bulanik,vec3(.299,.587,.114));
  vec3 soguk=mix(bulanik,aydinlik*buz,.52);
  vec3 buzlu=mix(mix(soguk,kahve,.23),buz,d.b+(tane-.5)*.037);
  gl_FragColor=vec4(mix(net,buzlu,kalinlik),1.);
}`

export function ayaz(cizici){
  const kamera=new U.OrthographicCamera(-1,1,1,-1,0,1)
  const dortgen=new U.PlaneGeometry(2,2)
  const hedef=()=>new U.WebGLRenderTarget(1,1,{depthBuffer:false})
  const goruntu=new U.WebGLRenderTarget(1,1,{samples:Math.min(4,cizici.capabilities.maxSamples)})
  const cam=hedef(),izler=[hedef(),hedef()]
  const piksel=new U.Vector2()
  const boyut=new U.Vector2(),merkez=new U.Vector2(),firca=new U.Vector4()
  function katman(kod,degerler){
    const girdiler=Object.fromEntries(Object.entries({boyut,...degerler}).map(([ad,deger])=>[ad,{value:deger}]))
    const malzeme=new U.ShaderMaterial({vertexShader:kose,fragmentShader:kod,uniforms:girdiler,depthWrite:false,depthTest:false})
    return new U.Mesh(dortgen,malzeme)
  }
  const doku=katman(kristal,{})
  const iz=katman(silme,{onceki:null,firca,soguma:0,yaricap:0})
  const ekran=katman(birlesim,{sahne:goruntu.texture,cam:cam.texture,iz:null,merkez,yaricap:0,cozulme:0})
  let sira=0,son=null,bas=null,uc=null,sonAn=0,tortu=0,izSuresi=0
  function dokun(x,y,an,yeni){
    if(!yeni&&son&&an-sonAn<115)bas??=son
    else bas=[x,boyut.y-y]
    uc=son=[x,boyut.y-y]
    sonAn=an
  }
  function sifirla(){
    bas=uc=son=null
    izSuresi=tortu=0
    for(const tampon of izler){cizici.setRenderTarget(tampon);cizici.clear()}
    cizici.setRenderTarget(null)
  }
  function boyutla(en,boy,mobil){
    boyut.set(en,boy)
    merkez.set(en*(mobil ? .51 : .724),boy*(mobil ? .39 : .50))
    ekran.material.uniforms.yaricap.value=Math.min(en*(mobil ? .355 : .205),boy*.31)
    iz.material.uniforms.yaricap.value=Math.min(en*.18,boy*.115)
    const oran=Math.min(mobil ? .88 : 1,Math.sqrt(1500000/(en*boy)))
    goruntu.setSize(Math.round(en*oran),Math.round(boy*oran))
    piksel.set(goruntu.width,goruntu.height)
    cam.setSize(goruntu.width,goruntu.height)
    for(const tampon of izler)tampon.setSize(Math.ceil(en/4),Math.ceil(boy/4))
    sifirla()
    cizici.setRenderTarget(cam)
    cizici.render(doku,kamera)
    cizici.setRenderTarget(null)
  }
  function ciz(sahne,bakis,cozulme,fark){
    if(uc||izSuresi>0){
      const ayar=iz.material.uniforms
      // Bir baytlık dokuda yüksek yenileme hızında da iz aynı sürede silinsin.
      tortu+=fark*255/3.8
      ayar.soguma.value=Math.floor(tortu)/255
      tortu%=1
      if(uc){firca.set(...bas,...uc);izSuresi=3.9}
      else{firca.set(-999,-999,-999,-999);izSuresi-=fark}
      bas=uc=null
      ayar.onceki.value=izler[sira].texture
      sira=1-sira
      cizici.setRenderTarget(izler[sira])
      cizici.render(iz,kamera)
    }
    cizici.setRenderTarget(goruntu)
    cizici.render(sahne,bakis)
    cizici.setRenderTarget(null)
    ekran.material.uniforms.iz.value=izler[sira].texture
    ekran.material.uniforms.cozulme.value=cozulme
    cizici.render(ekran,kamera)
  }
  function birak(){
    for(const tampon of [cam,goruntu,...izler])tampon.dispose()
    for(const kat of [doku,iz,ekran])kat.material.dispose()
    dortgen.dispose()
  }
  return {piksel,boyutla,dokun,ciz,sifirla,birak}
}
