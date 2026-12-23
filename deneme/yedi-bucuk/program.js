// Yedi Buçuk — 14 akşamlık kurgusal kültür merkezi kış programı
// Aynı 8 geometrik biçim, her akşam yeni bir baskı afişine dönüşür.

export const INKS = {
  paper: '#F4F3EE',
  ink: '#121212',
  red: '#DF331F',
  blue: '#1346C9',
  yellow: '#F2C412',
  green: '#0F7A48',
};

export const TYPES = [
  { id: 'tumu', label: 'Tümü' },
  { id: 'konser', label: 'Konser' },
  { id: 'film', label: 'Film' },
  { id: 'atolye', label: 'Atölye' },
  { id: 'soylesi', label: 'Söyleşi' },
  { id: 'prova', label: 'Açık prova' },
];

export const TYPE_LABELS = {
  konser: 'Konser',
  film: 'Film',
  atolye: 'Atölye',
  soylesi: 'Söyleşi',
  prova: 'Açık prova',
};

const WEEKDAYS_LONG = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

const WEEKDAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const ORDINALS = [
  'birinci akşam',
  'ikinci akşam',
  'üçüncü akşam',
  'dördüncü akşam',
  'beşinci akşam',
  'altıncı akşam',
  'yedinci akşam',
  'sekizinci akşam',
  'dokuzuncu akşam',
  'onuncu akşam',
  'on birinci akşam',
  'on ikinci akşam',
  'on üçüncü akşam',
  'on dördüncü akşam',
];

/**
 * Ziyaretçinin bugünkü gününden başlayarak her akşam için gün adı ve sıra üretir.
 * Gerçek takvim tarihi sayfada gösterilmez; yalnızca .ics dosyasında kullanılır.
 */
export function getEveningDateInfo(index, baseDate = new Date()) {
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + index,
    19,
    30,
    0,
    0
  );
  const dow = d.getDay();
  return {
    date: d,
    weekdayLong: WEEKDAYS_LONG[dow],
    weekdayShort: WEEKDAYS_SHORT[dow],
    ordinal: ORDINALS[index],
    dayLine: `${WEEKDAYS_LONG[dow]}, ${ORDINALS[index]}`,
  };
}

/**
 * Her şekil şu alanları taşır (0..1 normalize grafik sahası):
 * x, y: merkez konumu (0..1)
 * w, h: genişlik ve yükseklik (sahne genişliğine göre 0..1, böylece w===h tam kare/daire olur)
 * rot: derece cinsinden açı
 * r: köşe yuvarlaklığı (0: keskin köşe, 1: tam daire / kapsül)
 * skew: yamuk / ışık konisi açılımı (-0.8..0.8; 0: dikdörtgen)
 * hollow: dolgu/çizgi oranı (0: tam dolu, 1: yalnız çizgi çerçeve)
 * dash: kesik çizgi açıklığı (0: sürekli, 1: tamamlanmamış prova çizgisi)
 * c: INKS anahtarı
 */
export const EVENINGS = [
  // 1. KONSER — Dört el piyano
  // Kâğıt zemin · Mürekkep + Kobalt baskın. İki el çiftinin tuş ritmi ve diyagonal gerilim.
  {
    id: 1,
    slug: 'dort-el-piyano',
    type: 'konser',
    title: 'Dört el piyano',
    duration: '65 dk',
    durationMin: 65,
    desc: 'Tek piyanonun başında iki icracı, kısa kış parçalarını ara vermeden çalar. Dinleyici sahnenin etrafına yakın oturur, tuş sesi salona doğrudan yayılır.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.blue },
    clock: { x: 0.06, y: 0.19, size: 0.23, align: 'left', color: INKS.ink },
    hands: { x: 0.81, y: 0.19, r: 0.11, color: INKS.blue },
    shapes: [
      { x: 0.20, y: 0.61, w: 0.13, h: 0.56, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.35, y: 0.55, w: 0.13, h: 0.44, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.50, y: 0.67, w: 0.13, h: 0.50, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.65, y: 0.47, w: 0.13, h: 0.48, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.80, y: 0.63, w: 0.13, h: 0.52, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.44, y: 0.34, w: 0.52, h: 0.032, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.57, y: 0.86, w: 0.44, h: 0.032, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.81, y: 0.19, w: 0.22, h: 0.22, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0, c: 'ink' },
    ],
  },

  // 2. FİLM — Sessiz film, canlı müzik
  // Siyah zemin · Krom Sarı ışık konisi + Kâğıt perde + ince yaylı teller.
  {
    id: 2,
    slug: 'sessiz-film-canli-muzik',
    type: 'film',
    title: 'Sessiz film, canlı müzik',
    duration: '80 dk',
    durationMin: 80,
    desc: 'Sözsüz bir siyah beyaz yapım, perdenin yanında kurulan yaylı eşlikle gösterilir. Görüntü hızlandıkça ses de o an salonda yeniden kurulur.',
    palette: { bg: INKS.ink, fg: INKS.paper, muted: '#B5B3AA', accent: INKS.yellow },
    clock: { x: 0.94, y: 0.19, size: 0.22, align: 'right', color: INKS.paper },
    hands: { x: 0.18, y: 0.20, r: 0.095, color: INKS.ink },
    shapes: [
      { x: 0.18, y: 0.20, w: 0.20, h: 0.20, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.48, y: 0.54, w: 0.62, h: 0.52, rot: -26, r: 0, skew: 0.62, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.72, y: 0.62, w: 0.36, h: 0.52, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.72, y: 0.62, w: 0.26, h: 0.36, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0, c: 'ink' },
      { x: 0.34, y: 0.79, w: 0.54, h: 0.016, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.30, y: 0.84, w: 0.46, h: 0.016, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.38, y: 0.89, w: 0.50, h: 0.016, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.17, y: 0.55, w: 0.09, h: 0.32, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
    ],
  },

  // 3. ATÖLYE — Kesme kâğıt atölyesi
  // Kâğıt zemin · Orman Yeşili + Vermilyon kesme parçalar elle masaya yerleşmiş gibi.
  {
    id: 3,
    slug: 'kesme-kagit-atolyesi',
    type: 'atolye',
    title: 'Kesme kâğıt atölyesi',
    duration: '90 dk',
    durationMin: 90,
    desc: 'Makas, renkli kâğıt ve yapıştırıcıyla tek renkli küçük afişler hazırlanır. Önceden çizim bilmek gerekmez; bütün malzeme masada hazır bekler.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.green },
    clock: { x: 0.06, y: 0.88, size: 0.22, align: 'left', color: INKS.ink },
    hands: { x: 0.78, y: 0.80, r: 0.105, color: INKS.paper },
    shapes: [
      { x: 0.27, y: 0.31, w: 0.34, h: 0.34, rot: -4, r: 0, skew: 0, hollow: 0, dash: 0, c: 'green' },
      { x: 0.65, y: 0.27, w: 0.30, h: 0.30, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.56, y: 0.55, w: 0.36, h: 0.20, rot: 6, r: 0, skew: -0.18, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.24, y: 0.60, w: 0.26, h: 0.16, rot: -10, r: 0.45, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.83, y: 0.52, w: 0.15, h: 0.30, rot: -3, r: 0, skew: 0, hollow: 0, dash: 0, c: 'green' },
      { x: 0.78, y: 0.80, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.46, y: 0.33, w: 0.11, h: 0.11, rot: 14, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.52, y: 0.82, w: 0.18, h: 0.06, rot: -7, r: 0, skew: 0, hollow: 0, dash: 0, c: 'green' },
    ],
  },

  // 4. SÖYLEŞİ — Kentte ses ve sessizlik
  // Kobalt zemin · Solda üst üste ses şeritleri, sağda tek yekpare beyaz sessizlik bloğu.
  {
    id: 4,
    slug: 'kentte-ses-ve-sessizlik',
    type: 'soylesi',
    title: 'Kentte ses ve sessizlik',
    duration: '70 dk',
    durationMin: 70,
    desc: 'Akustik ve mimarlık üzerine iki konuşmacı, günlük kent gürültüsünün mekân duygusunu nasıl değiştirdiğini tartışır. Son bölümde salondan gelen sorularla sohbet açılır.',
    palette: { bg: INKS.blue, fg: INKS.paper, muted: '#C8D6FA', accent: INKS.yellow },
    clock: { x: 0.06, y: 0.18, size: 0.22, align: 'left', color: INKS.paper },
    hands: { x: 0.74, y: 0.54, r: 0.115, color: INKS.blue },
    shapes: [
      { x: 0.26, y: 0.36, w: 0.36, h: 0.075, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.22, y: 0.48, w: 0.28, h: 0.075, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.28, y: 0.60, w: 0.40, h: 0.075, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.23, y: 0.72, w: 0.30, h: 0.075, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.26, y: 0.84, w: 0.36, h: 0.075, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.74, y: 0.54, w: 0.36, h: 0.68, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.52, y: 0.54, w: 0.018, h: 0.68, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.74, y: 0.54, w: 0.26, h: 0.26, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0, c: 'blue' },
    ],
  },

  // 5. KONSER — Mahalle korosu
  // Vermilyon zemin · Çok sesli dairesel koro dizilimi, yükselen armoni.
  {
    id: 5,
    slug: 'mahalle-korosu',
    type: 'konser',
    title: 'Mahalle korosu',
    duration: '60 dk',
    durationMin: 60,
    desc: 'Çevrede yaşayan amatör seslerden oluşan koro, çok sesli halk ezgilerini yalın düzenlemelerle söyler. Kapılar herkese açıktır; son parçaya salon da katılır.',
    palette: { bg: INKS.red, fg: INKS.paper, muted: '#F9CFC8', accent: INKS.yellow },
    clock: { x: 0.94, y: 0.88, size: 0.23, align: 'right', color: INKS.paper },
    hands: { x: 0.25, y: 0.74, r: 0.11, color: INKS.red },
    shapes: [
      { x: 0.22, y: 0.24, w: 0.22, h: 0.22, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.45, y: 0.24, w: 0.18, h: 0.18, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.70, y: 0.24, w: 0.26, h: 0.26, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.34, y: 0.49, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.61, y: 0.50, w: 0.22, h: 0.22, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.84, y: 0.50, w: 0.16, h: 0.16, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.25, y: 0.74, w: 0.28, h: 0.28, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.54, y: 0.74, w: 0.20, h: 0.08, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
    ],
  },

  // 6. FİLM — Kısa belgesel seçkisi
  // Siyah zemin · Üç film karesi şerit hâlinde dizili, Kobalt ışık sütunu ve Vermilyon kayıt noktası.
  {
    id: 6,
    slug: 'kisa-belgesel-seckisi',
    type: 'film',
    title: 'Kısa belgesel seçkisi',
    duration: '85 dk',
    durationMin: 85,
    desc: 'Zanaat, günlük çalışma ve kış mevsimi üzerine üç kısa belgesel art arda izlenir. Gösterimin ardından salonda kısa bir izleyici sohbeti yapılır.',
    palette: { bg: INKS.ink, fg: INKS.paper, muted: '#B5B3AA', accent: INKS.blue },
    clock: { x: 0.06, y: 0.19, size: 0.21, align: 'left', color: INKS.paper },
    hands: { x: 0.22, y: 0.76, r: 0.11, color: INKS.paper },
    shapes: [
      { x: 0.67, y: 0.21, w: 0.44, h: 0.22, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.67, y: 0.49, w: 0.44, h: 0.22, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.67, y: 0.77, w: 0.44, h: 0.22, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.39, y: 0.49, w: 0.04, h: 0.78, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.22, y: 0.45, w: 0.14, h: 0.14, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.22, y: 0.76, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0, c: 'paper' },
      { x: 0.67, y: 0.49, w: 0.24, h: 0.11, rot: 0, r: 0, skew: 0.25, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.22, y: 0.31, w: 0.22, h: 0.022, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
    ],
  },

  // 7. AÇIK PROVA — Yaylı dörtlüsü açık prova
  // Kâğıt zemin · Henüz bitmemiş çizgiler: 4 uzun kesik tel hattı, açık çemberler ve taslak çerçeve.
  {
    id: 7,
    slug: 'yayli-dortlusu-acik-prova',
    type: 'prova',
    title: 'Yaylı dörtlüsü açık prova',
    duration: '75 dk',
    durationMin: 75,
    desc: 'Konser öncesi son çalışma kapılar açıkken yapılır; duraklamalar, tekrarlar ve geçiş düzeltmeleri olduğu gibi duyulur. Bir parçanın sahnede nasıl kurulduğu yakından izlenir.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.blue },
    clock: { x: 0.94, y: 0.18, size: 0.22, align: 'right', color: INKS.blue },
    hands: { x: 0.26, y: 0.24, r: 0.11, color: INKS.red },
    shapes: [
      { x: 0.50, y: 0.42, w: 0.84, h: 0.026, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.85, c: 'ink' },
      { x: 0.50, y: 0.54, w: 0.84, h: 0.026, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.70, c: 'blue' },
      { x: 0.50, y: 0.66, w: 0.84, h: 0.026, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.90, c: 'ink' },
      { x: 0.50, y: 0.78, w: 0.84, h: 0.026, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.65, c: 'blue' },
      { x: 0.26, y: 0.24, w: 0.24, h: 0.24, rot: 12, r: 1, skew: 0, hollow: 1, dash: 0.75, c: 'blue' },
      { x: 0.64, y: 0.60, w: 0.34, h: 0.34, rot: -15, r: 1, skew: 0, hollow: 1, dash: 0.80, c: 'red' },
      { x: 0.34, y: 0.60, w: 0.26, h: 0.44, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.90, c: 'ink' },
      { x: 0.80, y: 0.42, w: 0.10, h: 0.10, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
    ],
  },

  // 8. SÖYLEŞİ — Basılı afişin dili
  // Krom Sarı zemin · İki İsviçre ızgara kütlesi (eski baskı vs ekran) karşı karşıya.
  {
    id: 8,
    slug: 'basili-afisin-dili',
    type: 'soylesi',
    title: 'Basılı afişin dili',
    duration: '65 dk',
    durationMin: 65,
    desc: 'İki grafik tasarımcı, sokakta okunan afişlerde harf boyutu, boşluk ve tek renk kullanımını örnekler üzerinden konuşur. Eski baskı yöntemleriyle bugünün ekranları karşılaştırılır.',
    palette: { bg: INKS.yellow, fg: INKS.ink, muted: '#4A3F06', accent: INKS.red },
    clock: { x: 0.06, y: 0.88, size: 0.23, align: 'left', color: INKS.ink },
    hands: { x: 0.76, y: 0.24, r: 0.11, color: INKS.paper },
    shapes: [
      { x: 0.27, y: 0.41, w: 0.36, h: 0.56, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.27, y: 0.31, w: 0.20, h: 0.10, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.27, y: 0.51, w: 0.20, h: 0.10, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.74, y: 0.62, w: 0.36, h: 0.48, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.74, y: 0.62, w: 0.26, h: 0.36, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0, c: 'ink' },
      { x: 0.76, y: 0.24, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.50, y: 0.41, w: 0.04, h: 0.44, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.50, y: 0.86, w: 0.16, h: 0.05, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'red' },
    ],
  },

  // 9. ATÖLYE — El dikişi defter ciltleme
  // Kâğıt zemin · Katlanmış formalar, ortada Orman Yeşili sırt ve üç keten dikiş hattı.
  {
    id: 9,
    slug: 'el-dikisi-defter-ciltleme',
    type: 'atolye',
    title: 'El dikişi defter ciltleme',
    duration: '95 dk',
    durationMin: 95,
    desc: 'Katlanmış kâğıt tabakaları keten iplikle dikilerek düz açılan ince defterler yapılır. Her katılımcı kendi bağladığı defteri akşam sonunda yanında götürür.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.green },
    clock: { x: 0.94, y: 0.18, size: 0.22, align: 'right', color: INKS.ink },
    hands: { x: 0.22, y: 0.21, r: 0.10, color: INKS.ink },
    shapes: [
      { x: 0.34, y: 0.58, w: 0.34, h: 0.54, rot: -5, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.66, y: 0.58, w: 0.34, h: 0.54, rot: 5, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.50, y: 0.58, w: 0.075, h: 0.60, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'green' },
      { x: 0.50, y: 0.40, w: 0.28, h: 0.028, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.50, y: 0.58, w: 0.28, h: 0.028, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.50, y: 0.76, w: 0.28, h: 0.028, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.22, y: 0.21, w: 0.22, h: 0.22, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0, c: 'green' },
      { x: 0.78, y: 0.88, w: 0.22, h: 0.045, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'green' },
    ],
  },

  // 10. FİLM — Gece yolculuğu, uzun planlar
  // Siyah zemin · Geniş tren penceresi, akan Vermilyon ufuk şeritleri ve geçen sarı ışık.
  {
    id: 10,
    slug: 'gece-yolculugu-uzun-planlar',
    type: 'film',
    title: 'Gece yolculuğu, uzun planlar',
    duration: '75 dk',
    durationMin: 75,
    desc: 'Uzun planlarla ilerleyen bir yolculuk filmi, diyalogdan çok hareket ve ışık değişimiyle kurulur. Salonda cep telefonu ışığı açılmadan, tek parça hâlinde izlenir.',
    palette: { bg: INKS.ink, fg: INKS.paper, muted: '#B5B3AA', accent: INKS.red },
    clock: { x: 0.06, y: 0.19, size: 0.22, align: 'left', color: INKS.paper },
    hands: { x: 0.80, y: 0.19, r: 0.105, color: INKS.red },
    shapes: [
      { x: 0.50, y: 0.52, w: 0.82, h: 0.42, rot: 0, r: 0.18, skew: 0, hollow: 1, dash: 0, c: 'paper' },
      { x: 0.50, y: 0.46, w: 0.72, h: 0.10, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.58, y: 0.61, w: 0.54, h: 0.06, rot: 0, r: 0, skew: 0.45, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.30, y: 0.57, w: 0.24, h: 0.04, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.50, y: 0.83, w: 0.82, h: 0.032, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.22, y: 0.89, w: 0.26, h: 0.022, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.72, y: 0.89, w: 0.34, h: 0.022, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.80, y: 0.19, w: 0.22, h: 0.22, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
    ],
  },

  // 11. KONSER — Vurmalı çalgılar ve nefes
  // Kâğıt zemin · İki dev vurmalı daire, yatay uzun nefes kapsülleri ve staccato çubuklar.
  {
    id: 11,
    slug: 'vurmali-calgilar-ve-nefes',
    type: 'konser',
    title: 'Vurmalı çalgılar ve nefes',
    duration: '70 dk',
    durationMin: 70,
    desc: 'Ahşap, deri ve bakır tınıları tek bir ritim çizgisinde nefesli çalgılarla buluşur. Parçalar arasında kısa sessizlikler bırakılır, yankı salonun kendisinden gelir.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.red },
    clock: { x: 0.94, y: 0.88, size: 0.23, align: 'right', color: INKS.ink },
    hands: { x: 0.71, y: 0.32, r: 0.125, color: INKS.paper },
    shapes: [
      { x: 0.71, y: 0.32, w: 0.40, h: 0.40, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.29, y: 0.70, w: 0.34, h: 0.34, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.34, y: 0.22, w: 0.42, h: 0.065, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.26, y: 0.33, w: 0.28, h: 0.065, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.30, y: 0.44, w: 0.34, h: 0.065, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.70, y: 0.66, w: 0.36, h: 0.055, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.64, y: 0.76, w: 0.26, h: 0.055, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.29, y: 0.70, w: 0.14, h: 0.14, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
    ],
  },

  // 12. AÇIK PROVA — Sahne ışığı ve hareket
  // Siyah zemin · Kesikli spot konileri, çizilmiş sahne planı ve hareket deneme yayları.
  {
    id: 12,
    slug: 'sahne-isigi-ve-hareket',
    type: 'prova',
    title: 'Sahne ışığı ve hareket',
    duration: '60 dk',
    durationMin: 60,
    desc: 'Bir hareket parçasının ışık yerleşimi izleyici varken denenir; sahne yönü ve süreler anlık olarak değişir. Bitmiş bir gösteri değil, karar anlarının kendisi paylaşılır.',
    palette: { bg: INKS.ink, fg: INKS.paper, muted: '#B5B3AA', accent: INKS.yellow },
    clock: { x: 0.06, y: 0.18, size: 0.22, align: 'left', color: INKS.yellow },
    hands: { x: 0.76, y: 0.22, r: 0.11, color: INKS.yellow },
    shapes: [
      { x: 0.34, y: 0.56, w: 0.46, h: 0.52, rot: -16, r: 0, skew: 0.58, hollow: 1, dash: 0.80, c: 'yellow' },
      { x: 0.66, y: 0.56, w: 0.44, h: 0.50, rot: 18, r: 0, skew: 0.55, hollow: 1, dash: 0.85, c: 'paper' },
      { x: 0.50, y: 0.77, w: 0.78, h: 0.22, rot: 0, r: 0, skew: -0.22, hollow: 1, dash: 0.70, c: 'green' },
      { x: 0.50, y: 0.58, w: 0.30, h: 0.30, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0.75, c: 'yellow' },
      { x: 0.76, y: 0.22, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0.65, c: 'paper' },
      { x: 0.48, y: 0.78, w: 0.10, h: 0.10, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.22, y: 0.78, w: 0.16, h: 0.025, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.80, c: 'paper' },
      { x: 0.76, y: 0.78, w: 0.16, h: 0.025, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0.80, c: 'green' },
    ],
  },

  // 13. ATÖLYE — Linol baskı denemesi
  // Orman Yeşili zemin · Oyulmuş kalıp çerçevesi, yüksek kontrastlı oluklar ve el baskısı izleri.
  {
    id: 13,
    slug: 'linol-baski-denemesi',
    type: 'atolye',
    title: 'Linol baskı denemesi',
    duration: '100 dk',
    durationMin: 100,
    desc: 'Yumuşak kalıplar oyulur, tek renk mürekkeple elle kâğıda basılır. Katılımcılar iki ayrı baskı alarak kurutma askısında günü bitirir.',
    palette: { bg: INKS.green, fg: INKS.paper, muted: '#C4E7D5', accent: INKS.yellow },
    clock: { x: 0.06, y: 0.18, size: 0.22, align: 'left', color: INKS.paper },
    hands: { x: 0.77, y: 0.22, r: 0.105, color: INKS.green },
    shapes: [
      { x: 0.50, y: 0.60, w: 0.78, h: 0.58, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
      { x: 0.36, y: 0.46, w: 0.38, h: 0.075, rot: -8, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.62, y: 0.57, w: 0.42, h: 0.075, rot: -8, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.38, y: 0.68, w: 0.40, h: 0.075, rot: -8, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.64, y: 0.79, w: 0.36, h: 0.075, rot: -8, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.77, y: 0.22, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.24, y: 0.79, w: 0.14, h: 0.14, rot: 0, r: 1, skew: 0, hollow: 0, dash: 0, c: 'green' },
      { x: 0.50, y: 0.60, w: 0.84, h: 0.64, rot: 0, r: 0, skew: 0, hollow: 1, dash: 0, c: 'paper' },
    ],
  },

  // 14. SÖYLEŞİ — Gece çalışan mekânlar
  // Kâğıt zemin · İki karşıt cephe (Kobalt ve Vermilyon), aydınlık akşam pencereleri ve saat ekseni.
  {
    id: 14,
    slug: 'gece-calisan-mekanlar',
    type: 'soylesi',
    title: 'Gece çalışan mekânlar',
    duration: '70 dk',
    durationMin: 70,
    desc: 'Kültür yapılarının akşam saatlerinde mahalleyle kurduğu ilişki iki ayrı bakışla ele alınır. Konuşma, katılımcıların kendi gözlemlerini paylaşmasıyla kapanır.',
    palette: { bg: INKS.paper, fg: INKS.ink, muted: '#52524D', accent: INKS.blue },
    clock: { x: 0.94, y: 0.19, size: 0.22, align: 'right', color: INKS.ink },
    hands: { x: 0.22, y: 0.20, r: 0.105, color: INKS.ink },
    shapes: [
      { x: 0.24, y: 0.62, w: 0.36, h: 0.58, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'blue' },
      { x: 0.76, y: 0.62, w: 0.36, h: 0.58, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'red' },
      { x: 0.24, y: 0.47, w: 0.16, h: 0.16, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.24, y: 0.73, w: 0.16, h: 0.16, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.76, y: 0.47, w: 0.16, h: 0.16, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'yellow' },
      { x: 0.76, y: 0.73, w: 0.16, h: 0.16, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'paper' },
      { x: 0.22, y: 0.20, w: 0.24, h: 0.24, rot: 0, r: 1, skew: 0, hollow: 1, dash: 0, c: 'ink' },
      { x: 0.50, y: 0.62, w: 0.05, h: 0.58, rot: 0, r: 0, skew: 0, hollow: 0, dash: 0, c: 'ink' },
    ],
  },
];

/**
 * Gerçek .ics takvim dosyası üretir (RFC 5545).
 * Tarih ziyaretçinin gününden başlayarak akşam sırasına göre hesaplanır.
 */
export function buildICS(eveningIndex, baseDate = new Date()) {
  const ev = EVENINGS[eveningIndex];
  const info = getEveningDateInfo(eveningIndex, baseDate);
  const start = info.date;
  const end = new Date(start.getTime() + ev.durationMin * 60 * 1000);

  const pad = (n) => String(n).padStart(2, '0');
  const fmtLocal = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(
      d.getHours()
    )}${pad(d.getMinutes())}00`;
  const fmtUtc = (d) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(
      d.getUTCDate()
    )}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(
      d.getUTCSeconds()
    )}Z`;

  const esc = (s) =>
    String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yedi Bucuk//Kurgusal Program//TR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:yedibucuk-${ev.id}-${fmtLocal(start)}@kurgusal.local`,
    `DTSTAMP:${fmtUtc(new Date())}`,
    `DTSTART:${fmtLocal(start)}`,
    `DTEND:${fmtLocal(end)}`,
    `SUMMARY:${esc(`Yedi Buçuk · ${ev.title} (${TYPE_LABELS[ev.type]})`)}`,
    `DESCRIPTION:${esc(`${ev.desc} Süre: ${ev.duration}. Stüdyo denemesi; kurgusal kültür merkezi programı.`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n') + '\r\n';
}
