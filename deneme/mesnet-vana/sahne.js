import {kur} from './mekanizma.js';
const bul=s=>document.querySelector(s),hepsi=s=>[...document.querySelectorAll(s)],ana=document.documentElement;
const sinir=x=>Math.max(0,Math.min(1,x)),yumusat=x=>{x=sinir(x);return x*x*(3-2*x)},karistir=(a,b,t)=>a+(b-a)*t;
const az=matchMedia('(prefers-reduced-motion: reduce)'),dar=matchMedia('(max-width:740px),(max-aspect-ratio:4/5)');
const form=bul('form'),ozet=bul('#ozet'),metin=bul('textarea'),pencere=bul('dialog'),menu=bul('#menu');
let secenek,degisti=()=>{};
function sec(){
 const {cap,basinc,tip,sivi}=Object.fromEntries(new FormData(form));
 secenek={cap:+cap.slice(3),basinc:basinc==='PN 40',dis:tip==='Dişli',sivi};
 bul('#olcu').textContent=[cap,basinc,tip].join(' · ');ozet.value=bul('#olcu').textContent+' · '+sivi;
 metin.value='Tam geçişli küresel vana için teklif rica ediyorum.\nAnma çapı: '+cap+'\nBasınç sınıfı: '+basinc+'\nBağlantı: '+tip+'\nAkışkan: '+sivi;
 degisti()
}
form.onchange=sec;sec();
bul('#iste').onclick=()=>{bul('dialog [role=status]').textContent='';pencere.showModal()};
bul('#kapat').onclick=()=>pencere.close();
bul('#kopyala').onclick=async()=>{
 let oldu=false;
 try{await navigator.clipboard.writeText(metin.value);oldu=true}catch{metin.focus();metin.select();oldu=document.execCommand('copy')}
 bul('dialog [role=status]').textContent=oldu?'Metin kopyalandı.':'Seçili metni kopyalayabilirsin.'
};
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
function kapat(){menu.setAttribute('aria-expanded','false')}
document.addEventListener('click',e=>{if(!menu.contains(e.target))kapat()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){kapat();menu.focus()}});
ana.classList.add('hazir');
await document.fonts.ready;
const model=bul('#model'),kol=bul('#kol'),cetvel=bul('#cetvel'),adim=bul('#adim'),parcalar=hepsi('article'),bolumler=hepsi('main>section,main>#parcalar');
let sahne;
try{if(model.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'}))sahne=kur(model)}catch(hata){console.warn('Üç boyutlu görünüm kullanılamadı.',hata)}
if(sahne)calistir();
function calistir(){
 let W,H,cep,yol,merkezler,konum,etkinParca=0,aci=0,hedef=0,hiz=0,tut=null,kare=0,zaman=0,onceki=-1,sonKesit;
 const bilgi=hepsi('.aci'),durum=hepsi('.durum'),dugmeler=hepsi('.ac'),nav=hepsi('nav a'),anlat=bul('#anlat');
 const iz=s=>'<path d="'+s+'" fill="none" stroke="currentColor" stroke-width="1.2"/>',kirmizi='#ed3b10',murekkep='#303b42';
 const nokta=(p,r=3,renk=kirmizi)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+renk+'"/>';
 function boyut(){
  W=innerWidth;H=bul('#bas').getBoundingClientRect().height;cep=dar.matches;
  sahne.boyut(W,H);yol=bolumler.map(b=>b.offsetTop);merkezler=parcalar.map(p=>p.getBoundingClientRect().top+scrollY+p.offsetHeight/2);
  cagir()
 }
 function cagir(){if(!kare)kare=requestAnimationFrame(ciz)}
 function git(i){window.scrollTo({top:merkezler[i]-H/2,behavior:az.matches?'instant':'smooth'})}
 parcalar.forEach((p,i)=>{
  const a=document.createElement('button');a.ariaLabel=p.querySelector('h2').textContent;a.onclick=()=>git(i);adim.children[1].append(a)
 });
 adim.firstElementChild.onclick=()=>etkinParca?git(etkinParca-1):bul('#bas').scrollIntoView();
 adim.lastElementChild.onclick=()=>etkinParca<4?git(etkinParca+1):bul('#kesit').scrollIntoView();
 function ayarla(t){
  hedef=sinir(t);if(az.matches){aci=hedef;hiz=0}cagir()
 }
 dugmeler.forEach(d=>d.onclick=()=>ayarla(hedef>=.5?0:1));
 kol.onkeydown=e=>{
  const tus={ArrowRight:1,ArrowUp:1,ArrowDown:-1,ArrowLeft:-1,Home:-10,End:10}[e.key];
  if(tus){e.preventDefault();ayarla(hedef+tus/10)}
 };
 kol.onpointerdown=e=>{
  if(tut||!e.isPrimary||e.button!==0)return;
  kol.setPointerCapture(e.pointerId);tut={x:e.clientX,y:e.clientY,t:aci,id:e.pointerId,oynadi:false};
  hiz=0;hedef=aci;
 };
 kol.onpointermove=e=>{
  if(!tut||e.pointerId!==tut.id)return;
  let fark=e.clientX-tut.x;
  if(Math.abs(fark)>3)tut.oynadi=true;
  if(tut.oynadi){hedef=aci=sinir(tut.t+fark/Math.min(W*(cep?.48:.31),H*.54));cagir()}
 };
 function birak(e){
  if(!tut||e.pointerId!==tut.id)return;
  const tik=!tut.oynadi&&e.type==='pointerup';tut=null;
  ayarla(tik?(aci>.5?0:1):aci<.12?0:aci>.88?1:aci)
 }
 kol.onpointerup=kol.onpointercancel=kol.onlostpointercapture=birak;
 function yaz(t){
  let derece=Math.round(t*90);
  if(onceki===derece)return;onceki=derece;
  let ad=derece===0?'Kapalı':derece===90?'Açık':'Kısmen açık';
  ana.style.setProperty('--donus',t);ana.style.setProperty('--ilerleme',t*100+'%');
  bilgi.forEach(b=>b.textContent=derece+'°');durum.forEach(d=>d.textContent=ad);
  dugmeler.forEach(d=>d.lastElementChild.textContent=t>=.5?'Kapat':'Aç');
  kol.setAttribute('aria-valuenow',derece);kol.setAttribute('aria-valuetext',derece+' derece, '+ad);
  anlat.textContent=derece===0?'Kürenin dolu yüzü akışı keser. Kolu çevirerek deliği boruyla hizala.':derece===90?'Kürenin deliği boruyla aynı eksende. Akış tam kesitten geçer.':'Küre döndükçe boru ile deliğin örtüştüğü alan büyür.'
 }
 function tutamac(bas,uc,gor){
  kol.style.display=gor?'block':'none';if(!gor)return;
  const [x,y]=bas,dx=uc[0]-x,dy=uc[1]-y,d=Math.hypot(dx,dy),h=Math.max(52,Math.min(W*.062,82));
  Object.assign(kol.style,{left:x+'px',top:(y-h/2)+'px',width:(d+18)+'px',height:h+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
 }
 function ipucu(uc,bas){
  const x=cep?bas[0]+6:uc[0]+Math.max(65,W*.067),y=cep?uc[1]+26:uc[1]+18,gen=cep?W*.35:Math.min(bas[0]-x+W*.10,W*.21);
  const b=x+gen,k=y+(cep?7:15),orta=x+gen*.5;
  return '<g style="color:'+murekkep+'"><path d="M'+x+' '+y+'Q'+orta+' '+(y-20)+' '+b+' '+k+'" fill="none" stroke="currentColor" stroke-dasharray="4 5" stroke-width="1.25"/>'+iz('M'+(b-10)+' '+(k+1)+'l10 -1 -4 -9')+'<text x="'+orta+'" y="'+(y-17)+'" text-anchor="middle">Kolu sürükle</text></g>'
 }
 function akis(izd,t,olcek,secim=false){
  let a='',oran=sinir((t-.205)/.795),uzun=secim?3.22:cep?3.30:3.54;
  if(oran<=0)return '';
  const n=secim?({Su:5,Hava:3,Yağ:4}[secenek.sivi]):7;
  for(let i=0;i<n;i++){
   let y=(i-(n-1)/2)*.118, daralma=y*oran,p=izd(-uzun,y,0),q=izd(uzun,y,0),s=izd(-.95,y,0),u=izd(.95,y,0),v=izd(0,daralma,0);
   let d='M'+p+' L'+s+' Q'+izd(-.5,daralma,0)+' '+v+' Q'+izd(.5,daralma,0)+' '+u+' L'+q;
   const kalin=Math.max(1.3,olcek*.025)*(secenek.sivi==='Yağ'&&secim?1.6:1),kesik=secim&&secenek.sivi==='Hava'?'2 8':(cep?'10 9':'22 16');
   a+='<path d="'+d+'" opacity=".27" stroke-width="'+kalin+'"/><path d="'+d+'" class="akan" style="animation-duration:'+(.37/(oran+.12))+'s;animation-delay:-'+(i*.067)+'s" stroke-dasharray="'+kesik+'" stroke-width="'+kalin+'"/>'
  }
  const [x,y]=izd(uzun,0,0),boy=cep?6:10;
  return '<g stroke="'+kirmizi+'" opacity="'+Math.min(1,oran*4)+'" fill="none" stroke-linecap="round">'+a+(secim?'':'<path d="M'+(x+4)+' '+(y-boy)+'l'+boy+' '+boy+' -'+boy+' '+boy+'" stroke-width="2.5"/>')+'</g>'
 }
 function bagla(p){
  const r=parcalar[etkinParca].querySelector('h2').getBoundingClientRect();
  const x=cep?r.left+9:r.right+16,y=cep?r.top-69:r.top+r.height*.5;
  if(y<0||y>H)return '';
  const d=cep?'M'+x+' '+y+' V'+(p[1]+68)+' H'+(p[0]-12)+' L'+p:'M'+x+' '+y+' H'+(p[0]-32)+' L'+p;
  return '<path d="'+d+'" stroke="'+murekkep+'" stroke-width="1.1" fill="none"/>'+nokta(p,6,'white')+nokta(p,3.7)+nokta([x,y],2,murekkep)
 }
 function olculendir(izd){
  const sol=secenek.dis?-2.51:-2.745;
  let [x,y]=izd(sol,.54,0),b=izd(sol,-.54,0)[1],h=x-(cep?25:60),a=(y+b)/2;
  const sag=izd(-sol,0,0)[0]+17;
  return '<g style="color:'+murekkep+'">'+iz('M'+x+' '+y+'H'+(h-7)+' M'+x+' '+b+' H'+(h-7)+' M'+h+' '+y+'V'+b+' M'+(h-4)+' '+(y+8)+'l4 -8 4 8 M'+(h-4)+' '+(b-8)+'l4 8 4 -8')+'<text transform="translate('+(h-8)+' '+a+') rotate(-90)" text-anchor="middle">DN</text><path d="M'+(h-6)+' '+a+'H'+sag+'" stroke="currentColor" stroke-dasharray="18 4 3 4"/></g>'
 }
 function ciz(simdi){
  kare=0;
  let dt=Math.min(.038,(simdi-zaman)/1000);zaman=simdi;
  if(!tut&&(aci!==hedef||hiz!==0)){
   if(az.matches){aci=hedef;hiz=0}
   else{
    for(let i=0;i<5;i++){hiz+=((hedef-aci)*95-hiz*15)*dt/5;aci+=hiz*dt/5}
    if(Math.abs(aci-hedef)<.0007&&Math.abs(hiz)<.01){aci=hedef;hiz=0}else cagir()
   }
  }
  const y=scrollY,t=sinir(aci);yaz(t);
  const gec=(yer)=>az.matches?+(y>yer-H*.5):yumusat((y-yer+H)/H);
  const gir=gec(yol[1]),kes=gec(yol[2]),secim=gec(yol[3]),son=gec(yol[4]),ayri=gir-kes;
  const bolum=[gir,kes,secim,son].filter(x=>x>.5).length;
  etkinParca=merkezler.reduce((iyi,p,j)=>Math.abs(y+H/2-p)<Math.abs(y+H/2-merkezler[iyi])?j:iyi,0);
  if(konum!==bolum){
   konum=bolum;nav.forEach((a,i)=>a.toggleAttribute('aria-current',i===bolum-1));
   adim.style.display=bolum===1?'flex':'none'
  }
  ;[...adim.children[1].children].forEach((b,i)=>b.toggleAttribute('aria-current',i===etkinParca));
  const acilma=az.matches?+(t>.17):yumusat((t-.045)/.79);
  let cephe=.83*acilma*(1-gir)+.43*ayri+.94*(kes-secim)+.33*(secim-son)+.998*son;
  const kirpik=(bolum===0&&t>.17)||(bolum===2&&ayri<.26);
  const temel=Math.min(.093*W,.133*H),on=cep?Math.min(.153*W,.068*H):temel;
  let olcek=(on+(Math.min(on,(cep?.129:.081)*W)-on)*acilma)*(1-gir)+ayri*(cep?Math.min(.091*W,.057*H):Math.min(W*.058,H*.117))+(kes-secim)*(cep?Math.min(.121*W,.065*H):Math.min(W*.076,H*.15));
  const buyukluk=1+Math.log2(secenek.cap/50)*.064;
  olcek+=(secim-son)*Math.min(on*.88*buyukluk,W*(cep?.125:.08))+son*(cep?.123*W:Math.min(.077*W,.145*H));
  const merkez=cep?[W*(.50-.049*acilma*(1-gir)-.045*(kes-secim)-.033*son-.06*(secim-son)),H*(.581*(1-gir)+.353*ayri+.553*(kes-secim)+.321*(secim-son)+.58*son)]:
  [W*(.662-.025*acilma*(1-gir)+.017*ayri-.013*(kes-secim)-.008*son),H*(.585-.02*acilma*(1-gir)+.035*ayri-.025*(kes-secim)-.022*secim)];
  const deger=karistir(aci,1,secim);
  ana.classList.toggle('cizim',bolum===4);
  if(cep){
   parcalar.forEach((p,i)=>{
    const mesafe=(merkezler[i]-y-H/2)/H,ic=p.firstElementChild;
    ic.style.opacity=sinir((.49-Math.abs(mesafe))*6);
    ic.style.transform='translateY('+(-H*mesafe*.94)+'px)';
    ic.style.visibility=Math.abs(mesafe)<.5?'visible':'hidden';
   })
  }else if(parcalar[0].firstElementChild.style.opacity){
   parcalar.forEach(p=>p.firstElementChild.removeAttribute('style'))
  }
  const {izd,bas,uc,hedef:n}=sahne.goster({...secenek,aci:deger,ayri,cephe,kirpik,olcek,merkez,cizim:bolum===4,etkinParca,secim});
  tutamac(bas,uc,bolum===0||bolum===2);
  let c='';
  if(bolum===0&&t<.02&&gir<.08&&!tut)c=ipucu(uc,bas);
  if(kirpik&&t>.17)c+=akis(izd,t,olcek);
  if(bolum===1&&ayri>.75)c=bagla(n);
  if(bolum===3&&secim>.8&&son<.15){
   const p=izd(secenek.dis?-2.51:-2.74,0,0),q=izd(secenek.dis?2.51:2.74,0,0);
   c='<defs><clipPath id="agiz"><ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="'+olcek*.205+'" ry="'+olcek*.505+'"/></clipPath></defs><g clip-path="url(#agiz)">'+akis(izd,1,olcek,true)+'</g>';
  }
  if(bolum===4)c=olculendir(izd);
  if(c!==sonKesit){cetvel.innerHTML=c;sonKesit=c}
 }
 degisti=cagir;
 model.addEventListener('webglcontextlost',e=>{e.preventDefault();ana.classList.remove('etkin');kol.style.display='none';cetvel.replaceChildren()});
 model.addEventListener('webglcontextrestored',()=>{ana.classList.add('etkin');boyut()});
 ana.classList.add('etkin');addEventListener('resize',boyut);addEventListener('scroll',cagir,{passive:true});az.addEventListener('change',cagir);boyut()
}
