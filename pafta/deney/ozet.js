(function(){
  'use strict';
  if(!window.Deney)return;
  Deney.tanit('ozet',function(kok,arac){
    function bul(s){return kok.querySelector(s);}
    var grup=bul('.taneler'), raf=bul('.ozet-rafi'), baslat=bul('.dn-dugme'),
        kiyas=bul('.kiyas'), sec=kiyas.querySelectorAll('button'),
        sonuc=bul('[aria-live]'), taneler=[], ozet=false, bitti=false, ilkArama=true,
        gorunur=false, akiyor=false, zaman=0, kare=0, son=0, tohum=13, i;
    function rastgele(){
      tohum=(tohum*16807)%2147483647;return tohum/2147483647;
    }
    function sinir(x){return Math.min(1,Math.max(0,x));}
    function koy(el,x,y){
      el.setAttribute('cx',x.toFixed(2));el.setAttribute('cy',y.toFixed(2));
    }
    for(i=0;i<100;i++){
      var el=document.createElementNS('http://www.w3.org/2000/svg','circle');
      el.setAttribute('r',8.55);grup.appendChild(el);taneler.push({el:el});
      if(i<23)sec[i<15?0:1].firstElementChild.appendChild(document.createElement('i'));
    }
    function hazirla(){
      tohum=2026;
      var sira=ozet?[21,19,17,15,12,8]:[21,19,17,14,10,4],
          taban=ozet?226:372, k=0, sol=15, once=0;
      // Üst sıranın her tanesi alttaki iki komşunun arasına oturur.
      sira.forEach(function(sayi,satir){
        if(satir)sol+=8.5+17*Math.floor(rastgele()*(once-sayi));
        var yerler=[];
        for(var j=0;j<sayi;j++)yerler.push({x:sol+j*17,sira:rastgele()});
        yerler.sort(function(a,b){return a.sira-b.sira;});
        yerler.forEach(function(yer){
          var t=taneler[k++];
          t.site=false;t.x=yer.x;t.y=taban-8.5-satir*14.72;
          t.ilkX=28+t.x*.88;t.ilkY=9;
          t.bas=satir*222+yer.sira*171;
          t.sure=Math.sqrt((t.y-9)/.00128);
          t.sekme=5+rastgele()*10;t.yon=rastgele()-.5;
        });
        once=sayi;
      });
      var sutun=ozet?4:5;
      for(var j=0;k<100;k++,j++){
        var t=taneler[k];
        t.site=true;t.x=505+(j%sutun-(sutun-1)/2)*23;
        t.y=276+((ozet ? .5 : 1)-Math.floor(j/sutun))*23;
        t.bas=80+j*(ozet?154:87);t.sure=ozet?970:765;
        t.ilkX=(ozet?334:379)+rastgele()*33;t.ilkY=9;
      }
      // Komşu dört tane tek bir ağızdan sırayla ayrılır.
      var dizi=taneler.slice().sort(function(a,b){return a.ilkX-b.ilkX;});
      for(var n=0;n<25;n++){
        dizi.slice(n*4,n*4+4).sort(function(a,b){return b.bas-a.bas;}).forEach(function(t,s){
          t.ilkX=14+n*17.1+(s%2)*8.5;t.ilkY=17+s*14.8;
          if(!t.site)t.sure=Math.sqrt((t.y-t.ilkY)/.00128);
        });
      }
      taneler.forEach(function(t){
        t.el.setAttribute('r',8.55);t.el.setAttribute('fill','currentColor');
      });
    }
    function beklet(){
      raf.setAttribute('visibility','hidden');
      taneler.forEach(function(t,j){
        t.el.setAttribute('fill','currentColor');t.el.setAttribute('r',8.55);
        koy(t.el,14+(j%25)*17.1+(Math.floor(j/25)%2)*8.5,17+Math.floor(j/25)*14.8);
      });
    }
    function ziyaret(t,dt){
      var x=t.ilkX,y=t.ilkY,p;
      if(ozet&&dt<520){
        p=sinir(dt/402);
        x+=(367-x)*p;
        y+=(217-y)*p*p;
        if(dt>402){
          p=(dt-402)/118;x+=22*p;y+=11*p*p-7*Math.sin(Math.PI*p);
        }
      }else{
        // Halkanın sol üst açıklığından girip kısa bir sekmeyle dizilir.
        var u=ozet?389:x,v=ozet?228:y;
        p=sinir((dt-(ozet?520:0))/(ozet?216:512));
        x=u+(450-u)*p;y=v+(246-v)*p*p;
        if(p===1){
          p=sinir((dt-(ozet?736:512))/(ozet?234:253));
          x+=(t.x-x)*(1-(1-p)*(1-p));y+=(t.y-y)*p-10*Math.sin(Math.PI*p);
        }
      }
      t.px=x;t.py=y;
    }
    // Hareketli taneleri temas doğrultusunda ayır. Oturmuş sırayı oynatma.
    function ayir(){
      for(var tur=0;tur<3;tur++){
        for(var j=0;j<100;j++){
          var a=taneler[j];
          if(!a.serbest)continue;
          for(var k=0;k<100;k++){
            var b=taneler[k],dx=a.px-b.px,dy=a.py-b.py;
            if(a===b||Math.abs(dx)>17||Math.abs(dy)>17)continue;
            var d=Math.sqrt(dx*dx+dy*dy);
            if(d>=16.95||d===0)continue;
            var it=(16.95-d)/d*(b.serbest ? .5 : 1);
            a.px+=dx*it;a.py+=dy*it;
            if(b.serbest){b.px-=dx*it;b.py-=dy*it;}
          }
          if(!a.site)a.py=Math.min(a.py,ozet?217.5:363.5);
        }
      }
    }
    function ciz(ms){
      var pay=ozet?340:0;
      raf.setAttribute('visibility',ozet?'visible':'hidden');
      if(ozet){
        var f=sinir(ms/340);
        raf.setAttribute('transform','translate(0 '+(226*(1-Math.pow(1-f,3))+7*Math.sin(2*Math.PI*f)*f)+')');
      }
      taneler.forEach(function(t){
        var dt=ms-pay-t.bas;
        t.serbest=dt>=0&&dt<t.sure+(t.site?0:250);
        if(dt<0){t.px=t.ilkX;t.py=t.ilkY;return;}
        if(ozet&&t===taneler[99]&&dt>=402){
          t.el.setAttribute('fill','var(--buz)');t.el.setAttribute('r',10.7);
        }
        if(!t.serbest){t.px=t.x;t.py=t.y;return;}
        if(t.site){ziyaret(t,dt);return;}
        var p=sinir(dt/t.sure),q=sinir((dt-t.sure)/250);
        var sek=q<.66?Math.sin(q*Math.PI/.66):.23*Math.sin((q-.66)*Math.PI/.34);
        t.px=t.ilkX+(t.x-t.ilkX)*p+t.yon*16*(p-q);
        t.py=t.ilkY+(t.y-t.ilkY)*p*p-t.sekme*sek;
      });
      ayir();
      taneler.forEach(function(t){koy(t.el,t.px,t.py);});
    }
    function dur(){cancelAnimationFrame(kare);kare=son=0;}
    function devam(){if(!kare&&akiyor&&gorunur&&!document.hidden)kare=requestAnimationFrame(adim);}
    function adim(ms){
      kare=0;
      if(son)zaman+=Math.min(65,ms-son);
      son=ms;
      if(zaman>=(ozet?2680:2340))bitir();else{ciz(zaman);devam();}
    }
    function bitir(){
      dur();akiyor=false;ciz(3000);
      baslat.removeAttribute('aria-disabled');
      if(ozet){
        sonuc.innerHTML='100 aramanın <b>8’inde.</b> Özetin içindeki kaynağa tıklayan: 1.';
        var soz=document.createElement('strong');
        soz.textContent='O bir tıklamaya iyi bakın.';sonuc.appendChild(soz);
      }else sonuc.innerHTML='100 aramanın <b>15’inde</b> bir siteye gidildi.';
      if(ozet&&!bitti){
        var odak=document.activeElement===baslat;
        bitti=true;baslat.hidden=true;kiyas.hidden=false;
        if(odak)sec[1].focus({preventScroll:true});
      }
      ilkArama=false;baslat.textContent='Şimdi tepeye özet koyun';
    }
    function akit(rafVar){
      dur();ozet=rafVar;zaman=0;akiyor=true;sonuc.textContent='';
      sec[0].setAttribute('aria-pressed',String(!ozet));
      sec[1].setAttribute('aria-pressed',String(ozet));
      hazirla();
      if(arac.az){bitir();return;}
      baslat.setAttribute('aria-disabled','true');ciz(0);devam();
    }
    function sifirla(){
      dur();ilkArama=true;akiyor=bitti=ozet=false;
      sonuc.textContent='';kiyas.hidden=true;baslat.hidden=false;
      baslat.removeAttribute('aria-disabled');baslat.textContent='Aramayı yapın';
      taneler.forEach(function(t){t.el.setAttribute('visibility','visible');});
      beklet();
    }
    baslat.addEventListener('click',function(){
      if(!akiyor)akit(!ilkArama);
    });
    sec[0].addEventListener('click',function(){if(ozet)akit(false);});
    sec[1].addEventListener('click',function(){if(!ozet)akit(true);});
    sec[2].addEventListener('click',function(){sifirla();baslat.focus({preventScroll:true});});
    arac.gor(kok,function(){gorunur=true;devam();},function(){gorunur=false;dur();},0);
    document.addEventListener('visibilitychange',function(){if(document.hidden)dur();else devam();});
    if(arac.sabit)akit(true);else sifirla();
  });
})();
