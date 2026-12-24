(function(){
  'use strict';
  if(!window.Deney)return;
  Deney.tanit('ciro',function(kok,arac){
    function bul(s){return kok.querySelector(s);}
    function yol(el,d){el.setAttribute('d',d);}
    function tasi(el,t){el.setAttribute('transform',t);}
    var giris=bul('input'), secimler=kok.querySelectorAll('.sektor button'), cek=bul('.dn-dugme'),
        tut=bul('.tut'), sonuc=bul('.dn-sonuc.dn-js'), dukkan=bul('.dukkan'),
        tente=bul('.tente'), tabela=bul('.tabela'), valf=bul('.valf'), tipa=bul('.tipa'),
        acik=arac.sabit, oranlar=[30.08,31.50,27.83,13.55], sektor=0,
        boy=120, hedef=120, hiz=0, sarkma=0, ivme=0, ip=0, salinim=0, aci=0,
        kare=0, once=0, gorunur=false, suruk=0, bas=null, serit=[], i, iz='';
    for(i=0;i<=20;i++)iz+='M115 '+(445-i*21)+'h'+(i%5?7:14);
    yol(bul('.cetvel'),iz);
    for(i=0;i<9;i++){
      var dilim=document.createElementNS('http://www.w3.org/2000/svg','path');
      dilim.setAttribute('fill',i%2?'currentColor':'var(--kagit)');
      dilim.setAttribute('stroke-width',3);
      tente.appendChild(dilim);serit.push(dilim);
    }
    function ciz(){
      var k=boy/100, y=445-210*k, b=Math.min(1.32,Math.max(-.18,sarkma)), esne=19*b, bel=23*b;
      tasi(dukkan,'translate(0 '+y+') scale(1 '+k+')');
      yol(bul('.duvar'),'M164 208 Q126 208 138 178 Q'+(128+bel*1.6)+' 142 137 88 Q122 4 169 4 Q287 0 418 4 Q504 5 503 39 Q'+(517-bel*2)+' 120 505 176 Q508 199 428 208Z');
      yol(bul('.dikis'),'M426 12Q'+(442-bel*.55)+' 87 426 201');
      yol(bul('.yan'),'M445 103L488 101Q'+(494-bel*.4)+' 135 488 171L445 180Z');
      yol(bul('.iz'),'M150 41Q148 15 173 15M462 18Q485 23 488 39M440 193L482 185');
      yol(bul('.etek'),'M147 54Q287 '+(54+esne*.7)+' 426 54');
      var ht=Math.min(1.1,k);
      tasi(tabela,'translate(284 '+(y+28*k+13*ht)+') scale(1 '+ht+')');
      function dalga(j){return Math.sin(j*Math.PI/9)*esne;}
      var biye='';
      for(var j=0;j<9;j++){
        var x=128+j*35,u=147+j*31,a=87+dalga(j),z=87+dalga(j+1),
            t=55+dalga(j)*.35,r=55+dalga(j+1)*.35;
        if(j%2)biye+='M'+(x+2)+' '+(a+3)+'q15 24 31 '+(z-a);
        yol(serit[j],'M'+u+' '+t+'L'+(u+31)+' '+r+'L'+(x+35)+' '+z+
          'q-1 18 -17.5 '+(16+(a-z)/2)+'Q'+(x+1)+' '+(a+18)+' '+x+' '+a+'Z');
      }
      yol(bul('.biyeli'),biye);
      var vy=445-83*k,vx=502-5*b;
      tasi(valf,'translate('+vx+' '+vy+')');
      var dx=ip*(40+31*Math.sin(aci))+suruk,dy=ip*Math.min(43,83*k-27)*Math.cos(aci);
      yol(bul('.ip'),'M0 6Q'+(dx*.76)+' '+(dy*.24-7)+' '+(dx+8)+' '+dy);
      tasi(tipa,'translate('+dx+' '+dy+') rotate('+(ip*75-aci*57)+' 10 0)');
      tut.style.left=(vx+dx+14)/6+'%';tut.style.top=(vy+dy+6*ip)/4.7+'%';
    }
    function dur(){cancelAnimationFrame(kare);kare=once=0;}
    function basla(){if(!kare&&gorunur&&!document.hidden&&!arac.az)kare=requestAnimationFrame(adim);}
    function adim(t){
      kare=0;
      var dt=Math.min(.05,(t-once)/1000||.016),n=Math.ceil(dt*180),h=dt/n;
      once=t;
      for(var j=0;j<n;j++){
        hiz+=((hedef-boy)*210-hiz*12)*h;boy+=hiz*h;
        ivme+=(((acik?1:0)-sarkma)*145-ivme*9-hiz*.46)*h;sarkma+=ivme*h;
        if(boy>208){boy=208;hiz=Math.min(0,hiz);}
        if(boy<65){boy=65;hiz=Math.max(0,hiz);}
        ip+=((acik?1:0)-ip)*11*h;
        salinim+=(-aci*96-salinim*5)*h;aci+=salinim*h;
      }
      if(Math.abs(hiz)+Math.abs(hedef-boy)+Math.abs(ivme)+Math.abs(salinim)+Math.abs(aci)+
        Math.abs(sarkma-Number(acik))+Math.abs(ip-Number(acik))<.012){otur();return;}
      ciz();basla();
    }
    function otur(){
      dur();boy=hedef;sarkma=ip=Number(acik);hiz=ivme=aci=salinim=0;ciz();
    }
    function yenile(ilk){
      var x=Number(giris.value), e=oranlar[sektor], kalan=(100+x)/(1+e/100), g=kalan-100;
      hedef=acik?kalan:100+x;
      giris.setAttribute('aria-valuetext','yüzde '+x);bul('.oran b').textContent=x;
      cek.textContent=acik?'Tıpayı geri takın':'Tıpayı çekin';
      tut.setAttribute('aria-label',cek.textContent);
      sonuc.textContent='';
      if(acik){
        sonuc.textContent='Kasada yüzde '+x+' fazla var. Fiyatlar yüzde '+arac.tr(e,2)+' arttı. Elinizde 100 yerine '+arac.tr(kalan)+' kalıyor.';
        var son=document.createElement('strong');
        son.textContent=g>=1?'Alım gücü yüzde '+arac.tr(g,1)+' arttı. Tebrikler, hava değilmiş.':
          g<=-1?'Kasanın alım gücü küçülmüş. Moral bozmak istemezdik.':'Aynı kasa, yeni etiket.';
        sonuc.appendChild(son);
      }
      if(ilk||arac.az||!gorunur)otur();else basla();
    }
    function degistir(){
      acik=!acik;aci=acik?1.28:0;salinim=0;
      if(acik)hiz=-110;
      yenile(false);
    }
    giris.addEventListener('input',function(){yenile(false);});
    [].forEach.call(secimler,function(el,j){
      el.addEventListener('click',function(){
        secimler[sektor].setAttribute('aria-pressed','false');sektor=j;
        el.setAttribute('aria-pressed','true');yenile(false);
      });
    });
    cek.addEventListener('click',degistir);
    tut.addEventListener('pointerdown',function(e){
      if(e.button||bas!==null)return;
      bas=e.clientX;tut.setPointerCapture(e.pointerId);
    });
    tut.addEventListener('pointermove',function(e){
      if(bas===null||acik||arac.az)return;
      suruk=Math.max(0,Math.min(44,(e.clientX-bas)*600/bul('svg').getBoundingClientRect().width));ciz();
    });
    tut.addEventListener('lostpointercapture',function(){bas=null;suruk=0;ciz();});
    tut.addEventListener('click',degistir);
    document.addEventListener('visibilitychange',function(){if(document.hidden)dur();else basla();});
    arac.gor(kok,function(){gorunur=true;basla();},function(){gorunur=false;dur();},0);
    yenile(true);
  });
})();
