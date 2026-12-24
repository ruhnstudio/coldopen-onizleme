// "Afişi siz yapın": seçilen akşamın sahnesi 1080 × 1350 çekilir, üstüne afiş gibi yazı dizilir.
import { indir } from './program.js';

const EN = 1080, BOY = 1350;
const FILDISI = '#efe6d2', PIRINC = '#d2ad62', KADIFE = '#0b2d33', MUREKKEP = '#0a262b', HARDAL = '#d9a23a';
const DAR = '"Bricolage Dar", "Arial Narrow", sans-serif';
const GOVDE = '"Bricolage", "Helvetica Neue", Arial, sans-serif';
const DENEME = 'Stüdyo denemesi. Kurgusal marka, müşteri siparişi yok.';
const buyuk = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

let kam = null;
let ara = null; // sahne karesinin kopyası; düzen değişince yeniden çekmeden kullanılır
let araAnahtar = '';

// ---------- sahneyi afiş oranında çek ----------
function cek(ortam, a) {
  const { THREE, renderer, scene, perde, sahne, dunya } = ortam;
  if (!renderer || !perde || !sahne) return null;
  const anahtar = `${a.sahne}|${dunya.W.toFixed(2)}`;
  if (ara && araAnahtar === anahtar) return ara;

  const Wp = Math.min(dunya.W, 7.6), Hp = Wp * (BOY / EN);
  const alt = -4.95, ust = alt + Hp, uzak = 14;
  kam ||= new THREE.PerspectiveCamera();
  kam.position.set(0, 0, uzak);
  kam.updateMatrixWorld(true);
  kam.projectionMatrix.makePerspective(-Wp / 2 / uzak, Wp / 2 / uzak, ust / uzak, alt / uzak, 1, 60);
  kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();

  // olanı sakla
  const u = perde.ortakU;
  const eski = {
    kumas: perde.durumAl(), hedef: { ...perde.hedef }, bagli: perde.bagli,
    salon: u.uSalon.value, spot: u.uSpot.value, posX: u.uSahnePos.value.x,
    sahne: sahne.secili, bekleyen: sahne.bekleyen, gecis: sahne.gecis, kay: sahne.kayan.position.x,
  };

  // afiş kadrajı: perde iki yandan çerçeve, salon karanlık, sahne ışığı tam
  const o = perde.ortak;
  const v = Math.min(1, (0.4 * Wp + o.bindirme) / (o.qAcik + o.bindirme));
  perde.hemenKoy(v, v);
  ortam.yerles(110);
  sahne.ayarla(a.sahne, true);
  sahne.kayan.position.x = 0;
  sahne.adim(0, 1, true);
  u.uSalon.value = 0.1;
  u.uSpot.value = 0;
  u.uSahnePos.value.x = 0;
  u.uSahneRenk.value.copy(sahne.sizinti);

  renderer.setPixelRatio(1);
  renderer.setSize(EN, BOY, false);
  sahne.boyut(EN, BOY, 2);
  renderer.shadowMap.needsUpdate = true;
  u.uAyna.value = 1;
  sahne.yansit(renderer, scene, kam);
  u.uAyna.value = 0;
  renderer.render(scene, kam);

  ara ||= Object.assign(document.createElement('canvas'), { width: EN, height: BOY });
  ara.getContext('2d').drawImage(renderer.domElement, 0, 0, EN, BOY);
  araAnahtar = anahtar;

  // geri koy
  perde.durumKoy(eski.kumas);
  perde.hedef.sol = eski.hedef.sol; perde.hedef.sag = eski.hedef.sag;
  perde.bagli = eski.bagli;
  u.uSalon.value = eski.salon; u.uSpot.value = eski.spot; u.uSahnePos.value.x = eski.posX;
  if (eski.sahne && eski.sahne !== a.sahne) sahne.ayarla(eski.sahne, true);
  sahne.bekleyen = eski.bekleyen; sahne.gecis = eski.gecis;
  sahne.kayan.position.x = eski.kay;
  ortam.geriAl();
  return ara;
}

// ---------- yazı yardımcıları ----------
function yazi(c, agirlik, boy, aile) { c.font = `${agirlik} ${boy}px ${aile}`; }

// başlığı n satıra, satırlar olabildiğince eşit boyda olacak şekilde böl
function bol(c, metin, n) {
  const soz = metin.split(' ');
  if (n <= 1 || soz.length === 1) return [metin];
  n = Math.min(n, soz.length);
  let iyi = null, iyiEn = Infinity;
  const dene = (bas, kalan, satirlar) => {
    if (kalan === 1) {
      const hepsi = [...satirlar, soz.slice(bas).join(' ')];
      const en = Math.max(...hepsi.map((s) => c.measureText(s).width));
      if (en < iyiEn) { iyiEn = en; iyi = hepsi; }
      return;
    }
    for (let i = bas + 1; i <= soz.length - (kalan - 1); i++) dene(i, kalan - 1, [...satirlar, soz.slice(bas, i).join(' ')]);
  };
  dene(0, n, []);
  return iyi;
}

// verilen kutuya sığan en büyük başlık: { satirlar, boy }
function sigdir(c, metin, enMax, boyMax, o = {}) {
  const { agirlik = 800, satirAra = 0.88, ust = 330, enCok = 4 } = o;
  let iyi = null;
  const kelime = metin.split(' ').length;
  for (let n = 1; n <= Math.min(enCok, kelime); n++) {
    yazi(c, agirlik, 100, DAR);
    const satirlar = bol(c, metin, n);
    const en = Math.max(...satirlar.map((s) => c.measureText(s).width));
    const boy = Math.min(ust, (enMax / en) * 100, boyMax / (n * satirAra));
    if (!iyi || boy > iyi.boy * 1.04) iyi = { satirlar, boy: Math.floor(boy) };
  }
  return iyi;
}

function sar(c, metin, enMax) {
  const soz = metin.split(' ');
  const satirlar = [];
  let s = '';
  for (const k of soz) {
    const d = s ? `${s} ${k}` : k;
    if (c.measureText(d).width > enMax && s) { satirlar.push(s); s = k; } else s = d;
  }
  if (s) satirlar.push(s);
  return satirlar;
}

const tarih = (a) => `${buyuk(a.gunAdi)} ${a.gun} ${buyuk(a.ay)}`;

let kumTuval = null;
function kum(c, guc) {
  if (!kumTuval) {
    kumTuval = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
    const k = kumTuval.getContext('2d');
    const d = k.createImageData(160, 160);
    let t = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      t = (t * 16807) % 2147483647;
      const v = 128 + ((t % 255) - 127) * 0.55;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
    }
    k.putImageData(d, 0, 0);
  }
  c.save();
  c.globalAlpha = guc;
  c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(kumTuval, 'repeat');
  c.fillRect(0, 0, EN, BOY);
  c.restore();
}

// ---------- düzen 1: dev başlık ----------
function duzenDev(c, kare, a) {
  const K = 70;
  if (kare) c.drawImage(kare, 0, 0); else { c.fillStyle = KADIFE; c.fillRect(0, 0, EN, BOY); }
  let g = c.createLinearGradient(0, 520, 0, BOY);
  g.addColorStop(0, 'rgba(3,6,7,0)'); g.addColorStop(0.45, 'rgba(3,6,7,0.62)'); g.addColorStop(1, 'rgba(3,6,7,0.96)');
  c.fillStyle = g; c.fillRect(0, 520, EN, BOY - 520);
  g = c.createLinearGradient(0, 0, 0, 250);
  g.addColorStop(0, 'rgba(3,6,7,0.8)'); g.addColorStop(1, 'rgba(3,6,7,0)');
  c.fillStyle = g; c.fillRect(0, 0, EN, 250);

  c.textBaseline = 'alphabetic';
  c.fillStyle = FILDISI;
  yazi(c, 700, 46, DAR); c.textAlign = 'left'; c.fillText('Yedi Buçuk', K, 104);
  c.textAlign = 'right'; c.fillStyle = PIRINC; yazi(c, 800, 46, DAR); c.fillText('19.30', EN - K, 104);

  // alttan yukarı diz
  let y = BOY - 54;
  c.textAlign = 'left';
  c.fillStyle = 'rgba(239,230,210,0.62)'; yazi(c, 400, 21, GOVDE); c.fillText(DENEME, K, y);
  y -= 58;
  yazi(c, 400, 31, GOVDE); c.fillStyle = 'rgba(239,230,210,0.86)';
  const soz = sar(c, a.soz, EN - 2 * K);
  for (let i = soz.length - 1; i >= 0; i--) { c.fillText(soz[i], K, y); y -= 42; }
  y -= 16;
  yazi(c, 700, 40, DAR); c.fillStyle = PIRINC;
  c.fillText(`${tarih(a)} · ${a.tur} · ${a.dk} dk`, K, y);
  const b = sigdir(c, a.ad, EN - 2 * K, 560, { ust: 300 });
  y -= 50 + b.boy * 0.21; // kuyruklu harfler (p, ş, ç) künyeye değmesin
  yazi(c, 800, b.boy, DAR); c.fillStyle = FILDISI;
  for (let i = b.satirlar.length - 1; i >= 0; i--) { c.fillText(b.satirlar[i], K - b.boy * 0.03, y); y -= b.boy * 0.88; }
  kum(c, 0.1);
}

// ---------- düzen 2: yan yazı ----------
function duzenYan(c, kare, a) {
  const B = 318; // soldaki kadife bant
  c.fillStyle = '#030607'; c.fillRect(0, 0, EN, BOY);
  if (kare) c.drawImage(kare, (EN - (EN - B)) / 2, 0, EN - B, BOY, B, 0, EN - B, BOY);
  let g = c.createLinearGradient(0, 0, B, 0);
  g.addColorStop(0, '#0d353c'); g.addColorStop(1, '#082327');
  c.fillStyle = g; c.fillRect(0, 0, B, BOY);
  g = c.createLinearGradient(0, 760, 0, BOY);
  g.addColorStop(0, 'rgba(3,6,7,0)'); g.addColorStop(1, 'rgba(3,6,7,0.9)');
  c.fillStyle = g; c.fillRect(B, 760, EN - B, BOY - 760);

  // bantta aşağıdan yukarı okunan başlık
  const b = sigdir(c, a.ad, BOY - 150, B - 86, { ust: 230, enCok: 2, satirAra: 0.9 });
  c.save();
  c.translate(0, BOY - 72);
  c.rotate(-Math.PI / 2);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = FILDISI;
  yazi(c, 800, b.boy, DAR);
  const blok = b.satirlar.length * b.boy * 0.9;
  let x = (B - blok) / 2 + b.boy * 0.76;
  for (const s of b.satirlar) { c.fillText(s, 0, x); x += b.boy * 0.9; }
  c.restore();

  const K = 58;
  c.textBaseline = 'alphabetic'; c.textAlign = 'right';
  c.fillStyle = FILDISI; yazi(c, 700, 44, DAR); c.fillText('Yedi Buçuk', EN - K, 100);
  let y = BOY - 52;
  c.fillStyle = 'rgba(239,230,210,0.62)'; yazi(c, 400, 20, GOVDE); c.fillText(DENEME, EN - K, y);
  y -= 56;
  c.fillStyle = FILDISI; yazi(c, 600, 36, DAR); c.fillText(`${a.tur} · ${a.dk} dk`, EN - K, y);
  y -= 52;
  c.fillStyle = FILDISI; yazi(c, 700, 52, DAR); c.fillText(tarih(a), EN - K, y);
  y -= 66;
  c.fillStyle = PIRINC; yazi(c, 800, 250, DAR); c.fillText('19.30', EN - K + 8, y);
  kum(c, 0.1);
}

// ---------- düzen 3: iki mürekkepli baskı ----------
function duzenBaski(c, kare, a) {
  const K = 66;
  c.fillStyle = '#ece2cb'; c.fillRect(0, 0, EN, BOY);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.fillStyle = MUREKKEP;
  yazi(c, 700, 42, DAR); c.fillText('Yedi Buçuk', K, 100);
  c.textAlign = 'right'; c.fillText(tarih(a), EN - K, 100);
  c.fillRect(K, 124, EN - 2 * K, 5);

  const b = sigdir(c, a.ad, EN - 2 * K, 330, { ust: 250, enCok: 3, satirAra: 0.86 });
  c.textAlign = 'left'; yazi(c, 800, b.boy, DAR);
  let y = 140 + b.boy * 0.8;
  for (const s of b.satirlar) { c.fillText(s, K - b.boy * 0.03, y); y += b.boy * 0.86; }
  const ustY = Math.round(y - b.boy * 0.86 + 54);

  // resim: tek mürekkep (petrol), altında kaymış hardal blok
  const altY = BOY - 196;
  const rw = EN - 2 * K, rh = altY - ustY;
  c.fillStyle = HARDAL; c.fillRect(K + 20, ustY + 20, rw, rh);
  if (kare) {
    const t = Object.assign(document.createElement('canvas'), { width: rw, height: rh });
    const tc = t.getContext('2d', { willReadFrequently: true });
    const kh = Math.min(BOY, Math.round((EN * rh) / rw));
    tc.drawImage(kare, 0, BOY - kh, EN, kh, 0, 0, rw, rh);
    const d = tc.getImageData(0, 0, rw, rh), p = d.data;
    const m = [10, 38, 43], kg = [236, 226, 203];
    for (let i = 0; i < p.length; i += 4) {
      let l = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
      l = Math.min(1, Math.pow(l * 1.5, 0.72));
      p[i] = m[0] + (kg[0] - m[0]) * l; p[i + 1] = m[1] + (kg[1] - m[1]) * l; p[i + 2] = m[2] + (kg[2] - m[2]) * l;
    }
    tc.putImageData(d, 0, 0);
    c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(t, K, ustY); c.restore();
  } else { c.fillStyle = MUREKKEP; c.fillRect(K, ustY, rw, rh); }

  c.fillStyle = MUREKKEP; c.textAlign = 'left';
  yazi(c, 800, 150, DAR); c.fillText('19.30', K - 5, BOY - 58);
  c.textAlign = 'right';
  yazi(c, 700, 38, DAR); c.fillText(`${a.tur} · ${a.dk} dk`, EN - K, BOY - 120);
  yazi(c, 400, 20, GOVDE); c.fillText(DENEME, EN - K, BOY - 62);
  kum(c, 0.16);
}

export function afisCiz(ortam, a, duzen, tuval) {
  let kare = null;
  try { kare = cek(ortam, a); } catch (e) { kare = null; }
  const c = tuval.getContext('2d');
  c.save();
  c.clearRect(0, 0, EN, BOY);
  if (duzen === 'yan') duzenYan(c, kare, a);
  else if (duzen === 'baski') duzenBaski(c, kare, a);
  else duzenDev(c, kare, a);
  c.restore();
  tuval.setAttribute('aria-label', `${a.ad} afişi: ${tarih(a)}, 19.30`);
}

export function afisIndir(tuval, a) {
  tuval.toBlob((b) => { if (b) indir(b, `yedi-bucuk-afis-${a.id}.png`); }, 'image/png');
}
