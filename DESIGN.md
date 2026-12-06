# Cold Open Studio · site v4 · tasarım kararları

Plan `STORYBOARD.md`. Burası yalnız v4'te alınan kararlar.

**Sıra ve plakalar.** Kahve (açılış) · buz (jenerik) · kahve2 (işler) · petrol (altı iş) · kağıt (kimlik) · kahve (kapı) · buz (kapanış). Her geçiş ya halka deliğinden ya düz kesim. Renkler: kahve #1B1714 / #26211D, kağıt #E8E6DF, petrol #256560, buz #BFE8EE, mono gri #B2AFA9.

**Hareket.** Aynı anda en çok iki şey oynar. Açılış perdesi `mask: radial-gradient`, kapı geçişleri `clip-path: circle()`. Pin yok: geçişler 230svh yüksekliğindeki bir alanın içinde CSS sticky sahne, ScrollTrigger yalnız ilerlemeyi okuyor. Büyük alanda `mix-blend-mode` ya da `backdrop-filter` yok, canvas yok, harf harf animasyon yok.

**Yazı.** Geist (gövde, başlık) ve Geist Mono (künye), yerel woff2. Ölçek: d0 `clamp(60px,.244rem+14.38vw,280px)`, d1 `…7.58vw`, d2 `…6.01vw`, t1, g, m. Başlıklarda `text-wrap: balance`. Büyük harf dönüşümü yok.

**Tür seçimi.** Üç tür (restoran, konaklama, emlak ve proje). Dönme seçim sayılmaz. Tıklanınca kilitlenir, künye, WhatsApp önizlemesi ve bağlantısı, İşler sırası türe göre değişir.

**Video politikası.** Telefonda aynı anda tek video, masaüstünde en çok iki. Ekrana 100% yaklaşınca yüklenir, %25 görününce oynar. Poster ekrana yaklaşınca yüklenir (ilk poster hariç). Sakin kip (`?sabit=1`, azaltılmış hareket, veri tasarrufu): mp4 hiç istenmez, yalnız poster. "Videoları durdur" düğmesi hepsini durdurur. Telefonda düğme yuvarlak simge (II / oynat), erişilebilir adı metindir.

**Kanıt penceresi.** Masaüstünde 5 sütun sticky 4:5 pencere, satır ortadaki banda girince ya da üstüne gelince kanıt değişir. Telefonda JS kanıtı satırın altına taşır, JS yoksa hepsi akışta.

**Maketler.** Sekiz nesne boş ham çekimden. Logo CSS bindirmesi yer tutucu, bitmiş görsel gelince kalkar. Her karede "maket" etiketi.

**Üst şerit.** Plakaya göre renk ve arka plan değişir (açık plakada kahve yazı). Telefonda logo 18 px, menü tek satır.

**Dokunulmazlar korundu.** Durdur düğmesi, sakin kip, klavye (atla bağlantısı, `main tabindex=-1`, `:focus-visible`), `nojs` ve `js` sınıfları, açılış güvenlik ağı, #hash ve kaydırma ile açılış atlama, `noindex`, 404 metni, `scrollRestoration='manual'`, 900 px eşiği, 44 px dokunma hedefi.
