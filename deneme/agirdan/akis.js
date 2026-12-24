// Ağırdan · aşağı indikçe akan yağ, ğ harfinden sızan damla ve iniş hızı
import { etiketBolumunuBaslat } from "./etiket.js";

const SAYI_A = 54;
const SAYI_B = 50;
const ATALET_TAU = 0.14; // ~0.5 saniyede yumuşak durma (3.5 * tau ≈ 0.49s)

const tuval = document.getElementById("yag-tuval");
const ctx = tuval ? tuval.getContext("2d", { alpha: false }) : null;
const kok = document.documentElement;
const etiketBolum = document.getElementById("etiket");
const hizSureEl = document.getElementById("hiz-sure");
const hizCumleEl = document.getElementById("hiz-cumle");
const bastanLink = document.getElementById("bastan");

const damlaAna = document.getElementById("damla-ana");
const damlaParlak = document.getElementById("damla-parlak");

const azHareketSorgu = window.matchMedia("(prefers-reduced-motion: reduce)");
let azHareket = azHareketSorgu.matches;
azHareketSorgu.addEventListener("change", (e) => {
  azHareket = e.matches;
  cizimGerekli = true;
});

function numara3(n) {
  return String(n).padStart(3, "0");
}

function sinirla(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function telefonKareleriMi() {
  return window.innerWidth <= 767 && window.innerHeight > window.innerWidth;
}

// =========================================================================
// 1. KADEMELİ KARE YÜKLEYİCİ (< 1.5 MB ilk ekran, masa/tel ayrımı)
// =========================================================================
let aktifKlasor = telefonKareleriMi() ? "tel" : "masa";
let karelerA = new Array(SAYI_A).fill(null);
let karelerB = new Array(SAYI_B).fill(null);
let yuklenenA = new Set();
let yuklenenB = new Set();
let kuyrukIsler = [];
let aktifIndirmeSayisi = 0;
let yuklemeNesli = 0;
let bOncelikBasladi = false;
let cizimGerekli = true;

function kareYolu(klasor, seri, idx) {
  return `./kare/${klasor}/${seri}-${numara3(idx + 1)}.webp`;
}

function tekKareYukle(klasor, seri, idx, nesil) {
  const dizi = seri === "a" ? karelerA : karelerB;
  const set = seri === "a" ? yuklenenA : yuklenenB;
  if (set.has(idx) || dizi[idx]) return Promise.resolve();
  set.add(idx);

  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.src = kareYolu(klasor, seri, idx);
    const bitir = () => {
      if (nesil === yuklemeNesli) {
        dizi[idx] = img;
        cizimGerekli = true;
      }
      resolve();
    };
    img.onload = () => {
      if (img.decode) {
        img.decode().then(bitir, bitir);
      } else {
        bitir();
      }
    };
    img.onerror = () => resolve();
  });
}

function kuyrugaEkle(seri, idx, basa = false) {
  const set = seri === "a" ? yuklenenA : yuklenenB;
  if (set.has(idx)) return;
  const varMi = kuyrukIsler.some((k) => k.seri === seri && k.idx === idx);
  if (varMi) return;
  if (basa) kuyrukIsler.unshift({ seri, idx });
  else kuyrukIsler.push({ seri, idx });
}

function kuyruguCalistir(nesil) {
  const ESZAMANLI = 3;
  while (aktifIndirmeSayisi < ESZAMANLI && kuyrukIsler.length > 0) {
    if (nesil !== yuklemeNesli) return;
    const is = kuyrukIsler.shift();
    const set = is.seri === "a" ? yuklenenA : yuklenenB;
    if (set.has(is.idx)) continue;

    aktifIndirmeSayisi++;
    tekKareYukle(aktifKlasor, is.seri, is.idx, nesil).finally(() => {
      aktifIndirmeSayisi--;
      if (nesil === yuklemeNesli) {
        kuyruguCalistir(nesil);
      }
    });
  }
}

function bSerisiniOncelikle() {
  if (bOncelikBasladi) return;
  bOncelikBasladi = true;
  // İlk 12 kurna karesini öne al, sonra kalanı ekle
  for (let i = Math.min(11, SAYI_B - 1); i >= 0; i--) {
    kuyrugaEkle("b", i, true);
  }
  for (let i = 12; i < SAYI_B; i++) {
    kuyrugaEkle("b", i, false);
  }
  kuyruguCalistir(yuklemeNesli);
}

function kareSetiniBaslat(klasor) {
  yuklemeNesli++;
  const nesil = yuklemeNesli;
  aktifKlasor = klasor;
  karelerA = new Array(SAYI_A).fill(null);
  karelerB = new Array(SAYI_B).fill(null);
  yuklenenA = new Set();
  yuklenenB = new Set();
  kuyrukIsler = [];
  aktifIndirmeSayisi = 0;
  bOncelikBasladi = false;

  // 1. Önce yalnız ilk kare (a-001) anında çizilir
  tekKareYukle(klasor, "a", 0, nesil).then(() => {
    if (nesil !== yuklemeNesli) return;
    // 2. Yakın kareler (a-002..a-010)
    for (let i = 1; i < 10; i++) {
      kuyrugaEkle("a", i);
    }
    // 3. Geri kalan a kareleri (önce seyrek iskelet, sonra ara kareler, hızlı kaydırmada bile boşluk olmaz)
    for (let i = 10; i < SAYI_A; i += 2) kuyrugaEkle("a", i);
    for (let i = 11; i < SAYI_A; i += 2) kuyrugaEkle("a", i);
    // 4. Ardından b serisi
    for (let i = 0; i < SAYI_B; i += 2) kuyrugaEkle("b", i);
    for (let i = 1; i < SAYI_B; i += 2) kuyrugaEkle("b", i);
    kuyruguCalistir(nesil);
  });
}

function yakinKareBul(dizi, idx) {
  if (dizi[idx]) return dizi[idx];
  for (let d = 1; d < dizi.length; d++) {
    if (idx - d >= 0 && dizi[idx - d]) return dizi[idx - d];
    if (idx + d < dizi.length && dizi[idx + d]) return dizi[idx + d];
  }
  return null;
}

// =========================================================================
// 2. TUVAL BOYUTU (DPR UYUMLU) VE SAYFA ÖLÇÜLERİ
// =========================================================================
let vw = window.innerWidth;
let vh = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

let aBitisY = 1;
let gecisY = 1;
let bBaslaY = 1;
let bBitisY = 1;

function olculeriGuncelle() {
  vw = window.innerWidth;
  vh = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (tuval && ctx) {
    const hedefW = Math.round(vw * dpr);
    const hedefH = Math.round(vh * dpr);
    if (tuval.width !== hedefW || tuval.height !== hedefH) {
      tuval.width = hedefW;
      tuval.height = hedefH;
    }
  }

  const beklenenKlasor = telefonKareleriMi() ? "tel" : "masa";
  if (beklenenKlasor !== aktifKlasor) {
    kareSetiniBaslat(beklenenKlasor);
  }

  const belgeYukseklik = document.documentElement.scrollHeight;
  const etiketUst = etiketBolum ? etiketBolum.offsetTop : vh * 3;
  const etiketYuk = etiketBolum ? etiketBolum.offsetHeight : vh * 1.12;

  aBitisY = Math.max(1, etiketUst);
  // Opak etiket bölümü ekranı %100 kaplarken orta noktada sessizce a -> b geçişi yapılır
  gecisY = etiketUst + Math.max(0, (etiketYuk - vh) * 0.5);
  bBaslaY = Math.max(gecisY, etiketUst + etiketYuk - vh);
  bBitisY = Math.max(bBaslaY + 1, belgeYukseklik - vh);

  cizimGerekli = true;
}

// =========================================================================
// 3. KAYDIRMA, ATALET, "YAVAŞ." UYARISI VE İNİŞ HIZI ÖLÇÜMÜ
// =========================================================================
let aktifSeri = "a";
let hedefA = 0;
let hedefB = 0;
let gosterA = 0;
let gosterB = 0;

let sonScrollY = window.scrollY;
let sonScrollZamani = performance.now();
let hizEma = 0;
let uyariKapanis = 0;
let yukariDonusAktif = false;

// Hız ölçümü (yalnız tarayıcıda)
let etiketOdakta = false;
let olcumBasladi = false;
let olcumBitti = false;
let birikenMs = 0;
let sonSaatMs = performance.now();

function sureyiBicimle(sn) {
  if (sn < 1.2) {
    return "Bir saniyenin altında indiniz.";
  }
  if (sn < 60) {
    const yuvarlak = sn < 10 ? sn.toFixed(1).replace(".", ",") : String(Math.round(sn));
    return `${yuvarlak} saniyede indiniz.`;
  }
  const dk = Math.floor(sn / 60);
  const kalan = Math.round(sn % 60);
  if (kalan === 0) return `${dk} dakikada indiniz.`;
  return `${dk} dakika ${kalan} saniyede indiniz.`;
}

function hizYorumunuYaz(sn) {
  if (!hizSureEl || !hizCumleEl) return;
  hizSureEl.textContent = sureyiBicimle(sn);

  hizCumleEl.textContent =
    sn < 10 ? "Bu hızla salata bile yapılmaz."
    : sn < 28 ? "Ekmek banacak kadar durmuşsunuz."
    : "Gerçekten ağırdan aldınız. Kurna doldu, sofra hazır.";
}

function olcumuSifirla() {
  olcumBasladi = false;
  olcumBitti = false;
  birikenMs = 0;
  sonSaatMs = performance.now();
}

let sonGirdiMs = -1e9;

function uyariGoster(simdi) {
  uyariKapanis = simdi + 900;
  kok.classList.add("hizli");
}

function uyariGizle() {
  uyariKapanis = 0;
  kok.classList.remove("hizli");
}

function kaydirmaHedefiniGuncelle(simdi) {
  const y = window.scrollY;
  const dy = y - sonScrollY;
  const dt = Math.max(8, simdi - sonScrollZamani);
  sonScrollY = y;
  sonScrollZamani = simdi;

  // Yukarı dönüş tamamlandıysa kilidi aç
  if (yukariDonusAktif && y <= 14) {
    yukariDonusAktif = false;
    olcumuSifirla();
  }

  // B serisine yaklaşırken b karelerini öne çek
  if (y > aBitisY * 0.48) {
    bSerisiniOncelikle();
  }

  // Opak etiket bölümü arkasında kesintisiz a <-> b değişimi
  const yeniSeri = y < gecisY ? "a" : "b";
  const seriDegisti = yeniSeri !== aktifSeri;
  aktifSeri = yeniSeri;

  const pA = sinirla(y / Math.max(1, aBitisY), 0, 1);
  const pB = sinirla((y - bBaslaY) / Math.max(1, bBitisY - bBaslaY), 0, 1);

  hedefA = pA * (SAYI_A - 1);
  hedefB = pB * (SAYI_B - 1);

  if (seriDegisti) {
    // İki seri asla üst üste eritilmez; opak örtü arkasında anında oturur
    gosterA = hedefA;
    gosterB = hedefB;
  }

  // Kullanıcının o anki hedef karesini kuyruğun en başına koy
  if (aktifSeri === "a") {
    const idx = Math.round(hedefA);
    kuyrugaEkle("a", idx, true);
    if (idx + 1 < SAYI_A) kuyrugaEkle("a", idx + 1, true);
    kuyruguCalistir(yuklemeNesli);
  } else {
    const idx = Math.round(hedefB);
    kuyrugaEkle("b", idx, true);
    if (idx + 1 < SAYI_B) kuyrugaEkle("b", idx + 1, true);
    kuyruguCalistir(yuklemeNesli);
  }

  // "Yavaş." yalnız yağ ekrandayken ve sayfayı gerçekten biri kaydırırken çıkar
  // (sekme tuşuyla atlama, bağlantıyla gelme ve az hareket tercihi sayılmaz)
  const yagEkranda = y < aBitisY - vh * 0.4 || (y > bBaslaY && y < bBitisY - vh * 0.7);
  if (!yagEkranda && uyariKapanis > 0) uyariGizle();
  if (!yukariDonusAktif && yagEkranda && !azHareket && simdi - sonGirdiMs < 1500) {
    const anlikHiz = (Math.abs(dy) / dt) * 1000; // px / sn
    hizEma = hizEma * 0.55 + anlikHiz * 0.45;
    const esik = vw <= 767 ? 1350 : 1750;
    if (anlikHiz > esik * 1.15 || hizEma > esik) {
      uyariGoster(simdi);
    }
  } else {
    hizEma *= 0.4;
  }

  // İniş süresi ölçümü
  if (!yukariDonusAktif) {
    if (!olcumBasladi && y > 24) {
      olcumBasladi = true;
      birikenMs = 0;
      sonSaatMs = simdi;
    }

    const kurnaEsigi = bBitisY - Math.min(180, vh * 0.22);
    if (olcumBasladi && !olcumBitti && y >= kurnaEsigi) {
      olcumBitti = true;
      hizYorumunuYaz(birikenMs / 1000);
    }
  }

  cizimGerekli = true;
}

// =========================================================================
// 4. ğ HARFİNDEN SIZAN YAĞ
// =========================================================================
let sonDamla = -1;

function damlayiUzat(kareDegeri) {
  if (!damlaAna || !damlaParlak) return;
  // İlk kareler boyunca uzar, uzadıkça incelir
  const t = azHareket ? 0 : sinirla(kareDegeri / 13.5, 0, 1);
  if (Math.abs(t - sonDamla) < 0.002) return;
  sonDamla = t;

  // Yan çevrilmiş telefonda söz kısa mesafede, damla sıradaki cümleye değmesin
  const uc = 299 + t * (window.innerHeight < 480 ? 60 : 330);
  const boy = uc - 157;
  const bel = 3 - t * 0.9;
  const alt = 2.7 - t * 0.6;
  const y1 = (157 + boy * 0.24).toFixed(1);
  const y2 = (157 + boy * 0.6).toFixed(1);
  const y3 = (uc - 14).toFixed(1);
  damlaAna.setAttribute("d",
    `M134 157C136 ${y1} ${(141 - bel).toFixed(2)} ${y2} ${(141 - alt).toFixed(2)} ${y3}` +
    `C${(141 - alt * 0.8).toFixed(2)} ${(uc - 5).toFixed(1)} 140 ${(uc - 1).toFixed(1)} 141 ${uc.toFixed(1)}` +
    `C142 ${(uc - 1).toFixed(1)} ${(141 + alt * 0.8).toFixed(2)} ${(uc - 5).toFixed(1)} ${(141 + alt).toFixed(2)} ${y3}` +
    `C${(141 + bel).toFixed(2)} ${y2} 146 ${y1} 148 157Z`);
  damlaParlak.setAttribute("d",
    `M139 170C139.5 ${y1} 140 ${y2} 140.2 ${(uc - 24).toFixed(1)}L141.2 ${(uc - 24).toFixed(1)}C141.4 ${y2} 141.6 ${y1} 141.8 170Z`);
}

// =========================================================================
// 5. TUVAL ÇİZİMİ (KARE ARASI KARIŞTIRMA + DURAN SAYFADA IŞIK TİTREŞİMİ)
// =========================================================================
function coverKonumu(imgW, imgH, canW, canH) {
  const olcek = Math.max(canW / imgW, canH / imgH);
  const dw = imgW * olcek;
  const dh = imgH * olcek;
  const dx = (canW - dw) * 0.5;
  const dy = (canH - dh) * 0.5;
  return { dx, dy, dw, dh };
}

function tuvaliCiz(simdi) {
  if (!ctx || !tuval) return;

  const canW = tuval.width;
  const canH = tuval.height;
  const dizi = aktifSeri === "a" ? karelerA : karelerB;
  const deger = aktifSeri === "a" ? gosterA : gosterB;
  const maks = dizi.length - 1;

  const i0 = sinirla(Math.floor(deger), 0, maks);
  const i1 = sinirla(i0 + 1, 0, maks);
  const pay = sinirla(deger - i0, 0, 1);

  const img0 = yakinKareBul(dizi, i0);
  const img1 = dizi[i1];

  if (!img0) {
    ctx.fillStyle = "#1a1c12";
    ctx.fillRect(0, 0, canW, canH);
    return;
  }

  const konum = coverKonumu(img0.naturalWidth || 1440, img0.naturalHeight || 810, canW, canH);

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(img0, konum.dx, konum.dy, konum.dw, konum.dh);

  // Komşu iki kareyi yumuşakça karıştır (akışı pürüzsüzleştirir)
  if (img1 && img1 !== img0 && pay > 0.008) {
    ctx.globalAlpha = pay;
    ctx.drawImage(img1, konum.dx, konum.dy, konum.dw, konum.dh);
    ctx.globalAlpha = 1;
  }

  // Duran sayfada yağ ölü kalmasın: yalnız yağ şeridi içinde çok hafif ışık titreşimi
  if (!azHareket) {
    const t = simdi * 0.001;
    const nefes = 0.5 + 0.5 * Math.sin(t * 1.35);
    const seritX = konum.dx + konum.dw * (aktifKlasor === "tel" ? 0.503 : 0.501);
    const seritYari = konum.dw * (aktifKlasor === "tel" ? 0.088 : 0.028);

    ctx.save();
    ctx.globalCompositeOperation = "soft-light";

    // Yavaşça aşağı süzülen dar ışık yansıması
    const akisY = ((t * 0.11) % 1.4) - 0.2;
    const pariltiMerkezY = aktifSeri === "a"
      ? konum.dy + konum.dh * (0.28 + akisY * 0.72)
      : konum.dy + konum.dh * (0.14 + akisY * 0.58);
    const pariltiYuk = konum.dh * 0.26;

    const dikeyIsik = ctx.createLinearGradient(0, pariltiMerkezY - pariltiYuk, 0, pariltiMerkezY + pariltiYuk);
    const siddet = 0.055 + nefes * 0.045;
    dikeyIsik.addColorStop(0, "rgba(232, 232, 110, 0)");
    dikeyIsik.addColorStop(0.5, `rgba(236, 236, 128, ${siddet.toFixed(3)})`);
    dikeyIsik.addColorStop(1, "rgba(232, 232, 110, 0)");

    ctx.fillStyle = dikeyIsik;
    ctx.fillRect(seritX - seritYari, pariltiMerkezY - pariltiYuk, seritYari * 2, pariltiYuk * 2);

    // Kurna havuzunda çok hafif yüzey parıltısı
    if (aktifSeri === "b") {
      const havuzY = konum.dy + konum.dh * 0.56;
      const havuzR = konum.dw * (aktifKlasor === "tel" ? 0.34 : 0.16);
      const havuzIsik = ctx.createRadialGradient(seritX, havuzY, 4, seritX, havuzY, havuzR);
      havuzIsik.addColorStop(0, `rgba(235, 232, 118, ${(0.04 + nefes * 0.035).toFixed(3)})`);
      havuzIsik.addColorStop(1, "rgba(235, 232, 118, 0)");
      ctx.fillStyle = havuzIsik;
      ctx.beginPath();
      ctx.arc(seritX, havuzY, havuzR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// =========================================================================
// 6. ANA ANİMASYON DÖNGÜSÜ (60 FPS MASAÜSTÜ / 30+ FPS TELEFON)
// =========================================================================
let sonKareMs = performance.now();

function dongu(simdi) {
  const dtMs = Math.min(100, Math.max(0.5, simdi - sonKareMs));
  sonKareMs = simdi;
  const dt = dtMs / 1000;

  // İniş zamanlayıcısını güncelle (etiket girdisi odakta değilken ve sekme görünürken)
  if (olcumBasladi && !olcumBitti && !etiketOdakta && !document.hidden) {
    birikenMs += Math.min(250, simdi - sonSaatMs);
  }
  sonSaatMs = simdi;

  // "Yavaş." uyarısı zaman aşımı
  if (uyariKapanis > 0 && simdi >= uyariKapanis) {
    uyariGizle();
  }
  hizEma *= Math.exp(-dt / 0.18);

  // Ataletli kare yaklaşımı (~0.5s yumuşak durma)
  const k = azHareket ? 1 : 1 - Math.exp(-dt / ATALET_TAU);

  const farkA = hedefA - gosterA;
  const farkB = hedefB - gosterB;

  if (Math.abs(farkA) > 0.002) {
    gosterA += farkA * k;
    cizimGerekli = true;
  } else {
    gosterA = hedefA;
  }

  if (Math.abs(farkB) > 0.002) {
    gosterB += farkB * k;
    cizimGerekli = true;
  } else {
    gosterB = hedefB;
  }

  if (aktifSeri === "a") {
    damlayiUzat(gosterA);
  }

  // Opak etiket bölümü ekranı tamamen örtüyorsa tuvali boşuna boyama
  const y = window.scrollY;
  const tamamenOrtulu = y >= aBitisY + 2 && y <= bBaslaY - 2;

  if (!tamamenOrtulu && (cizimGerekli || !azHareket)) {
    tuvaliCiz(simdi);
    cizimGerekli = false;
  }

  requestAnimationFrame(dongu);
}

// =========================================================================
// 7. BAŞLATMA VE ETKİLEŞİMLER
// =========================================================================
etiketBolumunuBaslat({
  onOdakDegisimi(odakta) {
    etiketOdakta = odakta;
    sonSaatMs = performance.now();
  }
});

if (bastanLink) {
  bastanLink.addEventListener("click", (e) => {
    e.preventDefault();
    yukariDonusAktif = true;
    uyariGizle();
    olcumuSifirla();
    window.scrollTo({
      top: 0,
      behavior: azHareket ? "auto" : "smooth"
    });
    if (azHareket) {
      yukariDonusAktif = false;
    }
  });
}

window.addEventListener(
  "scroll",
  () => {
    kaydirmaHedefiniGuncelle(performance.now());
  },
  { passive: true }
);

for (const olay of ["wheel", "touchmove", "touchend"]) {
  window.addEventListener(olay, () => { sonGirdiMs = performance.now(); }, { passive: true });
}
window.addEventListener("keydown", (e) => {
  if ([" ", "PageDown", "PageUp", "End", "Home", "ArrowDown", "ArrowUp"].includes(e.key)) sonGirdiMs = performance.now();
});

window.addEventListener("resize", () => {
  olculeriGuncelle();
  kaydirmaHedefiniGuncelle(performance.now());
});

document.addEventListener("visibilitychange", () => {
  sonSaatMs = performance.now();
});

// İlk yerleşim ve başlatma
kareSetiniBaslat(aktifKlasor);
olculeriGuncelle();
kaydirmaHedefiniGuncelle(performance.now());
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    olculeriGuncelle();
    kaydirmaHedefiniGuncelle(performance.now());
  });
}
requestAnimationFrame(dongu);
