import './cizim.js'
import {kareler} from './kareler.js'
const seç=s=>document.querySelector(s)
const sınır=(n,üst=1)=>Math.max(0,Math.min(üst,n))
const sakin=matchMedia('(prefers-reduced-motion:reduce)'),dikey=matchMedia('(max-aspect-ratio:4/5)')
const gövde=document.body,kol=seç('#kol'),aç=seç('#ac'),tut=seç('.tut'),sahne=seç('.perde'),tuval=seç('canvas'),giriş=seç('.giris'),iç=seç('#ic')
const bölümler=[...iç.children],bağlam=tuval.getContext('2d',{alpha:false})
const takım=()=>dikey.matches?'dikey':'genis'
let resimler=new Map(),hedef=0,son=-1,açı=0,oyna=0,ileri=0,iş=0,sonKonum=-1
let kuyruk=[],dönem=0,önceki=0,sıcak=false
const sıkışık=new Map(),bekleyen=new Set()
function göster(){
 let hazır=0
 for(const i of resimler.keys())if(Math.abs(hedef-i)<Math.abs(hedef-hazır))hazır=i
 if(son===hazır)return
 son=hazır
 tuval.hidden=hazır===0
 if(!hazır)return
 const r=resimler.get(hazır)
 if(tuval.width!==r.width){tuval.width=r.width;tuval.height=r.height}
 bağlam.drawImage(r,0,0)
}
// Sıkıştırılmış kareler yerelde kalır. Bellekte yalnız yakın planları açık tut.
async function al(i,evre){
 const set=takım(),anahtar=evre+'-'+i
 bekleyen.add(anahtar)
 try{
  let veri=sıkışık.get(i)
  if(!veri){
   const cevap=await fetch('alan/'+set+'/'+String(i).padStart(2,'0')+'.webp')
   if(!cevap.ok||evre!==dönem||set!==takım())return
   veri=await cevap.blob()
   if(evre!==dönem)return
   sıkışık.set(i,veri)
  }
  if(Math.abs(i-hedef)>10&&i!==24)return
  const kare=await createImageBitmap(veri)
  if(evre!==dönem||set!==takım()){kare.close();return}
  resimler.set(i,kare)
  göster()
 }catch{}finally{bekleyen.delete(anahtar);sıradaki()}
}
function sıradaki(){
 while(bekleyen.size<3&&kuyruk.length){
  const i=kuyruk.shift()
  if(!i||bekleyen.has(dönem+'-'+i)||resimler.has(i))continue
  if(sıkışık.has(i)&&Math.abs(hedef-i)>10&&i!==24)continue
  al(i,dönem)
 }
}
function git(n,zorla=false){
 const yeni=Math.round(n)
 if(yeni===hedef&&!zorla&&son>=0)return
 önceki=hedef;hedef=yeni
 const yön=hedef>=önceki?1:-1
 for(const [i,k] of resimler)if(i!==24&&i!==son&&Math.abs(i-hedef)>11){resimler.delete(i);k.close()}
 göster()
 const sıra=kareler[takım()].filter(i=>i>0&&(i<=24||hedef>12&&i<=hedef+16))
 const puan=i=>Math.abs(i-hedef)*(Math.sign(i-hedef)===yön?1:1.75)
 kuyruk=sıra.sort((a,b)=>puan(a)-puan(b))
 if(hedef===0)kuyruk.unshift(24,6,12,18)
 if(sakin.matches)kuyruk=hedef?[24]:[]
 if(sıcak||hedef>0)sıradaki()
}
function döndür(v){
 açı=sınır(v,90)
 kol.value=Math.round(açı)
 kol.setAttribute('aria-valuetext',kol.value+' derece')
 seç('output').value=kol.value+'°'
 const tam=açı>=89.5
 const başlık=seç('h1')
 if(başlık.dataset.tam!==String(tam)){başlık.dataset.tam=tam;başlık.innerHTML=tam?'Çeyrek tur.<br><span>Tam geçiş.</span>':'Kolu çevir.<br><span>Akışı aç.</span>'}
 seç('#durum').textContent=açı>=89.5?'Açık':açı<.5?'Kapalı':'Kısmen açık'
 aç.setAttribute('aria-label',açı>=45?'Vanayı kapat':'Vanayı aç')
 aç.style.transform='rotate('+(açı>=45?180:0)+'deg)'
 let t=açı*Math.PI/180
 const dik=dikey.matches
 const kolBoyu=dik?1.94:3.48
 const x=kolBoyu*Math.cos(t),y=-kolBoyu*Math.sin(t)
 const [cx,cy,cz,bx,by,bz,lens,w,h]=dik?[8.65,-6.45,4.65,.25,0,.64,41,720,1440]:[6.45,-9.3,3.65,.56,0,.756,53,1600,900]
 const dx=cx-bx,dy=cy-by,dz=cz-bz,d=Math.hypot(dx,dy),l=Math.hypot(d,dz),u=(x-bx)*dx+(y-by)*dy,z=2.13-bz
 const k=Math.max(w,h)*lens/36/(l-(u+z*dz)/l)*Math.max(sahne.clientWidth/w,sahne.clientHeight/h)
 const px=sahne.clientWidth/2+((y-by)*dx-(x-bx)*dy)*k/d
 const py=sahne.clientHeight/2-(d*z-u*dz/d)*k/l
 tut.style.left=Math.max(30,Math.min(sahne.clientWidth-30,px))+'px'
 tut.style.top=py+'px'
 git(açı/90*24)
}
function çevir(){
 if(sakin.matches){döndür(açı?0:90);return}
 cancelAnimationFrame(oyna)
 let ilk=açı,son=açı<45?90:0,baş=performance.now()
 function adım(t){
  const u=sınır((t-baş)/540)
  döndür(ilk+(son-ilk)*(.5-.5*Math.cos(Math.PI*u)))
  if(u<1)oyna=requestAnimationFrame(adım)
 }
 oyna=requestAnimationFrame(adım)
}
aç.onclick=çevir
kol.oninput=()=>{cancelAnimationFrame(oyna);döndür(+kol.value)}
let çek
function başla(e){
 if(e.button!==0||ileri>.105||sakin.matches||e.target.closest('a,.ayar'))return
 const y=e.clientY/sahne.clientHeight
 if(!tut.contains(e.target)&&(dikey.matches?y<.33||y>.51:y<.15||y>.43))return
 cancelAnimationFrame(oyna);çek={x:e.clientX,a:açı,id:e.pointerId,hareket:false}
 giriş.setPointerCapture(e.pointerId)
}
giriş.onpointerdown=başla
giriş.onpointermove=e=>{
 if(e.pointerId!==çek?.id)return
 const fark=çek.x-e.clientX
 if(Math.abs(fark)>4)çek.hareket=true
 if(çek.hareket)döndür(çek.a+fark*90/(sahne.clientWidth*(dikey.matches ? .68 : .58)))
}
giriş.onpointerup=e=>{if(çek?.id===e.pointerId){if(!çek.hareket)çevir();çek=null}}
giriş.onpointercancel=()=>çek=null
tut.onclick=e=>{if(!e.detail)çevir()}
function kay(){
 iş=0
 if(sakin.matches)return
 const yük=sahne.clientHeight
 ileri=sınır(scrollY/(seç('.film').offsetHeight-yük))
 const içte=ileri>.105
 if(ileri===0&&sonKonum>0)döndür(0)
 if(ileri>0&&ileri!==sonKonum){
  cancelAnimationFrame(oyna)
  if(!içte)döndür(Math.max(açı,sınır(ileri/.105)*90))
  else{if(açı!==90)döndür(90);git(24+48*sınır((ileri-.105)/.895))}
 }
 sonKonum=ileri
 giriş.style.visibility=içte?'hidden':'visible'
 iç.hidden=!içte
 sahne.classList.toggle('icerde',içte)
 const i=ileri<.32?0:ileri<.58?1:ileri<.826?2:3
 bölümler.forEach((b,j)=>b.hidden=i!==j)
}
seç('#kaydir').onclick=e=>{if(!sakin.matches){e.preventDefault();scrollTo({top:.205*(seç('.film').offsetHeight-sahne.clientHeight),behavior:'smooth'})}}
function yükle(){
 gövde.className=sakin.matches?'sakin js':'canli'
 cancelAnimationFrame(oyna);dönem++;kuyruk=[];sıkışık.clear()
 for(const k of resimler.values())k.close()
 tuval.hidden=true;resimler.clear();son=-1
 if(sakin.matches){açı=0;hedef=0;döndür(0);iç.hidden=false;giriş.style.visibility='';bölümler.forEach(b=>b.hidden=false);return}
 döndür(açı);sonKonum=-1;kay()
 const şimdiki=dönem
 setTimeout(()=>{if(şimdiki===dönem){sıcak=true;git(hedef,true)}},850)
}
sakin.onchange=dikey.onchange=yükle
addEventListener('scroll',()=>{if(!iş)iş=requestAnimationFrame(kay)},{passive:true})
addEventListener('resize',()=>{if(!sakin.matches){döndür(açı);sonKonum=-1;kay()}})
yükle()
