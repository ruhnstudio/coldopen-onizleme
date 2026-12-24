// Yedi Buçuk: sayfanın akışı. Perde (kumas.js), sahne (sahne.js) ve program burada buluşur.
import * as THREE from '../vendor/three.module.min.js';
import { Perde } from './kumas.js';
import { Sahne } from './sahne.js';
import { programKur, icsIndir } from './program.js';

const kok = document.documentElement;
const $ = (id) => document.getElementById(id);
const tuval = $('tuval');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
const telefon = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const sorgu = new URLSearchParams(location.search);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- metin: program, bu akşam, ayrıntı ----------
const program = programKur();
const buyuk = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const kunye = (a) => `${buyuk(a.ne)}, ${a.gun} ${a.ay} · 19.30 · ${a.tur} · ${a.dk} dk`;
let secili = 0;
let onizle = null;
const satirlar = [...document.querySelectorAll('#liste .satir')];
const afisSec = $('afisAksam');

function ayrintiYaz() {
  const a = program[secili];
  $('ayAd').textContent = a.ad;
  $('ayKunye').textContent = kunye(a);
  $('aySoz').textContent = a.soz;
  satirlar.forEach((b, i) => {
    if (i === secili) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  });
}

function sec(i) {
  secili = i;
  ayrintiYaz();
  if (afisSec.value !== String(i)) {
    afisSec.value = String(i);
    if (afisYakin) afisYenile();
  }
  sahneSec();
  iste();
}

(function metinKur() {
  const bu = program[0];
  $('baAd').textContent = bu.ad;
  $('baKunye').textContent = `Bu akşam 19.30 · ${bu.tur} · ${bu.dk} dk`;
  $('baSoz').textContent = bu.soz;
  satirlar.forEach((b, i) => {
    const a = program[i];
    b.querySelector('.ad').textContent = a.ad;
    b.querySelector('.tur').textContent = a.tur;
    const g = document.createElement('span');
    g.className = 'gun';
    g.textContent = `${a.gunAdiKisa} ${a.gun}`;
    b.prepend(g);
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { onizle = i; sahneSec(); iste(); } });
    b.addEventListener('pointerleave', () => { if (onizle === i) { onizle = null; sahneSec(); iste(); } });
    b.addEventListener('focus', () => { onizle = i; sahneSec(); iste(); });
    b.addEventListener('blur', () => { if (onizle === i) { onizle = null; sahneSec(); iste(); } });
    b.addEventListener('click', () => sec(i));
  });
  program.forEach((a, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `${a.gunAdiKisa} ${a.gun} ${a.ayKisa} · ${a.ad}`;
    afisSec.appendChild(o);
  });
  ayrintiYaz();
  $('baTakvim').addEventListener('click', () => icsIndir(program[0]));
  $('ayTakvim').addEventListener('click', () => icsIndir(program[secili]));
})();

// ---------- afiş (sonradan yüklenir) ----------
let afisModul = null;
let afisYakin = false;
let afisSira = 0;
async function afisYenile() {
  const sira = ++afisSira;
  try {
    afisModul ||= await import('./afis.js');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (e) {
    $('afisNot').textContent = 'Afiş hazırlanamadı. Sayfayı yenileyip yeniden deneyin.';
    return;
  }
  if (sira !== afisSira) return;
  const a = program[+afisSec.value || 0];
  const duzen = document.querySelector('input[name="duzen"]:checked').value;
  afisModul.afisCiz(ortam, a, duzen, $('afisTuval'));
}
afisSec.addEventListener('change', afisYenile);
document.querySelectorAll('input[name="duzen"]').forEach((r) => r.addEventListener('change', afisYenile));
$('afisIndir').addEventListener('click', async () => {
  await afisYenile();
  if (afisModul) afisModul.afisIndir($('afisTuval'), program[+afisSec.value || 0]);
});
if ('IntersectionObserver' in window) {
  const g = new IntersectionObserver((k) => {
    if (k.some((x) => x.isIntersecting)) { afisYakin = true; g.disconnect(); afisYenile(); }
  }, { rootMargin: '700px 0px' });
  g.observe($('afis'));
} else { afisYakin = true; afisYenile(); }

// Sahneden inince üst çubuğun arkası kapanır, yazı yazının üstüne binmez
const ustCubuk = document.querySelector('.ust');
const ustYaz = () => ustCubuk.classList.toggle('dolu', window.scrollY > innerHeight * 0.4);
addEventListener('scroll', ustYaz, { passive: true });
ustYaz();

// ---------- üç boyut ----------
let renderer = null, scene = null, kamera = null, perde = null, sahne = null, dunya = null;
let kurW = 0, kurH = 0;
let px = Math.min(window.devicePixelRatio || 1, 2);
let mod = 1;          // 1: perde, 2: program
let duraklat = false; // afiş bölümü ekranı kapladığında çizim durur
let acikMi = false;
let dongu = false;
let hazir = false;
const durum = { salon: 1, isik: 0, spot: 1, kay: 0, gorus: 0 };
const bProgram = $('program'), bAfis = $('afis');
const perdeDugme = $('perdeDugme');

const ortam = {
  THREE,
  get renderer() { return renderer; },
  get scene() { return scene; },
  get perde() { return perde; },
  get sahne() { return sahne; },
  get dunya() { return dunya; },
  yerles: (n) => yerles(n),
  geriAl: () => { boyutla(); guncelle(0); ciz(); },
};

function sahneSec() {
  if (!sahne) return;
  const a = mod === 1 ? program[0] : program[onizle ?? secili];
  sahne.ayarla(a.sahne, !dongu);
}

function durumYaz() {
  kok.dataset.perde = acikMi ? 'acik' : 'kapali';
  perdeDugme.textContent = acikMi ? 'Perdeyi kapat' : 'Perdeyi aç';
}

// kumaşı yerine oturt: ilk kare ve hareketsiz kip için
function yerles(n = 70) {
  for (let i = 0; i < n; i++) perde.tekAdim(1 / 120);
  for (const k of perde.kanatlar) k.golgeYaz();
  perde.halkaYaz();
}

function modHedef() {
  if (mod === 2) return dunya.dikey ? [1, 1] : [0, 1];
  return acikMi ? [1, 1] : [0, 0];
}

function dunyaKur() {
  const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight;
  dunya = { W: (10 * w) / h, dikey: w / h < 0.8, yUst: 4.07, yRay: 4.2, zemin: -4.62, etek: -4.56 };
  if (perde) { scene.remove(perde.grup); perde.dagit(); }
  if (sahne) {
    scene.remove(sahne.grup);
    sahne.grup.traverse((n) => { if (n.geometry) n.geometry.dispose(); });
    sahne.dagit();
  }
  perde = new Perde(dunya, { inceltme: telefon ? 2 : 3, durgun: azHareket.matches });
  const yarimYok = !(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  sahne = new Sahne(dunya, renderer, { telefon, yarimYok });
  scene.add(sahne.grup, perde.grup);
  kurW = w; kurH = h;
  perde.bagli = !(mod === 2 && !dunya.dikey);
  const [s, g] = modHedef();
  perde.hedefle(s, g);
  perde.hemenKoy(s, g);
  yerles(80);
  sahneSec();
  boyutla();
}

function boyutla() {
  const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight;
  renderer.setPixelRatio(px);
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
  gorusYaz();
  sahne.boyut(w, h, px);
}

function gorusYaz() {
  const w = tuval.clientWidth || innerWidth, h = tuval.clientHeight || innerHeight;
  if (durum.gorus > 0.002) kamera.setViewOffset(w, h, 0, durum.gorus * h, w, h);
  else if (kamera.view && kamera.view.enabled) kamera.clearViewOffset();
}

function modHesapla(ilk) {
  const y = window.scrollY, vh = innerHeight;
  const yeni = y < bProgram.offsetTop - vh * 0.55 ? 1 : 2;
  duraklat = y >= bAfis.offsetTop - 1;
  if (yeni === mod && !ilk) return;
  mod = yeni;
  if (!perde) return;
  perde.bagli = !(mod === 2 && !dunya.dikey);
  const [s, g] = modHedef();
  perde.hedefle(s, g);
  if (ilk || !dongu) { perde.hemenKoy(s, g); yerles(60); }
  sahneSec();
}

// ---------- işaretçi ----------
const isaret = { x: 0, y: 0, ox: 0, oy: 0, var: false, basili: false, id: null };
const ndc = new THREE.Vector2();
const isinci = new THREE.Raycaster();
function isin(x, y) {
  const r = tuval.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  isinci.setFromCamera(ndc, kamera);
  return isinci.ray;
}

function perdeCevir() {
  if (!perde) return;
  const v = acikMi ? 0 : 1;
  perde.birak();
  perde.bagli = true;
  perde.hedefle(v, v);
  if (!dongu) {
    perde.hemenKoy(v, v);
    yerles(60);
    acikMi = v === 1;
    durumYaz();
  }
  iste();
}
perdeDugme.addEventListener('click', perdeCevir);

function isaretKur() {
  addEventListener('pointerdown', (e) => {
    if (!hazir || duraklat) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest && e.target.closest('a, button, select, input, label, .liste, .b-afis, .alt')) return;
    isaret.x = isaret.ox = e.clientX;
    isaret.y = isaret.oy = e.clientY;
    isaret.var = true;
    if (!dongu) {
      // hareketsiz kip: dokunmak perdeyi açar ya da kapatır
      if (mod === 1 && perde.bul(isin(e.clientX, e.clientY), 0.7)) perdeCevir();
      return;
    }
    if (perde.asagi(isin(e.clientX, e.clientY))) {
      isaret.basili = true;
      isaret.id = e.pointerId;
      kok.classList.add('tutuyor');
      if (e.pointerType === 'mouse') e.preventDefault();
    }
  });
  addEventListener('pointermove', (e) => {
    if (isaret.basili && e.pointerId !== isaret.id) return;
    isaret.x = e.clientX;
    isaret.y = e.clientY;
    if (!isaret.var) { isaret.ox = isaret.x; isaret.oy = isaret.y; isaret.var = true; }
  }, { passive: true });
  const birak = (e) => {
    if (!isaret.basili || (e && e.pointerId !== isaret.id)) return;
    isaret.basili = false;
    isaret.id = null;
    kok.classList.remove('tutuyor');
    perde.birak();
    // yarıdan fazla açıldıysa karşı ağırlık işi bitirir
    if (mod === 1) {
      const a = perde.aciklik;
      if (a > 0.3 && a < 0.985) perde.hedefle(1, 1);
    }
    if (e && e.pointerType !== 'mouse') isaret.var = false;
  };
  addEventListener('pointerup', birak);
  addEventListener('pointercancel', birak);
  document.addEventListener('pointerleave', () => { if (!isaret.basili) isaret.var = false; });
  addEventListener('blur', () => birak(null));
}

// ---------- kare ----------
function guncelle(dt) {
  const hareketsiz = !dongu;
  if (isaret.var && !hareketsiz) {
    const olcek = 10 / (tuval.clientHeight || innerHeight);
    const hiz = { x: (isaret.x - isaret.ox) * olcek, y: -(isaret.y - isaret.oy) * olcek };
    perde.hareket(isin(isaret.x, isaret.y), isaret.basili, isaret.basili ? null : hiz);
    isaret.ox = isaret.x;
    isaret.oy = isaret.y;
  }
  if (mod === 2 && !isaret.basili) { const [s, g] = modHedef(); perde.hedefle(s, g); }
  if (!hareketsiz) perde.adim(dt);

  const a = perde.aciklik;
  let salonH, isikH, spotH, kayH = 0, gorusH = 0;
  if (mod === 1) {
    const h = perde.hedef;
    if (h.sol !== null && Math.abs(perde.sol.aciklik - h.sol) < 0.012 && Math.abs(perde.sag.aciklik - h.sag) < 0.012) perde.hedefle(null, null);
    const onceki = acikMi;
    if (a > 0.55) acikMi = true; else if (a < 0.3) acikMi = false;
    if (onceki !== acikMi) durumYaz();
    salonH = 1 - ss(0.05, 0.5, a);
    isikH = ss(0.1, 0.55, a);
    spotH = salonH;
  } else if (dunya.dikey) {
    salonH = 0.1; isikH = 1; spotH = 0; gorusH = 0.44;
  } else {
    salonH = 0.3; isikH = 1; spotH = 0; kayH = 0.27 * dunya.W;
  }
  const yak = (hiz) => (hareketsiz ? 1 : 1 - Math.exp(-dt * hiz));
  durum.salon += (salonH - durum.salon) * yak(3.4);
  durum.isik += (isikH - durum.isik) * yak(isikH > durum.isik ? 2.0 : 3.6);
  durum.spot += (spotH - durum.spot) * yak(4);
  durum.kay += (kayH - durum.kay) * yak(3);
  durum.gorus += (gorusH - durum.gorus) * yak(4);

  sahne.kayan.position.x = durum.kay;
  sahne.adim(dt, durum.isik, hareketsiz);
  const u = perde.ortakU;
  u.uSalon.value = durum.salon;
  u.uSpot.value = durum.spot;
  u.uSahneRenk.value.copy(sahne.sizinti);
  u.uSahnePos.value.x = durum.kay * 0.7;
  gorusYaz();
}

function ciz() {
  renderer.shadowMap.needsUpdate = true;
  perde.ortakU.uAyna.value = 1;
  sahne.yansit(renderer, scene, kamera);
  perde.ortakU.uAyna.value = 0;
  renderer.render(scene, kamera);
}

const olcum = (window.__olcum = { fps: 0, kareMs: 0, px });
let once = 0, sayac = 0, toplam = 0, kareNo = 0;
function kare(simdi) {
  if (!dongu) return;
  requestAnimationFrame(kare);
  const ham = (simdi - once) / 1000;
  once = simdi;
  if (duraklat || document.hidden) return;
  const dt = Math.min(0.05, Math.max(0, ham));
  guncelle(dt);
  ciz();
  kareNo++;
  if (ham > 0 && ham < 0.25 && kareNo > 40) {
    olcum.kareMs = olcum.kareMs ? olcum.kareMs * 0.95 + ham * 50 : ham * 1000;
    olcum.fps = 1000 / olcum.kareMs;
    sayac++; toplam += ham;
    if (sayac >= 50) {
      // kare süresi uzadıysa çözünürlüğü kademeli düşür
      if (toplam / sayac > 1 / 44 && px > 1) { px = Math.max(1, px - 0.25); olcum.px = px; boyutla(); }
      sayac = 0; toplam = 0;
    }
  }
}

let istendi = false;
function iste() {
  if (!hazir || dongu || istendi) return;
  istendi = true;
  requestAnimationFrame(() => { istendi = false; if (!duraklat) { guncelle(0); ciz(); } });
}

function donguAyarla() {
  const calis = !azHareket.matches;
  if (calis === dongu) return;
  dongu = calis;
  if (dongu) { once = performance.now(); requestAnimationFrame(kare); }
  else iste();
}

function webglYok() {
  kok.classList.add('webgl-yok');
  renderer = null;
}

async function baslat() {
  if (sorgu.has('webglyok')) return webglYok();
  try {
    renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: !telefon, powerPreference: 'high-performance' });
  } catch (e) {
    return webglYok();
  }
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x020304, 1);
  scene = new THREE.Scene();
  kamera = new THREE.PerspectiveCamera((2 * Math.atan(5 / 14) * 180) / Math.PI, 1, 1, 60);
  kamera.position.set(0, 0, 14);
  tuval.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dongu = false; hazir = false; webglYok(); });

  // perdedeki yazı ve fon duvarındaki harfler sayfanın yazı tipiyle çizilir
  if (document.fonts && document.fonts.load) {
    await Promise.race([
      Promise.all([document.fonts.load('800 80px "Bricolage Dar"', 'Perdeyi siz açın.'), document.fonts.load('600 16px "Bricolage"', 'aç')]),
      new Promise((r) => setTimeout(r, 1800)),
    ]).catch(() => {});
  }

  modHesapla(true);
  dunyaKur();
  durumYaz();
  hazir = true;
  isaretKur();
  addEventListener('scroll', () => { modHesapla(false); iste(); }, { passive: true });
  let bt = 0;
  addEventListener('resize', () => {
    clearTimeout(bt);
    bt = setTimeout(() => {
      const w = tuval.clientWidth, h = tuval.clientHeight;
      if (!w || !h || !hazir) return;
      const dikeyYeni = w / h < 0.8;
      if (dikeyYeni !== dunya.dikey || Math.abs(w - kurW) / kurW > 0.04 || Math.abs(h - kurH) / kurH > 0.2) dunyaKur();
      else boyutla();
      modHesapla(false);
      iste();
    }, 140);
  });
  azHareket.addEventListener('change', donguAyarla);
  donguAyarla();
  if (!dongu) { guncelle(0); ciz(); }
  kok.classList.add('hazir');
  if (sorgu.has('sinama')) {
    window.__yb = {
      get perde() { return perde; }, get sahne() { return sahne; }, get kamera() { return kamera; },
      durum, program, sec, guncelle, ciz, yerles,
      get mod() { return mod; }, get acikMi() { return acikMi; },
    };
  }
}

baslat();
