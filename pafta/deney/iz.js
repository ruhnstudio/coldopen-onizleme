/* iz: rakamın kaynağını geriye sürer. Her kaynakta dev 8 bir kopya daha yıpranır, sonda kağıt boş kalır. */
(function(){'use strict';if(!window.Deney)return;Deney.tanit('iz',function(kok,arac){
  var q=function(s){return kok.querySelector(s);};
  var tuval=q('.dn-iz-tuval'),kagit=q('.dn-iz-kagit'),isik=q('.dn-iz-isik'),gec=q('.dn-iz-gecilen'),simdi=q('.dn-iz-simdi'),bos=q('.dn-iz-bos').children,dugme=q('.dn-iz-ileri');
  var c=tuval.getContext('2d'),az=arac.az,sabit=arac.sabit;
  var AD=['Sunumdaki slayt','Time, Mayıs 2015','Microsoft Kanada raporu, 2015','Statistic Brain','Sitenin gösterdiği iki kurum'];
  var SOZ=['“Dikkat süremiz 8 saniye.”','Haber yapmış.','Rapora koymuş.','Bir istatistik sitesi. Gazeteciler sordu, cevap gelmedi.','ABD Ulusal Tıp Kütüphanesi ve Associated Press. İkisi de kayıt bulamadı.'];
  // her kopyada kalan mürekkep oranı, camda kayan kağıdın açısı ve kayması
  var ORAN=[1,.72,.46,.22,.07,0],ACI=[0,-.5,.45,-.85,.95],KAY=[0,.006,-.004,.01,-.007];
  var YAZI='Geist,"Geist Yedek",system-ui,sans-serif';
  var adim=sabit?3:0,W=0,H=0,D=1,kopya=[],alan=null,raf=0,gorunur=true,rk=arac.renk('kahve').replace('#','');
  var R=parseInt(rk.substr(0,2),16)||0,G=parseInt(rk.substr(2,2),16)||0,B=parseInt(rk.substr(4,2),16)||0;

  // tohumlu gürültü: aynı kağıt, aynı zayıf yerler; her kopya öncekinin döküldüğü yerden dökülür
  function kar(x,y,s){var h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}
  function gur(x,y,s){
    var ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,a=kar(ix,iy,s),b=kar(ix+1,iy,s),d=kar(ix,iy+1,s),e=kar(ix+1,iy+1,s);
    fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);return a+(b-a)*fx+(d-a)*fy+(a-b-d+e)*fx*fy;
  }
  function uret(k){ // k. kopyanın görüntüsü
    if(kopya[k])return kopya[k];
    var g=c.createImageData(W,H),P=g.data,n=W*H,pay=H*.04,o=5/H,gz=Math.max(1,Math.round(H/250)),ic=gz*3;
    var i,x,y,s,a,A,t,m,o8,fs,bant,hist,top,kalan,esik,j,y0,kal,cizgi,hx,hy,r;
    if(k<5){
      if(!alan){ // iri öbek + yatay gergin katman + tane
        alan=new Float32Array(n);
        for(i=0,y=0;y<H;y++)for(x=0;x<W;x++)alan[i++]=.5*gur(x*o,y*o,1)+.3*gur(x*o*.55,y*o*5.5,2)+.2*kar(x/gz|0,y/gz|0,3);
      }
      t=document.createElement('canvas');t.width=W;t.height=H;m=t.getContext('2d');
      m.font='700 100px '+YAZI;o8=m.measureText('8');
      fs=Math.min((H-2*pay)/((o8.actualBoundingBoxAscent+o8.actualBoundingBoxDescent)||73),(W-2*pay)/((o8.actualBoundingBoxLeft+o8.actualBoundingBoxRight)||60));
      m.font='700 '+fs*100+'px '+YAZI;
      m.translate(W/2,H/2);m.rotate(ACI[k]*Math.PI/180);m.translate(-W/2+KAY[k]*H,-H/2);
      m.fillText('8',pay+(o8.actualBoundingBoxLeft||0)*fs,H-pay-(o8.actualBoundingBoxDescent||0)*fs);
      A=m.getImageData(0,0,W,H).data;
      // yatay tarama izleri: her kopyada iki yenisi eklenir
      bant=new Float32Array(H);
      for(j=0;j<k*2;j++){y0=pay+kar(j,11,4)*(H-2*pay)|0;kal=(1+kar(j,12,4)*2.6)*D|0;for(y=y0;y<y0+kal&&y<H;y++)bant[y]=.25+.35*kar(j,13,4);}
      // eşik: kalan mürekkep tam ORAN[k] olsun
      hist=new Uint32Array(512);top=0;
      for(i=0,y=0;y<H;y++)for(x=0;x<W;x++,i++)if(A[i*4+3]>127){hist[Math.max(0,Math.min(511,(alan[i]-bant[y]+.6)*320|0))]++;top++;}
      kalan=top*ORAN[k];esik=511;j=0;
      while(esik>=0&&j+hist[esik]<=kalan){j+=hist[esik];esik--;}
      esik=k?(esik+1)/320-.6:-9;
      cizgi=k>1?pay+kar(5,31,4)*(H-2*pay)|0:-9;
      for(i=0,y=0;y<H;y++)for(x=0;x<W;x++,i++){
        a=A[i*4+3];
        if(a>8){s=(alan[i]-bant[y]-esik)*70+.5;a=s<=0?0:s<1?a*s:a;}
        else if(k){ // toner tozu ve tek kesik kıl çizgi
          a=0;hx=x/ic|0;hy=y/ic|0;
          if(kar(hx,hy,20)>1-.0016*k){r=(.25+.3*kar(hx,hy,21))*ic;s=x-(hx+.5)*ic;t=y-(hy+.5)*ic;if(s*s+t*t<r*r)a=175;}
          if(y>=cizgi&&y<cizgi+D&&gur(x*o*3.2,k,8)>.5)a=120;
        }
        P[i*4]=R;P[i*4+1]=G;P[i*4+2]=B;P[i*4+3]=a;
      }
    }
    kopya[k]=g;return g;
  }
  function ciz(){if(W)c.putImageData(uret(adim),0,0);}
  function bitir(){cancelAnimationFrame(raf);raf=0;isik.classList.remove('acik');ciz();}
  function tara(eski){ // ışık yukarıdan aşağı iner, arkasında yeni kopya kalır
    var a=uret(eski),b=uret(adim),t0=0,sure=980;
    cancelAnimationFrame(raf);isik.classList.add('acik');
    raf=requestAnimationFrame(function kare(sim){
      if(!t0)t0=sim;
      var p=Math.min(1,(sim-t0)/sure),e=p<.5?2*p*p:1-2*(1-p)*(1-p),y=Math.round(e*H);
      c.putImageData(a,0,0);if(y>0)c.putImageData(b,0,0,0,0,W,y);
      isik.style.transform='translateY('+y/D+'px)';
      if(p<1)raf=requestAnimationFrame(kare);else bitir();
    });
  }
  function yaz(canli){ // defter: geçilen adlar, şimdiki kaynak, kalan boş satırlar
    var k,li,b,s,p;
    gec.textContent='';
    for(k=0;k<Math.min(adim,5);k++){
      li=document.createElement('li');b=document.createElement('button');b.type='button';b.className='dn-iz-ad';b.textContent=AD[k];b.setAttribute('data-k',k);
      li.appendChild(b);gec.appendChild(li);
    }
    simdi.textContent='';simdi.classList.toggle('son',adim>4);
    p=document.createElement('p');
    if(adim<5){s=document.createElement('strong');s.textContent=AD[adim];simdi.appendChild(s);p.textContent=SOZ[adim];}
    else{p.className='dn-iz-son';p.textContent='Buradan sonrası yok.';}
    simdi.appendChild(p);
    for(k=0;k<5;k++)bos[k].hidden=k>=5-adim;
    dugme.textContent=adim<5?'Nereden almış?':'Baştan';
    if(canli&&!az&&simdi.animate)simdi.animate([{opacity:0,transform:'translateY(.4em)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.9,.25,1)'});
  }
  function git(n){
    var eski=adim;if(n===adim)return;
    adim=n;yaz(true);
    if(az||!gorunur||!W)bitir();else tara(eski);
  }
  function olc(){
    var r=kagit.getBoundingClientRect(),w,h;
    D=Math.min(2,window.devicePixelRatio||1);w=Math.round(r.width*D);h=Math.round(r.height*D);
    if(!w||(w===W&&h===H))return;
    W=w;H=h;tuval.width=W;tuval.height=H;kopya=[];alan=null;bitir();
  }
  dugme.addEventListener('click',function(){git(adim<5?adim+1:0);});
  gec.addEventListener('click',function(e){
    var b=e.target;if(!b||b.className!=='dn-iz-ad')return;
    git(+b.getAttribute('data-k'));
    try{dugme.focus({preventScroll:true});}catch(h){}
  });
  if('ResizeObserver' in window)new ResizeObserver(olc).observe(kagit);else addEventListener('resize',olc);
  yaz(false);olc();
  arac.gor(kagit,function(){gorunur=true;},function(){gorunur=false;if(raf)bitir();},0);
  if(document.fonts&&document.fonts.load)document.fonts.load('700 100px Geist').then(function(){kopya=[];ciz();});
});})();
