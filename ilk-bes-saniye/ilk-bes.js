(() => {
'use strict';

const SURE = 5;
const ADIM = 0.25;
const HUCRE = SURE / ADIM;
const SINIR = 500 * 1024 * 1024;
const BLOK = 1024;

// Her durumda üç seçenek; ilki kullanılıyor.
const SOZ = {
  kesmeVar: ['Sahne ilk kez {t} saniyede değişiyor.', 'İlk kesme {t} saniyede.', 'İlk makas {t} saniyede vuruluyor.'],
  gecisVar: ['Sahne ilk kez {t} saniyede, yumuşak bir geçişle değişiyor.', 'İlk geçiş {t} saniyede, usulca.', '{t} saniyede bir sahne ötekine karışıyor.'],
  kesmeYok: ['{d} boyunca kesme yok.', '{d} tek planda geçiyor.', 'Makas {d} boyunca bekliyor.'],
  sesVar: ['İlk ses {t} saniyede geliyor.', 'Ses {t} saniyede başlıyor.', 'Kulağa ilk şey {t} saniyede ulaşıyor.'],
  sesBastan: ['Video sesle açılıyor.', 'Ses ilk andan itibaren var.', 'İlk kareyle birlikte ses de geliyor.'],
  sessiz: ['{d} sessiz geçiyor.', '{d} boyunca duyulan bir şey yok.', 'Ses kanalı açık, {d} boyunca sakin.'],
  izYok: ['Bu videoda ses izi yok.', 'Videonun sesi yok, yalnız görüntüsü var.', 'Ses izi yok; izleyen bir şey duymayacak.'],
  olculemedi: ['Bu tarayıcıda sesi ölçemedik.', 'Sesi bu tarayıcı bize vermedi.', 'Görüntüyü ölçtük, sese ulaşamadık.'],
  ayni: ['{s} sonra aynı yerdeyiz.', '{s} geçti, manzara aynı.', 'İlk kare ile son kare aynı yeri gösteriyor.'],
  baska: ['{s} başka bir yerdeyiz.', '{s} manzara değişmiş.', 'İlk kare ile son kare ayrı yerleri gösteriyor.'],
  evet: ['Güzel, o kareyi kapak olarak da kullanabilirsiniz.', 'İlk kare derdini anlatmış; ona dokunmayın.', 'Bu kare kalsın; bir şey deneyecekseniz devamında deneyin.'],
  hayir: ['Sattığınız şeyin yakından göründüğü anı en başa alıp yeniden deneyin.', 'Ürünün en net göründüğü kareden başlatın.', 'İlk kareye tabağı, odayı, ne satıyorsanız onu koyun.'],
};

const HATA = {
  tur: 'Bu bir video dosyası değil; galeriden bir video seçin.',
  buyuk: 'Dosya 500 MB’tan büyük; videonun ilk on saniyesini kırpıp onu seçin.',
  bicim: 'Tarayıcınız bu videoyu açamadı; MP4 olarak dışa aktarıp yeniden seçin.',
  kisa: 'Video yarım saniyeden kısa; biraz daha uzun bir video seçin.',
  oynamadi: 'Oynatma başlamadı; düğmeye bir kez daha dokunun.',
  takildi: 'Video takıldı; yeniden oynatın ya da başka bir video seçin.',
  gizlendi: 'Ekrandan ayrılınca ölçüm yarım kaldı; yeniden oynatın.',
  ornek: 'Örnek video açılamadı; kendi videonuzu seçin.',
  yetisemedi: 'Cihaz kareleri kaçırdı; diğer sekmeleri kapatıp yeniden oynatın.',
};

const $ = (s) => document.querySelector(s);
const kok = $('#ilk-bes');
const video = $('#video');
const sahne = $('#sahne');
const serit = $('#serit');

let adres = null;
let kartAdresi = null;
let ses = null;
let sesAcik = false;
let kacirma = 0;
let olcum = null;
let sonOlcum = null;
let oran = 9 / 16;
let oturum = 0;
let rafNo = 0;
let zamanAsimi = 0;
const hucreler = [];
const kafa = document.createElement('i');
kafa.className = 'kafa';

const analizTuvali = document.createElement('canvas');
const analiz = analizTuvali.getContext('2d', { willReadFrequently: true });

const sayi = (n, b = 1) => n.toFixed(b).replace('.', ',');
// Sayı ile "saniye" ayrı satıra düşmesin diye aralarına bölünmez boşluk girer.
const doldur = (kalip, d) => kalip.replace(/\{(\w)\}/g, (_, k) => d[k]).replace(/(\d) saniye/g, '$1\u00a0saniye');
const duyur = (m) => { $('#durum').textContent = m; };
const uyar = (m) => { $('#uyari').textContent = m; };
const asama = (a) => { kok.dataset.asama = a; };
const sinirla = (x, a, b) => Math.min(b, Math.max(a, x));
const yumusak = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

/* Film şeridi */

function seritKur() {
  for (let k = 0; k < HUCRE; k++) {
    const li = document.createElement('li');
    const kare = document.createElement('canvas');
    const dalga = document.createElement('canvas');
    const zaman = document.createElement('span');
    kare.className = 'kare';
    dalga.className = 'ses';
    zaman.className = 'zaman';
    zaman.textContent = k % 4 === 0 ? `${k * ADIM} sn` : '';
    li.append(kare, dalga, zaman);
    serit.append(li);
    hucreler.push({ li, kare, dalga, dolu: false });
  }
  seritTemizle();
}

function seritTemizle() {
  const kirp = sinirla(oran, 9 / 16, 16 / 9);
  serit.style.setProperty('--kirp', kirp);
  for (const h of hucreler) {
    h.kare.width = 192;
    h.kare.height = Math.round(192 / kirp);
    h.dalga.width = 100;
    h.dalga.height = 40;
    h.dolu = false;
  }
  serit.querySelectorAll('.centik').forEach((c) => c.remove());
  kafa.remove();
  dizilis();
}

function dizilis() {
  const genis = matchMedia('(min-width: 720px)').matches;
  const dikey = oran < 0.9;
  serit.style.setProperty('--sutun', dikey ? (genis ? 20 : 10) : (genis ? 10 : 5));
}

function ciz(hedef, kaynak, kw, kh) {
  const c = hedef.getContext('2d');
  const olcek = Math.max(hedef.width / kw, hedef.height / kh);
  const w = kw * olcek;
  const h = kh * olcek;
  c.drawImage(kaynak, (hedef.width - w) / 2, (hedef.height - h) / 2, w, h);
}

function centikKoy(t) {
  const k = sinirla(Math.floor(t / ADIM), 0, HUCRE - 1);
  const i = document.createElement('i');
  i.className = 'centik';
  i.style.left = `${sinirla((t - k * ADIM) / ADIM, 0, 1) * 100}%`;
  hucreler[k].li.append(i);
}

// Blok kendinden öncekinin bittiği yerden çizilir; çizgi boşluksuz akar.
function dalgaCiz(bas, son, db) {
  for (let k = Math.max(0, Math.floor(bas / ADIM)); k < HUCRE && k * ADIM < son; k++) {
    const d = hucreler[k].dalga;
    const c = d.getContext('2d');
    const boy = Math.max(2, sinirla((db + 60) / 52, 0, 1) ** 2 * d.height * 0.66);
    const x0 = Math.floor(Math.max(0, bas / ADIM - k) * d.width);
    const x1 = Math.ceil(Math.min(1, son / ADIM - k) * d.width);
    c.fillStyle = '#B2AFA9';
    c.fillRect(x0, (d.height - boy) / 2, x1 - x0, boy);
  }
}

/* Görüntü ölçümü */

function ozellik(t) {
  const { width: w, height: h } = analizTuvali;
  analiz.drawImage(video, 0, 0, w, h);
  const p = analiz.getImageData(0, 0, w, h).data;
  const n = w * h;
  const v = new Float32Array(n * 3);
  const histogram = new Float32Array(64);
  const ort = [0, 0, 0];
  for (let i = 0, j = 0; i < p.length; i += 4, j += 3) {
    for (let r = 0; r < 3; r++) { v[j + r] = p[i + r] / 255; ort[r] += v[j + r]; }
    histogram[(p[i] >> 6) * 16 + (p[i + 1] >> 6) * 4 + (p[i + 2] >> 6)] += 1 / n;
  }
  for (let r = 0; r < 3; r++) ort[r] /= n;
  // Ortalama çıkarılır ki parlaklık oynaması tek başına fark sayılmasın.
  let kontrast = 0;
  for (let j = 0; j < v.length; j += 3) {
    for (let r = 0; r < 3; r++) { v[j + r] -= ort[r]; kontrast += Math.abs(v[j + r]); }
  }
  return { t, v, histogram, kontrast: kontrast / v.length, isik: (ort[0] + ort[1] + ort[2]) / 3 };
}

function fark(a, b) {
  let p = 0;
  for (let i = 0; i < a.v.length; i++) p += Math.abs(a.v[i] - b.v[i]);
  let h = 0;
  for (let i = 0; i < 64; i++) h += Math.abs(a.histogram[i] - b.histogram[i]);
  return { p: p / a.v.length, h: h / 2 };
}

function anKaresi(kareler, t) {
  let i = kareler.length - 1;
  while (i > 0 && kareler[i].t > t) i--;
  return i;
}

const ortanca = (d) => (d.length ? [...d].sort((a, b) => a - b)[d.length >> 1] : 0);

function kesmeMi(kareler, i) {
  const a = kareler[i];
  const { p, h } = a.onceki;
  if (!(p > 0.07 && (h > 0.22 || p > 0.15))) return false;
  // Kesme tek karelik bir sıçramadır; hızlı kamera hareketi ise sürer.
  // Yinelenen kareler (yavaş çekim, kare hızı farkı) komşu sayılmaz.
  const oynak = (d) => d.map((k) => k.onceki.p).filter((x) => x > 0.004);
  const once = oynak(kareler.slice(Math.max(1, i - 6), i));
  const sonra = oynak(kareler.slice(i + 1, i + 5));
  if (p < 2.2 * Math.max(ortanca(once), ortanca(sonra))) return false;
  // Örnekleme seyrekleşince hareket de sıçrama gibi görünür; süreye göre de bakılır.
  const hizlar = kareler.slice(Math.max(1, i - 6), i + 5)
    .filter((k) => k !== a && k.onceki.p > 0.004)
    .map((k) => k.onceki.p / Math.max(0.01, k.t - k.oncekiT));
  if (p < 1.6 * ortanca(hizlar) * Math.min(0.2, a.t - a.oncekiT)) return false;
  // Flaş: biraz sonrası biraz öncesine benziyorsa sahne değişmemiştir.
  const geri = kareler[anKaresi(kareler, a.t - 0.18)];
  let j = i;
  while (j < kareler.length - 1 && kareler[j].t < a.t + 0.2) j++;
  const kalici = fark(geri, kareler[j]);
  // Aynı sahnedeki hareket renk dağılımını bozmaz; kalıcı fark için o da değişmeli.
  return kalici.h > 0.3 || (kalici.h > 0.11 && kalici.p > 0.7 * p);
}

// Çapraz geçişte aradaki kareler iki ucun karışımıdır; kamera hareketinde değildir.
function gecisMi(kareler, j) {
  const b = kareler[j];
  if (b.t < 0.6) return null;
  const i = anKaresi(kareler, b.t - 0.6);
  const a = kareler[i];
  if (j - i < 3 || a.kontrast < 0.04 || b.kontrast < 0.04) return null;
  const uc = fark(a, b);
  if (uc.p < 0.09 || uc.h < 0.2) return null;
  let payda = 0;
  for (let n = 0; n < a.v.length; n++) payda += (b.v[n] - a.v[n]) ** 2;
  const paylar = [];
  for (const yer of [0.3, 0.5, 0.7]) {
    const m = kareler[anKaresi(kareler, a.t + (b.t - a.t) * yer)];
    let pay = 0;
    for (let n = 0; n < a.v.length; n++) pay += (m.v[n] - a.v[n]) * (b.v[n] - a.v[n]);
    const alfa = pay / payda;
    let artik = 0;
    for (let n = 0; n < a.v.length; n++) artik += (m.v[n] - a.v[n] - alfa * (b.v[n] - a.v[n])) ** 2;
    if (Math.sqrt(artik / payda) > 0.32) return null;
    paylar.push({ alfa, t: m.t });
  }
  const [x, y, z] = paylar.map((s) => s.alfa);
  if (!(x > 0.06 && x < 0.7 && z > 0.3 && z < 0.94 && y > x && z > y && z - x > 0.18)) return null;
  const orta = paylar.reduce((s, k) => (Math.abs(k.alfa - 0.5) < Math.abs(s.alfa - 0.5) ? k : s));
  return { t: orta.t, guc: uc.p };
}

function kesmeEkle(t, gecis) {
  if (olcum.kesmeler.some((k) => Math.abs(k.t - t) < (gecis ? 0.6 : 0.12))) return;
  olcum.kesmeler.push({ t, gecis });
  centikKoy(t);
  duyur(`${sayi(t)} saniyede ${gecis ? 'geçiş' : 'kesme'}.`);
}

function bekleyenKesmeler(simdi) {
  const k = olcum.kareler;
  while (olcum.sirada < k.length && k[olcum.sirada].t + 0.22 <= simdi) {
    if (kesmeMi(k, olcum.sirada)) kesmeEkle(k[olcum.sirada].t, false);
    olcum.sirada++;
  }
}

function gecisBitir() {
  if (olcum.aday) kesmeEkle(olcum.aday.t, true);
  olcum.aday = null;
}

function kareIsle(t) {
  const k = olcum.kareler;
  if (t > SURE + 0.02 || (k.length && t <= k[k.length - 1].t + 0.001)) return;
  const kare = ozellik(t);
  const onceki = k[k.length - 1];
  kare.onceki = onceki ? fark(onceki, kare) : { p: 0, h: 0 };
  kare.oncekiT = onceki ? onceki.t : 0;
  // Aynı kare yeniden gelirse sayılmaz; duran görüntüde yine de arada bir örnek alınır.
  if (onceki && kare.onceki.p < 0.004 && t - onceki.t < 0.08) return;
  k.push(kare);

  const hucre = Math.min(HUCRE - 1, Math.floor((t + 0.005) / ADIM));
  // Yavaş cihaz kare atlarsa boşluk eldeki kareyle dolar.
  for (let n = hucre; n >= 0 && !hucreler[n].dolu; n--) {
    ciz(hucreler[n].kare, video, video.videoWidth, video.videoHeight);
    hucreler[n].dolu = true;
  }
  if (k.length === 1) ciz(olcum.ilk, video, video.videoWidth, video.videoHeight);
  if (t >= Math.min(SURE, video.duration || SURE) - 1.2) ciz(olcum.son, video, video.videoWidth, video.videoHeight);

  bekleyenKesmeler(t);
  const g = gecisMi(k, k.length - 1);
  if (g) {
    if (!olcum.aday || g.guc > olcum.aday.guc) olcum.aday = g;
    olcum.adayAni = t;
  } else if (olcum.aday && t - olcum.adayAni > 0.2) {
    gecisBitir();
  }
}

/* Ses ölçümü */

function sesKur() {
  if (ses) return;
  const Baglam = window.AudioContext || window.webkitAudioContext;
  if (!Baglam) return;
  try {
    const baglam = new Baglam();
    const olcer = baglam.createAnalyser();
    const kazanc = baglam.createGain();
    olcer.fftSize = 32768;
    kazanc.gain.value = sesAcik ? 1 : 0;
    baglam.createMediaElementSource(video).connect(olcer);
    olcer.connect(kazanc);
    kazanc.connect(baglam.destination);
    ses = { baglam, olcer, kazanc, dizi: new Float32Array(olcer.fftSize) };
  } catch (e) {
    ses = null;
  }
}

function sesIsle() {
  if (!ses || ses.baglam.state !== 'running' || video.paused || video.seeking) return;
  // Zaman, tamponla aynı anda okunur; araya iş girerse ses olduğundan erken görünür.
  const t = video.currentTime;
  if (t >= SURE) return;
  ses.olcer.getFloatTimeDomainData(ses.dizi);
  // Uzun tampon küçük bloklara bölünür: ekran kare atlasa da kısa bir ses kaçmaz.
  const { length } = ses.dizi;
  for (let bas = 0; bas + BLOK <= length; bas += BLOK) {
    const an = t - (length - bas) / ses.baglam.sampleRate;
    if (an < 0 || an < olcum.sesSonu) continue;
    let toplam = 0;
    for (let i = bas; i < bas + BLOK; i++) toplam += ses.dizi[i] * ses.dizi[i];
    const db = 10 * Math.log10(toplam / BLOK + 1e-12);
    olcum.sesler.push({ t: an, db });
    const blok = BLOK / ses.baglam.sampleRate;
    dalgaCiz(Math.max(olcum.cizilen ?? an, an - 3 * blok), an + blok, db);
    olcum.cizilen = an + blok;
    olcum.sesSonu = an + 0.9 * blok;
  }
}

function sesIzi() {
  if (video.audioTracks) return video.audioTracks.length > 0;
  if (typeof video.webkitAudioDecodedByteCount === 'number') return video.webkitAudioDecodedByteCount > 0;
  if (typeof video.mozHasAudio === 'boolean') return video.mozHasAudio;
  return null;
}

function ilkSes(sesler) {
  const sirali = sesler.map((s) => s.db).sort((a, b) => a - b);
  const taban = sirali[Math.floor(sirali.length * 0.1)];
  if (taban > -40) return 0;
  const esik = sinirla(taban + 10, -48, -32);
  const an = sesler.find((s) => s.db > esik);
  return an ? an.t : null;
}

/* Akış */

function sifirla() {
  oturum++;
  cancelAnimationFrame(rafNo);
  clearTimeout(zamanAsimi);
  video.pause();
  olcum = null;
  sonOlcum = null;
  kacirma = 0;
  birak();
  if (kartAdresi) URL.revokeObjectURL(kartAdresi);
  kartAdresi = null;
  $('#indir').removeAttribute('href');
  $('#kart-onizleme').removeAttribute('src');
  for (const id of ['sahne', 'bulgular', 'soru', 'kart']) $(`#${id}`).hidden = true;
  $('#oneri').textContent = '';
  document.querySelectorAll('.secenek').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  uyar('');
  duyur('');
  asama('bos');
  seritTemizle();
}

function birak() {
  if (!adres) return;
  video.removeAttribute('src');
  video.load();
  URL.revokeObjectURL(adres);
  adres = null;
}

function hata(m) {
  sifirla();
  uyar(m);
}

function yukle(dosya) {
  if (!dosya) return;
  sifirla();
  if (dosya.type && !dosya.type.startsWith('video/')) return uyar(HATA.tur);
  if (dosya.size > SINIR) return uyar(HATA.buyuk);
  const no = oturum;
  adres = URL.createObjectURL(dosya);
  video.muted = true;
  duyur('Video açılıyor.');
  zamanAsimi = setTimeout(() => { if (no === oturum) hata(HATA.bicim); }, 15000);
  video.onloadedmetadata = () => {
    if (no !== oturum) return;
    clearTimeout(zamanAsimi);
    const { videoWidth: w, videoHeight: h, duration: d } = video;
    if (!w || !h) return hata(HATA.bicim);
    if (d < 0.5) return hata(HATA.kisa);
    oran = w / h;
    const dikey = oran < 0.9;
    analizTuvali.width = dikey ? 36 : 64;
    analizTuvali.height = Math.round(analizTuvali.width / sinirla(oran, 0.4, 2.5));
    sahne.classList.toggle('yatay', !dikey);
    sahne.style.setProperty('--oran', oran);
    $('#hazir').textContent = d < SURE
      ? `Videonuz ${sayi(d)} saniye; sonuna kadar bakacağız. Oynatın.`
      : `${dikey ? 'Dikey' : oran > 1.1 ? 'Yatay' : 'Kare'} video hazır. Oynatın, beş saniye yeter.`;
    $('#sayac').textContent = '0,00 sn';
    $('#oynat').hidden = false;
    sahne.hidden = false;
    asama('hazir');
    seritTemizle();
    duyur($('#hazir').textContent);
    $('#oynat').focus({ preventScroll: true });
    if (!document.documentElement.classList.contains('sabit')) setTimeout(() => { if (no === oturum && kok.dataset.asama === 'hazir') oynat(true); }, 450);
  };
  video.onerror = () => { if (no === oturum && adres) hata(HATA.bicim); };
  // #t eki iOS'ta ilk karenin görünmesini sağlar.
  video.src = `${adres}#t=0.001`;
  video.load();
}

function yeniOlcum() {
  const tuval = () => {
    const c = document.createElement('canvas');
    const olcek = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
    c.width = Math.round(video.videoWidth * olcek);
    c.height = Math.round(video.videoHeight * olcek);
    return c;
  };
  return { kareler: [], sesler: [], sesSonu: 0, kesmeler: [], sirada: 1, aday: null, adayAni: 0, ilk: tuval(), son: tuval(), ilerleme: [0, performance.now()] };
}

function durdur(mesaj) {
  oturum++;
  cancelAnimationFrame(rafNo);
  video.pause();
  olcum = null;
  seritTemizle();
  video.currentTime = 0;
  $('#sayac').textContent = '0,00 sn';
  $('#oynat').hidden = false;
  asama('hazir');
  uyar(mesaj);
}

function oynat(kendi) {
  if (!adres) return;
  const no = ++oturum;
  uyar('');
  sesKur();
  if (ses) ses.baglam.resume().catch(() => {});
  seritTemizle();
  olcum = yeniOlcum();
  video.muted = !ses && !sesAcik;
  if (video.currentTime > 0.05) video.currentTime = 0;
  else if (video.readyState >= 2) kareIsle(0);
  $('#oynat').hidden = true;
  asama('oynuyor');
  duyur('Oynatılıyor, ölçüyoruz.');

  const kareGeriCagirim = typeof video.requestVideoFrameCallback === 'function';
  if (kareGeriCagirim) {
    const her = (_, bilgi) => {
      if (no !== oturum) return;
      if (!video.seeking) kareIsle(bilgi.mediaTime);
      video.requestVideoFrameCallback(her);
    };
    video.requestVideoFrameCallback(her);
  }

  const dongu = () => {
    if (no !== oturum) return;
    const t = video.currentTime;
    if (!video.paused && !video.seeking) {
      sesIsle();
      // Geri çağrım yoksa ya da yoğunlukta susarsa kareyi döngü alır.
      const sonKare = olcum.kareler[olcum.kareler.length - 1];
      if ((!kareGeriCagirim || t - (sonKare ? sonKare.t : 0) > 0.15) && video.readyState >= 2) kareIsle(t);
      if (t < SURE) {
        const k = Math.floor(t / ADIM);
        hucreler[k].li.append(kafa);
        kafa.style.left = `${(t / ADIM - k) * 100}%`;
      }
      $('#sayac').textContent = `${sayi(Math.min(t, SURE), 2)} sn`;
    }
    if (t >= SURE || video.ended) return bitir();
    if (t !== olcum.ilerleme[0]) olcum.ilerleme = [t, performance.now()];
    else if (performance.now() - olcum.ilerleme[1] > 8000) return durdur(HATA.takildi);
    rafNo = requestAnimationFrame(dongu);
  };

  const soz = video.play();
  if (soz) soz.catch(() => { if (no === oturum) durdur(kendi === true ? '' : HATA.oynamadi); });
  rafNo = requestAnimationFrame(dongu);
}

function bitir() {
  const bitenSure = Math.min(video.currentTime, SURE);
  const iz = sesIzi();
  video.pause();
  oturum++;
  kafa.remove();
  const o = olcum;
  bekleyenKesmeler(Infinity);
  gecisBitir();
  if (!o.kareler.length) return durdur(HATA.takildi);
  // Arada yarım saniyeden uzun boşluk varsa saniyelere güvenilmez.
  const anlar = [0, ...o.kareler.map((k) => k.t), bitenSure];
  const delik = anlar.some((t, i) => i && t - anlar[i - 1] > 0.5);
  if (delik && !kacirma++) return durdur(HATA.yetisemedi);

  const kisa = video.duration < SURE - 0.05;
  const sureYazi = kisa ? `${sayi(bitenSure)} saniye` : 'Beş saniye';
  const ilkKare = o.kareler[0];
  const sonKare = o.kareler[o.kareler.length - 1];
  const bulgu = {};

  const ilk = o.kesmeler.sort((a, b) => a.t - b.t)[0];
  bulgu.kesme = ilk
    ? [`${sayi(ilk.t)} sn`, doldur(SOZ[ilk.gecis ? 'gecisVar' : 'kesmeVar'][0], { t: sayi(ilk.t) }), ilk.gecis ? 'Sahne ilk kez, yumuşak bir geçişle değişiyor.' : 'Sahne ilk kez değişiyor.']
    : ['Kesme yok', doldur(SOZ.kesmeYok[0], { d: sureYazi })];

  const duyulan = o.sesler.some((s) => s.db > -90);
  const an = o.sesler.length ? ilkSes(o.sesler) : null;
  if (iz === false && !duyulan) bulgu.ses = ['Ses yok', SOZ.izYok[0]];
  else if (!o.sesler.length) bulgu.ses = ['Ölçülemedi', SOZ.olculemedi[0]];
  else if (an === null) bulgu.ses = ['Sessiz', doldur(SOZ.sessiz[0], { d: sureYazi })];
  else if (an < 0.2) bulgu.ses = ['0,0 sn', SOZ.sesBastan[0]];
  else bulgu.ses = [`${sayi(an)} sn`, doldur(SOZ.sesVar[0], { t: sayi(an) }), 'İlk ses geliyor.'];

  const uc = fark(ilkKare, sonKare);
  const degisti = uc.h > 0.4 || (uc.h > 0.2 && uc.p > 0.13);
  bulgu.fark = degisti
    ? doldur(SOZ.baska[0], { s: kisa ? `${sureYazi}de` : 'Beş saniyede' })
    : doldur(SOZ.ayni[0], { s: kisa ? sureYazi : 'Beş saniye' });
  if (ilkKare.isik < 0.06) bulgu.fark += ' İlk kareniz neredeyse simsiyah.';

  sonOlcum = { ...o, bulgu, sure: bitenSure, delik };
  olcum = null;
  birak();
  goster(kisa);
}

function kopyala(hedef, kaynak) {
  hedef.width = kaynak.width;
  hedef.height = kaynak.height;
  hedef.getContext('2d').drawImage(kaynak, 0, 0);
}

function goster(kisa) {
  const { bulgu, ilk, son, sure } = sonOlcum;
  $('#kesme-deger').textContent = bulgu.kesme[0];
  $('#kesme-soz').textContent = bulgu.kesme[2] || bulgu.kesme[1];
  $('#ses-deger').textContent = bulgu.ses[0];
  $('#ses-soz').textContent = bulgu.ses[2] || bulgu.ses[1];
  $('#fark-soz').textContent = bulgu.fark;
  $('#son-yazi').textContent = kisa ? 'Son kare' : '5. saniye';
  const notlar = [];
  if (kisa) notlar.push(`Videonuz beş saniyeden kısa; ${sayi(sure)} saniyenin hepsine baktık.`);
  if (sonOlcum.delik) notlar.push('Cihaz bazı kareleri atladı; saniyeler yaklaşık.');
  $('#kisa-not').textContent = notlar.join(' ');
  $('#kisa-not').hidden = !notlar.length;
  kopyala($('#kare-ilk'), ilk);
  kopyala($('#kare-son'), son);
  kopyala($('#kare-soru'), ilk);
  sahne.hidden = true;
  $('#bulgular').hidden = false;
  $('#soru').hidden = false;
  asama('bitti');
  duyur(`Ölçüm bitti. ${bulgu.kesme[1]} ${bulgu.ses[1]} ${bulgu.fark}`);
  $('#bulgular').focus({ preventScroll: true });
  $('#masa').scrollIntoView({ behavior: yumusak(), block: 'start' });
  kartYap();
}

/* Kart */

function satirlar(c, metin, genislik) {
  const cikti = [''];
  for (const s of metin.split(' ')) {
    const son = cikti[cikti.length - 1];
    const dene = son ? `${son} ${s}` : s;
    if (son && c.measureText(dene).width > genislik) cikti.push(s);
    else cikti[cikti.length - 1] = dene;
  }
  return cikti;
}

async function kartYap() {
  const veri = sonOlcum;
  try {
    await Promise.all([
      document.fonts.load('500 92px Geist', 'İışğ'),
      document.fonts.load('400 40px Geist', 'İışğ'),
      document.fonts.load('400 40px "Geist Mono"', 'İışğ'),
    ]);
  } catch (e) { /* sistem yazısıyla devam */ }
  if (veri !== sonOlcum) return;

  const tuval = document.createElement('canvas');
  tuval.width = 1080;
  tuval.height = 1920;
  const c = tuval.getContext('2d');
  c.fillStyle = '#26211D';
  c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = '#E8E6DF';
  c.font = '500 92px Geist, system-ui, sans-serif';
  c.fillText('İlk beş saniyem.', 60, 164);

  const dikey = oran < 0.9;
  const sutun = dikey ? 5 : 4;
  const gen = 960 / sutun;
  const boy = dikey ? 224 : Math.round(gen / sinirla(oran, 1, 16 / 9) * (oran < 1.2 ? 0.72 : 1));
  const dalga = 40;
  const satirBoy = boy + dalga + 10;
  const ust = 228;
  hucreler.forEach((h, k) => {
    const x = 60 + (k % sutun) * gen;
    const y = ust + Math.floor(k / sutun) * satirBoy;
    c.fillStyle = '#1B1714';
    c.fillRect(x, y, gen - 3, boy + dalga);
    if (h.dolu) {
      const olcek = Math.max((gen - 3) / h.kare.width, boy / h.kare.height);
      const sw = (gen - 3) / olcek;
      const sh = boy / olcek;
      c.drawImage(h.kare, (h.kare.width - sw) / 2, (h.kare.height - sh) / 2, sw, sh, x, y, gen - 3, boy);
      c.drawImage(h.dalga, x, y + boy, gen - 3, dalga);
    }
  });
  for (const kesme of veri.kesmeler) {
    const k = sinirla(Math.floor(kesme.t / ADIM), 0, HUCRE - 1);
    const x = 60 + (k % sutun) * gen + sinirla((kesme.t - k * ADIM) / ADIM, 0, 1) * (gen - 3);
    const y = ust + Math.floor(k / sutun) * satirBoy;
    c.fillStyle = '#BFE8EE';
    c.fillRect(x - 3, y - 4, 6, boy + dalga + 4);
    c.beginPath();
    c.moveTo(x - 17, y - 8);
    c.lineTo(x + 17, y - 8);
    c.lineTo(x, y + 18);
    c.fill();
  }

  const bolum = ust + Math.ceil(HUCRE / sutun) * satirBoy;
  const alanSonu = 1750;
  const bulgular = [veri.bulgu.kesme[1], veri.bulgu.ses[1], veri.bulgu.fark];
  c.font = '400 40px Geist, system-ui, sans-serif';
  const bloklar = bulgular.map((b) => satirlar(c, b, 960));
  const metinBoy = bloklar.reduce((t, b) => t + b.length * 52, 0);
  const ara = sinirla((alanSonu - bolum - metinBoy) / 4, 22, 72);
  let y = bolum + ara;
  bloklar.forEach((blok) => {
    c.fillStyle = 'rgba(232,230,223,.16)';
    c.fillRect(60, y - ara / 2, 960, 2);
    c.fillStyle = '#E8E6DF';
    for (const s of blok) { y += 52; c.fillText(s, 60, y - 12); }
    y += ara;
  });

  c.fillStyle = '#B2AFA9';
  c.fillText('Sizinki nasıl başlıyor?', 60, 1800);
  c.fillStyle = '#E8E6DF';
  c.font = '400 52px "Geist Mono", ui-monospace, monospace';
  c.fillText('coldopen.tr', 60, 1868);

  tuval.toBlob((blob) => {
    if (!blob || veri !== sonOlcum) return;
    kartAdresi = URL.createObjectURL(blob);
    $('#indir').href = kartAdresi;
    $('#kart-onizleme').src = kartAdresi;
    $('#kart').hidden = false;
  }, 'image/png');
}

/* Bağlantılar */

seritKur();
matchMedia('(min-width: 720px)').addEventListener?.('change', dizilis);

const dosya = $('#dosya');
const sec = () => { sesKur(); if (ses) ses.baglam.resume().catch(() => {}); dosya.value = ''; dosya.click(); };
$('#sec').addEventListener('click', sec);
document.querySelectorAll('.baska').forEach((b) => b.addEventListener('click', sec));
dosya.addEventListener('change', () => {
  yukle(dosya.files[0]);
  window.scrollTo({ top: 0 });
});

$('#ornek').addEventListener('click', async () => {
  sesKur(); if (ses) ses.baglam.resume().catch(() => {});
  uyar('');
  duyur('Örnek video açılıyor.');
  try {
    const yanit = await fetch('ornek.mp4');
    if (!yanit.ok) throw new Error(yanit.status);
    const parca = await yanit.blob();
    yukle(new Blob([parca], { type: 'video/mp4' }));
  } catch (e) {
    uyar(HATA.ornek); duyur('');
  }
});

$('#oynat').addEventListener('click', oynat);

$('#sesdugme').addEventListener('click', (e) => {
  sesAcik = !sesAcik;
  e.currentTarget.textContent = sesAcik ? 'Sesi kapatın' : 'Sesi açın';
  if (ses) ses.kazanc.gain.value = sesAcik ? 1 : 0;
  else if (kok.dataset.asama === 'oynuyor') video.muted = !sesAcik;
});

document.querySelectorAll('.secenek').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.secenek').forEach((d) => d.setAttribute('aria-pressed', String(d === b)));
  $('#oneri').textContent = SOZ[b.dataset.cevap][0];
}));

document.addEventListener('visibilitychange', () => {
  if (document.hidden && kok.dataset.asama === 'oynuyor') durdur(HATA.gizlendi);
});

const dosyaMi = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
window.addEventListener('dragover', (e) => {
  if (!dosyaMi(e)) return;
  e.preventDefault();
  kok.classList.add('surukle');
});
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) kok.classList.remove('surukle'); });
window.addEventListener('drop', (e) => {
  if (!dosyaMi(e)) return;
  e.preventDefault();
  kok.classList.remove('surukle');
  yukle(e.dataTransfer.files[0]);
});
window.addEventListener('pagehide', () => { if (kok.dataset.asama !== 'bitti') sifirla(); });
})();
