const seç=s=>document.querySelector(s)
const form=seç('form'), düğme=seç('#kopya')
let metin, süre
function görsel(dn,flanş,çizim){
 const r=20+dn*.66,h=r+24,a=flanş?r+61:r+27
 const renk=çizim?'#dfecf1':'#233b48',boyalı=m=>çizim?'#162c37':'url(#'+m+')'
 const cıvatalar=[-1,1].map(y=>[-1,1].map(x=>`<g transform="scale(${x} ${y}) translate(14 ${h+11})">
 <path d="M0 -9h5v18H0zM5 -7h10l3 3v8l-3 3H5ZM18 -4h4v8h-4Z" fill="${boyalı('gri')}"/><path d="M5 -4h13M5 4h13"/></g>`).join('')).join('')
 const uç=taraf=>`<g transform="scale(${taraf} 1)">
 <path fill="${boyalı('gri')}" d="M58 -${h}H200V${h}H58Z"/>
 ${flanş?`<rect x="165" y="-${a}" width="31" height="${a*2}" rx="3" fill="${boyalı('kenar')}"/>
 <path d="M165 -${a-16}h31m-31 9h31M165 ${a-16}h31m-31 -9h31" stroke-dasharray="4 3"/>
 <path d="M196 -${h}h7v${h*2}h-7Z" fill="${boyalı('gri')}"/>`:`<path d="M130 -${a}h70v${a*2}h-70zM130 -${a*.54}h70m-70 ${a*1.08}h70" fill="${boyalı('kenar')}"/>
 <path d="${Array.from({length:9},(_,i)=>'M'+(147+i*6)+' -'+(r+5)+'l-4 8M'+(147+i*6)+' '+(r+5)+'l-4 -8').join(' ')}"/>`}
 </g>`
 const renkler=(id,dizi)=>`<linearGradient id="${id}" x2="0" y2="1">${dizi.map((v,i)=>`<stop offset="${i/(dizi.length-1)}" stop-color="#${v}"/>`).join('')}</linearGradient>`
 return `<g transform="translate(0 22)" stroke="${renk}" fill="none" stroke-linejoin="round" stroke-width="${çizim?1.45:1.1}">
 ${çizim?'':`<defs>${renkler('gri',['4e6876','b6c7cd','e2ebee','92a5ae','4f626c','1d303b','536471'])}${renkler('kenar',['304854','7d929e','c6d4d9','758791','425460','172732','304352'])}</defs>`}
 ${uç(1)}${uç(-1)}
 <path fill="${boyalı('gri')}" d="M-120 -${h}Q-98 -${h} -80 -${h+14}Q-58 -${h+32} 0 -${h+32}T80 -${h+14}Q98 -${h} 120 -${h}V${h}Q98 ${h} 80 ${h+14}Q58 ${h+32} 0 ${h+32}T-80 ${h+14}Q-98 ${h} -120 ${h}Z"/>
 <rect x="-14" y="-${h+33}" width="28" height="${2*h+66}" fill="${boyalı('kenar')}" rx="3"/>
 <path d="M0 -${h+32}V${h+32}"/>${cıvatalar}
 <path d="M-32 -${h+31}v-16h14v-29h36v29h14v16z" fill="${boyalı('gri')}"/>
 <path fill="${boyalı('kenar')}" d="M-16 -${h+72}v-13h32v13zM-19 -${h+74}h38v-4h-38Z"/>
 <path d="M-32 -${h+47}h64M-25 -${h+56}h50v-7h-50Z" fill="${boyalı('kenar')}"/>
 <path d="M-26 -${h+61}h76l35 -17h158v-11H82l-35 17h-73z" fill="${boyalı('gri')}"/>
 <rect x="92" y="-${h+93}" width="157" height="19" rx="6" stroke="${çizim?renk:'#a12114'}" fill="${çizim?'#162c37':'#df321b'}"/>
 ${çizim?`<circle r="${r+19}" stroke-dasharray="5 4"/><path d="M-206 -${r}H206M-206 ${r}H206" stroke-dasharray="6 5"/>
 <path d="M-230 0H228M0 -${h+96}V${h+49}" stroke-dasharray="17 5 3 5" opacity=".64"/>
 <path d="M-204 -${r}H-260M-204 ${r}H-260M-246 -${r}V${r}m-5 -8 5 8 5 -8M-251 -${r-8}l5 -8 5 8"/>
 <text transform="translate(-259 0)rotate(-90)" fill="${renk}" stroke="none" text-anchor="middle" font-family="Arial,sans-serif" font-size="19">DN ${dn}</text>`:''}
 </g>`
}
function yenile(){
 let [çap,pn,bağ,sıvı]=[...new FormData(form).values()],dn=Number(çap.slice(3)),f=bağ==='Flanşlı'
 metin=[çap,pn,bağ,sıvı].join(' · ')
 seç('#secenek').textContent=metin
 const aç=(kutu)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${kutu}" role="img" aria-label="${metin}"><title>${metin}</title>`
 seç('#model').innerHTML=aç('-269 -166 538 333')+görsel(dn,f,false)+'</svg>'
 const ön=53+dn*.66
 let kaynak=aç('-310 -200 945 425')+`<path fill="#162c37" d="M-310 -200h945v425h-945Z"/>`+görsel(dn,f,true)+`
 <g transform="translate(440 22)" fill="none" stroke="#dfecf1" stroke-width="1.5">
 <path d="M-26 -${ön}V-${ön+29}h52v29M-17 -${ön+29}v-43h34v43"/>
 ${f?`<circle r="${ön+28}"/>${Array.from({length:8},(_,i)=>`<circle transform="rotate(${22.5+i*45}) translate(0 ${ön+12})" r="7"/>`).join('')}`:`<path d="M-${ön} 0l${ön/2} -${ön*.866}h${ön}l${ön/2} ${ön*.866} -${ön/2} ${ön*.866}h-${ön}Z"/>`}
 <circle r="${ön-9}"/><circle r="${ön-33}"/><path d="M-144 0h288M0 -177V137" stroke-dasharray="17 5 3 5"/>
 </g><g fill="#dfecf1" font-family="Arial,sans-serif" font-size="20"><text x="-290" y="204">Mesnet  /  ${metin}</text><text x="610" y="204" text-anchor="end">Şematiktir, ölçekli değildir.</text></g></svg>`
 seç('#olcu').textContent=metin
 const yan=görsel(dn,f,true)
 const cephe=kaynak.slice(kaynak.indexOf('<g transform="translate(440'),kaynak.indexOf('</g><g fill="#dfecf1"')+4)
 seç('#teknik').innerHTML=aç('-308 -178 587 355')+yan+'</svg>'+aç('250 -178 380 355')+cephe+'</svg>'
 const indir=seç('#indir')
 indir.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(kaynak)
 indir.download='mesnet-'+çap.replace(' ','')+'-'+pn.replace(' ','')+'-'+(f?'flansli':'disli')+'.svg'
 clearTimeout(süre);düğme.textContent='Bu seçimi kopyala'
}
form.onchange=yenile
yenile()
düğme.onclick=async()=>{
 let tamam=false
 try{await navigator.clipboard.writeText('Tam geçişli küresel vana · '+metin);tamam=true}
 catch{
 const alan=document.createElement('textarea');alan.value='Tam geçişli küresel vana · '+metin;document.body.append(alan);alan.select()
 tamam=document.execCommand('copy');alan.remove();düğme.focus()
 }
 düğme.textContent=tamam?'Seçim kopyalandı':'Metni seçip kopyalayın'
 if(!tamam)getSelection().selectAllChildren(seç('#secenek'))
 clearTimeout(süre);süre=setTimeout(()=>düğme.textContent='Bu seçimi kopyala',2400)
}
