// İki haftalık program. Her şey kurgusal; tarihler ziyaretçinin bugününden hesaplanır.

export const AKSAMLAR = [
  { id: 'dort-el', tur: 'konser', ad: 'Dört el piyano', dk: 65, sahne: 'piyano',
    soz: 'Tek piyano, iki kişi. Pedal için kibarca kavga edilir.' },
  { id: 'sessiz-film', tur: 'film', ad: 'Sessiz film, canlı müzik', dk: 80, sahne: 'sessiz',
    soz: 'Film susar, müzisyen konuşur. Mısır serbest, hışırtı değil.' },
  { id: 'makas', tur: 'atölye', ad: 'Makas, tutkal, afiş', dk: 90, sahne: 'kolaj',
    soz: 'Kesip yapıştırıyoruz. Makas bizden, fikir sizden.' },
  { id: 'kent-sesi', tur: 'söyleşi', ad: 'Kentte ses ve sessizlik', dk: 70, sahne: 'soylesi',
    soz: 'Korna, martı, asansör müziği. Hangisi kalsın, onu konuşuyoruz.' },
  { id: 'koro', tur: 'konser', ad: 'Mahalle korosu', dk: 60, sahne: 'koro',
    soz: 'Yan apartmandaki ses bu akşam sahnede. Detone olan affedilir.' },
  { id: 'belgesel', tur: 'film', ad: 'Kısa belgeseller', dk: 85, sahne: 'belgesel',
    soz: 'Kısa filmler arka arkaya. Sıkılan, sıradakini bekler.' },
  { id: 'dortlu', tur: 'açık prova', ad: 'Yaylı dörtlüsü provada', dk: 75, sahne: 'dortlu',
    soz: 'Yanlış notalar dahil. En güzel yerinde durup baştan alırlar.' },
  { id: 'afis-dili', tur: 'söyleşi', ad: 'Basılı afişin dili', dk: 65, sahne: 'afisler',
    soz: 'Duvardaki afiş insanı neden durdurur? Büyük puntoyla anlatıyoruz.' },
  { id: 'defter', tur: 'atölye', ad: 'İğne, iplik, defter', dk: 95, sahne: 'defter',
    soz: 'Kendi defterinizi dikersiniz. İlk sayfaya ne yazılacağı size kalmış.' },
  { id: 'uzun-plan', tur: 'film', ad: 'Uzun planlar gecesi', dk: 75, sahne: 'uzunplan',
    soz: 'Kamera kesmiyor, biz de bölmüyoruz. Telefon cepte kalır.' },
  { id: 'vurmali', tur: 'konser', ad: 'Vurmalılar ve nefes', dk: 70, sahne: 'vurmali',
    soz: 'Davul sorar, flüt cevap verir. Ayak kendiliğinden tempo tutar.' },
  { id: 'isik', tur: 'açık prova', ad: 'Işık provası', dk: 60, sahne: 'isik',
    soz: 'Bu akşam başrol projektörlerde. Biz yalnız düğmeye basıyoruz.' },
  { id: 'linol', tur: 'atölye', ad: 'Linol baskı', dk: 100, sahne: 'baski',
    soz: 'Oyup basıyoruz. Önlük verilir, mürekkep yine de bulaşır.' },
  { id: 'gece-acik', tur: 'söyleşi', ad: 'Gece açık yerler', dk: 70, sahne: 'gece',
    soz: 'Fırın, nöbetçi eczane, çay ocağı. Gece kimin omzunda, onu konuşuyoruz.' },
];

const GUN = 86400000;

// Bugünün yerel gün sayısı: liste her gün bir akşam ilerler.
function gunSayisi(d) {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / GUN);
}

// Bugünden başlayan on dört akşam; ilk sıradaki "bu akşam".
export function programKur(simdi = new Date()) {
  const bas = ((gunSayisi(simdi) % AKSAMLAR.length) + AKSAMLAR.length) % AKSAMLAR.length;
  const kisa = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' });
  const uzun = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' });
  const ay = new Intl.DateTimeFormat('tr-TR', { month: 'long' });
  const ayKisa = new Intl.DateTimeFormat('tr-TR', { month: 'short' });
  const liste = [];
  for (let i = 0; i < AKSAMLAR.length; i++) {
    const a = AKSAMLAR[(bas + i) % AKSAMLAR.length];
    const t = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + i, 19, 30, 0, 0);
    liste.push({
      ...a,
      sira: i,
      baslangic: t,
      bitis: new Date(t.getTime() + a.dk * 60000),
      gun: t.getDate(),
      gunAdiKisa: kisa.format(t).replace('.', ''),
      gunAdi: uzun.format(t),
      ay: ay.format(t),
      ayKisa: ayKisa.format(t).replace('.', ''),
      ne: i === 0 ? 'Bu akşam' : i === 1 ? 'Yarın akşam' : uzun.format(t),
    });
  }
  return liste;
}

const iki = (n) => String(n).padStart(2, '0');
const yerel = (d) =>
  `${d.getFullYear()}${iki(d.getMonth() + 1)}${iki(d.getDate())}T${iki(d.getHours())}${iki(d.getMinutes())}00`;
const utc = (d) =>
  `${d.getUTCFullYear()}${iki(d.getUTCMonth() + 1)}${iki(d.getUTCDate())}T${iki(d.getUTCHours())}${iki(d.getUTCMinutes())}${iki(d.getUTCSeconds())}Z`;
const kacis = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// 75 sekizliyi geçen satırı katla (RFC 5545)
function katla(satir) {
  const enc = new TextEncoder();
  if (enc.encode(satir).length <= 75) return satir;
  const parca = [];
  let simdiki = '';
  for (const h of satir) {
    if (enc.encode(simdiki + h).length > (parca.length ? 74 : 75)) {
      parca.push(simdiki);
      simdiki = h;
    } else simdiki += h;
  }
  parca.push(simdiki);
  return parca.join('\r\n ');
}

export function icsUret(a) {
  const satirlar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yedi Bucuk//Kurgusal Program//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:yedibucuk-${a.id}-${yerel(a.baslangic)}@kurgusal.invalid`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${yerel(a.baslangic)}`,
    `DTEND:${yerel(a.bitis)}`,
    `SUMMARY:${kacis(`Yedi Buçuk: ${a.ad}`)}`,
    `DESCRIPTION:${kacis(`${a.soz} (${a.tur}, ${a.dk} dk) Kurgusal etkinlik: stüdyo denemesi.`)}`,
    'LOCATION:Yedi Buçuk (kurgusal sahne)',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return satirlar.map(katla).join('\r\n') + '\r\n';
}

export function indir(blob, ad) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function icsIndir(a) {
  indir(new Blob([icsUret(a)], { type: 'text/calendar;charset=utf-8' }), `yedi-bucuk-${a.id}.ics`);
}
