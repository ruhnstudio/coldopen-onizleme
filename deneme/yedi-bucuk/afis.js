// Yedi Buçuk — Canvas 2B yaşayan afiş motoru, yay fiziği ve 1080×1350 PNG dışa aktarım
import { EVENINGS, INKS, TYPE_LABELS, getEveningDateInfo } from './program.js';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r, g, b) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

const INK_RGB = Object.fromEntries(
  Object.entries(INKS).map(([k, v]) => [k, hexToRgb(v)])
);

function eveningToState(ev, idx) {
  return {
    pos: idx,
    bg: hexToRgb(ev.palette.bg),
    fg: hexToRgb(ev.palette.fg),
    muted: hexToRgb(ev.palette.muted),
    accent: hexToRgb(ev.palette.accent),
    clock: {
      x: ev.clock.x,
      y: ev.clock.y,
      size: ev.clock.size,
      alignVal: ev.clock.align === 'right' ? 1 : 0,
      color: hexToRgb(ev.clock.color),
    },
    hands: {
      x: ev.hands.x,
      y: ev.hands.y,
      r: ev.hands.r,
      color: hexToRgb(ev.hands.color),
    },
    shapes: ev.shapes.map((s) => ({
      x: s.x,
      y: s.y,
      w: s.w,
      h: s.h,
      rot: s.rot,
      r: s.r,
      skew: s.skew,
      hollow: s.hollow,
      dash: s.dash,
      color: [...INK_RGB[s.c]],
    })),
  };
}

function blendStates(a, b, t) {
  const blendRgb = (c1, c2) => [
    lerp(c1[0], c2[0], t),
    lerp(c1[1], c2[1], t),
    lerp(c1[2], c2[2], t),
  ];
  return {
    pos: lerp(a.pos, b.pos, t),
    bg: blendRgb(a.bg, b.bg),
    fg: blendRgb(a.fg, b.fg),
    muted: blendRgb(a.muted, b.muted),
    accent: blendRgb(a.accent, b.accent),
    clock: {
      x: lerp(a.clock.x, b.clock.x, t),
      y: lerp(a.clock.y, b.clock.y, t),
      size: lerp(a.clock.size, b.clock.size, t),
      alignVal: lerp(a.clock.alignVal, b.clock.alignVal, t),
      color: blendRgb(a.clock.color, b.clock.color),
    },
    hands: {
      x: lerp(a.hands.x, b.hands.x, t),
      y: lerp(a.hands.y, b.hands.y, t),
      r: lerp(a.hands.r, b.hands.r, t),
      color: blendRgb(a.hands.color, b.hands.color),
    },
    shapes: a.shapes.map((sa, i) => {
      const sb = b.shapes[i];
      return {
        x: lerp(sa.x, sb.x, t),
        y: lerp(sa.y, sb.y, t),
        w: lerp(sa.w, sb.w, t),
        h: lerp(sa.h, sb.h, t),
        rot: lerp(sa.rot, sb.rot, t),
        r: lerp(sa.r, sb.r, t),
        skew: lerp(sa.skew, sb.skew, t),
        hollow: lerp(sa.hollow, sb.hollow, t),
        dash: lerp(sa.dash, sb.dash, t),
        color: blendRgb(sa.color, sb.color),
      };
    }),
  };
}

const CANONICAL_STATES = EVENINGS.map((ev, i) => eveningToState(ev, i));

export function getInterpolatedTarget(floatPos) {
  const clamped = clamp(floatPos, 0, EVENINGS.length - 1);
  const i0 = Math.floor(clamped);
  const i1 = Math.min(EVENINGS.length - 1, i0 + 1);
  const t = clamped - i0;
  if (t < 1e-4) return CANONICAL_STATES[i0];
  return blendStates(CANONICAL_STATES[i0], CANONICAL_STATES[i1], t);
}

/**
 * Tek bir yay değişkenini ilerletir (yarı-örtük Euler, kararlı dt sınırı ile).
 */
function stepSpring(val, vel, target, stiffness, damping, dt) {
  const force = (target - val) * stiffness - vel * damping;
  const nextVel = vel + force * dt;
  const nextVal = val + nextVel * dt;
  return [nextVal, nextVel];
}

function makeZeroVelocityState(template) {
  return {
    pos: 0,
    bg: [0, 0, 0],
    fg: [0, 0, 0],
    muted: [0, 0, 0],
    accent: [0, 0, 0],
    clock: { x: 0, y: 0, size: 0, alignVal: 0, color: [0, 0, 0] },
    hands: { x: 0, y: 0, r: 0, color: [0, 0, 0] },
    shapes: template.shapes.map(() => ({
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      rot: 0,
      r: 0,
      skew: 0,
      hollow: 0,
      dash: 0,
      color: [0, 0, 0],
    })),
  };
}

function cloneState(s) {
  return {
    pos: s.pos,
    bg: [...s.bg],
    fg: [...s.fg],
    muted: [...s.muted],
    accent: [...s.accent],
    clock: { ...s.clock, color: [...s.clock.color] },
    hands: { ...s.hands, color: [...s.hands.color] },
    shapes: s.shapes.map((sh) => ({ ...sh, color: [...sh.color] })),
  };
}

/**
 * Yaylı ve ağırlıklı durum motoru — 8 şekil farklı eylemsizliklerle hareket eder.
 */
export class PosterEngine {
  constructor(initialIndex = 0) {
    this.targetPos = initialIndex;
    this.isScrubbing = false;
    this.reducedMotion = false;
    this.cur = cloneState(CANONICAL_STATES[initialIndex]);
    this.vel = makeZeroVelocityState(this.cur);
    this.time = 0;
    this.atlama = null;
  }

  /**
   * Şu an baskıda olan iki akşam ve baskı kenarının yeri (0: hepsi alt, 1: hepsi üst).
   * Birden çok akşam atlanınca aradaki renkler geçilmez, doğrudan hedefe basılır.
   */
  baski() {
    let { pos } = this.cur;
    const son = EVENINGS.length - 1;
    pos = clamp(pos, 0, son);
    let alt = Math.floor(pos);
    let ust = Math.min(son, alt + 1);
    if (this.atlama) {
      if (Math.abs(this.targetPos - pos) < 0.12) this.atlama = null;
      else [alt, ust] = this.atlama;
    }
    const p = ust === alt ? 0 : clamp((pos - alt) / (ust - alt), 0, 1);
    const t = clamp((p - 0.07) / 0.43, 0, 1);
    return { alt, ust, kenar: t * t * (3 - 2 * t) };
  }

  setReducedMotion(val) {
    this.reducedMotion = !!val;
    if (this.reducedMotion) {
      this.snapTo(Math.round(this.targetPos));
    }
  }

  snapTo(pos) {
    this.targetPos = clamp(pos, 0, EVENINGS.length - 1);
    this.cur = cloneState(getInterpolatedTarget(this.targetPos));
    this.vel = makeZeroVelocityState(this.cur);
  }

  setTarget(pos, scrubbing = false) {
    this.targetPos = clamp(pos, 0, EVENINGS.length - 1);
    this.isScrubbing = scrubbing;
    const simdi = Math.round(this.cur.pos);
    const uzak = Math.abs(this.targetPos - this.cur.pos) > 1.05;
    this.atlama = !scrubbing && uzak
      ? [Math.min(simdi, Math.round(this.targetPos)), Math.max(simdi, Math.round(this.targetPos))]
      : null;
    if (this.reducedMotion) {
      this.snapTo(this.targetPos);
    }
  }

  step(dtRaw) {
    const dt = Math.min(dtRaw, 0.032);
    this.time += dt;
    if (this.reducedMotion) return;

    const target = getInterpolatedTarget(this.targetPos);
    const boost = this.isScrubbing ? 1.55 : 1.0;

    const advance = (objC, objV, objT, key, k, d) => {
      const [nv, nvel] = stepSpring(objC[key], objV[key], objT[key], k, d, dt);
      objC[key] = nv;
      objV[key] = nvel;
    };

    const advanceRgb = (c, v, t, k, d) => {
      for (let j = 0; j < 3; j++) {
        const [nv, nvel] = stepSpring(c[j], v[j], t[j], k, d, dt);
        c[j] = clamp(nv, 0, 255);
        v[j] = nvel;
      }
    };

    // Saat konumu ve palet — tok ama akıcı yay
    advance(this.cur, this.vel, target, 'pos', 130 * boost, 18.5 * Math.sqrt(boost));
    advanceRgb(this.cur.bg, this.vel.bg, target.bg, 125 * boost, 21 * Math.sqrt(boost));
    advanceRgb(this.cur.fg, this.vel.fg, target.fg, 130 * boost, 21 * Math.sqrt(boost));
    advanceRgb(this.cur.muted, this.vel.muted, target.muted, 130 * boost, 21 * Math.sqrt(boost));
    advanceRgb(this.cur.accent, this.vel.accent, target.accent, 130 * boost, 21 * Math.sqrt(boost));

    // Büyük 7.30 ve saat kolları
    for (const k of ['x', 'y', 'size', 'alignVal']) {
      advance(this.cur.clock, this.vel.clock, target.clock, k, 145 * boost, 19.5 * Math.sqrt(boost));
    }
    advanceRgb(this.cur.clock.color, this.vel.clock.color, target.clock.color, 135 * boost, 21 * Math.sqrt(boost));

    for (const k of ['x', 'y', 'r']) {
      advance(this.cur.hands, this.vel.hands, target.hands, k, 150 * boost, 19 * Math.sqrt(boost));
    }
    advanceRgb(this.cur.hands.color, this.vel.hands.color, target.hands.color, 135 * boost, 21 * Math.sqrt(boost));

    // 8 biçim — kademeli ağırlık (staggered mass) sayesinde parçalar aynı anda değil, ağırlıklı dalga hâlinde dizilir
    for (let i = 0; i < this.cur.shapes.length; i++) {
      const sc = this.cur.shapes[i];
      const sv = this.vel.shapes[i];
      const st = target.shapes[i];
      const k = (172 - i * 9.5) * boost;
      const d = (18.2 - i * 0.45) * Math.sqrt(boost);
      for (const prop of ['x', 'y', 'w', 'h', 'rot', 'r', 'skew', 'hollow', 'dash']) {
        advance(sc, sv, st, prop, k, d);
      }
      sc.w = Math.max(0.012, sc.w);
      sc.h = Math.max(0.012, sc.h);
      sc.r = clamp(sc.r, 0, 1);
      sc.hollow = clamp(sc.hollow, 0, 1);
      sc.dash = clamp(sc.dash, 0, 1);
      advanceRgb(sc.color, sv.color, st.color, 135 * boost, 20.5 * Math.sqrt(boost));
    }
  }
}

/**
 * Yuvarlatılmış dikdörtgen / daire / kapsül veya yuvarlatılmış yamuk (ışık konisi) yolu çizer.
 */
function traceUnifiedShapePath(ctx, pw, ph, roundness, skew) {
  const hw = pw * 0.5;
  const hh = ph * 0.5;

  ctx.beginPath();
  if (Math.abs(skew) < 0.005) {
    const rad = clamp(roundness, 0, 1) * Math.min(hw, hh);
    if (rad < 0.5) {
      ctx.rect(-hw, -hh, pw, ph);
    } else if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-hw, -hh, pw, ph, rad);
    } else {
      ctx.moveTo(-hw + rad, -hh);
      ctx.lineTo(hw - rad, -hh);
      ctx.quadraticCurveTo(hw, -hh, hw, -hh + rad);
      ctx.lineTo(hw, hh - rad);
      ctx.quadraticCurveTo(hw, hh, hw - rad, hh);
      ctx.lineTo(-hw + rad, hh);
      ctx.quadraticCurveTo(-hw, hh, -hw, hh - rad);
      ctx.lineTo(-hw, -hh + rad);
      ctx.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
    }
    ctx.closePath();
    return;
  }

  // Yamuk (trapezoid): üst kenar daralır/genişler, alt kenar karşı yönde açılır
  const s = clamp(skew, -0.82, 0.82);
  const tw = hw * Math.max(0.1, 1 - s);
  const bw = hw * Math.max(0.1, 1 + s);
  const rad = clamp(roundness, 0, 1) * Math.min(tw, bw, hh) * 0.9;

  if (rad < 0.8) {
    ctx.moveTo(-tw, -hh);
    ctx.lineTo(tw, -hh);
    ctx.lineTo(bw, hh);
    ctx.lineTo(-bw, hh);
    ctx.closePath();
  } else {
    ctx.moveTo(0, -hh);
    ctx.arcTo(tw, -hh, bw, hh, rad);
    ctx.arcTo(bw, hh, -bw, hh, rad);
    ctx.arcTo(-bw, hh, -tw, -hh, rad);
    ctx.arcTo(-tw, -hh, tw, -hh, rad);
    ctx.closePath();
  }
}

/**
 * Tek bir düz baskı biçimini çizer.
 * hollow 0→1 arasında saydamlaşmadan, içe doğru kalınlaşan çizgiyle katıdan boşluğa dönüşür.
 */
function drawMorphShape(ctx, cx, cy, pw, ph, rotDeg, r, skew, hollow, dash, color, baseStroke, dashPhase) {
  ctx.save();
  ctx.translate(cx, cy);
  if (Math.abs(rotDeg) > 0.01) {
    ctx.rotate((rotDeg * Math.PI) / 180);
  }

  traceUnifiedShapePath(ctx, pw, ph, r, skew);

  if (hollow <= 0.015) {
    ctx.fillStyle = color;
    ctx.fill();
  } else if (hollow >= 0.985) {
    ctx.strokeStyle = color;
    ctx.lineWidth = baseStroke;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    if (dash > 0.04) {
      const seg = Math.max(6, baseStroke * (4.4 - dash * 1.4));
      const gap = Math.max(4, baseStroke * (1.2 + dash * 2.2));
      ctx.setLineDash([seg, gap]);
      ctx.lineDashOffset = dashPhase;
    }
    ctx.stroke();
  } else {
    // Geçiş sırasında opaklık kaybı olmadan içeriden oyulma / dolma
    ctx.clip();
    const maxWall = Math.min(pw, ph) * 0.52 + baseStroke;
    const ease = 1 - Math.pow(1 - hollow, 1.8);
    const wall = lerp(maxWall, baseStroke, ease);
    ctx.strokeStyle = color;
    ctx.lineWidth = wall * 2;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    if (dash > 0.08 && hollow > 0.65) {
      const dFactor = (hollow - 0.65) / 0.35;
      const seg = Math.max(8, baseStroke * (6.5 - dFactor * 3.0));
      const gap = Math.max(2, baseStroke * dFactor * dash * 2.4);
      ctx.setLineDash([seg, gap]);
      ctx.lineDashOffset = dashPhase;
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Türüne göre canlı mikro hareket (yalnız prefers-reduced-motion kapalıyken ve canlı sahnede).
 */
function getDisciplineOffset(type, idx, t, shape, fieldW) {
  let dx = 0;
  let dy = 0;
  let dw = 0;
  let dh = 0;
  let drot = 0;
  let dashPhase = 0;

  if (type === 'konser') {
    // Biçimler titreşir (temiz akustik armonik salınım)
    const freq = 4.6 + (idx % 4) * 1.35;
    const wave = Math.sin(t * freq + idx * 1.15);
    const beat = Math.sin(t * 2.1 + idx * 0.7);
    if (shape.h > shape.w * 1.5) {
      // Dikey piyano / ritim çubuğu: hafif dikey rezonans ve ince yatay titreşim
      dx = wave * 0.0028;
      dh = beat * 0.012;
    } else if (shape.r > 0.7) {
      // Koro / vurmalı dairesi: tını nabzı
      dw = beat * 0.009;
      dh = beat * 0.009;
      dy = wave * 0.0022;
    } else {
      dy = wave * 0.0025;
      dw = beat * 0.008;
    }
  } else if (type === 'film') {
    // Işık perdeye düşer (yavaş projektör açısı ve 24fps hissi veren ince perde ritmi)
    const sweep = Math.sin(t * 0.85 + idx * 0.6);
    const shutter = Math.sin(t * 9.5) > 0.75 ? 0.0018 : 0;
    if (Math.abs(shape.skew) > 0.15) {
      drot = sweep * 1.45;
      dw = sweep * 0.012 + shutter;
    } else if (shape.h < 0.05) {
      dx = Math.sin(t * 1.6 + idx) * 0.007;
    } else {
      dx = shutter * 0.6;
    }
  } else if (type === 'atolye') {
    // Parçalar elle toplanır gibi sırayla hafifçe yerine oturur
    const cycle = (t * 0.55 + idx * 0.14) % 1;
    // İlk %22'de kısa bir dokunuş, geri kalanında hizalı duruş
    const pulse = cycle < 0.22 ? Math.sin((cycle / 0.22) * Math.PI) : 0;
    const dir = idx % 2 === 0 ? 1 : -1;
    dx = dir * pulse * 0.0055;
    dy = -pulse * 0.004;
    drot = dir * pulse * 1.3;
  } else if (type === 'soylesi') {
    // İki biçim karşı karşıya gelir (sırayla söz alma ritmi)
    const turn = Math.sin(t * 1.25);
    const isLeft = shape.x < 0.48;
    const isRight = shape.x > 0.52;
    if (isLeft) {
      dx = Math.max(0, turn) * 0.009;
    } else if (isRight) {
      dx = -Math.max(0, -turn) * 0.009;
    } else {
      dy = turn * 0.004;
    }
  } else if (type === 'prova') {
    // Çizgiler henüz bitmemiştir: yürüyen kesik hatlar ve yerini arayan deneme açısı
    dashPhase = -t * (fieldW * 0.022) * (idx % 2 === 0 ? 1 : -0.75);
    const search = Math.sin(t * 1.15 + idx * 1.4);
    drot = search * (shape.hollow > 0.5 ? 2.1 : 0.8);
    dx = Math.cos(t * 0.9 + idx) * 0.0045;
  }

  return { dx, dy, dw, dh, drot, dashPhase };
}

/**
 * 7.30 saat kolları — sürüklerken mekanik olarak döner, her tam akşam durağında 7.30'a kilitlenir.
 */
function drawClockHands(ctx, cx, cy, rPx, pos, color, hairlineColor) {
  ctx.save();
  ctx.translate(cx, cy);

  // 12, 3, 6, 9 yönlerinde ince kadran çentikleri
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, rPx * 0.042);
  ctx.lineCap = 'butt';
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2;
    const inner = rPx * 0.78;
    const outer = rPx * 0.96;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }

  // Tam akşam durağında (pos tam sayı):
  // Yelkovan: 6 yönü (+90° = π/2)
  // Akrep: 7.30 yönü (+135° = 3π/4)
  const hourAngle = (135 * Math.PI) / 180 + pos * Math.PI * 2;
  const minAngle = (90 * Math.PI) / 180 + pos * Math.PI * 4;

  // Yelkovan
  ctx.save();
  ctx.rotate(minAngle);
  ctx.fillStyle = color;
  const mThick = Math.max(2.2, rPx * 0.105);
  const mLen = rPx * 0.88;
  ctx.fillRect(-rPx * 0.16, -mThick * 0.5, mLen + rPx * 0.16, mThick);
  ctx.restore();

  // Akrep
  ctx.save();
  ctx.rotate(hourAngle);
  ctx.fillStyle = color;
  const hThick = Math.max(3, rPx * 0.155);
  const hLen = rPx * 0.58;
  ctx.fillRect(-rPx * 0.14, -hThick * 0.5, hLen + rPx * 0.14, hThick);
  ctx.restore();

  // Merkez pimi
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, rPx * 0.095), 0, Math.PI * 2);
  ctx.fillStyle = hairlineColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Satır kırma yardımcısı (baskı afişi alt metni için)
 */
function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines = 2) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) console.warn('afiş metni sığmadı:', text);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + i * lineH);
  }
  return lines.length;
}

/**
 * Ana afiş çizim fonksiyonu.
 * mode: 'hero' | 'print' | 'thumb'
 */
export function renderPoster(ctx, width, height, state, options = {}) {
  const {
    mode = 'hero',
    eveningIndex = Math.round(state.pos),
    time = 0,
    animate = false,
    baseDate = new Date(),
  } = options;

  const ev = EVENINGS[clamp(eveningIndex, 0, EVENINGS.length - 1)];
  const dateInfo = getEveningDateInfo(clamp(eveningIndex, 0, EVENINGS.length - 1), baseDate);
  const bgColor = rgbStr(...state.bg);
  const fgColor = rgbStr(...state.fg);
  const mutedColor = rgbStr(...state.muted);
  const accentColor = rgbStr(...state.accent);

  ctx.save();
  // Düz baskı zemini
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Grafik sahasının dikdörtgenini belirle
  let gx, gy, gw, gh;
  if (mode === 'hero') {
    // Kahraman sahnede afiş tüm tuvali doldurur, temiz İsviçre marjları ile kare-dikey oran korunur
    const padX = Math.max(16, width * 0.045);
    const padY = Math.max(16, height * 0.045);
    const availW = width - padX * 2;
    const availH = height - padY * 2;
    // Grafik alanı en fazla 1:1.08 oranda merkezlenir ki hiçbir biçim ezilmesin
    const targetRatio = 1.04;
    if (availW / availH > targetRatio) {
      gh = availH;
      gw = gh * targetRatio;
    } else {
      gw = availW;
      gh = Math.min(availH, gw / 0.92);
    }
    gx = (width - gw) * 0.5;
    gy = (height - gh) * 0.5;
  } else {
    // 'print' (1080×1350) ve 'thumb' (4:5): üst başlık + 9:8 grafik sahası + alt tipografi bloğu
    const margin = width * 0.055;
    gx = margin;
    gw = width - margin * 2;
    gy = height * 0.088;
    gh = height * 0.635;
  }

  // Baskı ve duvar kartı için üst başlık şeridi
  if (mode === 'print' || mode === 'thumb') {
    const m = width * 0.055;
    const headerY = height * 0.048;
    const ruleY = height * 0.072;
    const fontSize = Math.max(mode === 'print' ? 22 : 11, width * 0.022);

    ctx.fillStyle = fgColor;
    ctx.font = `600 ${fontSize}px "Geist", -apple-system, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('Yedi Buçuk', m, headerY);

    ctx.textAlign = 'right';
    ctx.font = `500 ${fontSize}px "Geist", -apple-system, sans-serif`;
    const topRight = mode === 'print'
      ? `${TYPE_LABELS[ev.type]} · 19.30`
      : TYPE_LABELS[ev.type];
    ctx.fillText(topRight, width - m, headerY);

    ctx.strokeStyle = fgColor;
    ctx.lineWidth = Math.max(1, width * 0.0016);
    ctx.beginPath();
    ctx.moveTo(m, ruleY);
    ctx.lineTo(width - m, ruleY);
    ctx.stroke();
  }

  // Hero modunda ince baskı köşe nişangâhları (kayıt çizgileri)
  if (mode === 'hero') {
    const tick = Math.max(8, Math.min(width, height) * 0.018);
    const m = Math.max(12, Math.min(width, height) * 0.024);
    ctx.strokeStyle = fgColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1;
    const corners = [
      [m, m, 1, 1],
      [width - m, m, -1, 1],
      [m, height - m, 1, -1],
      [width - m, height - m, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tick);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tick, cy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 8 biçimi çiz — aynı 8 biçim, hiç kaybolmadan dönüşür
  const unit = Math.min(gw, gh);
  const baseStroke = Math.max(mode === 'thumb' ? 1.6 : 2.5, unit * 0.0095);

  for (let i = 0; i < state.shapes.length; i++) {
    const sh = state.shapes[i];
    let dx = 0, dy = 0, dw = 0, dh = 0, drot = 0, dashPhase = 0;

    if (animate) {
      const m = getDisciplineOffset(ev.type, i, time, sh, gw);
      dx = m.dx;
      dy = m.dy;
      dw = m.dw;
      dh = m.dh;
      drot = m.drot;
      dashPhase = m.dashPhase;
    }

    const cx = gx + (sh.x + dx) * gw;
    const cy = gy + (sh.y + dy) * gh;
    const pw = Math.max(4, (sh.w + dw) * unit);
    const ph = Math.max(4, (sh.h + dh) * unit);
    const color = rgbStr(...sh.color);

    drawMorphShape(
      ctx,
      cx,
      cy,
      pw,
      ph,
      sh.rot + drot,
      sh.r,
      sh.skew,
      sh.hollow,
      sh.dash,
      color,
      baseStroke,
      dashPhase
    );
  }

  // Saat kolları (7.30) — grafik sahasının parçası olarak
  const hx = gx + state.hands.x * gw;
  const hy = gy + state.hands.y * gh;
  const hr = state.hands.r * unit;
  drawClockHands(
    ctx,
    hx,
    hy,
    hr,
    state.pos,
    rgbStr(...state.hands.color),
    bgColor
  );

  // Anıtsal "7.30" tipografik odak
  const clockPx = state.clock.size * unit;
  const clockX = gx + state.clock.x * gw;
  const clockY = gy + state.clock.y * gh;
  ctx.save();
  ctx.fillStyle = rgbStr(...state.clock.color);
  ctx.font = `800 ${clockPx}px "Geist", -apple-system, sans-serif`;
  ctx.textBaseline = 'middle';
  // alignVal 0 (left) -> 1 (right) arasında kaymadan yumuşak hizalama
  const textW = ctx.measureText('7.30').width;
  const drawX = clockX - state.clock.alignVal * textW;
  ctx.textAlign = 'left';
  // Sıkı İsviçre harf aralığı hissi için temiz yerleşim
  ctx.fillText('7.30', drawX, clockY);
  ctx.restore();

  // Baskı (1080×1350) ve Duvar Kartı alt tipografi bloğu
  if (mode === 'print') {
    const m = width * 0.055;
    const contentW = width - m * 2;
    const ruleY = height * 0.742;

    ctx.strokeStyle = fgColor;
    ctx.lineWidth = Math.max(1.5, width * 0.0018);
    ctx.beginPath();
    ctx.moveTo(m, ruleY);
    ctx.lineTo(width - m, ruleY);
    ctx.stroke();

    // Gün ve sıra + süre satırı
    ctx.fillStyle = mutedColor;
    ctx.font = `500 ${width * 0.022}px "Geist", -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(dateInfo.dayLine, m, height * 0.76);

    ctx.textAlign = 'right';
    ctx.fillText(`19.30 · ${ev.duration}`, width - m, height * 0.76);

    // Başlık (baskı afişi ağırlığı)
    ctx.fillStyle = fgColor;
    ctx.textAlign = 'left';
    let titleSize = width * 0.054;
    ctx.font = `700 ${titleSize}px "Geist", -apple-system, sans-serif`;
    while (ctx.measureText(ev.title).width > contentW && titleSize > width * 0.036) {
      titleSize -= 2;
      ctx.font = `700 ${titleSize}px "Geist", -apple-system, sans-serif`;
    }
    ctx.fillText(ev.title, m, height * 0.798);

    // Afişte yalnız ilk cümle durur, ayrıntı sayfadadır
    ctx.fillStyle = mutedColor;
    ctx.font = `400 ${width * 0.0215}px "Geist", -apple-system, sans-serif`;
    drawWrappedText(ctx, ev.desc.split(/(?<=[.;])\s/)[0].replace(/;$/, '.'), m, height * 0.864, contentW, width * 0.029, 2);

    // Alt kural + kurgusal bilgi satırı (brifte zorunlu)
    const footRuleY = height * 0.934;
    ctx.strokeStyle = fgColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(m, footRuleY);
    ctx.lineTo(width - m, footRuleY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = mutedColor;
    ctx.font = `400 ${width * 0.017}px "Geist", -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('Stüdyo denemesi. Kurgusal marka, müşteri siparişi yok.', m, height * 0.948);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor;
    ctx.font = `600 ${width * 0.017}px "Geist", -apple-system, sans-serif`;
    ctx.fillText('Kış programı · 19.30', width - m, height * 0.948);
  } else if (mode === 'thumb') {
    const m = width * 0.055;
    const contentW = width - m * 2;
    const ruleY = height * 0.742;

    ctx.strokeStyle = fgColor;
    ctx.lineWidth = Math.max(1, width * 0.0022);
    ctx.beginPath();
    ctx.moveTo(m, ruleY);
    ctx.lineTo(width - m, ruleY);
    ctx.stroke();

    ctx.fillStyle = mutedColor;
    ctx.font = `500 ${Math.max(10.5, width * 0.036)}px "Geist", -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(dateInfo.weekdayLong, m, height * 0.764);

    ctx.textAlign = 'right';
    ctx.fillText(ev.duration, width - m, height * 0.764);

    ctx.fillStyle = fgColor;
    ctx.textAlign = 'left';
    let tSize = Math.max(13, width * 0.062);
    ctx.font = `700 ${tSize}px "Geist", -apple-system, sans-serif`;
    while (ctx.measureText(ev.title).width > contentW && tSize > 11) {
      tSize -= 0.8;
      ctx.font = `700 ${tSize}px "Geist", -apple-system, sans-serif`;
    }
    ctx.fillText(ev.title, m, height * 0.818);

    ctx.fillStyle = mutedColor;
    ctx.font = `500 ${Math.max(10, width * 0.034)}px "Geist", -apple-system, sans-serif`;
    ctx.fillText(`${dateInfo.ordinal} · 19.30`, m, height * 0.905);
  }

  ctx.restore();
}

/**
 * Seçili akşamı tam 1080×1350 PNG olarak oluşturur.
 */
export function renderPosterToPngDataUrl(eveningIndex, baseDate = new Date()) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const state = CANONICAL_STATES[clamp(eveningIndex, 0, EVENINGS.length - 1)];
  renderPoster(ctx, 1080, 1350, state, {
    mode: 'print',
    eveningIndex,
    animate: false,
    baseDate,
  });
  return canvas.toDataURL('image/png');
}

/**
 * Renkler ara tona karışmaz. İki akşamın mürekkebi arasında sağdan giren
 * düz bir baskı kenarı vardır; biçimler yaylanırken renk tek hamlede değişir.
 */
export function boyali(state, index) {
  const p = CANONICAL_STATES[clamp(index, 0, EVENINGS.length - 1)];
  return {
    ...state,
    bg: p.bg,
    fg: p.fg,
    muted: p.muted,
    accent: p.accent,
    clock: { ...state.clock, color: p.clock.color },
    hands: { ...state.hands, color: p.hands.color },
    shapes: state.shapes.map((s, i) => ({ ...s, color: p.shapes[i].color })),
  };
}

export function getCanonicalState(index) {
  return CANONICAL_STATES[clamp(index, 0, EVENINGS.length - 1)];
}
