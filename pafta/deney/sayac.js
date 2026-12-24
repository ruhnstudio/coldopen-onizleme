/* sayac: rivayeti okurun üstünde sayar. 8'de okur gitmiş sayılır, 9'da balık kavanozdan çıkar. */
(function(){'use strict';if(!window.Deney)return;Deney.tanit('sayac',function(kok,arac){
  var q=function(s){return kok.querySelector(s);};
  var tuval=q('.dn-sayac-tuval'),kap=q('.dn-sayac-kap'),soz=q('.dn-sayac-soz'),dugme=q('.dn-sayac-bastan'),saat=q('.dn-sayac-saat');
  var c=tuval.getContext('2d'),az=arac.az,sabit=arac.sabit,PI=Math.PI;
  var kagit=arac.renk('kagit'),kahve=arac.renk('kahve'),buz=arac.renk('buz');
  var SOZ=['Sayıyoruz.','Sekiz saniye doldu. Rivayete göre gittiniz.','Balık da dokuzda gitti.','Siz hala buradasınız.'];
  // ölçüler: birim U = kavanozun dış yarıçapı, merkez (cx,cy)
  var W=0,H=0,cx=0,cy=0,U=1,tavan=1,ust=1;
  var KAL=.105,RC=1-KAL/2,RS=.86,AGIZ=27*PI/180,Y0=-.17;
  // su: yay sütunları + bütün yüzeyin eğimi
  var N=44,h=[],v=[],egim=0,egimV=0,damla=[],i;
  for(i=0;i<=N;i++){h[i]=0;v[i]=0;}
  // balık yolu
  var OM=2*PI/7.6,F0=.206,BOY=.46,T1=8.3,TG0=9,TE=1.7,X0=-.1,VL=[0,0],G=1,giris=false,yok=false,om=[],kuy=0,onceki=null,derin=0;
  // zaman: yalnız sahne görünürken ve sekme açıkken akar
  var birikmis=0,bas=0,kosuyor=false,gorunur=false,raf=0,zt=0,sonKare=0,sn=-1,asama=-1,yazi='0',fs=0,hane=0,nokta=0,taban=0;

  function zaman(){return sabit?12:(birikmis+(kosuyor?performance.now()-bas:0))/1000;}
  function herm(p0,v0,p1,v1,T,s){var s2=s*s,s3=s2*s,a=2*s3-3*s2+1,b=(s3-2*s2+s)*T,d=3*s2-2*s3,e=(s3-s2)*T;
    return [a*p0[0]+b*v0[0]+d*p1[0]+e*v1[0],a*p0[1]+b*v0[1]+d*p1[1]+e*v1[1]];}
  function tur(t){var f=F0+t*OM;return [.6*Math.cos(f),.3+.33*Math.sin(f)];}
  function turV(t){var f=F0+t*OM;return [-.6*OM*Math.sin(f),.33*OM*Math.cos(f)];}
  function bas_(t){ // balığın burnu, U biriminde
    if(giris&&t<TE)return herm([.08,-1.5-ust],[0,5.2],tur(TE),turV(TE),TE,t/TE);
    if(t<T1)return tur(t);
    if(t<TG0)return herm(tur(T1),turV(T1),[X0,Y0],VL,TG0-T1,(t-T1)/(TG0-T1));
    var u=t-TG0;return [X0+VL[0]*u,Y0+VL[1]*u+G*u*u/2];
  }
  function atis(){ // sıçrama: tepe boşluğa sığar, ağızdan geçer, sağdan düşer
    var a=Math.max(.1,Math.min(.42,tavan-.3)),Hh=1+a+Y0,ta=.52,tm=1-Math.sqrt(1-(.85+Y0)/Hh);
    G=2*Hh/(ta*ta);VL=[(.2-X0)/tm/ta,-G*ta];
  }
  function olc(){
    var k=kok.getBoundingClientRect(),j=kap.getBoundingClientRect(),z=soz.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
    if(!k.width)return;
    W=k.width;H=k.height;U=j.width/2;cx=j.left-k.left+U;cy=j.top-k.top+U;ust=(cy-U)/U;tavan=z.bottom<=j.top+1?(j.top-z.bottom)/U+.22:ust; // telefonda yay cümlenin altında kalır
    if(tuval.width!==Math.round(W*d)||tuval.height!==Math.round(H*d)){tuval.width=Math.round(W*d);tuval.height=Math.round(H*d);}
    c.setTransform(d,0,0,d,0,0);atis();fs=0;
  }
  function yaziOlc(){
    var gen=0,k,m;fs=1.28*U;
    for(k=0;k<2;k++){
      c.font='600 '+fs+'px Geist,"Geist Yedek",system-ui,sans-serif';
      hane=c.measureText('0').width*.95;nokta=c.measureText('.').width*.8;
      gen=hane*(yazi.length-(yazi.indexOf('.')>0?1:0))+(yazi.indexOf('.')>0?nokta:0);
      m=yazi.length>2?1.5:1.42;if(gen>m*U&&!k)fs*=m*U/gen;else break;
    }
    m=c.measureText('8');taban=cy+.03*U+(m.actualBoundingBoxAscent||fs*.71)/2;
    return gen;
  }
  function sayiCiz(renk,kay,kenar){ // kenar: arkadan geçen balığı rakamdan ayıran su payı
    var gen=yaziOlc(),x=cx-gen/2+kay,k,ch,w;
    c.fillStyle=renk;c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';c.strokeStyle=kenar||renk;c.lineWidth=.03*U;
    for(k=0;k<yazi.length;k++){ch=yazi.charAt(k);w=ch==='.'?nokta:hane;if(kenar)c.strokeText(ch,x+w/2,taban);c.fillText(ch,x+w/2,taban);x+=w;}
  }
  function yuzey(k,t){var x=-RS+2*RS*k/N;return Y0+egim*x+h[k]+(az?0:.008*Math.sin(2.3*x+1.25*t)+.005*Math.sin(-4.1*x+.8*t+1));}
  function yuzeyX(x,t){var k=Math.max(0,Math.min(N,Math.round((x+RS)/(2*RS)*N)));return yuzey(k,t);}
  function vur(x,guc,gen){for(var k=0;k<=N;k++){var d=(-RS+2*RS*k/N-x)/gen;v[k]+=guc*Math.exp(-d*d);}}
  function suYolu(t){
    var k,x,y,px,py;c.beginPath();c.moveTo(cx-U*1.2,cy+U*1.2);
    px=cx-RS*U;py=cy+yuzey(0,t)*U;c.lineTo(px,py);
    for(k=1;k<=N;k++){x=cx+(-RS+2*RS*k/N)*U;y=cy+yuzey(k,t)*U;c.quadraticCurveTo(px,py,(px+x)/2,(py+y)/2);px=x;py=y;}
    c.lineTo(px,py);c.lineTo(cx+U*1.2,cy+U*1.2);c.closePath();
  }
  // balık: burnun ardından sürüklenen halat; kuyruk gövdeden geç gelir
  function dizil(t){om=[];for(var k=0;k<7;k++)om.push(bas_(t-k*(giris&&t<TE?.012:.11)));onceki=om[0];kuy=0;}
  function yuru(t,dt){
    var p=bas_(t),k,a,b,dx,dy,l,kes,hiz;
    hiz=onceki?Math.hypot(p[0]-onceki[0],p[1]-onceki[1])/Math.max(dt,.001):0;
    kuy+=dt*(5+hiz*5.5);om[0]=p;
    for(k=1;k<7;k++){a=om[k-1];b=om[k];dx=b[0]-a[0];dy=b[1]-a[1];l=Math.hypot(dx,dy)||1;kes=BOY*(k<6?.13:.3);om[k]=[a[0]+dx/l*kes,a[1]+dy/l*kes];}
    // yüzeyi geçerken su sıçrar
    if(onceki){
      var ys=yuzeyX(p[0],t),yukari=p[1]<ys,eski=onceki[1]<yuzeyX(onceki[0],t);
      if(yukari!==eski&&Math.abs(p[0])<RS){var vy=(p[1]-onceki[1])/Math.max(dt,.001),g=Math.max(-1,Math.min(1,vy/5));
        vur(p[0],g*.9,.13);egimV+=(yukari?.36:-.2);sacil(p[0],ys,yukari?vy:-vy*.45,yukari?9:6);}
    }
    onceki=p;
    if(t>TG0&&(p[0]*U+cx>W+U*.3||p[1]*U+cy>H+U*.3))yok=true;
  }
  var tohum=7;function rast(){tohum=(tohum*16807)%2147483647;return tohum/2147483647;}
  function sacil(x,y,vy,n){for(var k=0;k<n;k++)damla.push({x:x+(rast()-.5)*.16,y:y,vx:(rast()-.5)*1.5+VL[0]*.22,vy:vy*(.35+rast()*.5),r:.012+rast()*.02});}
  function fizik(t,dt){
    var adim=Math.max(1,Math.min(6,Math.round(dt*120))),e=dt/adim,k,s,d;
    for(s=0;s<adim;s++){
      for(k=0;k<=N;k++)v[k]+=e*(-22*h[k]-1.5*v[k]+800*((h[k-1]==null?h[k]:h[k-1])+(h[k+1]==null?h[k]:h[k+1])-2*h[k]));
      for(k=0;k<=N;k++)h[k]+=e*v[k];
      egimV+=e*(-30*egim-1.1*egimV);egim+=e*egimV;
    }
    for(k=damla.length-1;k>=0;k--){d=damla[k];d.vy+=G*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;
      if(d.vy>0&&Math.abs(d.x)<RS*.98&&d.y>yuzeyX(d.x,t)&&d.x*d.x+d.y*d.y<RS*RS){vur(d.x,d.r*9,.05);damla.splice(k,1);}
      else if(d.y*U+cy>H+20)damla.splice(k,1);}
    if(!yok)yuru(t,dt);
  }
  function balikCiz(renk,kenar,olcek){
    var EN=[0,.105,.15,.135,.09,.042],P=[],sol=[],sag=[],k,a,b,d,dx,dy,l,w,sal,p,n,m;
    for(k=0;k<7;k++){ // omurga + kuyruk çırpması
      a=om[Math.max(0,k-1)];b=om[Math.min(6,k+1)];dx=b[0]-a[0];dy=b[1]-a[1];l=Math.hypot(dx,dy)||1;
      sal=az?0:.05*Math.pow(k/6,1.8)*Math.sin(kuy-k*.75);
      P.push([om[k][0]-dy/l*sal,om[k][1]+dx/l*sal,-dy/l,dx/l]);
    }
    sol.push([P[0][0]+P[0][3]*.02,P[0][1]-P[0][2]*.02]);
    for(k=1;k<6;k++){p=P[k];w=EN[k]*BOY*olcek;sol.push([p[0]+p[2]*w,p[1]+p[3]*w]);sag.unshift([p[0]-p[2]*w,p[1]-p[3]*w]);}
    p=P[6];d=P[5];w=.23*BOY*olcek;
    sol.push([p[0]+p[2]*w,p[1]+p[3]*w],[d[0]+(p[0]-d[0])*.5,d[1]+(p[1]-d[1])*.5],[p[0]-p[2]*w,p[1]-p[3]*w]);
    sol=sol.concat(sag);n=sol.length;
    c.beginPath();
    for(k=0;k<n;k++){a=sol[k];b=sol[(k+1)%n];m=[cx+(a[0]+b[0])/2*U,cy+(a[1]+b[1])/2*U];
      if(!k)c.moveTo(m[0],m[1]);else c.quadraticCurveTo(cx+a[0]*U,cy+a[1]*U,m[0],m[1]);}
    a=sol[0];b=sol[1];c.quadraticCurveTo(cx+a[0]*U,cy+a[1]*U,cx+(a[0]+b[0])/2*U,cy+(a[1]+b[1])/2*U);c.closePath();
    if(kenar){c.lineJoin='round';c.strokeStyle=kenar;c.lineWidth=.034*U;c.stroke();}
    c.fillStyle=renk;c.fill();
  }
  function ciz(t){
    var k,d,on,ol,var_=!yok&&!(az&&t>=9);
    if(!W)return;
    c.clearRect(0,0,W,H);
    // derinlik: turun alt yarısında balık rakamın önünde, üst yarısında arkasında
    on=(t>=T1||(giris&&t<TE))?1:Math.sin(F0+t*OM);derin+=(on-derin)*.2;if(az)derin=1;ol=1+.1*derin;
    // 1. su üstü: kağıt rengi rakam ve balık (su bunların üstünü örter)
    sayiCiz(kagit,0);
    if(var_)balikCiz(kagit,0,ol);
    // 2. su ve içindekiler
    c.save();c.beginPath();c.arc(cx,cy,RS*U,0,2*PI);c.clip();
    suYolu(t);c.fillStyle=buz;c.fill();c.clip();
    if(var_&&derin<0)balikCiz(kahve,0,ol);
    sayiCiz(kahve,-.035*U+egim*U*.5,var_&&derin<0?buz:0);
    if(var_&&derin>=0)balikCiz(kahve,buz,ol);
    c.restore();
    // 3. kavanoz: ağzı üstte açık halka, hiç kapanmaz
    c.beginPath();c.arc(cx,cy,RC*U,-PI/2+AGIZ,-PI/2-AGIZ+2*PI);c.lineWidth=KAL*U;c.lineCap='butt';c.strokeStyle=kagit;c.stroke();
    c.fillStyle=buz;
    for(k=0;k<damla.length;k++){d=damla[k];c.beginPath();c.arc(cx+d.x*U,cy+d.y*U,d.r*U,0,2*PI);c.fill();}
  }
  function durum(t){
    var s=Math.floor(t),a=t<8?0:t<12?((az?t>=9:(yok&&t>=9)||t>=9.6)?2:1):3;
    if(s!==sn){
      sn=s;yazi=s<60?String(s):Math.floor(s/60)+'.'+('0'+s%60).slice(-2);fs=0;
      saat.textContent=s<60?s+' saniye':Math.floor(s/60)+' dakika '+s%60+' saniye';
      if(!az&&s>0)vur(0,-.1,.3);
    }
    if(a!==asama){
      asama=a;soz.textContent=SOZ[a];
      if(!az&&soz.animate&&a)soz.animate([{opacity:0,transform:'translateY(.45em)'},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.2,.9,.25,1)'});
      dugme.classList.toggle('acik',a===3);
    }
  }
  function kare(simdi){
    raf=0;if(!kosuyor)return;
    var t=zaman(),dt=Math.min(.05,Math.max(.001,(simdi-sonKare)/1000));sonKare=simdi;
    durum(t);fizik(t,dt);ciz(t);
    raf=requestAnimationFrame(kare);
  }
  function tik(){ // az hareket: saniyede bir durağan kare
    clearTimeout(zt);var t=zaman();durum(t);ciz(t);
    if(kosuyor&&!sabit)zt=setTimeout(tik,1000-(t*1000)%1000+8);
  }
  function baslat(){
    if(kosuyor||document.hidden||!gorunur)return;
    kosuyor=true;bas=performance.now();sonKare=bas;
    if(az)tik();else if(!raf)raf=requestAnimationFrame(kare);
  }
  function durdur(){
    if(!kosuyor)return;
    birikmis+=performance.now()-bas;kosuyor=false;cancelAnimationFrame(raf);raf=0;clearTimeout(zt);
  }
  function sifirla(yeniden){
    birikmis=0;bas=performance.now();sn=-1;asama=-1;yok=false;damla=[];giris=!!yeniden&&!az;derin=1;tohum=7;
    if(!giris){egim=egimV=0;for(i=0;i<=N;i++){h[i]=0;v[i]=0;}}
    dizil(az?2.6:0);
  }
  dugme.addEventListener('click',function(){
    sifirla(true);durum(0);ciz(0);
    try{soz.focus({preventScroll:true});}catch(e){}
    if(az)tik();
  });
  document.addEventListener('visibilitychange',function(){if(document.hidden)durdur();else baslat();});
  if('ResizeObserver' in window)new ResizeObserver(function(){olc();if(!kosuyor||az)ciz(zaman());}).observe(kok);
  else addEventListener('resize',function(){olc();ciz(zaman());});
  olc();sifirla(false);
  if(sabit){yok=true;durum(12);ciz(12);}
  else{durum(0);ciz(0);arac.gor(kap,function(){gorunur=true;baslat();},function(){gorunur=false;durdur();},.5);}
  if(document.fonts&&document.fonts.load)document.fonts.load('600 80px Geist').then(function(){fs=0;if(!kosuyor||az)ciz(zaman());});

  // yazının sonu: sayfada geçen süre, kutunun hemen önünde
  var kutu=document.querySelector('.yz-kutu'),son,acik=0,gs=document.hidden?0:performance.now(),st=0;
  if(!kutu)return;
  son=document.createElement('p');son.className='dn-sayac-son';kutu.parentNode.insertBefore(son,kutu);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){acik+=performance.now()-gs;}else gs=performance.now();
  });
  function sonYaz(){
    var s=sabit?72:Math.floor((acik+(document.hidden?0:performance.now()-gs)+(sonYaz.ilk||0))/1000),d=Math.floor(s/60),k=s%60;
    son.textContent='Burada '+(d?d+' dakika'+(k?' '+k+' saniye':''):k+' saniye')+' kaldınız. Rivayete göre bu sürede '+arac.tr(Math.floor(s/8))+' kez sıkılmanız gerekiyordu.';
  }
  sonYaz.ilk=document.hidden?0:gs; // betik çalışana kadar geçen süre de sayılır
  sonYaz();
  if(!sabit)arac.gor(son,function(){clearInterval(st);sonYaz();st=setInterval(sonYaz,1000);},function(){clearInterval(st);},0);
});})();
