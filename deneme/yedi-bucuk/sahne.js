// Yedi Buçuk — Etkileşim, zaman cetveli, program duvarı (FLIP), .ics ve 1080×1350 PNG
import {
  EVENINGS,
  TYPES,
  TYPE_LABELS,
  getEveningDateInfo,
  buildICS,
} from './program.js';
import {
  PosterEngine,
  renderPoster,
  renderPosterToPngDataUrl,
  getCanonicalState,
  boyali,
} from './afis.js';

const baseDate = new Date();
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const heroSection = document.getElementById('afis-sahnesi');
const tuvalAlan = document.getElementById('tuval-alan');
const heroCanvas = document.getElementById('hero-canvas');
const printCanvas = document.getElementById('print-canvas');

const metaGun = document.getElementById('meta-gun');
const metaTur = document.getElementById('meta-tur');
const metaSure = document.getElementById('meta-sure');
const isBaslik = document.getElementById('is-baslik');
const isAciklama = document.getElementById('is-aciklama');
const eylemDurum = document.getElementById('eylem-durum');
const baskiDurum = document.getElementById('baski-durum');

const cetvelGun = document.getElementById('cetvel-gun');
const cetvelTur = document.getElementById('cetvel-tur');
const cetvelAd = document.getElementById('cetvel-ad');
const cetvelSure = document.getElementById('cetvel-sure');
const cetvelRay = document.getElementById('cetvel-ray');
const cetvelIb = document.getElementById('cetvel-ibresi');
const cetvelDuraklar = document.getElementById('cetvel-duraklar');

const turSuzgec = document.getElementById('tur-suzgec');
const programDuvari = document.getElementById('program-duvari');

const baskiSeciliAd = document.getElementById('baski-secili-ad');
const baskiSeciliGun = document.getElementById('baski-secili-gun');

const btnIcs = document.getElementById('btn-ics');
const btnPngHero = document.getElementById('btn-png-hero');
const btnOnceki = document.getElementById('btn-onceki');
const btnSonraki = document.getElementById('btn-sonraki');
const baskiOnceki = document.getElementById('baski-onceki');
const baskiSonraki = document.getElementById('baski-sonraki');
const btnPngBaski = document.getElementById('btn-png-baski');
const btnIcsBaski = document.getElementById('btn-ics-baski');

const heroCtx = heroCanvas ? heroCanvas.getContext('2d') : null;
const printCtx = printCanvas ? printCanvas.getContext('2d') : null;

if (!heroCtx) {
  document.documentElement.classList.add('no-canvas');
} else {
  document.documentElement.classList.add('js-hazir');
}

const engine = new PosterEngine(0);
engine.setReducedMotion(motionQuery.matches);

let activeIndex = 0;
let activeFilter = 'tumu';
let heroVisible = true;
let heroSize = { w: 800, h: 700, dpr: 1 };
let lastFrameTs = performance.now();
let rafId = null;

// Kare hızı ölçümü (son 60 karelik pencere)
const frameTimes = [];
function recordFrame(dtMs) {
  if (dtMs > 0 && dtMs < 200) {
    frameTimes.push(dtMs);
    if (frameTimes.length > 60) frameTimes.shift();
  }
}

function getMeasuredFps() {
  if (frameTimes.length < 5) return 60;
  const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
  return Math.round(1000 / avg);
}

// ============================================================================
// TEMA VE METİN GÜNCELLEME
// ============================================================================

function syncHeroThemeFromState(cur) {
  const { alt, ust, kenar } = engine.baski();
  const st = { ...getCanonicalState(kenar >= 0.985 ? ust : alt), pos: cur.pos };
  const r = (arr) => `rgb(${Math.round(arr[0])}, ${Math.round(arr[1])}, ${Math.round(arr[2])})`;
  heroSection.style.setProperty('--hero-bg', r(st.bg));
  heroSection.style.setProperty('--hero-fg', r(st.fg));
  heroSection.style.setProperty('--hero-muted', r(st.muted));
  heroSection.style.setProperty('--hero-accent', r(st.accent));
  heroSection.style.setProperty(
    '--hero-line',
    `rgba(${Math.round(st.fg[0])}, ${Math.round(st.fg[1])}, ${Math.round(st.fg[2])}, 0.24)`
  );

  // Cetvel ibresini durak merkezine kaydır
  const pct = ((st.pos + 0.5) / EVENINGS.length) * 100;
  cetvelIb.style.left = `${pct}%`;
}

const durakButtons = [];
const wallCards = [];
const wallCanvases = [];

function updateTextUI(index) {
  const ev = EVENINGS[index];
  const info = getEveningDateInfo(index, baseDate);
  const turLabel = TYPE_LABELS[ev.type];

  metaGun.textContent = info.dayLine;
  metaTur.textContent = turLabel;
  metaSure.textContent = ev.duration;
  isBaslik.textContent = ev.title;
  isAciklama.textContent = ev.desc;

  cetvelGun.textContent = info.dayLine;
  cetvelTur.textContent = turLabel;
  cetvelAd.textContent = ev.title;
  cetvelSure.textContent = ev.duration;

  cetvelRay.setAttribute('aria-valuenow', String(index + 1));
  cetvelRay.setAttribute(
    'aria-valuetext',
    `${info.dayLine}, ${turLabel}, ${ev.title}, ${ev.duration}`
  );

  baskiSeciliAd.textContent = `${ev.title} (${turLabel})`;
  baskiSeciliGun.textContent = `${info.dayLine} · 19.30 · ${ev.duration}`;

  durakButtons.forEach((btn, i) => {
    btn.setAttribute('aria-current', i === index ? 'true' : 'false');
  });

  wallCards.forEach((card, i) => {
    card.classList.toggle('secili', i === index);
    card.setAttribute('aria-pressed', i === index ? 'true' : 'false');
  });

  renderPrintPreview(index);
}

function selectEvening(index, { snap = false } = {}) {
  const clamped = Math.max(0, Math.min(EVENINGS.length - 1, Math.round(index)));
  activeIndex = clamped;
  if (snap || motionQuery.matches) {
    engine.snapTo(clamped);
  } else {
    engine.setTarget(clamped, false);
  }
  updateTextUI(clamped);
  syncHeroThemeFromState(engine.cur);
  drawHeroNow();
}

function scrubEvening(floatPos) {
  const clamped = Math.max(0, Math.min(EVENINGS.length - 1, floatPos));
  engine.setTarget(clamped, true);
  const nearest = Math.round(clamped);
  if (nearest !== activeIndex) {
    activeIndex = nearest;
    updateTextUI(nearest);
  }
  if (motionQuery.matches) {
    syncHeroThemeFromState(engine.cur);
    drawHeroNow();
  }
}

// ============================================================================
// CETVEL (14 DURAK · FARE, PARMAK VE KLAVYE)
// ============================================================================

function buildRuler() {
  cetvelDuraklar.innerHTML = '';
  durakButtons.length = 0;

  EVENINGS.forEach((ev, idx) => {
    const info = getEveningDateInfo(idx, baseDate);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cetvel-durak';
    btn.tabIndex = -1; // Klavye odağı üst slider öğesindedir
    btn.setAttribute('aria-label', `${info.dayLine}: ${ev.title}`);
    btn.setAttribute('aria-current', idx === activeIndex ? 'true' : 'false');

    const dot = document.createElement('span');
    dot.className = 'durak-nokta';
    dot.style.backgroundColor = ev.palette.accent;
    dot.setAttribute('aria-hidden', 'true');

    const lbl = document.createElement('span');
    lbl.className = 'durak-etiket';
    lbl.textContent = info.weekdayShort;

    const num = document.createElement('span');
    num.className = 'durak-sira';
    num.textContent = String(idx + 1);

    btn.append(dot, lbl, num);
    cetvelDuraklar.appendChild(btn);
    durakButtons.push(btn);
  });
}

function clientXToPos(clientX) {
  const rect = cetvelRay.getBoundingClientRect();
  const rel = (clientX - rect.left) / Math.max(1, rect.width);
  // 14 eşit sütun: 0. sütun merkezi 0.5/14, 13. sütun merkezi 13.5/14
  const raw = rel * EVENINGS.length - 0.5;
  return Math.max(0, Math.min(EVENINGS.length - 1, raw));
}

let rulerDragging = false;
let rulerPointerId = null;

cetvelRay.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  rulerDragging = true;
  rulerPointerId = e.pointerId;
  cetvelRay.classList.add('surukleniyor');
  cetvelRay.setPointerCapture(e.pointerId);
  cetvelRay.focus({ preventScroll: true });
  scrubEvening(clientXToPos(e.clientX));
});

cetvelRay.addEventListener('pointermove', (e) => {
  if (!rulerDragging || e.pointerId !== rulerPointerId) return;
  scrubEvening(clientXToPos(e.clientX));
});

function endRulerDrag(e) {
  if (!rulerDragging || e.pointerId !== rulerPointerId) return;
  rulerDragging = false;
  rulerPointerId = null;
  cetvelRay.classList.remove('surukleniyor');
  const target = Math.round(clientXToPos(e.clientX));
  selectEvening(target);
}

cetvelRay.addEventListener('pointerup', endRulerDrag);
cetvelRay.addEventListener('pointercancel', endRulerDrag);

cetvelRay.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault();
    selectEvening(Math.min(EVENINGS.length - 1, activeIndex + 1));
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault();
    selectEvening(Math.max(0, activeIndex - 1));
  } else if (e.key === 'Home') {
    e.preventDefault();
    selectEvening(0);
  } else if (e.key === 'End') {
    e.preventDefault();
    selectEvening(EVENINGS.length - 1);
  }
});

// Tuval üzerinde doğrudan yatay sürükleme (mobilde dikey kaydırmayı bozmadan)
let canvasDrag = null;
if (tuvalAlan) {
  tuvalAlan.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    canvasDrag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: activeIndex,
      active: false,
    };
  });

  tuvalAlan.addEventListener('pointermove', (e) => {
    if (!canvasDrag || e.pointerId !== canvasDrag.id) return;
    const dx = e.clientX - canvasDrag.startX;
    const dy = e.clientY - canvasDrag.startY;
    if (!canvasDrag.active) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        canvasDrag.active = true;
        tuvalAlan.classList.add('denendi');
        tuvalAlan.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 12) {
        canvasDrag = null;
        return;
      } else {
        return;
      }
    }
    const pxPerStep = Math.max(55, tuvalAlan.clientWidth / 7);
    scrubEvening(canvasDrag.startPos - dx / pxPerStep);
  });

  const endCanvasDrag = (e) => {
    if (!canvasDrag || e.pointerId !== canvasDrag.id) return;
    if (canvasDrag.active) {
      selectEvening(Math.round(engine.targetPos));
    }
    canvasDrag = null;
  };
  tuvalAlan.addEventListener('pointerup', endCanvasDrag);
  tuvalAlan.addEventListener('pointercancel', endCanvasDrag);
}

// Önceki / Sonraki düğmeleri ve genel klavye ok tuşları
function stepEvening(delta) {
  const next = (activeIndex + delta + EVENINGS.length) % EVENINGS.length;
  selectEvening(next);
}

btnOnceki.addEventListener('click', () => stepEvening(-1));
btnSonraki.addEventListener('click', () => stepEvening(1));
baskiOnceki.addEventListener('click', () => stepEvening(-1));
baskiSonraki.addEventListener('click', () => stepEvening(1));

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (document.activeElement === cetvelRay) return;
  if (e.key === 'ArrowRight') {
    stepEvening(1);
  } else if (e.key === 'ArrowLeft') {
    stepEvening(-1);
  }
});

// ============================================================================
// PROGRAM DUVARI + TÜR SÜZGECİ (FLIP ANİMASYONU)
// ============================================================================

function buildFilters() {
  turSuzgec.innerHTML = '';
  TYPES.forEach((t) => {
    const count =
      t.id === 'tumu'
        ? EVENINGS.length
        : EVENINGS.filter((ev) => ev.type === t.id).length;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suzgec-dugme';
    btn.dataset.type = t.id;
    btn.setAttribute('aria-pressed', t.id === activeFilter ? 'true' : 'false');
    btn.innerHTML = `<span>${t.label}</span><span class="suzgec-sayi">${count}</span>`;
    btn.addEventListener('click', () => applyFilter(t.id));
    turSuzgec.appendChild(btn);
  });
}

function buildWall() {
  programDuvari.innerHTML = '';
  wallCards.length = 0;
  wallCanvases.length = 0;

  EVENINGS.forEach((ev, idx) => {
    const info = getEveningDateInfo(idx, baseDate);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'afis-kart';
    btn.dataset.type = ev.type;
    btn.dataset.index = String(idx);
    btn.setAttribute('aria-label', `${info.dayLine}, ${TYPE_LABELS[ev.type]}: ${ev.title}. Büyük afişte aç.`);
    btn.setAttribute('aria-pressed', idx === activeIndex ? 'true' : 'false');

    const cv = document.createElement('canvas');
    cv.className = 'afis-kart-tuval';
    cv.width = 480;
    cv.height = 600;
    cv.setAttribute('aria-hidden', 'true');

    const footer = document.createElement('span');
    footer.className = 'afis-kart-alt';
    footer.innerHTML = `<span class="afis-kart-gun">${info.dayLine}</span><span class="afis-kart-tur">${TYPE_LABELS[ev.type]}</span>`;

    btn.append(cv, footer);
    btn.addEventListener('click', () => {
      selectEvening(idx);
      heroSection.scrollIntoView({
        behavior: motionQuery.matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });

    programDuvari.appendChild(btn);
    wallCards.push(btn);
    wallCanvases.push(cv);
  });
}

function renderAllWallThumbs() {
  wallCanvases.forEach((cv, idx) => {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    renderPoster(ctx, cv.width, cv.height, getCanonicalState(idx), {
      mode: 'thumb',
      eveningIndex: idx,
      animate: false,
      baseDate,
    });
  });
}

function applyFilter(typeId) {
  if (typeId === activeFilter) return;
  activeFilter = typeId;

  // Süzgeç düğmelerini güncelle
  turSuzgec.querySelectorAll('.suzgec-dugme').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.type === typeId ? 'true' : 'false');
  });

  // FLIP: 1) Mevcut görünür kartların ilk konumlarını ölç
  const firstRects = new Map();
  if (!motionQuery.matches) {
    wallCards.forEach((card) => {
      if (!card.classList.contains('gizli')) {
        firstRects.set(card, card.getBoundingClientRect());
      }
    });
  }

  // 2) Süzgeci uygula
  wallCards.forEach((card) => {
    const match = typeId === 'tumu' || card.dataset.type === typeId;
    card.classList.toggle('gizli', !match);
  });

  if (motionQuery.matches) return;

  // 3) Yeni konumları ölç ve tersine çevirip akıcı yerine oturt
  wallCards.forEach((card) => {
    if (card.classList.contains('gizli')) return;
    const last = card.getBoundingClientRect();
    const first = firstRects.get(card);
    if (first) {
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        card.animate(
          [
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: 'translate(0, 0)' },
          ],
          {
            duration: 420,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }
        );
      }
    } else {
      card.animate(
        [
          { opacity: 0, transform: 'scale(0.96)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        {
          duration: 300,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }
      );
    }
  });
}

// ============================================================================
// BASKI ÖNİZLEME, PNG İNDİRME VE .ICS TAKVİM DOSYASI
// ============================================================================

function renderPrintPreview(index) {
  if (!printCtx) return;
  renderPoster(printCtx, 1080, 1350, getCanonicalState(index), {
    mode: 'print',
    eveningIndex: index,
    animate: false,
    baseDate,
  });
}

function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function downloadCurrentPng(statusEl) {
  const ev = EVENINGS[activeIndex];
  const dataUrl = renderPosterToPngDataUrl(activeIndex, baseDate);
  const num = String(ev.id).padStart(2, '0');
  const filename = `yedibucuk-${num}-${ev.slug}.png`;
  triggerDownload(dataUrl, filename);
  if (statusEl) {
    statusEl.textContent = `${filename} (1080×1350) indirildi.`;
  }
}

function downloadCurrentIcs(statusEl) {
  const ev = EVENINGS[activeIndex];
  const info = getEveningDateInfo(activeIndex, baseDate);
  const icsText = buildICS(activeIndex, baseDate);
  const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const num = String(ev.id).padStart(2, '0');
  const filename = `yedibucuk-${num}-${ev.slug}.ics`;
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  if (statusEl) {
    statusEl.textContent = `${info.weekdayLong} 19.30 için takvim dosyası (${filename}) indirildi.`;
  }
}

btnIcs.addEventListener('click', () => downloadCurrentIcs(eylemDurum));
btnPngHero.addEventListener('click', () => downloadCurrentPng(eylemDurum));
btnPngBaski.addEventListener('click', () => downloadCurrentPng(baskiDurum));
btnIcsBaski.addEventListener('click', () => downloadCurrentIcs(baskiDurum));

// ============================================================================
// HERO TUVAL BOYUTLANDIRMA VE 60 KARE/SN DÖNGÜSÜ
// ============================================================================

function resizeHeroCanvas() {
  if (!heroCanvas || !heroCtx) return;
  const rect = tuvalAlan.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(240, Math.round(rect.width));
  const h = Math.max(240, Math.round(rect.height));
  heroCanvas.width = Math.round(w * dpr);
  heroCanvas.height = Math.round(h * dpr);
  heroSize = { w, h, dpr };
  drawHeroNow();
}

function drawHeroNow() {
  if (!heroCtx) return;
  heroCtx.save();
  heroCtx.setTransform(heroSize.dpr, 0, 0, heroSize.dpr, 0, 0);
  const secenek = {
    mode: 'hero',
    eveningIndex: activeIndex,
    time: engine.time,
    animate: !motionQuery.matches,
    baseDate,
  };
  const { alt, ust, kenar } = engine.baski();
  if (kenar < 1) renderPoster(heroCtx, heroSize.w, heroSize.h, boyali(engine.cur, alt), secenek);
  if (kenar > 0) {
    heroCtx.beginPath();
    const oran = heroCtx.getTransform().a || 1; // kenar tam piksele oturur, dikiş izi kalmaz
    // yeni akşam sağdan girer, parmağın çektiği yönde
    const x = Math.round(heroSize.w * (1 - kenar) * oran) / oran;
    heroCtx.rect(x, 0, heroSize.w - x, heroSize.h);
    heroCtx.clip();
    renderPoster(heroCtx, heroSize.w, heroSize.h, boyali(engine.cur, ust), secenek);
  }
  heroCtx.restore();
}

function tick(now) {
  rafId = requestAnimationFrame(tick);
  const dtMs = now - lastFrameTs;
  lastFrameTs = now;
  recordFrame(dtMs);

  if (!heroVisible || document.hidden) return;

  if (motionQuery.matches) return;

  engine.step(dtMs / 1000);
  syncHeroThemeFromState(engine.cur);
  drawHeroNow();
}

// Görünürlük izleyici: hero ekran dışındayken boşuna çizme
if ('IntersectionObserver' in window && heroSection) {
  const io = new IntersectionObserver(
    (entries) => {
      heroVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 }
  );
  io.observe(heroSection);
}

motionQuery.addEventListener('change', (e) => {
  engine.setReducedMotion(e.matches);
  syncHeroThemeFromState(engine.cur);
  drawHeroNow();
});

const resizeObs = new ResizeObserver(() => resizeHeroCanvas());
if (tuvalAlan) resizeObs.observe(tuvalAlan);

// Başlatma
buildRuler();
buildFilters();
buildWall();
updateTextUI(0);
syncHeroThemeFromState(engine.cur);
resizeHeroCanvas();
renderAllWallThumbs();

// Yazı tipi yüklenince tüm tuvalleri Geist ile yeniden keskinleştir
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    drawHeroNow();
    renderAllWallThumbs();
    renderPrintPreview(activeIndex);
  });
}

rafId = requestAnimationFrame(tick);

// Kontrol ve ölçüm kancası (tarayıcı doğrulama aracı için)
window.__yedibucuk = {
  select: (i, snap = false) => selectEvening(i, { snap }),
  scrub: (pos) => scrubEvening(pos),
  filter: (typeId) => applyFilter(typeId),
  getFps: () => getMeasuredFps(),
  getActiveIndex: () => activeIndex,
  exportPngDataUrl: (i) => renderPosterToPngDataUrl(i, baseDate),
  buildIcsText: (i) => buildICS(i, baseDate),
};
