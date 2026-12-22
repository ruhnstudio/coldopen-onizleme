/* Cold Open • BuzHalka — uzunluk birimi dış yarıçap, +y aşağı, +z kameraya. */
(function(){
'use strict';
const tepe=`#version 300 es
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const ortak=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
layout(location=0) out vec4 renk;
float doy(float x){return clamp(x,0.,1.);}
float inis(float a,float b,float x){return 1.-smoothstep(a,b,x);}
mat2 cevir(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 rast(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yxz+33.33);return fract((v.xxy+v.yxx)*v.zyx);
}
`;
// Sabit kristal yapıyı bir kere pişir. Kabarcığın saydam göbeği, gölgeli
// üst yayı ve ışığı toplayan alt kenarı ayrı. Doku nesneyle birlikte döner.
const hazirla=ortak+`
uniform float boy;
layout(location=1) out vec4 katman;
vec3 gur(vec2 p){
  vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rast(i),rast(i+vec2(1,0)),f.x),mix(rast(i+vec2(0,1)),rast(i+1.),f.x),f.y);
}
vec3 hucre(vec2 p){
  vec2 i=floor(p),f=fract(p);vec2 en=vec2(9);float yon=0.;
  for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
    vec2 b=vec2(j,k);vec3 h=rast(i+b);
    vec2 fark=b+.09+.82*h.xy-f;float d=dot(fark,fark);
    if(d<en.x){en=vec2(d,en.x);yon=h.z;}
    else en.y=min(en.y,d);
  }
  return vec3(sqrt(en.y)-sqrt(en.x),yon,sqrt(en.x));
}
vec2 hava(vec2 p,float buyukluk,float esik){
  vec3 h=rast(floor(p));
  vec2 v=(fract(p)-(.22+.56*h.xy))/(.024+buyukluk*pow(h.z,3.));
  v.x*=1.+.36*h.x;
  float d=length(v);
  float isik=inis(.24,.65,length(v+vec2(.29,.48)))+.9*smoothstep(.25,.88,v.y)+.42*smoothstep(.56,1.,d);
  return vec2(isik,.2+.8*smoothstep(.4,.84,d))*inis(.84,1.12,d)*step(esik,h.z);
}
void main(){
  vec2 q=(gl_FragCoord.xy/boy-.5)*2.5;
  vec3 a=gur(q*4.1+17.5)-.5,b=gur(q*9.2+a.xy*.57)-.5;
  vec3 c=gur(q*22.1+b.zx*.56)-.5,d=gur(q*58.+a.xy*2.)-.5;
  vec3 e=gur(q*143.6+c.xy)-.5,f=gur(q*322.)-.5;
  vec3 g=rast(gl_FragCoord.xy);
  vec3 h=a*.62+b*.21+c*.068+d*.019+e*.004;
  vec2 pli=q+.026*b.xy+.009*c.xy+.004*d.xy+.0018*e.xy+.00085*f.xy;
  vec3 x=hucre(pli*4.15+21.),y=hucre(pli*vec2(8.,12.)+7.2);
  float profil=.5+h.x*.94+.019*x.y+.005*y.y;
  float sut=.5+a.y*.75+b.y*.54+c.y*.34+d.y*.25+e.y*.13+f.y*.06;
  renk=vec4(profil,sut,.5+c.z*.46+d.x*.32+e.x*.24+f.x*.12,g.y);
  float cat=inis(.002,.014,x.x)*(.4+.6*x.y)+inis(.001,.023,y.x)*smoothstep(-.15,.26,c.z)*.83;
  float levha=inis(.0,.125,x.x)*(.32+.68*x.y)*smoothstep(-.3,.32,b.x)+
    .44*inis(.0,.096,y.x)*smoothstep(-.1,.3,c.y);
  vec2 balon=hava(q*12.6,.198,.818)+hava(q*38.1,.214,.745)*.81+
    hava(q*88.2,.224,.62)*smoothstep(.3,.76,sut);
  katman=vec4(cat,levha,balon);
}`;
const goruntu=ortak+`
uniform sampler2D buz, damar, f0,f1,f2;
uniform vec4 bolge[3],kes[3],isi[6];
uniform int adet;
uniform vec2 boy,merkez,egim;
uniform float t,r,olcek,aci,don,erime,p,bugu;
const vec3 kagit=vec3(.910,.902,.875), kar=vec3(.921,.986,1.), su=vec3(.696,.906,.95);

float ic,aa,isiPay,sev,catlak,kopuk;
mat2 donder,ters;
vec2 bak;
vec4 tas(vec2 q){return textureLod(buz,q*.4+.5,0.);}
vec4 buzIci(vec2 q){return textureLod(damar,q*.4+.5,max(0.,log2(aa*665.)));}
vec3 film(vec2 x){
  if(adet==0)return vec3(.27,.39,.42);
  int i=0;
  if(adet>1 && x.x>=bolge[1].x)i=1;
  if(adet>2 && x.x>=bolge[2].x)i=2;
  vec2 uv=(x-bolge[i].xy)/bolge[i].zw;
  uv=1.-abs(mod(uv,2.)-1.);
  uv=uv*kes[i].xy+kes[i].zw;
  if(i==0)return textureLod(f0,uv,0.).rgb;
  if(i==1)return textureLod(f1,uv,0.).rgb;
  return textureLod(f2,uv,0.).rgb;
}
// Boşluk, iki yarı düzlemin kesişimi. Yerel sıfır alt ucun kesimidir.
float uc(vec2 q){return min(-q.y,dot(q,vec2(.64278761,.76604444)));}
float sinir(vec2 q){
  float l=length(q);return max(uc(q),max(ic-l,l-1.));
}
float kutle(vec3 v){
  vec2 q=v.xy;float l=length(q);
  vec3 n=tas(q+v.z*vec2(.16,-.09)).rgb-.5;
  float c=n.x*.029+n.z*.006+n.y*.005;
  float k=max(uc(q)+c*.67,max(ic-l+c,l-1.+c))+kopuk;
  float z=abs(v.z)-.103+(v.z>0.?n.x*.063+n.z*.00045:n.y*.006+n.x*.045);
  float a=.047+n.x*.026+n.z*.006;
  return max(max(k,z),max(.75*k+.66*z+a*.55,.94*k+.34*z+a*.31));
}
vec3 yuzey(vec3 v,float fark){
  vec2 s=vec2(fark,0.);
  return normalize(vec3(kutle(v+s.xyy)-kutle(v-s.xyy),kutle(v+s.yxy)-kutle(v-s.yxy),
    kutle(v+s.yyx)-kutle(v-s.yyx))+vec3(0.,0.,.00001));
}
vec3 ortam(vec3 v){
  vec2 xy=donder*v.xy;
  float ust=smoothstep(-.2,.82,-xy.y-.19*xy.x);
  float pencere=inis(.135,.158,abs(xy.y+.51+.22*xy.x))*
    inis(.65,.76,abs(xy.x+.22));
  float serit=inis(.022,.036,abs(xy.x+.76-.23*xy.y))*smoothstep(-.7,.05,v.z);
  float kenar=inis(.08,.16,abs(xy.y-.78-.19*xy.x));
  return vec3(.029,.064,.076)+su*(.44*ust+.24*kenar)+kar*(1.7*pencere+2.2*serit);
}
float isikAlani(vec2 x){
  float s=0.;
  for(int i=0;i<6;i++){
    if(isi[i].z<=0.)continue;
    float d=length(x-isi[i].xy)/isi[i].w;
    s+=isi[i].z*inis(.08,1.,d);
  }
  return doy(s);
}
// Merkezin önündeki ince don, iç kesimde ince kristaller halinde kalır.
vec4 mercek(vec2 x,vec2 q,float l,vec4 n){
  float d=ic-l;
  float s=smoothstep(-.1,.04,-uc(q));
  vec2 kutup=vec2(atan(q.y,q.x),d);
  vec4 lif=tas(vec2(kutup.x*2.27+sin(kutup.x*11.)*.046,d*1.13)+n.z*.011);
  vec4 igne=tas(cevir(.37)*q*vec2(4.4,1.8)+n.b*.008);
  float kir=.004+n.g*.021+lif.z*.035+lif.w*.006;
  kir*=.37+.77*smoothstep(.32,.70,n.b)+.42*n.r;
  float boyu=kir*(.07+.93*s)*(1.-isiPay)*(1.-smoothstep(.54,.93,p));
  float acik=(1.-erime)*(ic+.13)+(n.g-.5)*.26*(1.-pow(abs(2.*erime-1.),3.));
  float a=max(acik-isiPay*.16,boyu*.88);
  float donuk=smoothstep(.58,.96,don)*doy(inis(a-.048,a+.019,d)*(1.-isiPay*.73)+bugu*.85);
  if(donuk<.002 && d>boyu)return vec4(0.);
  float sacak=inis(boyu-.014,boyu+.004,d)*smoothstep(.36,.68,lif.b+.21*(n.w-.5)+.15*(igne.b-.5));
  vec4 cat=buzIci(q*.94);
  float beyaz=doy(.38+.49*n.y+.41*(n.z-.5)+.17*(n.w-.5)+(cat.r*.52+cat.g*.57)*catlak+cat.b);
  vec3 soguk=mix(vec3(.33,.526,.568),kar,beyaz);
  vec3 f=film(x+r*(n.rg-.5)*.35);
  vec3 c=mix(f*su,soguk,.73+.24*beyaz);
  float alfa=doy(max(donuk,sacak*smoothstep(.59,.95,don)))*(1.-smoothstep(.925,1.,p));
  return vec4(mix(c,kar,sacak*.63)*alfa,alfa);
}
vec3 hacim(vec2 x,vec2 q,vec3 konum,vec3 isin){
  vec3 N=yuzey(konum,mix(.010,.022,isiPay));
  vec3 giris=refract(isin,N,1./1.31);
  vec3 icN=konum+giris*.007;
  float derin=.007;
  for(int i=0;i<9;i++){
    float adim=-kutle(icN);
    if(adim<.001)break;
    derin+=adim;icN+=giris*adim;
  }
  vec3 arka=yuzey(icN,.014);
  vec3 cikis=refract(giris,-arka,1.31);
  bool tam=dot(cikis,cikis)<.01;
  if(tam)cikis=reflect(giris,arka);
  vec2 orta=konum.xy+giris.xy*(derin*.53);
  vec4 n=tas(orta),kirik=buzIci(orta),arkaK=buzIci(icN.xy*1.074+.08);
  vec4 ustK=buzIci(konum.xy);
  vec2 yon=cikis.xy/max(.43,abs(cikis.z));
  // Çıkış yüzeyinden sahneye izdüşüm. Orta, temiz pencerede film
  // çizgilerini takip etmek mümkün, kenardaki eğimli yüzde yol katlanır.
  float kenar=max(1.-abs(N.z),1.-abs(arka.z));
  float cam=smoothstep(.07,.65,kenar);
  float pencere=inis(.08,.25,kenar)*inis(.39,.7,n.y);
  vec2 iz=icN.xy-q-bak*.103+(yon-bak)*mix(.105,.32,cam);
  iz=mix(iz,iz*.32+.042*(n.xy-.5),pencere);
  iz-=normalize(q)*(.106+.29*(length(q)-.84));
  
  iz+=vec2(.047,-.064)*(kirik.g+.5*arkaK.g)*catlak;
  // Buzun kimi cepleri berrak kalır. Arka plandaki düz çizgiler
  // burada iç merceğin devamı gibi eğilir, kırık düzleminde yön değiştirir.
  float cep=smoothstep(.43,.79,tas(orta*.63+.237).g+.22*(n.r-.5));
  float aciklik=inis(.10,.35,kenar)*(.16+.8*cep);
  iz=mix(iz,-normalize(q)*(.105+.55*(length(q)-.85))+
    (yon-bak)*.037+vec2(.018,-.026)*(n.rg-.5),aciklik);
  vec2 gecis=x+donder*iz*r;
  vec2 renkFark=donder*yon*(.0023*r);
  vec3 f=vec3(film(gecis-renkFark).r,film(gecis).g,film(gecis+renkFark).b);
  float guc=doy(derin*4.9);
  float seker=tas(orta*1.73+.43).g;
  float cekirdek=smoothstep(.32,.83,n.y+.21*(n.b-.5)+kirik.g*.19+.16*(seker-.5));
  float kalin=doy(.07+.52*cekirdek+.05*n.b+kirik.g*.1)*guc;
  vec3 renkli=f*mix(vec3(.81,.93,.94),vec3(.56,.77,.855),guc);
  vec3 icYansima=ortam(cikis);
  if(tam)renkli=mix(renkli,icYansima,.8);
  float yan=1.-abs(arka.z);
  renkli+=su*(.037+.078*guc+.10*yan);
  vec3 aydin=normalize(vec3(ters*vec2(-.53,-.72),.52));
  float aydinlik=dot(aydin,normalize(vec3(q,.55)));
  vec3 sut=mix(vec3(.26,.555,.646),kar,.72+.34*aydinlik);
  vec3 col=mix(renkli,sut,kalin*(1.-.36*pencere)*(1.-.58*aciklik));
  float yanYuz=1.-smoothstep(.16,.7,abs(N.z));
  vec3 buzul=mix(vec3(.064,.166,.205),su,.34+.29*dot(N,aydin)+kirik.g*.39);
  col=mix(col,buzul,yanYuz*.77);
  col+=.17*kar*smoothstep(.31,.77,N.z)*(1.-smoothstep(.77,.94,N.z));
  float yans=pow(1.-doy(dot(-isin,N)),4.);
  vec3 y=reflect(isin,N);
  col=mix(col,ortam(y),.139+.61*yans);
  // Uzun ana ışık, kesilmiş yüzeylerde dar ve sert görünür.
  vec2 yn=donder*y.xy;
  float v=yn.y+.32*yn.x;
  float bant=inis(.023,.054,abs(v+.622))*inis(.43,.56,abs(yn.x-.14));
  float ustP=inis(.13,.18,abs(v+.663))*inis(.43,.56,abs(yn.x-.14));
  float kenarF=inis(.008,.021,abs(v+.767))*inis(.42,.54,abs(yn.x-.14));
  float dis=sinir(konum.xy);
  float sirt=inis(.0006,.0036,abs(dis+.010+.006*n.b))*smoothstep(.18,.65,n.z+.35*(n.g-.5));
  float aciIsigi=doy(.49+.48*aydinlik+.37*(n.b-.5));
  col+=kar*(.34*bant+.12*ustP+.47*kenarF)*(.83+.24*n.g);
  col+=kar*(.12+.58*aciIsigi)*sirt;
  float par=dot(y,aydin);
  col+=kar*(.31*pow(max(0.,par),44.)+.79*pow(max(0.,par),220.));
  float cizgi=(kirik.r*.76+arkaK.r*.23+ustK.r*.13)*catlak;
  col=mix(col,kar,doy(cizgi*.82+kirik.g*.13+arkaK.g*.08));
  // Işığı toplayan iç kırıkların kesitleri, değişen bakışta
  // farklı derinliklerde ve farklı genişlikte görünür.
  vec4 perde=buzIci(orta+giris.xy*.031+vec2(-.014,.018));
  float pul=smoothstep(.057,.28,kirik.g-perde.g);
  float pat=inis(.001,.031,abs(kirik.g-.225))*smoothstep(.3,.65,n.b);
  col=mix(col,kar,doy((pul*.12+pat*.12)*catlak*(.29+seker)));
  float yarik=smoothstep(.25,.74,p-.22*(seker-.5))*ustK.r;
  col=mix(col,kar,doy(yarik*1.5+kopuk*5.));
  col*=1.-.62*kirik.a-.26*ustK.a;
  col+=kar*(kirik.b*.7+ustK.b*.5+arkaK.b*.2);
  // Sıcak bölgede buzun saçakları çekilir. İnce su tabakası ışığı taşır.
  if(isiPay>.001){
    col=mix(col,renkli,.59*isiPay);
    col+=kar*(bant*.55+.19*kenarF)*isiPay;
  }
  col+=kar*(n.a-.5)*.031;
  // Parlak bölgeleri beyaza birden kesmeden sıkıştır.
  col=(col-.42)*1.08+.44;
  vec3 fazlalik=max(col-.84,0.);
  return max(vec3(0.),min(col,vec3(.84))+.16*(1.-exp(-6.25*fazlalik)));
}
void main(){
  vec2 x=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y)*olcek;
  donder=cevir(aci);ters=transpose(donder);
  vec2 q=ters*(x-merkez)/r;float l=length(q);
  ic=.62+.121*smoothstep(0.,1.,don);
  aa=olcek/r;
  float duz=inis(-aa*.58,aa*.58,sinir(q));
  if(don<=0.){renk=vec4(kagit*duz,duz);return;}
  if(l>1.12||l<ic-.14 && erime>=1. && bugu<.001){renk=vec4(0.);return;}
  isiPay=isikAlani(x);
  vec4 n=tas(q);
  float ac=acos(clamp(dot(q,vec2(.93969262,-.34202014))/max(l,.001),-1.,1.));
  float kalan=(ac-.349066)/2.792527;
  sev=smoothstep(-.07,.14,don*1.22-kalan-.053+.225*(n.g-.5)+.12*(n.z-.5)+.046*(n.w-.5));
  catlak=doy(.27+.73*smoothstep(.0,.34,don-.81+.48*erime-kalan*.17)+p);
  kopuk=0.;
  if(p>.11){
    float a=mod(atan(q.y,q.x)+6.2831853,6.2831853)/.55850536;
    float i=floor(a),bas=.115+.46*rast(vec2(i,9.1)).y;
    float taraf=mod(i,2.)<.5?l-.866:.866-l;
    float iz=abs(fract(a)-.5+.075*(n.b-.5)+.05*(n.g-.5)+.49*taraf-.056);
    kopuk=(.023+.032*rast(vec2(12.67,i)).z)*inis(.0,.084,iz)*smoothstep(.016,.108,taraf)*smoothstep(bas,bas+.24,p)*step(i,9.);
    kopuk+=smoothstep(.4,.86,p)*.038*max(0.,n.z-.4)*smoothstep(.074,.127,abs(l-.87));
  }
  vec4 alt=l<=ic+.004?mercek(x,q,l,n):vec4(0.);
  // Kopan iç kenarın ardında aynı film sürer.
  if(p>.11 && l>ic && l<ic+.096 && uc(q)<-.003 && kopuk>0.)alt=vec4(film(x),1.);
  if(l<ic-.1 || uc(q)>.095){renk=alt;return;}
  vec4 kag=vec4(kagit*duz,duz);
  if(sev<.001){renk=kag+alt*(1.-kag.a);return;}
  bak=ters*(vec2(.356,-.385)+egim+vec2(.036*sin(.7*t),.026*cos(t*.51)));
  vec3 isin=normalize(vec3(bak,-1.));
  vec3 v=vec3(q-bak*.145,.145);
  float en=1.;
  for(int i=0;i<16;i++){
    float d=kutle(v);
    en=min(en,d);
    if(d<.00042||v.z<-.135)break;
    v+=isin*d*.92;
  }
  float alfa=inis(.0002,aa*1.14+.00034,en);
  vec4 son=vec4(0.);
  if(alfa>.001){
    vec3 c=hacim(x,q,v,isin);
    c=mix(c,kar,4.*sev*(1.-sev)*.7);
    son=vec4(c*alfa,alfa);
  }
  son=mix(kag,son,sev)*(1.-smoothstep(.925,1.,p));
  renk=son+alt*(1.-son.a);
  if(isiPay>.04 && sev>.5 && p<.35){
    for(int i=0;i<2;i++){
      vec4 a=isi[isi[0].z>.0?0:1];
      float k=float(i),u=fract(t*.47+k*.41);
      vec2 fark=(x-a.xy)/r-vec2(.044*(k-.5)+.004*sin(5.*u),.18*u*u-.03*k);
      fark.x*=1.25-.28*u;
      fark.y*=.9-.29*u;
      vec2 b=fark/(.0175-k*.0045);
      float d=length(b);
      float etkin=a.z*inis(.71,1.,u)*smoothstep(0.,.22,u)*inis(.81,1.04,d)*son.a;
      vec3 damla=mix(renk.rgb,film(x-b*r*.064)*su,.55);
      damla*=1.-.71*smoothstep(.56,1.,d);
      damla+=kar*(inis(.085,.31,length(b+vec2(.27,.48)))+.85*smoothstep(.32,.82,b.y));
      renk.rgb=mix(renk.rgb,min(vec3(renk.a),damla),etkin);
    }
  }
}`;
// Kırılan yüzeyi ve kopan parçacıkların çıkışını aynı açılardan türet.
// Her parça bir sırt ve iki eğimli kesitle çizilir. Yörünge yalnız p'ye bağlı.
const pulTepe=ortak.replace('layout(location=0) out vec4 renk;','')+`
uniform vec2 merkez,ekran;
uniform float aci,r,p;
out vec2 uv;
flat out vec3 normal;
flat out float alfa,tohum;
vec2 koseler(int i,float s){
  float a=1.04719755*float(i%6);
  return vec2(cos(a),sin(a))*(.55+.45*rast(vec2(float(i%6),s)).x);
}
void main(){
  int id=gl_InstanceID;
  float i=float(id/4),j=float(id%4);
  vec3 h=rast(vec2(i+4.7,j+8.9));
  float a=(i+.5)*.55850536;
  float bas=.115+.46*rast(vec2(i,9.1)).y+h.y*.045;
  float u=doy((p-bas)/(.23+.16*h.x));
  float kay=pow(u,1.44);
  bool dis=mod(i,2.)<.5;
  float cap=(dis?.987:.754)+(dis?1.:-1.)*(kay*(.23+.27*h.y));
  float donus=a+aci+(h.z-.5)*(.023+.46*u);
  vec2 merkezP=merkez+r*cap*vec2(cos(donus),sin(donus));
  merkezP.y+=.12*r*kay;
  float buyukluk=(.012+.028*h.x)*r*(1.+1.17*kay)*(j==0.?1.:.49)*smoothstep(.0,.16,u);
  int no=gl_VertexID/3,k=gl_VertexID%3;
  vec2 b=koseler(no,h.x),c=koseler(no+1,h.x),d=vec2(.26,-.08);
  float ac=donus+h.y*5.+u*(h.z*7.-3.5);
  mat2 m=cevir(ac);
  vec3 N=normalize(cross(vec3(b-d,-.41),vec3(c-d,-.41)));
  normal=vec3(m*N.xy,N.z);
  uv=k==0?d:(k==1?b:c);
  vec2 yer=merkezP+m*(uv*vec2(.62+.27*cos(7.*u+h.z),1.35))*buyukluk;
  gl_Position=vec4((yer/ekran*2.-1.)*vec2(1,-1),0.,1.);
  alfa=smoothstep(.0,.15,u)*inis(.74,1.,u);
  tohum=h.y;
}`;
const pulRenk=ortak+`
in vec2 uv;
flat in vec3 normal;
flat in float alfa,tohum;
uniform sampler2D buz;
void main(){
  vec3 n=texture(buz,uv*.071+tohum).rgb;
  float isik=dot(normal,normalize(vec3(-.54,-.7,.48)));
  float c=doy(.32+.53*isik+.24*n.b+.33*(n.g-.5));
  vec3 a=mix(vec3(.09,.21,.25),vec3(.94,1.,1.),c);
  a+=vec3(.35)*smoothstep(.61,.82,n.g);
  float cizgi=inis(.008,.045,abs(n.b-.52));
  a+=vec3(.19,.24,.26)*cizgi;
  float pay=alfa*(.5+.41*c);
  renk=vec4(min(vec3(1),a)*pay,pay);
}`;
function kur(tuval,ayar={}){
  const g=tuval.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
  if(!g)return null;
  const dokular=[],programlar=[],kayitlar=new Map(),izler=[];
  let W=0,H=0,oran=1,enCok=1,son=0,yavas=0,hizli=0,buhar=0,temiz=true;
  const api={oldu:true,boy,ciz,isit,nefes,yok};
  let sonImlec=null;
  const zaman=g.getExtension('EXT_disjoint_timer_query_webgl2');
  let olcum=null,sayac=0,basladi=false;
  function uyarla(yavasMi,hizliMi){
    yavas=yavasMi?yavas+1:Math.max(0,yavas-.55);
    hizli=hizliMi?hizli+1:0;
    if(yavas>(zaman?3:14)&&oran>.8)ayarla(Math.max(.8,oran*.81));
    if(hizli>(zaman?27:160)&&oran<enCok)ayarla(Math.min(enCok,oran*1.1));
  }
  function izle(dt){
    if(!zaman){
      if(dt>0&&dt<.15)uyarla(dt>.022,dt<.018);
      return;
    }
    if(olcum && g.getQueryParameter(olcum,g.QUERY_RESULT_AVAILABLE)){
      if(!g.getParameter(zaman.GPU_DISJOINT_EXT)){
        const ms=g.getQueryParameter(olcum,g.QUERY_RESULT)*1e-6;
        uyarla(ms>13,ms<7.8);
      }
      g.deleteQuery(olcum);olcum=null;
    }
    basladi=false;
    if(!olcum && ++sayac%6===0 && !g.getQuery(zaman.TIME_ELAPSED_EXT,g.CURRENT_QUERY)){
      olcum=g.createQuery();g.beginQuery(zaman.TIME_ELAPSED_EXT,olcum);basladi=true;
    }
  }
  function kayip(){api.oldu=false;}
  tuval.addEventListener('webglcontextlost',kayip);
  function program(kod,bas=tepe){
    const pr=g.createProgram();programlar.push(pr);
    for(const [tur,k] of [[g.VERTEX_SHADER,bas],[g.FRAGMENT_SHADER,kod]]){
      let s=g.createShader(tur);g.shaderSource(s,k);g.compileShader(s);
      if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
      g.attachShader(pr,s);g.deleteShader(s);
    }
    g.linkProgram(pr);
    if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);return pr;
  }
  function doku(i,gen=1,mip=false){
    const d=g.createTexture();dokular.push(d);
    g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,d);
    const hedef=g.TEXTURE_2D;
    g.texParameteri(hedef,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);
    g.texParameteri(hedef,g.TEXTURE_MAG_FILTER,g.LINEAR);
    const kenar=i<2?g.REPEAT:g.CLAMP_TO_EDGE;
    g.texParameteri(hedef,g.TEXTURE_WRAP_S,kenar);g.texParameteri(hedef,g.TEXTURE_WRAP_T,kenar);
    g.texImage2D(hedef,0,g.RGBA,gen,gen,0,g.RGBA,g.UNSIGNED_BYTE,null);return d;
  }
  const u={};
  let cizim,parca;const par={};
  try{
    const pisir=program(hazirla);
    const fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,fb);
    const n=tuval.clientWidth<700?1024:1536;
    for(let i=0;i<2;i++)g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,doku(i,n,i===1),0);
    g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1]);
    g.uniform1f(g.getUniformLocation(pisir,'boy'),n);g.viewport(0,0,n,n);
    g.drawArrays(g.TRIANGLES,0,3);g.bindFramebuffer(g.FRAMEBUFFER,null);g.deleteFramebuffer(fb);
    g.generateMipmap(g.TEXTURE_2D);
    parca=program(pulRenk,pulTepe);
    for(const ad of ['merkez','ekran','p','r','aci'])par[ad]=g.getUniformLocation(parca,ad);
    cizim=program(goruntu);
    for(const ad of 'boy merkez egim t r olcek aci don erime p bugu adet bolge kes isi'.split(' '))u[ad]=g.getUniformLocation(cizim,ad);
    ['buz','damar','f0','f1','f2'].forEach((ad,i)=>{
      g.uniform1i(g.getUniformLocation(cizim,ad),i);
      if(i>1)doku(i);
    });
    g.clearColor(0,0,0,0);
  }catch(e){console.warn('BuzHalka',e);yok();return null}
  function ayarla(d){
    oran=d;tuval.width=Math.max(1,Math.round(W*d));tuval.height=Math.max(1,Math.round(H*d));
    g.viewport(0,0,tuval.width,tuval.height);yavas=hizli=0;
  }
  function boy(w,h){
    W=w;H=h;enCok=Math.min(window.devicePixelRatio||1,ayar.dprEnCok||1.6);
    ayarla(enCok);
  }
  const bolge=new Float32Array(12),kes=new Float32Array(12),isi=new Float32Array(24);
  function yukle(k,i){
    const {el,x,y,w,h}=k;
    const film=typeof el.videoWidth==='number',imge=typeof el.naturalWidth==='number';
    const a=film?el.videoWidth:imge?el.naturalWidth:el.width,b=film?el.videoHeight:imge?el.naturalHeight:el.height;
    if(!a||!b||film&&el.readyState<2)return false;
    let kayit=kayitlar.get(el);
    if(!kayit){
      kayit={d:doku(i+2),yeni:true,s:-1};kayitlar.set(el,kayit);
      if(film&&el.requestVideoFrameCallback){
        function gel(){kayit.yeni=true;if(api.oldu)kayit.id=el.requestVideoFrameCallback(gel)}
        kayit.id=el.requestVideoFrameCallback(gel);
      }
    }
    g.activeTexture(g.TEXTURE0+i+2);g.bindTexture(g.TEXTURE_2D,kayit.d);
    const s=film?(kayit.id==null?(el.getVideoPlaybackQuality?.().totalVideoFrames??el.currentTime):0):el.currentSrc;
    if(kayit.yeni||film&&kayit.id==null&&s!==kayit.s||!film&&(!imge||s!==kayit.s)||film&&el.paused&&kayit.an!==el.currentTime){
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,el);
      kayit.yeni=false;kayit.s=s;kayit.an=el.currentTime;
    }
    const z=Math.max(w/a,h/b),sx=w/(a*z),sy=h/(b*z);
    bolge.set([x,y,w,h],4*i);kes.set([sx,sy,(1-sx)*.5,(1-sy)*.5],4*i);return true;
  }
  function isit(x,y,guc=1){izler.unshift({x,y,g:guc});izler.length=Math.min(5,izler.length)}
  function nefes(guc){buhar=Math.min(1,Math.max(0,guc))}
  function ciz({t,cx,cy,r,donus,don,erime,p,imlec,kaynaklar=[]}){
    if(!api.oldu||!W)return;
    const dt=t-son;son=t;
    if(p>=1||r<=0){
      if(!temiz){g.disable(g.SCISSOR_TEST);g.clear(g.COLOR_BUFFER_BIT);temiz=true}
      return;
    }
    izle(dt);
    temiz=false;
    const R=r/(.62+.121*don*don*(3-2*don)),d=tuval.width/W;
    g.disable(g.SCISSOR_TEST);g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.SCISSOR_TEST);
    const kutu=R*1.13;
    g.scissor(Math.floor((cx-kutu)*d),Math.floor((H-cy-kutu)*d),Math.ceil(kutu*2*d)+2,Math.ceil(kutu*2*d)+2);
    let adet=0;
    if(don>0)for(const k of kaynaklar)if(adet<3&&yukle(k,adet))adet++;
    g.uniform4fv(u.bolge,bolge);g.uniform4fv(u.kes,kes);g.uniform1i(u.adet,adet);
    isi.fill(0);let ex=0,ey=0;
    if(imlec?.etkin){
      if(sonImlec&&Math.hypot(imlec.x-sonImlec.x,imlec.y-sonImlec.y)>R*.085)isit(sonImlec.x,sonImlec.y,.37);
      sonImlec={x:imlec.x,y:imlec.y};
      ex=Math.tanh((imlec.x-cx)/R)*.128;ey=Math.tanh((imlec.y-cy)/R)*.117;
      isi.set([imlec.x,imlec.y,1,R*.39]);
    }
    else if(sonImlec){isit(sonImlec.x,sonImlec.y,.84);sonImlec=null}
    izler.forEach(({x,y,g},i)=>isi.set([x,y,g,R*.42],4*i+4));
    g.uniform4fv(u.isi,isi);g.uniform2f(u.egim,ex,ey);
    g.uniform2f(u.boy,tuval.width,tuval.height);g.uniform2f(u.merkez,cx,cy);
    g.uniform1f(u.olcek,1/d);g.uniform1f(u.r,R);g.uniform1f(u.t,t);g.uniform1f(u.aci,donus*Math.PI/180);
    g.uniform1f(u.don,don);g.uniform1f(u.erime,erime);g.uniform1f(u.p,p);g.uniform1f(u.bugu,buhar);
    g.drawArrays(g.TRIANGLES,0,3);
    if(p>.11&&p<.995){
      // Parçaların yörüngesi ana halkanın dışına çıkar.
      const sinir=R*2.04;
      g.scissor(Math.floor((cx-sinir)*d),Math.floor((H-cy-sinir)*d),Math.ceil(sinir*2*d)+2,Math.ceil(sinir*2*d)+2);
      g.useProgram(parca);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
      g.uniform2f(par.ekran,W,H);g.uniform2f(par.merkez,cx,cy);
      g.uniform1f(par.p,p);g.uniform1f(par.r,R);g.uniform1f(par.aci,donus*Math.PI/180);
      g.drawArraysInstanced(g.TRIANGLES,0,18,40);
      g.disable(g.BLEND);g.useProgram(cizim);
    }
    if(basladi)g.endQuery(zaman.TIME_ELAPSED_EXT);
    const gecen=Math.min(.16,Math.max(0,dt));
    for(const iz of izler)iz.g=Math.max(0,iz.g-gecen*.49);
    buhar=Math.max(0,buhar-gecen*.43);
  }
  function yok(){
    api.oldu=false;tuval.removeEventListener('webglcontextlost',kayip);
    for(const [el,a] of kayitlar)if(a.id!=null)el.cancelVideoFrameCallback(a.id);
    if(olcum)g.deleteQuery(olcum);
    kayitlar.clear();dokular.forEach(d=>g.deleteTexture(d));programlar.forEach(pr=>g.deleteProgram(pr));
    g.disable(g.SCISSOR_TEST);g.clear(g.COLOR_BUFFER_BIT);
  }
  return api;
}
window.BuzHalka={kur};
})();
