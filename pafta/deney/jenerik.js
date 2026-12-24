/* jenerik: bitiş jeneriği gerçek süresiyle akar, okur dayanamayıp atlar (24 Ara 2026).
   Tek şerit: ilk kare soru ya da sonuç, altında liste. Süreler saniye, ortanca. */
(function () {
  'use strict';
  if (!window.Deney) return;
  var UZUN = 343; // çizginin tam boyu 2020’ler
  var ON = { // süre, satır, sonuna kadar izleyene
    1930: [25, 10, 'Paltonuzu bile giyemediniz.'],
    1960: [34, 14, 'Palto tamam, atkı yarım.'],
    1990: [240, 69, 'Işıklar yandı, siz hala oturuyorsunuz.'],
    2020: [343, 159, 'Salonda bir siz kaldınız.']
  };
  // görev|karşılık, hepsi temsili; * uzun jeneriklerde yeni bölüm
  var LISTE = 'Yönetmen|Karar veren;Senaryo|Dördüncü taslak;*Görüntü|Pencere ışığı;Ses|Klimayı kapatan;Işık|Güneş, 16.40’a kadar;*Kurgu|Salı gecesi;Kurgu, yeniden|Çarşamba gecesi;*Kostüm|Kendi ceketi;Köpek|Kendisi;Çay|Hiç bitmedi;*Müzik|Islıkla anlatılan;Dekor|Zaten oradaydı;*Kablo toplayan|Akşam ekibi;Kabloyu yeniden dağıtan|Sabah ekibi;*Yönetmen yardımcısı|Telefona bakan;İkinci yönetmen yardımcısı|Telefonu bulan;Devamlılık|Bardağın yerini bilen;Klaket|Parmağına dikkat eden;*Yapım amiri|Kahvaltıyı ayarlayan;Yapım asistanı|Kahvaltıyı taşıyan;Set amiri|Herkesi bekleyen;*Mekan sorumlusu|Anahtarı bulan;Mekan sahibi|Bir saat sanmıştı;Komşu|Merak edip bakan;*Oyuncu seçimi|İlk gelen;Figüran|Yoldan geçen;İkinci figüran|Yine aynı kişi;Arkadan geçen|Haberi yoktu;Yeniden arkadan geçen|Haberi vardı;*Kamera operatörü|Nefesini tutan;Kamera asistanı|Yedek pili getiren;Netlik|Bir adım geri;Şaryo|Ofis sandalyesi;Vinç|Merdiven;*Işık şefi|Perdeyi çeken;Işık asistanı|Perdeyi açan;Elektrik|Uzatma kablosu;Sigorta|İki kez attı;Jeneratör|Sessiz değildi;Reflektör|Beyaz karton;*Ses kaydı|Bir kamyon geçti;Ses kaydı, yeniden|Bir kamyon daha;Boom operatörü|Kadraja girmeyen;Oda sesi|Buzdolabı;*Telsiz|Üçüncü kanal;Öteki telsiz|Dördüncü kanal;*Sanat yönetmeni|Vazoyu çeviren;Sanat asistanı|Vazoyu geri çeviren;Aksesuar|Evden getirilen;Çiçek|Dört gün dayandı;*Makyaj|On dakika dendi;Saç|Kırk dakika sürdü;Terzi|Çengelli iğne;Ütü|Fişte kalmadı, bakıldı;*Yemek|Mercimek çorbası;Yemek, ikinci gün|Yine mercimek;Şoför|Kestirmeyi bilen;Kestirme|Yirmi dakika uzun;*Hava durumu|Parçalı bulutlu dendi;Yağmur|Gerçek;Şemsiye|Kameraya tutulan;*Laboratuvar|Işığı açmayın;Kurgu asistanı|Dosyayı bulan;Dosya adı|Son hali;Dosya adı, yeniden|Son hali 2;Dosya adı, üçüncü kez|Son hali gerçekten son;*Renk|Biraz daha sıcak;Renk, yeniden|O kadar da değil;*Muhasebe|Fişi soran;Fiş|Cepte yıkandı;Yürütücü yapımcı|Toplantıdan bağlanan;Ortak yapımcı|Sesi kapalı;Yardımcı yapımcı|Sesiniz kapalı diyen;Toplantı|E-posta olabilirdi;Toplantı notu|Toplantı yapıldı;Geri bildirim|Güzel ama;Geri bildirim, yeniden|Bir şey eksik;Eksik olan|Bulunamadı;Görsel efekt şefi|Yeşil perdeyi isteyen;Görsel efekt|Yeşil perdeyi silen;Yeşil perde|Kırışık;Yeşil kazak|Değiştirildi;Kablo silme|Toplanmayan kablo;Tabela silme|Karşı dükkan;Gökyüzü değiştirme|Biraz daha mavi;Kalabalık çoğaltma|Aynı on iki kişi;Üç boyutlu modelleme|Bir sandalye;Kaplama|Sandalyenin kumaşı;Dijital ışık|Sandalyenin gölgesi;Su simülasyonu|Bir bardak;Hareket yakalama|Kırk beyaz nokta;Takip noktası|Bantla tutturuldu;Çıktı alma|Gece yarısı başladı;Çıktı alma, yeniden|Sabah yine başladı;Çıktı nöbeti|Uyuyakalan;Veri yönetimi|Üç disk;Yedekleme|Dördüncü disk;Yedeğin yedeği|Çekmecede;Bilgi işlem|Kapatıp açan;Şifre|Kimse hatırlamadı;Dosya gönderimi|Ek unutuldu;Dosya gönderimi, yeniden|Ek burada;Sürüm takibi|On yedinci sürüm;Seçilen sürüm|Birincisi;Onay|Cuma akşamı;Son onay|Pazartesi sabahı;Dikey kurgu|Yanları kesilen;Kare kurgu|Üstü de kesilen;Kısa sürüm|Altı saniye;Daha kısa sürüm|Yalnız adı;Ses tasarımı|Kapı gıcırtısı;Ayak sesi|Dar koridor;Yağmur sesi|Kızaran patates;Kar sesi|Nişasta paketi;At sesi|Hindistan cevizi;Kapı sesi|Başka kapı;Ses miksajı|Müziği kısan;Ses miksajı, yeniden|Müziği açan;Özgün müzik|Bir gecede;Müzik seçimi|Kırk yedinci parça;Seslendirme|Ilık su;Dublör|Merdivenden inen;Dublörün dublörü|Asansörle inen;Koreografi|İki adım sağa;Kedi|Kadraja kendi girdi;Köpek eğitmeni|Köpeğin eğittiği;Havadan çekim|Rüzgarı bekleyen;Rüzgarlık|Kedi sandılar;Hafıza kartı|Silinmedi, neyse ki;Pil sorumlusu|Cebinde ısıtan;Set marangozu|Masanın ayağını kısaltan;Set marangozu, yeniden|Altına peçete koyan;Zemin işareti|Kumaş bant;Zemin işareti, yeniden|Daha çok bant;Eldiven|Teki;Kayıp eşya|Öteki teki;Set fotoğrafı|Arkada kalan;Kamera arkası|Onun da arkası;Altyazı|İki satırı geçmeyen;Çeviri|Kelimesi kelimesine değil;Sesli betimleme|Kapı açılır;Yazı tipi|Üç toplantı;Harf aralığı|Kimse fark etmedi;Afiş|Logosu büyütülen;Afiş, yeniden|Logosu küçültülen;Fragman|En güzel üç sahne;Hukuk|Virgülü soran;Virgül|Yerinde kaldı;Bütçe|Yuvarlanan;Fatura|Yolda;Stajyer|Aslında her şey;İkinci stajyer|Birinciyi arayan;Test izleyicisi|Yönetmenin kuzeni;Alkış|Birinin başlatması gerekti;Patlamış mısır|Fragmanda bitti;Teşekkürler|Alt komşu;Ayrıca teşekkürler|Üst komşu;Jenerik dizgisi|Bu satır;Jenerik sonrası sahne|Yok'.split(';');

  Deney.tanit('jenerik', function (kok, arac) {
    var bul = function (s) { return kok.querySelector(s); };
    var bant = bul('.j-bant'), soz = bul('.j-soz'), liste = bul('.j-liste'), sure = bul('.j-sure'), cizgi = bul('.j-cizgi'), atla = bul('.j-atla');
    var on = [].slice.call(kok.querySelectorAll('.j-on button'));
    // evre: '' durur, ak akar, sar hızla kaçar, bos boş perde, gel söz yerine oturur
    var d = { evre: '', x: 0, p: 0, T: 0, yil: 0, kalan: 0, raf: 0, son: 0, gor: false };

    function saat(n) { return Math.floor(n / 60) + '.' + ('0' + n % 60).slice(-2); }
    function soyle(n) {
      var m = Math.floor(n / 60), s = n % 60;
      return (m ? m + '\u00a0dakika' : '') + (m && s ? ' ' : '') + (s ? s + '\u00a0saniye' : '');
    }
    function yaz(a, b) { soz.children[0].textContent = a; soz.children[1].textContent = b || ''; }
    function yer(p) { bant.style.transform = 'translate3d(0,' + (-100 * p).toFixed(4) + '%,0)'; }
    function kalanYaz(n) { if (n !== d.kalan || !sure.textContent) { d.kalan = n; sure.textContent = saat(n); } }
    function cizgiYaz(s) { cizgi.style.transform = 'scaleX(' + (s / UZUN).toFixed(5) + ')'; }

    function dizgi(yil, en) {
      var n = ON[yil][1], h = '', onceki = 0, i, c, a, r;
      for (i = 0; i < Math.min(n, en || n); i++) {
        c = yil !== 2020 || en ? 1 : i < 10 ? 1 : i < 70 ? 2 : i < 115 ? 3 : 4; // sona doğru küçülür
        a = LISTE[i].charAt(0) === '*'; r = LISTE[i].slice(a ? 1 : 0).split('|');
        if (c !== onceki) h += (onceki ? '</dl>' : '') + '<dl class="j-b' + c + '">';
        onceki = c;
        h += '<div' + (a && n > 60 && c < 3 && !en ? ' class="a"' : '') + '><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
      }
      h += '</dl>';
      if (!en || n < en) h += '<dl class="j-son' + (n > 60 ? ' j-uzun' : '') + '"><div><dt>İzleyici</dt><dd>Siz</dd></div></dl>';
      liste.innerHTML = h;
    }

    function bas(yil) { // seçilen on yıl basılı kalır
      d.yil = yil; d.T = ON[yil][0];
      on.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.yil === yil)); });
      kalanYaz(d.T); kok.classList.add('akar');
    }
    function kapat() { // atla düğmesi giderken odak ortada kalmasın
      var o = document.activeElement === atla;
      kok.classList.remove('akar');
      if (o) on.forEach(function (b) { if (+b.dataset.yil === d.yil) b.focus({ preventScroll: true }); });
    }
    function gec(evre) { d.evre = evre; d.x = 0; yurut(); }
    function akit() { dizgi(d.yil); yer(0); gec('ak'); }
    function sonuc(a, b) { liste.textContent = ''; yaz(a, b); gec('gel'); }

    function sec(yil) {
      var ortada = d.evre === 'ak' || d.evre === 'sar';
      bas(yil);
      if (arac.az) { // akış yok: ilk on iki satır durur
        dizgi(yil, 12); yaz('Bu jenerik ' + soyle(d.T) + ' sürüyor.');
        bant.className = 'j-bant dur'; bant.style.transform = 'none'; cizgiYaz(d.T);
        return;
      }
      cizgiYaz(0);
      if (ortada) { d.son1 = null; kac(.5); } else { soz.children[1].style.transform = ''; akit(); }
    }
    function kac(ms) { d.p0 = d.p; d.sarS = ms; gec('sar'); }

    function atlaBas() {
      if (arac.az) {
        kapat(); liste.textContent = ''; bant.className = 'j-bant';
        yaz(soyle(d.T) + ' kazandınız.', 'Ne yapacaksınız?');
        return;
      }
      if (d.evre !== 'ak') return;
      kapat();
      d.son1 = [soyle(d.kalan) + ' kazandınız.', 'Ne yapacaksınız?'];
      kac(.8 + .55 * (1 - d.p) * d.T / UZUN);
    }

    function yay(x) { return x >= 1.25 ? 0 : Math.exp(-6.6 * x) * Math.cos(5.2 * x); } // ağır iner, bir kez taşar
    function kare(z) {
      d.raf = 0;
      if (!d.evre || !d.gor) return;
      var dt = (z - d.son) / 1000, s;
      d.son = z;
      if (dt < 0 || dt > .4) dt = 0; // sekme gizliyken süre işlemez
      d.x += dt;
      if (d.evre === 'ak') {
        d.p = Math.min(1, d.x / d.T); yer(d.p);
        s = Math.max(0, d.T - d.x);
        kalanYaz(Math.ceil(s)); cizgiYaz(s * (1 - Math.exp(-6 * d.x)));
        if (s === 0) { kapat(); d.son1 = ['Bitti.', ON[d.yil][2]]; gec('bos'); return; }
      } else if (d.evre === 'sar') { // akış hızından başlar, ivmelenir
        s = Math.min(1, d.x / d.sarS);
        var h = d.sarS / d.T;
        d.p = Math.min(1, d.p0 + h * s + Math.max(0, 1 - d.p0 - h) * s * s * s); yer(d.p);
        if (s === 1) {
          if (d.son1) sonuc(d.son1[0], d.son1[1]); else { yaz(''); akit(); }
          return;
        }
      } else if (d.evre === 'bos') {
        if (d.x > .7) { sonuc(d.son1[0], d.son1[1]); return; }
      } else if (d.evre === 'gel') {
        yer(-yay(d.x)); soz.children[1].style.transform = 'translateY(' + (100 * (d.x < .34 ? 1 : yay(d.x - .34))).toFixed(3) + 'cqh)';
        if (d.x > 1.7) { d.evre = ''; return; }
      }
      d.raf = requestAnimationFrame(kare);
    }
    function yurut() { if (!d.raf && d.evre && d.gor) { d.son = performance.now(); d.raf = requestAnimationFrame(kare); } }

    on.forEach(function (b) { b.addEventListener('click', function () { sec(+b.dataset.yil); }); });
    atla.addEventListener('click', atlaBas);
    arac.gor(bul('.j-perde'), function () { d.gor = true; yurut(); }, function () { d.gor = false; }, .2);

    if (arac.sabit) { // 1930’lar, akışın ortası
      bas(1930); dizgi(1930); yer(.5); kalanYaz(13); cizgiYaz(12.5);
    }
  });
})();
