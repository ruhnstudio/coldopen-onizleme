const bul = secici => document.querySelector(secici)
const govde = document.body
const bolumler = [...document.querySelectorAll('main section')]
const menu = bul('#menu'), yollar = bul('#yollar'), hareket = bul('#hareket'), sayac = bul('.sayac')
const dar = matchMedia('(max-width:800px),(max-aspect-ratio:9/10)')
const sakin = matchMedia('(prefers-reduced-motion:reduce)')
const yatay = matchMedia('(max-height:540px) and (orientation:landscape)')
const sabit = new URLSearchParams(location.search).get('sabit') === '1'
let durdu = false, sahne, basliyor = false
govde.classList.add('etkin')
function menuAc(acik){
  menu.setAttribute('aria-expanded',String(acik))
  yollar.classList.toggle('goster',acik)
  sahne?.menuDegisti(acik)
}
menu.hidden = !dar.matches
menu.onclick = () => {
  menuAc(!yollar.classList.contains('goster'))
  if(yollar.classList.contains('goster'))yollar.querySelector('a').focus()
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && yollar.classList.contains('goster')){ menuAc(false); menu.focus() }
})
document.addEventListener('click', e=>{if(!menu.contains(e.target))menuAc(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('header')) menuAc(false)})
document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.onclick = e=>{
    if(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    const hedef = bul(a.hash)
    if(!hedef) return
    e.preventDefault()
    hedef.tabIndex=-1
    hedef.focus({preventScroll:true})
    hedef.scrollIntoView({behavior:durdu||!sahne?'instant':'smooth'})
    history.replaceState(null,'',a.hash)
  }
})
let konum = 0
function olc(){
  const dikdortgenler = bolumler.map(b=>b.getBoundingClientRect())
  const sira = Math.max(0,dikdortgenler.findLastIndex(d=>d.top<1))
  const yer = dikdortgenler[sira]
  konum = Math.max(0,Math.min(7,sira-yer.top/yer.height))
  const sinirla = deger => Math.min(1,Math.max(0,deger))
  const giris = sinirla(1-konum/(dar.matches ? .14 : .22))
  govde.style.setProperty('--giris',giris)
  // Biz satırı şerit yerini açarken belirir. Bölüm yerine oturunca taşıma biter.
  const kalan = Math.max(0,dikdortgenler[1].top)
  govde.style.setProperty('--biz-yol',(-kalan*.92)+'px')
  govde.style.setProperty('--etiket',sinirla((konum-.19)/.13))
  govde.style.setProperty('--biz',sinirla((konum-.29)/.15)*sinirla((1.20-konum)/.16))
  const asagi=bul('.asagi')
  asagi.hidden=govde.classList.contains('hazir') && !giris && asagi!==document.activeElement
  const bolum = Math.round(konum)
  sayac.querySelector('span').textContent=String(bolum+1).padStart(2,'0')
  sayac.style.setProperty('--oran',((1+konum)*12.5)+'%')
  const acik = y=>dikdortgenler[5].top<=y && dikdortgenler[7].top>y
  govde.classList.toggle('acik',acik(38))
  govde.classList.toggle('alt-acik',acik(innerHeight-45))
  sahne?.guncelle(konum)
}
addEventListener('scroll',olc,{passive:true})
addEventListener('resize',()=>{menu.hidden=!dar.matches;menuAc(false);olc();sahne?.boyut()})
olc()
sayac.hidden=false
function yedek(){
  sahne?.birak()
  sahne=null
  govde.classList.remove('hazir')
  bul('.asagi').hidden=false
  bul('.secim').hidden=hareket.hidden=true
}
async function kur(){
  if(sabit||sakin.matches||yatay.matches){yedek();return}
  if(sahne||basliyor)return
  basliyor=true
  try{
    const tuval=bul('#perde')
    const baglam=tuval.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
    if(!baglam)return
    const {dunya}=await import('./serit.js?v=1216d')
    if(sakin.matches||yatay.matches)return
    sahne=await dunya(tuval,baglam,dar,()=>yedek())
    if(sakin.matches||yatay.matches){yedek();return}
    sahne.menuDegisti(yollar.classList.contains('goster'))
    sahne.guncelle(konum,true)
    sahne.durdur(durdu)
    hareket.hidden=bul('.secim').hidden=false
    govde.classList.add('hazir')
    olc()
    sahne.boyut()
  }catch(hata){yedek();govde.dataset.yedek=String(hata)}
  finally{basliyor=false}
}
hareket.onclick=()=>{
  durdu=!durdu
  govde.classList.toggle('durgun',durdu)
  hareket.setAttribute('aria-pressed',String(durdu))
  hareket.querySelector('span').textContent=durdu?'Hareketi başlat':'Hareketi durdur'
  sahne?.durdur(durdu)
}
sakin.onchange=yatay.onchange=kur
kur()
