import * as T from './vendor/three.module.min.js';
const pi=Math.PI, nokta=(x,y,z)=>new T.Vector3(x,y,z);
function doku(w,h,ciz){
 const tuval=document.createElement('canvas');tuval.width=w;tuval.height=h;
 ciz(tuval.getContext('2d'),w,h);
 const yuzey=new T.CanvasTexture(tuval);yuzey.colorSpace=T.SRGBColorSpace;return yuzey;
}
// Koyu bayraklar ve geniş ışık kutularından bir stüdyo yansıması.
function atolye(cizici){
 const oda=new T.Scene();oda.background=new T.Color(0x404858);
 const kutu=new T.PlaneGeometry(1,1);
 for(const [x,y,z,w,h,guc] of [[0,6,0,12,5,4],[-6,2,1,4,11,2.8],[1,2,-6,16,3,5],[5,3,2,1.5,12,5],[1,-4,2,14,6,.85],[-2,1,6,3,8,1.4],[0,-1,-5,12,1.7,.03],[-6,-2,0,2,9,.035],[4,-1,4,2,10,.05]]){
  const a=new T.Mesh(kutu,new T.MeshBasicMaterial({color:new T.Color(guc*.99,guc,guc*1.03),side:T.DoubleSide}));
  a.position.set(x,y,z);a.scale.set(w,h,1);a.lookAt(0,0,0);oda.add(a);
 }
 const pm=new T.PMREMGenerator(cizici),harita=pm.fromScene(oda,.02,.1,40);pm.dispose();
 kutu.dispose();oda.children.forEach(k=>k.material.dispose());return harita.texture;
}
export function kur(tuval){
 const cizici=new T.WebGLRenderer({canvas:tuval,antialias:true,alpha:true,powerPreference:'high-performance'});
 cizici.localClippingEnabled=true;cizici.toneMapping=T.ACESFilmicToneMapping;cizici.toneMappingExposure=1;
 const dunya=new T.Scene(),bakis=new T.OrthographicCamera(-5,5,5,-5,.1,80);
 dunya.environment=atolye(cizici);dunya.environmentIntensity=.76;
 const ana=new T.DirectionalLight(0xfffcf9,2.05);ana.position.set(-4,8,5);dunya.add(ana);
 const kenar=new T.DirectionalLight(0xe2eeff,2.4);kenar.position.set(3,3,-4);dunya.add(kenar);
 let tohum=115;
 function rast(){tohum=(tohum*16807)%2147483647;return tohum/2147483647}
 const tane=doku(512,512,(k,w,h)=>{
  let a=k.createImageData(w,h);
  for(let i=0;i<a.data.length;i+=4){let n=162+90*rast();a.data.set([n,n,n,255],i)}
  k.putImageData(a,0,0)
 });
 tane.wrapS=tane.wrapT=T.RepeatWrapping;tane.repeat.set(3,1.3);
 const kes=new T.Plane(nokta(0,0,-1),10);
 const mal=(renk,metal,mat,ek={})=>new T.MeshStandardMaterial({color:renk,metalness:metal,roughness:mat,clippingPlanes:[kes],side:T.DoubleSide,...ek});
 const celik=mal(0xc2c9cf,.92,.255),parlak=mal(0xd8dde2,.97,.16),dovme=mal(0x7c8993,.83,.37,{bumpMap:tane,bumpScale:.007,map:tane}),koyu=mal(0x30373c,.75,.32),lastik=mal(0x191e22,.12,.61),ic=mal(0x58616a,.76,.49);
 const boya=mal(0xde3407,.08,.58,{clippingPlanes:[],emissive:0x640900,emissiveIntensity:.31}),sap=mal(0xb5bec6,.9,.24,{clippingPlanes:[]});
 const isleme=doku(1024,1024,(k,w,h)=>{
  const alan=k.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w-.5,y=j/h-.5,t=Math.atan2(y,x),r=Math.hypot(y,x);
    const deger=145+46*Math.sin(t*2+.55)+24*Math.cos(4*t-.6)+17*Math.cos(t*6+2)+12*rast()+12*Math.sin(r*1660);
    alan.data.set([deger,deger+4,deger+8,255],(i+j*w)*4)
  }k.putImageData(alan,0,0)
 });
 isleme.repeat.set(1/2.92,1/2.92);isleme.offset.set(.5,.5);
 const onYuz=mal(0xffffff,.58,.37,{map:isleme});
 const kesit=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float s=(p.x+p.y)*16.;float a=smoothstep(0.,fwidth(s),abs(fract(s)-.5));gl_FragColor=vec4(mix(vec3(.38,.42,.44),vec3(.78,.81,.83),a),1.);}'});
 const kureKes=kesit.clone();kureKes.uniforms={don:{value:1}};
 kureKes.fragmentShader=kesit.fragmentShader.replace('varying','uniform float don;varying').replace('float s=', 'if(dot(p,p)>.8464 || length(vec2(p.x*don,p.y))<.54)discard;float s=');
 const grup=(ust=dunya)=>{const a=new T.Group();ust.add(a);return a};
 const kok=grup(),sol=grup(kok),sag=grup(kok),yataklar=[grup(kok),grup(kok)],top=grup(kok),mil=grup(kok),kol=grup(kok);
 const flanslar=[],disliler=[],kapaklar=[],civatalar=[],cizgiler=[],gorunenler=[];
 const cizgiMal=new T.LineBasicMaterial({color:0x252f36,toneMapped:false});
 const kagit=new T.MeshBasicMaterial({toneMapped:false,color:0xf5f7f8,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
 function ekle(ana,g,m,x=0,y=0,z=0){
  const a=new T.Mesh(g,m);a.position.set(x,y,z);ana.add(a);
  if(m===kesit||m===kureKes||m===kesitSiyah)kapaklar.push(a);
  else gorunenler.push(a);
  return a
 }
 function yuz(ana,liste,m,derinlik=0){
  const bicim=new T.Shape(liste.map(([x,y])=>new T.Vector2(x,y)));
  return ekle(ana,new T.ShapeGeometry(bicim),m,0,0,derinlik)
 }
 function torna(ana,p,m,dikey=false,kapa=true,n=88){
  let v=p.map(([u,r])=>new T.Vector2(r,u));v.push(v[0].clone());
  let a=ekle(ana,new T.LatheGeometry(v,n),m);
  if(!dikey)a.rotation.z=-pi/2;
  if(kapa)for(const s of [-1,1])yuz(ana,p.map(([u,r])=>dikey?[s*r,u]:[u,s*r]),m===lastik?kesitSiyah:kesit,.002);
  return a
 }
 const kesitSiyah=kesit.clone();kesitSiyah.fragmentShader=kesit.fragmentShader.replace('vec3(.78,.81,.83)','vec3(.21,.24,.27)');
 function halka(ana,u,v,r,R,m,dikey=false,pah=.018,kapa=true,n=88){
  let b=Math.sign(v-u)*pah;
  return torna(ana,[[u,r+pah],[u,R-pah],[u+b,R],[v-b,R],[v,R-pah],[v,r+pah],[v-b,r],[u+b,r]],m,dikey,kapa,n)
 }
 // Gerçek delikli iki flanş ve ön yüzün eş merkezli torna izleri.
 for(const s of [-1,1]){
  const parca=s<0?sol:sag,fl=grup(parca),dis=grup(parca);
  flanslar.push(fl);disliler.push(dis);
  const bicim=new T.Shape();bicim.absarc(0,0,1.46,0,pi*2,false);
  function delik(y,z,r){const h=new T.Path();h.absarc(y,z,r,0,2*pi,true);bicim.holes.push(h)}
  delik(0,0,.56);
  for(let j=0;j<8;j++){let t=pi*(j+.5)/4;delik(1.155*Math.cos(t),1.155*Math.sin(t),.135)}
  const g=new T.ExtrudeGeometry(bicim,{depth:.245,bevelSegments:3,bevelSize:.019,bevelThickness:.019,curveSegments:48});
  const ken=ekle(fl,g,[onYuz,celik],2.4*s);ken.rotation.y=s*pi/2;
  for(const k of [-1,1])yuz(fl,[[s*2.38,k*.54],[s*2.665,k*.54],[s*2.665,k*1.46],[s*2.38,k*1.46]],kesit);
  halka(fl,s*2.65,s*2.74,.54,.90,celik);
  for(let j=0;j<6;j++)halka(fl,s*2.738,s*2.742,.595+j*.048,.603+j*.048,ic,false,.001,false);
  halka(fl,s*2.61,s*2.726,.538,.55,ic,false,.002,false);
  torna(fl,[[2.04,.54],[2.04,.79],[2.19,.82],[2.32,.91],[2.38,1.01],[2.41,1.01],[2.41,.54]].map(([x,r])=>[x*s,r]),dovme);
  halka(dis,s*1.87,s*2.45,.54,.91,celik,false,.035,true,8);
  halka(dis,s*2.44,s*2.52,.54,.83,celik);
  for(let j=0;j<8;j++)halka(dis,s*(2+j*.059),s*(2.029+j*.059),.506,.548,koyu,false,.008,false,48);
  const otur=yataklar[s<0?0:1];
  torna(otur,[[.755,.54],[.83,.54],[.85,.58],[.86,.79],[.83,.83],[.68,.83],[.64,.785],[.652,.735],[.685,.683],[.72,.608]].map(([x,r])=>[x*s,r]),lastik);
  halka(otur,s*.80,s*.846,.55,.82,koyu,false,.01);
  torna(parca,[[.83,.54],[.83,.815],[.64,.83],[.60,.94],[.46,1.01],[.44,1.15],[.63,1.13],[.78,1.07],[.92,.941],[1.08,.837],[1.24,.79],[2.12,.79],[2.12,.54]].map(([x,r])=>[x*s,r]),dovme);
  halka(parca,s*.85,s*2.385,.538,.555,ic,false,.004,false);
  halka(parca,s*1.88,s*1.94,.77,.81,celik,false,.012);
 }
 torna(sag,[[-.32,1.005],[-.32,1.18],[.16,1.18],[.38,1.165],[.57,1.12],[.57,.977],[.37,1.005]],dovme);
 halka(sol,-.60,-.325,1.0,1.335,celik,false,.036);
 halka(sag,-.29,-.035,1.0,1.335,dovme,false,.036);
 halka(sol,-.33,-.29,1.005,1.30,lastik,false,.008);
 for(let j=0;j<8;j++){
  const t=(j+.5)*pi/4,y=1.16*Math.cos(t),z=1.16*Math.sin(t);
  const b=grup(sol);civatalar.push(b);b.position.set(0,y,z);
  halka(b,-.92,.184,.001,.085,koyu,false,.01,false,20);
  for(const [u,v] of [[-.61,-.663],[-.046,.01]])halka(b,u,v,.075,.173,parlak,false,.009,false,32);
  for(const [u,v] of [[-.665,-.828],[.014,.172]])halka(b,u,v,.08,.156,celik,false,.014,false,6);
  for(let q=0;q<4;q++)halka(b,-.837-q*.019,-.851-q*.019,.08,.094,celik,false,.004,false,20);
 }
 // Küre, boruyla aynı yarıçapa sahip delik etrafında tornalanır.
 const yay=[],sinir=Math.acos(.54/.92);
 for(let i=0;i<=48;i++){let t=sinir*(2*i/48-1);yay.push([.92*Math.sin(t),.92*Math.cos(t)])}
 torna(top,yay,parlak,false,false,96);
 halka(top,-.742,.742,.539,.549,ic,false,.002,false);
 ekle(kok,new T.PlaneGeometry(1.85,1.85),kureKes,0,0,.004);
 torna(sag,[[1,.205],[1,.547],[1.11,.561],[1.26,.459],[1.51,.43],[1.56,.4],[1.56,.205]],dovme,true);
 halka(sag,1.4,1.54,.24,.498,celik,true);
 halka(mil,.825,2.05,.001,.186,celik,true);
 const pullar=[];
 for(const y of [1.23,1.36,1.51]){const p=grup(mil);pullar.push(p);halka(p,y,y+.088,.184,.329,lastik,true,.015)}
 halka(mil,1.569,1.75,.19,.364,celik,true,.021,true,6);
 halka(mil,1.744,1.804,.185,.319,koyu,true);
 // Bükülmüş çelik kol ve geometrik askı deliği olan renkli kılıf.
 const sapY=1.90;
 function pres(liste,kalin,m,del=false){
  const bicim=new T.Shape(liste.map(([x,y])=>new T.Vector2(x,y)));
  if(del){const h=new T.Path();h.absarc(3.58,2.25,.091,0,2*pi,true);bicim.holes.push(h)}
  const a=ekle(kol,new T.ExtrudeGeometry(bicim,{depth:kalin,bevelSize:.028,bevelThickness:.028,bevelSegments:4,curveSegments:18}),m,0,0,-kalin/2);return a;
 }
 pres([[-.34,1.835],[.51,1.835],[.92,2.181],[1.42,2.181],[1.42,2.31],[.87,2.31],[.46,1.965],[-.34,1.965]],.375,sap);
 pres([[1.05,2.11],[3.68,2.075],[3.79,2.1],[3.85,2.18],[3.85,2.33],[3.77,2.41],[3.67,2.426],[1.05,2.388]],.46,boya,true);
 halka(kol,1.985,2.043,0,.31,sap,true,.012,false);
 halka(kol,2.04,2.228,0,.248,sap,true,.018,false,6);
 halka(kol,2.22,2.268,0,.154,sap,true,.012,false);
 const etiket=doku(1024,128,(k,w,h)=>{k.fillStyle='white';k.font='bold 105px Archivo, sans-serif';k.textAlign='center';k.fillText('Mesnet',w/2,100)});
 const imza=new T.MeshBasicMaterial({map:etiket,transparent:true,depthWrite:false});
 const baski=ekle(kol,new T.PlaneGeometry(1.82,.225),imza,2.14,2.25,.260);
 const arkaBaski=ekle(kol,new T.PlaneGeometry(2.20,.26),imza,2.14,2.25,-.26);arkaBaski.rotation.y=pi;
 const ustBaski=ekle(kol,new T.PlaneGeometry(2.55,.31),imza,2.27,2.418,0);ustBaski.rotation.x=-pi/2;ustBaski.rotation.z=pi;ustBaski.rotation.y=.014;
 // İzdüşüm gölgeleri ve halka temasları.
 const golgeDoku=doku(256,256,(k,w,h)=>{let a=k.createRadialGradient(128,128,0,128,128,128);a.addColorStop(0,'#18212bda');a.addColorStop(.44,'#18212b81');a.addColorStop(1,'#18212b00');k.fillStyle=a;k.fillRect(0,0,w,h)});
 const golgeler=grup();
 for(const [x,z,w,h,o] of [[.12,0,8.3,4.9,.32],[-2.51,0,1.05,2.55,.7],[2.51,0,1.05,2.55,.68],[0,0,4.8,2.4,.45],[-.3,0,1.28,2.08,.38]]){
  const a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({transparent:true,opacity:o,map:golgeDoku,depthWrite:false}));a.rotation.x=-pi/2;a.position.set(x,-1.46,z);golgeler.add(a)
 }
 let eskiCizim=false;
 function cizimeGec(ac){
  if(eskiCizim===ac)return;eskiCizim=ac;
  for(const a of gorunenler){
   if(!a.userData.asil)a.userData.asil=a.material;

   if(ac&&!a.userData.hat){
    let hat=new T.LineSegments(new T.EdgesGeometry(a.geometry,a.parent===kol?12:26),cizgiMal);a.add(hat);a.userData.hat=hat;
   }
   a.userData.hat.visible=ac;
   a.material=ac?(Array.isArray(a.userData.asil)?[kagit,kagit]:kagit):a.userData.asil;
  }
 }
 let W,H;
 function boyut(w,h){
  W=w;H=h;cizici.setPixelRatio(Math.min(devicePixelRatio,w<760?2:1.5));cizici.setSize(w,h,false)
 }
 function izd(x,y,z){let p=nokta(x,y,z).project(bakis);return [(p.x+1)*W/2,(1-p.y)*H/2]}
 function goster({aci,ayri,cephe,kirpik,olcek,merkez,cizim,dis,basinc,cap,secim,etkinParca}){
  const don=(1-aci)*pi/2;
  kol.rotation.y=top.rotation.y=don;mil.rotation.y=don;
  const yan=-.58*(1-cephe),yuk=cizim?0:.338*(1-cephe)+.052*cephe;
  bakis.position.set(yan,yuk,Math.sqrt(1-yan*yan-yuk*yuk)).multiplyScalar(20);bakis.lookAt(0,0,0);
  const [x,y]=merkez;
  bakis.left=-x/olcek;bakis.right=(W-x)/olcek;bakis.top=y/olcek;bakis.bottom=(y-H)/olcek;
  bakis.updateProjectionMatrix();bakis.updateMatrixWorld();
  const secili=secim>.5;
  for(let j=0;j<2;j++){
   const s=j?1:-1;
   flanslar[j].visible=!secili||!dis;disliler[j].visible=secili&&dis;
   flanslar[j].scale.x=1+(basinc?.07:0)*secim;
   flanslar[j].position.x=-s*(basinc?.15:0)*secim;
   yataklar[j].position.x=s*.73*ayri
  }
  sol.position.x=-2.18*ayri;sag.position.x=2.18*ayri;
  mil.position.y=.83*ayri;kol.position.y=1.84*ayri;
  pullar.forEach((p,j)=>p.position.y=(j*.31-.34)*ayri);
  civatalar.forEach(c=>c.position.x=-.64*ayri);
  kes.constant=kirpik?0:10;
  kapaklar.forEach(k=>k.visible=kirpik);

  kureKes.uniforms.don.value=Math.sin(don);
  baski.visible=arkaBaski.visible=!cizim;ustBaski.visible=false;
  golgeler.visible=!cizim&&!kirpik&&ayri<.03&&(!secili||!dis);
  cizimeGec(cizim);cizici.render(dunya,bakis);
  const hedefler=[[-4.65,.92,.85],[-1.52,.42,.61],[0,.52,.7],[0,2.25,.21],[2.5*Math.cos(don),4.08,-2.5*Math.sin(don)]];
  return {izd,bas:izd(0,sapY+kol.position.y,0),uc:izd(3.71*Math.cos(don),2.25+kol.position.y,-3.71*Math.sin(don)),hedef:izd(...hedefler[etkinParca])}
 }
 return {boyut,goster};
}
