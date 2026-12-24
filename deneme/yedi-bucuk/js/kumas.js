// Kadife perde: gerçek zamanlı kumaş hesabı (Verlet + konum kısıtları) ve kadife gölgelendirici.
// Üst sıra raydaki halkalara bağlı; halkalar ray üstünde kayar, kumaş halkaların arasında dalga yapar.
import * as THREE from '../vendor/three.module.min.js';

const PI = Math.PI;

// Halka aralığı / kumaş boyu oranına göre dalga yüksekliği ve eşit yay aralıklı örnek yerleri.
function dalgaTablosu(C, N = 56) {
  const rMin = 0.12;
  const A = new Float32Array(N);
  const U = new Float32Array(N * (C + 1));
  const M = 240;
  for (let n = 0; n < N; n++) {
    const r = rMin + ((1 - rMin) * n) / (N - 1);
    const boy = (a) => {
      let s = 0;
      for (let m = 0; m < M; m++) {
        const u = (m + 0.5) / M;
        const dz = a * PI * Math.cos(PI * u);
        s += Math.sqrt(r * r + dz * dz);
      }
      return s / M;
    };
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) {
      const mid = (lo + hi) / 2;
      if (boy(mid) < 1) lo = mid; else hi = mid;
    }
    const a = (lo + hi) / 2;
    A[n] = a;
    const tot = boy(a);
    let acc = 0, c = 1;
    U[n * (C + 1)] = 0;
    for (let m = 0; m < M && c < C; m++) {
      const u = (m + 0.5) / M;
      const dz = a * PI * Math.cos(PI * u);
      acc += Math.sqrt(r * r + dz * dz) / M;
      while (c < C && acc >= (tot * c) / C) {
        U[n * (C + 1) + c] = (m + 1) / M;
        c++;
      }
    }
    U[n * (C + 1) + C] = 1;
  }
  return { A, U, N, rMin, C };
}

function rasgele(tohum) {
  let s = tohum >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KOSE = /* glsl */ `
uniform highp sampler2D tKonum;
uniform vec2 uIzgara;
uniform float uYon;
varying vec3 vWp;
varying vec3 vN;
varying vec2 vUv;

vec4 crA(float t){
  float t2=t*t, t3=t2*t;
  return vec4(-0.5*t3+t2-0.5*t, 1.5*t3-2.5*t2+1.0, -1.5*t3+2.0*t2+0.5*t, 0.5*t3-0.5*t2);
}
vec4 crT(float t){
  float t2=t*t;
  return vec4(-1.5*t2+2.0*t-0.5, 4.5*t2-5.0*t, -4.5*t2+4.0*t+0.5, 1.5*t2-t);
}
void main(){
  vUv = position.xy;
  vec2 g = position.xy * (uIzgara - 1.0);
  vec2 tb = min(floor(g), uIzgara - 2.0);
  vec2 f = g - tb;
  ivec2 b = ivec2(tb);
  ivec2 ust = ivec2(uIzgara) - 1;
  vec4 wu = crA(f.x), wv = crA(f.y), du = crT(f.x), dv = crT(f.y);
  vec3 P = vec3(0.0), Pu = vec3(0.0), Pv = vec3(0.0);
  for(int m=0;m<4;m++){
    vec3 satir = vec3(0.0), satirU = vec3(0.0);
    int yy = clamp(b.y + m - 1, 0, ust.y);
    for(int n=0;n<4;n++){
      int xx = clamp(b.x + n - 1, 0, ust.x);
      vec3 p = texelFetch(tKonum, ivec2(xx, yy), 0).xyz;
      satir += p * wu[n];
      satirU += p * du[n];
    }
    P += satir * wv[m];
    Pu += satirU * wv[m];
    Pv += satir * dv[m];
  }
  vN = normalize(cross(Pv, Pu)) * uYon;
  vWp = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}
`;

const PARCA = /* glsl */ `
precision highp float;
uniform sampler2D tGolge;
uniform sampler2D tHav;
uniform sampler2D tGobo;
uniform vec3 uRenk;
uniform vec3 uParilti;
uniform float uSalon;
uniform float uSpot;
uniform vec3 uSahneRenk;
uniform vec3 uSahnePos;
uniform mat4 uGoboMat;
uniform vec3 uGoboPos;
uniform vec2 uKumas;
uniform float uZemin;
uniform float uAyna;
varying vec3 vWp;
varying vec3 vN;
varying vec2 vUv;

float kar(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gurultu(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(kar(i), kar(i+vec2(1,0)), f.x), mix(kar(i+vec2(0,1)), kar(i+vec2(1,1)), f.x), f.y);
}

// Kadife: yüze dik bakınca koyu, yandan bakınca parlak. Havın ışığı geri saçması.
vec3 kadife(vec3 N, vec3 V, vec3 L, vec3 taban, vec3 parilti, float pk, float puruz){
  float ndl = dot(N, L);
  float w = clamp((ndl + 0.55) / 1.55, 0.0, 1.0);
  float yay = w * w;
  vec3 H = normalize(L + V);
  float ndh = clamp(dot(N, H), 0.0, 1.0);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float ters = 1.0 / puruz;
  float D = (2.0 + ters) * pow(max(1.0 - ndh * ndh, 1e-4), 0.5 * ters) / 6.2832;
  float nl = max(ndl, 0.0);
  float gor = 1.0 / (4.0 * (nl + ndv - nl * ndv) + 0.16);
  // hav: yüzey bakıştan döndükçe ışığı geri saçar
  float sac = pow(1.0 - ndv, 2.2) * (0.3 + 0.7 * w);
  return taban * yay * 0.7 + parilti * pk * (D * gor * nl * 0.5 + sac * 0.42);
}

void main(){
  vec3 V = normalize(cameraPosition - vWp);
  vec3 N = normalize(vN);
  bool arka = dot(N, V) < 0.0;
  if (arka) N = -N;

  vec2 kp = vUv * uKumas;
  float cizgi = gurultu(vec2(kp.x * 30.0, kp.y * 1.6));
  float cizgi2 = gurultu(vec2(kp.x * 120.0, kp.y * 14.0));
  float leke = gurultu(kp * vec2(1.7, 0.8) + 3.1) * 0.6 + gurultu(kp * vec2(5.3, 2.1)) * 0.4;
  float tane = gurultu(kp * vec2(260.0, 230.0));
  float hav = texture2D(tHav, vUv).r - 0.5;

  vec2 bp = kp * vec2(1.9, 0.75) + vec2(0.0, 7.0);
  float b0 = gurultu(bp);
  vec2 burus = vec2(gurultu(bp + vec2(0.12, 0.0)) - b0, gurultu(bp + vec2(0.0, 0.12)) - b0);
  bp = kp * vec2(6.0, 2.2) + 3.0;
  b0 = gurultu(bp);
  burus += 0.45 * vec2(gurultu(bp + vec2(0.12, 0.0)) - b0, gurultu(bp + vec2(0.0, 0.12)) - b0);
  N = normalize(N + vec3(burus.x, burus.y, 0.0) * 1.5);

  vec3 gl3 = texture2D(tGolge, vUv).rgb;
  float ao = gl3.r;
  float golgeAna = gl3.g;

  vec3 taban = uRenk * (0.86 + 0.28 * leke) * (0.97 + 0.06 * cizgi);
  float pk = (0.8 + 0.16 * cizgi + 0.08 * cizgi2) * (0.84 + 0.32 * tane) * (0.9 + 0.2 * leke) * (1.0 + 2.4 * hav);
  pk = max(pk, 0.0);
  taban *= 1.0 + 0.9 * hav;
  vec3 parilti = uParilti;

  // dikişler ve etek
  float boyY = (1.0 - vUv.y) * uKumas.y;
  float etek = smoothstep(0.012, 0.0, abs(boyY - 0.2));
  float kenar = smoothstep(0.01, 0.0, abs(kp.x - 0.075));
  float ek = smoothstep(0.008, 0.0, abs(fract(kp.x / 2.6 + 0.37) - 0.5) * 2.6);
  float dikis = max(max(etek, kenar), ek * 0.7);
  taban *= 1.0 - 0.45 * dikis;
  pk *= 1.0 - 0.6 * dikis;
  if (boyY < 0.2) { pk *= 1.12; }

  if (arka) { taban = uRenk * 0.62 * (0.9 + 0.2 * leke) + vec3(0.006, 0.008, 0.009); parilti = uParilti * 0.34; pk = 0.55; }

  vec3 renk = vec3(0.0);

  // 1) Takip ışığı ve yazı (gobo)
  vec4 gc = uGoboMat * vec4(vWp, 1.0);
  vec2 g = gc.xy / gc.w;
  float rr = length(g);
  float havuz = 1.0 - smoothstep(0.25, 1.0, rr);
  havuz = havuz * havuz * (3.0 - 2.0 * havuz);
  float yazi = texture2D(tGobo, g * 0.5 + 0.5).r;
  vec3 Lg = normalize(uGoboPos - vWp);
  vec3 spotR = vec3(1.0, 0.86, 0.66) * (havuz * 1.5 + yazi * 5.2) * uSpot;
  renk += kadife(N, V, Lg, taban, parilti, pk * 1.1, 0.5) * spotR * mix(0.58, 1.0, golgeAna);

  // 2) Ramp ışıkları: aşağıdan, sıcak
  float yuk = vWp.y - uZemin;
  float ramp = exp(-yuk / 2.6) * 1.35 + 0.08;
  vec3 Lr = normalize(vec3(-0.12, -0.72, 0.68));
  renk += kadife(N, V, Lr, taban, parilti, pk, 0.5) * vec3(1.0, 0.66, 0.36) * ramp * uSalon * mix(0.5, 1.0, ao);

  // 3) Salon: yukarıdan soğuk dolgu
  vec3 Ls = normalize(vec3(-0.45, 0.5, 0.74));
  renk += kadife(N, V, Ls, taban, parilti, pk, 0.5) * vec3(0.5, 0.62, 0.72) * 0.62 * uSalon * mix(0.5, 1.0, golgeAna);

  // 4) Sahneden sızan ışık: arkadan ve ortadan
  vec3 Ld = uSahnePos - vWp;
  float uz = length(Ld);
  Ld /= uz;
  float az = 1.0 / (1.0 + uz * uz * 0.012);
  renk += kadife(N, V, Ld, taban, parilti, pk * 1.6, 0.36) * uSahneRenk * az * 2.6;

  // 5) Çevre: kıvrım kenarlarındaki yumuşak hale
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float hale = pow(1.0 - ndv, 2.6);
  vec3 cevre = vec3(0.6, 0.68, 0.74) * (0.2 * uSalon + 0.05) + uSahneRenk * 0.09 + vec3(0.012, 0.016, 0.02);
  renk += (taban * 0.6 + parilti * hale * pk * 1.5) * cevre * mix(0.45, 1.0, ao);

  renk *= mix(0.55, 1.0, ao);
  if (uAyna > 0.5 && vWp.y < uZemin) discard;

  gl_FragColor = vec4(renk, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

class Kanat {
  constructor(yon, a) {
    this.yon = yon;
    this.a = a;
    const C = a.C;
    const nSeg = a.nSeg;
    this.nSeg = nSeg;
    this.C = C;
    const cols = (this.cols = nSeg * C + 1);
    const rows = (this.rows = a.satir);
    const n = (this.n = cols * rows);
    this.dy = a.boy / (rows - 1);
    const rnd = rasgele(yon > 0 ? 7341 : 1293);

    // halka aralıkları: kapalı (s0), en sıkışık (smin), kumaş boyu (Ls)
    const kapaliBoy = a.xCapa + a.bindirme;
    const ham = new Float32Array(nSeg);
    let top = 0;
    for (let i = 0; i < nSeg; i++) { ham[i] = 1 + (rnd() - 0.5) * 0.36; top += ham[i]; }
    this.s0 = new Float32Array(nSeg);
    this.smin = new Float32Array(nSeg);
    this.Ls = new Float32Array(nSeg);
    const sik = (a.xCapa - a.qAcik) / kapaliBoy;
    for (let i = 0; i < nSeg; i++) {
      this.s0[i] = (ham[i] / top) * kapaliBoy;
      this.smin[i] = this.s0[i] * sik;
      this.Ls[i] = this.s0[i] * a.dolgunluk * (1 + (rnd() - 0.5) * 0.2);
    }
    this.kumasBoy = this.Ls.reduce((x, y) => x + y, 0);
    this.q = new Float32Array(nSeg + 1);
    this.qv = new Float32Array(nSeg + 1);
    this.q[0] = -a.bindirme;
    for (let i = 0; i < nSeg; i++) this.q[i + 1] = this.q[i] + this.s0[i];
    this.egim = new Float32Array(nSeg + 1);
    this.surulen = false;

    // parçacıklar (x,y,z,boş)
    this.p = new Float32Array(n * 4);
    this.o = new Float32Array(n * 4);
    this.w = new Float32Array(n);
    this.restH = new Float32Array(cols - 1);
    this.restS = new Float32Array(cols - 1);
    for (let i = 0; i < cols - 1; i++) {
      const s = Math.floor(i / C);
      this.restH[i] = this.Ls[s] / C;
      this.restS[i] = Math.hypot(this.restH[i], this.dy);
    }
    this.ustYaz();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 4;
        const t = i * 4;
        this.p[k] = this.p[t];
        this.p[k + 1] = a.yUst - j * this.dy;
        this.p[k + 2] = this.p[t + 2];
        this.w[j * cols + i] = j === 0 ? 0 : j === rows - 1 ? 0.45 : j === rows - 2 ? 0.7 : 1;
      }
    }
    this.o.set(this.p);

    // tutma
    this.tutulan = null;

    // dokular
    this.golge = new Uint8Array(n * 4).fill(255);
    this.tKonum = new THREE.DataTexture(this.p, cols, rows, THREE.RGBAFormat, THREE.FloatType);
    this.tKonum.minFilter = this.tKonum.magFilter = THREE.NearestFilter;
    this.tKonum.needsUpdate = true;
    this.tGolge = new THREE.DataTexture(this.golge, cols, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tGolge.minFilter = this.tGolge.magFilter = THREE.LinearFilter;
    this.tGolge.needsUpdate = true;

    // hav: parmak izi kalan yüzey
    const hw = Math.min(1024, Math.max(192, Math.round(this.kumasBoy * 26)));
    this.havT = document.createElement('canvas');
    this.havT.width = hw;
    this.havT.height = 256;
    this.havC = this.havT.getContext('2d');
    this.havC.fillStyle = 'rgb(128,128,128)';
    this.havC.fillRect(0, 0, hw, 256);
    this.tHav = new THREE.CanvasTexture(this.havT);
    this.tHav.minFilter = this.tHav.magFilter = THREE.LinearFilter;
    this.tHav.generateMipmaps = false;
    this.havCanli = 0;
    this.havSon = null;

    // çizim ağı
    const kat = a.inceltme;
    const gu = (cols - 1) * kat + 1;
    const gv = (rows - 1) * kat + 1;
    const pos = new Float32Array(gu * gv * 3);
    for (let j = 0; j < gv; j++) for (let i = 0; i < gu; i++) {
      const k = (j * gu + i) * 3;
      pos[k] = i / (gu - 1);
      pos[k + 1] = j / (gv - 1);
    }
    const idx = new Uint32Array((gu - 1) * (gv - 1) * 6);
    let t = 0;
    for (let j = 0; j < gv - 1; j++) for (let i = 0; i < gu - 1; i++) {
      const a0 = j * gu + i, b0 = a0 + 1, c0 = a0 + gu, d0 = c0 + 1;
      idx[t++] = a0; idx[t++] = c0; idx[t++] = b0;
      idx[t++] = b0; idx[t++] = c0; idx[t++] = d0;
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geo.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  }

  // halka yerlerinden üst sırayı kur
  ustYaz() {
    const { C, nSeg, q, Ls, a } = this;
    const T = a.tablo;
    const p = this.p, o = this.o;
    for (let s = 0; s < nSeg; s++) {
      const sp = q[s + 1] - q[s];
      const r = Math.min(1, Math.max(T.rMin, sp / Ls[s]));
      const tf = ((r - T.rMin) / (1 - T.rMin)) * (T.N - 1);
      const t0 = Math.min(T.N - 2, Math.floor(tf));
      const tk = tf - t0;
      const amp = (T.A[t0] * (1 - tk) + T.A[t0 + 1] * tk) * Ls[s];
      const isaret = s % 2 === 0 ? this.yon : -this.yon;
      const son = s === nSeg - 1 ? C : C - 1;
      for (let c = 0; c <= son; c++) {
        const u = T.U[t0 * (C + 1) + c] * (1 - tk) + T.U[(t0 + 1) * (C + 1) + c] * tk;
        const k = (s * C + c) * 4;
        const x = this.yon * (q[s] + sp * u);
        const z = a.zOfs + isaret * amp * Math.sin(PI * u);
        p[k] = x; p[k + 1] = a.yUst; p[k + 2] = z;
        o[k] = x; o[k + 1] = a.yUst; o[k + 2] = z;
      }
    }
  }

  // halkalar: kumaşın yatması halkayı çeker, sürtünme tutar
  halkaAdim(dt) {
    const { nSeg, C, cols, q, qv, p, yon, dy } = this;
    const L = Math.min(4, this.rows - 1);
    const mu = 0.035;
    for (let i = 0; i < nSeg; i++) {
      const col = i * C;
      let e = 0, m = 0;
      for (let d = -1; d <= 1; d++) {
        const cc = col + d;
        if (cc < 0 || cc >= cols) continue;
        e += (p[(L * cols + cc) * 4] - p[cc * 4]) * yon;
        m++;
      }
      e /= m * L * dy;
      this.egim[i] = e;
      const ae = Math.abs(e);
      if (ae > mu) {
        qv[i] += (e > 0 ? 1 : -1) * (ae - mu) * 150 * dt;
        qv[i] *= Math.exp(-5 * dt);
      } else {
        qv[i] *= Math.exp(-22 * dt);
      }
      if (qv[i] > 14) qv[i] = 14; else if (qv[i] < -14) qv[i] = -14;
    }
    qv[nSeg] = 0;
  }

  halkaIlerle(dt) {
    const { nSeg, q, qv } = this;
    this._qe = this._qe || new Float32Array(nSeg + 1);
    this._qe.set(q);
    for (let i = 0; i < nSeg; i++) q[i] += qv[i] * dt;
  }

  // aralık sınırları: içten dışa it/çek, sonra sabit uçtan içe doğru kesinleştir
  halkaSinir(dt, bastaSabit) {
    const { nSeg, q, qv, s0, smin, a } = this;
    if (q[0] < -a.bindirme) q[0] = -a.bindirme;
    if (q[0] > a.qAcik) q[0] = a.qAcik;
    if (bastaSabit) {
      for (let i = 0; i < nSeg; i++) {
        const s = q[i + 1] - q[i];
        if (s < smin[i]) q[i + 1] = q[i] + smin[i];
        else if (s > s0[i]) q[i + 1] = q[i] + s0[i];
      }
    } else {
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < nSeg; i++) {
          const s = q[i + 1] - q[i];
          let d = 0;
          if (s < smin[i]) d = (smin[i] - s) * 0.5;
          else if (s > s0[i]) d = (s0[i] - s) * 0.5;
          q[i] -= d; q[i + 1] += d;
        }
      }
    }
    q[nSeg] = a.xCapa;
    for (let i = nSeg - 1; i >= 0; i--) {
      const s = q[i + 1] - q[i];
      if (s < smin[i]) q[i] = q[i + 1] - smin[i];
      else if (s > s0[i]) q[i] = q[i + 1] - s0[i];
    }
    const e = this._qe;
    for (let i = 0; i < nSeg; i++) {
      const v = (q[i] - e[i]) / dt;
      qv[i] = qv[i] * 0.5 + v * 0.5;
    }
  }

  get aciklik() {
    return (this.q[0] + this.a.bindirme) / (this.a.qAcik + this.a.bindirme);
  }

  // Verlet adımı
  ilerle(dt, t, firca) {
    const { p, o, w, cols, rows, n } = this;
    const g = -26 * dt * dt;
    const sxy = Math.exp(-0.7 * dt), sz = Math.exp(-2.4 * dt);
    const esinti = this.a.esinti * dt * dt;
    for (let j = 1; j < rows; j++) {
      const derin = j / (rows - 1);
      for (let i = 0; i < cols; i++) {
        const id = j * cols + i;
        const k = id * 4;
        const x = p[k], y = p[k + 1], z = p[k + 2];
        let vx = (x - o[k]) * sxy, vy = (y - o[k + 1]) * sxy, vz = (z - o[k + 2]) * sz;
        const es = esinti * derin * (Math.sin(t * 0.7 + x * 0.55 + y * 0.21) + 0.6 * Math.sin(t * 1.3 - x * 0.31 + 1.7));
        o[k] = x; o[k + 1] = y; o[k + 2] = z;
        p[k] = x + vx;
        p[k + 1] = y + vy + g;
        p[k + 2] = z + vz + es;
      }
    }
    if (firca && firca.guc > 0) {
      const R = firca.R, R2 = R * R;
      for (let id = cols; id < n; id++) {
        const k = id * 4;
        const dz = (p[k + 2] - firca.oz) / firca.dz;
        const dx = firca.ox + firca.dx * dz - p[k];
        const dyy = firca.oy + firca.dy * dz - p[k + 1];
        const d2 = dx * dx + dyy * dyy;
        if (d2 < R2) {
          let f = 1 - d2 / R2; f *= f;
          p[k] += firca.vx * f * 0.22;
          p[k + 1] += firca.vy * f * 0.1;
          p[k + 2] -= firca.guc * f;
        }
      }
    }
  }

  coz(tekrar) {
    const { p, w, cols, rows, restH, restS, dy } = this;
    const zemin = this.a.zemin + 0.015;
    const tut = this.tutulan;
    for (let it = 0; it < tekrar; it++) {
      if (tut) {
        const { ids, ag, ofs, hx, hy, hz } = tut;
        for (let m = 0; m < ids.length; m++) {
          const k = ids[m] * 4, wg = ag[m] * 0.9;
          p[k] += (hx + ofs[m * 3] - p[k]) * wg;
          p[k + 1] += (hy + ofs[m * 3 + 1] - p[k + 1]) * wg;
          p[k + 2] += (hz + ofs[m * 3 + 2] - p[k + 2]) * wg;
        }
      }
      // yatay
      for (let j = 1; j < rows; j++) {
        const jb = j * cols;
        for (let i = 0; i < cols - 1; i++) {
          const a = (jb + i) * 4, b = a + 4;
          const dx = p[b] - p[a], dyy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
          const d = Math.sqrt(dx * dx + dyy * dyy + dz * dz) + 1e-9;
          const wa = w[jb + i], wb = w[jb + i + 1];
          const f = ((d - restH[i]) / d) / (wa + wb);
          p[a] += dx * f * wa; p[a + 1] += dyy * f * wa; p[a + 2] += dz * f * wa;
          p[b] -= dx * f * wb; p[b + 1] -= dyy * f * wb; p[b + 2] -= dz * f * wb;
        }
      }
      // dikey, yukarıdan aşağı
      for (let j = 0; j < rows - 1; j++) {
        const jb = j * cols;
        for (let i = 0; i < cols; i++) {
          const a = (jb + i) * 4, b = a + cols * 4;
          const dx = p[b] - p[a], dyy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
          const d = Math.sqrt(dx * dx + dyy * dyy + dz * dz) + 1e-9;
          const wa = w[jb + i], wb = w[jb + cols + i];
          const f = ((d - dy) / d) / (wa + wb);
          p[a] += dx * f * wa; p[a + 1] += dyy * f * wa; p[a + 2] += dz * f * wa;
          p[b] -= dx * f * wb; p[b + 1] -= dyy * f * wb; p[b + 2] -= dz * f * wb;
        }
      }
      // çapraz (kesme)
      if ((it & 1) === 0) {
        for (let j = 0; j < rows - 1; j++) {
          const jb = j * cols;
          for (let i = 0; i < cols - 1; i++) {
            for (let c = 0; c < 2; c++) {
              const ia = c === 0 ? jb + i : jb + i + 1;
              const ib = c === 0 ? jb + cols + i + 1 : jb + cols + i;
              const a = ia * 4, b = ib * 4;
              const dx = p[b] - p[a], dyy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
              const d = Math.sqrt(dx * dx + dyy * dyy + dz * dz) + 1e-9;
              const wa = w[ia], wb = w[ib];
              const f = (0.45 * (d - restS[i]) / d) / (wa + wb);
              p[a] += dx * f * wa; p[a + 1] += dyy * f * wa; p[a + 2] += dz * f * wa;
              p[b] -= dx * f * wb; p[b + 1] -= dyy * f * wb; p[b + 2] -= dz * f * wb;
            }
          }
        }
        // dikey eğilme direnci: ağır kumaş kolay kırılmaz
        const dy2 = dy * 2;
        for (let j = 0; j < rows - 2; j++) {
          const jb = j * cols;
          for (let i = 0; i < cols; i++) {
            const ia = jb + i, ib = ia + cols * 2;
            const a = ia * 4, b = ib * 4;
            const dx = p[b] - p[a], dyy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
            const d = Math.sqrt(dx * dx + dyy * dyy + dz * dz) + 1e-9;
            const wa = w[ia], wb = w[ib];
            const f = (0.22 * (d - dy2) / d) / (wa + wb);
            p[a] += dx * f * wa; p[a + 1] += dyy * f * wa; p[a + 2] += dz * f * wa;
            p[b] -= dx * f * wb; p[b + 1] -= dyy * f * wb; p[b + 2] -= dz * f * wb;
          }
        }
      }
      // askı boyu: hiçbir nokta kendi sütununun tepesinden kumaş boyundan uzağa gidemez
      for (let j = 1; j < rows; j++) {
        const jb = j * cols, lim = j * dy * 1.003, lim2 = lim * lim;
        for (let i = 0; i < cols; i++) {
          const a = (jb + i) * 4, t0 = i * 4;
          const dx = p[a] - p[t0], dyy = p[a + 1] - p[t0 + 1], dz = p[a + 2] - p[t0 + 2];
          const d2 = dx * dx + dyy * dyy + dz * dz;
          if (d2 > lim2) {
            const f = lim / Math.sqrt(d2);
            p[a] = p[t0] + dx * f; p[a + 1] = p[t0 + 1] + dyy * f; p[a + 2] = p[t0 + 2] + dz * f;
          }
          if (p[a + 1] < zemin) p[a + 1] = zemin;
        }
      }
    }
  }

  // kıvrım gölgesi: her sırada komşuların ufuk açısı
  golgeYaz() {
    const { p, cols, rows, golge, yon } = this;
    const K = 6;
    const tanIsik = 1.25;
    for (let j = 0; j < rows; j++) {
      const jb = j * cols;
      for (let i = 0; i < cols; i++) {
        const k = (jb + i) * 4;
        const x = p[k], z = p[k + 2];
        let hSol = 0, hSag = 0;
        for (let d = 1; d <= K; d++) {
          const il = i - d * yon, ir = i + d * yon;
          if (il >= 0 && il < cols) {
            const kk = (jb + il) * 4;
            const h = (p[kk + 2] - z) / (Math.abs(x - p[kk]) + 0.02);
            if (h > hSol) hSol = h;
          }
          if (ir >= 0 && ir < cols) {
            const kk = (jb + ir) * 4;
            const h = (p[kk + 2] - z) / (Math.abs(p[kk] - x) + 0.02);
            if (h > hSag) hSag = h;
          }
        }
        const sL = hSol / Math.sqrt(1 + hSol * hSol), sR = hSag / Math.sqrt(1 + hSag * hSag);
        const ao = 1 - 0.5 * (sL + sR) * 0.92;
        let gk = (hSol - tanIsik * 0.55) / (tanIsik * 0.85);
        gk = gk < 0 ? 0 : gk > 1 ? 1 : gk;
        golge[k] = ao * 255;
        golge[k + 1] = (1 - gk * gk * (3 - 2 * gk)) * 255;
      }
    }
    this.tGolge.needsUpdate = true;
    this.tKonum.needsUpdate = true;
  }

  // ışına en yakın parçacık
  enYakin(isin, esik) {
    const { p, cols, n } = this;
    let en = -1, enD = esik * esik;
    for (let id = cols; id < n; id++) {
      const k = id * 4;
      const tz = (p[k + 2] - isin.oz) / isin.dz;
      const dx = isin.ox + isin.dx * tz - p[k];
      const dy = isin.oy + isin.dy * tz - p[k + 1];
      const d2 = dx * dx + dy * dy;
      if (d2 < enD) { enD = d2; en = id; }
    }
    return en < 0 ? null : { id: en, d2: enD };
  }

  tut(id) {
    const { p, cols, rows, n } = this;
    const k0 = id * 4;
    const cx = p[k0], cy = p[k0 + 1], cz = p[k0 + 2];
    const R = this.a.tutmaR, R2 = R * R;
    const ids = [], ag = [], ofs = [];
    const j0 = Math.floor(id / cols), i0 = id % cols;
    const yay = Math.ceil(R / Math.min(this.dy, this.restH[0])) + 1;
    for (let j = Math.max(1, j0 - yay); j <= Math.min(rows - 1, j0 + yay); j++) {
      for (let i = Math.max(0, i0 - yay * 2); i <= Math.min(cols - 1, i0 + yay * 2); i++) {
        const idd = j * cols + i, k = idd * 4;
        const dx = p[k] - cx, dy = p[k + 1] - cy, dz = p[k + 2] - cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < R2) {
          let f = 1 - d2 / R2; f = f * f;
          ids.push(idd); ag.push(f);
          ofs.push(dx * 0.62, dy * 0.8, dz * 0.4 + 0.2 * f);
        }
      }
    }
    this.tutulan = { id, ids, ag, ofs, hx: cx, hy: cy, hz: cz, tx: cx, ty: cy, tz: cz, sut: i0, sat: j0 };
    return this.tutulan;
  }

  tutGuncelle() {
    const t = this.tutulan;
    if (!t) return;
    // el hedefe yumuşak gider, kumaşın yetişemeyeceği yere uzanamaz
    t.hx += (t.tx - t.hx) * 0.45;
    t.hy += (t.ty - t.hy) * 0.45;
    t.hz += (t.tz - t.hz) * 0.45;
    const k = t.sut * 4, p = this.p;
    const lim = t.sat * this.dy * 0.985;
    const s = Math.min(this.nSeg - 1, Math.round(t.sut / this.C));
    // yana çekiş: kumaş bir yere kadar verir, ötesinde halkalar rayda kayar
    const yanLim = 0.16 + lim * 0.2;
    let dx = t.hx - p[k];
    if (Math.abs(dx) > yanLim) {
      const fazla = (dx - Math.sign(dx) * yanLim) * this.yon;
      this.qv[s] += fazla * 26;
      if (s > 0) this.qv[s - 1] += fazla * 16;
      if (s < this.nSeg - 1) this.qv[s + 1] += fazla * 16;
      t.hx -= (dx - Math.sign(dx) * yanLim) * 0.5;
      dx = t.hx - p[k];
    }
    const dy = t.hy - p[k + 1], dz = t.hz - p[k + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > lim) {
      const f = lim / d;
      t.hx = p[k] + dx * f; t.hy = p[k + 1] + dy * f; t.hz = p[k + 2] + dz * f;
    }
    if (t.hy < this.a.zemin + 0.05) t.hy = this.a.zemin + 0.05;
  }

  birak() { this.tutulan = null; }

  // hav üstüne parmak izi
  havCiz(id, baski) {
    const i = id % this.cols, j = Math.floor(id / this.cols);
    const u = i / (this.cols - 1), v = j / (this.rows - 1);
    const W = this.havT.width, H = this.havT.height;
    const x = u * W, y = v * H;
    const c = this.havC;
    if (this.havSon && Math.abs(this.havSon.x - x) < W * 0.2 && Math.abs(this.havSon.y - y) < H * 0.3) {
      const ddx = x - this.havSon.x, ddy = y - this.havSon.y;
      const uz = Math.hypot(ddx, ddy);
      if (uz > 0.6) {
        // aşağı okşayınca hav yatar ve açılır; yukarı okşayınca kalkar ve koyulaşır
        const yonu = (ddy / uz) * 0.85 + (ddx / uz) * this.yon * 0.35;
        const ton = Math.round(128 + 110 * Math.max(-1, Math.min(1, yonu)));
        c.strokeStyle = `rgb(${ton},${ton},${ton})`;
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = 5;
        c.globalAlpha = 0.4 * baski;
        c.lineCap = 'round';
        c.lineWidth = Math.max(4, (0.34 / this.kumasBoy) * W);
        c.beginPath();
        c.moveTo(this.havSon.x, this.havSon.y);
        c.lineTo(x, y);
        c.stroke();
        c.globalAlpha = 1;
        c.shadowBlur = 0;
        this.havCanli = 900;
        this.tHav.needsUpdate = true;
      }
    }
    this.havSon = { x, y };
  }

  havSol() {
    if (this.havCanli <= 0) return;
    this.havCanli--;
    if (this.havCanli % 3 === 0) {
      const c = this.havC;
      c.globalAlpha = 0.022;
      c.fillStyle = 'rgb(128,128,128)';
      c.fillRect(0, 0, this.havT.width, this.havT.height);
      c.globalAlpha = 1;
      this.tHav.needsUpdate = true;
    }
  }

  dagit() {
    this.geo.dispose();
    this.tKonum.dispose();
    this.tGolge.dispose();
    this.tHav.dispose();
  }
}

export class Perde {
  constructor(dunya, secenek = {}) {
    this.dunya = dunya;
    this.grup = new THREE.Group();
    const d = dunya;
    const dikey = d.dikey;
    const C = 4;
    const tablo = dalgaTablosu(C);
    const bindirme = 0.12;
    const xCapa = (d.W / 2) * (dikey ? 1.36 : 1.22) + 0.2;
    const qAcik = d.W / 2 - d.W * (dikey ? 0.115 : 0.115);
    const yarimDalga = dikey ? 0.3 : 0.43;
    const nSeg = Math.max(6, Math.round((xCapa + bindirme) / yarimDalga));
    const boy = d.yUst - d.etek;
    const satir = Math.round(boy / (dikey ? 0.27 : 0.25)) + 1;
    const ortak = {
      C, tablo, bindirme, xCapa, qAcik, nSeg, boy, satir,
      dolgunluk: 1.62, yUst: d.yUst, zemin: d.zemin,
      inceltme: secenek.inceltme || 3, esinti: secenek.durgun ? 0 : 1.1,
      tutmaR: dikey ? 0.42 : 0.5,
    };
    this.ortak = ortak;
    this.sol = new Kanat(-1, { ...ortak, zOfs: -0.06 });
    this.sag = new Kanat(1, { ...ortak, zOfs: 0.06 });
    this.kanatlar = [this.sol, this.sag];

    this.goboKam = new THREE.PerspectiveCamera(20, 1, 1, 100);
    this.goboT = document.createElement('canvas');
    this.tGobo = new THREE.CanvasTexture(this.goboT);
    this.tGobo.minFilter = THREE.LinearFilter;
    this.tGobo.magFilter = THREE.LinearFilter;
    this.tGobo.generateMipmaps = false;
    this.goboKur();

    this.ortakU = {
      uRenk: { value: new THREE.Color().setRGB(0.02, 0.122, 0.165) },
      uParilti: { value: new THREE.Color().setRGB(0.3, 0.7, 0.84) },
      uSalon: { value: 1 },
      uSpot: { value: 1 },
      uSahneRenk: { value: new THREE.Color(0, 0, 0) },
      uSahnePos: { value: new THREE.Vector3(0, 0.5, -3.5) },
      uGoboMat: { value: new THREE.Matrix4() },
      uGoboPos: { value: new THREE.Vector3() },
      tGobo: { value: this.tGobo },
      uZemin: { value: d.zemin },
      uAyna: { value: 0 },
    };
    this.goboMatYaz();

    for (const k of this.kanatlar) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: KOSE,
        fragmentShader: PARCA,
        side: THREE.DoubleSide,
        uniforms: {
          ...this.ortakU,
          tKonum: { value: k.tKonum },
          tGolge: { value: k.tGolge },
          tHav: { value: k.tHav },
          uIzgara: { value: new THREE.Vector2(k.cols, k.rows) },
          uYon: { value: k.yon },
          uKumas: { value: new THREE.Vector2(k.kumasBoy, boy) },
        },
      });
      k.mat = mat;
      k.ag = new THREE.Mesh(k.geo, mat);
      k.ag.frustumCulled = false;
      this.grup.add(k.ag);
    }

    this.rayKur();

    // motor ve halat
    this.hedef = { sol: null, sag: null };
    this.bagli = true; // tek halat: iki kanat birlikte açılır
    this.usta = null;
    this.firca = { guc: 0, vx: 0, vy: 0, R: 0.7, ox: 0, oy: 0, oz: 1, dx: 0, dy: 0, dz: -1 };
    this.t = 0;
    this.kalan = 0;
    this.tekrar = secenek.tekrar || 4;
    this.altAdim = secenek.altAdim || 2;
    for (const k of this.kanatlar) k.golgeYaz();
  }

  goboKur() {
    const d = this.dunya;
    const rx = d.dikey ? d.W * 0.56 : Math.min(d.W * 0.36, 5.6);
    const ry = d.dikey ? 3.5 : 3.7;
    this.goboR = { rx, ry };
    const cw = 1024, ch = Math.round((1024 * ry) / rx);
    this.goboT.width = cw;
    this.goboT.height = ch;
    this.goboKam.position.set(d.dikey ? 0.5 : 1.6, 2.4, 26);
    this.goboKam.lookAt(0, d.dikey ? 0.45 : 0.25, 0);
    const uz = this.goboKam.position.distanceTo(new THREE.Vector3(0, 0.3, 0));
    this.goboKam.fov = (2 * Math.atan(ry / uz) * 180) / PI;
    this.goboKam.aspect = rx / ry;
    this.goboKam.updateProjectionMatrix();
    this.goboKam.updateMatrixWorld(true);
    this.goboYaz(['Perdeyi', 'siz açın.']);
  }

  goboYaz(satirlar) {
    this.goboSatir = satirlar;
    const c = this.goboT.getContext('2d');
    const W = this.goboT.width, H = this.goboT.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    let boyut = 300;
    const aile = '"Bricolage Dar", "Arial Narrow", sans-serif';
    c.font = `800 ${boyut}px ${aile}`;
    let en = 0;
    for (const s of satirlar) en = Math.max(en, c.measureText(s).width);
    const hedefEn = W * (this.dunya.dikey ? 0.6 : 0.5);
    boyut = Math.min((boyut * hedefEn) / en, (H * 0.5) / satirlar.length);
    c.font = `800 ${boyut}px ${aile}`;
    c.filter = 'blur(1.6px)';
    const aralik = boyut * 0.9;
    const y0 = H / 2 - ((satirlar.length - 1) * aralik) / 2 + boyut * 0.33;
    satirlar.forEach((s, i) => c.fillText(s, W / 2, y0 + i * aralik));
    c.filter = 'none';
    this.tGobo.needsUpdate = true;
  }

  goboMatYaz() {
    const m = this.ortakU.uGoboMat.value;
    m.multiplyMatrices(this.goboKam.projectionMatrix, this.goboKam.matrixWorldInverse);
    this.ortakU.uGoboPos.value.copy(this.goboKam.position);
  }

  rayKur() {
    const d = this.dunya;
    const pirinc = new THREE.ShaderMaterial({
      uniforms: { uSalon: this.ortakU.uSalon, uSahneRenk: this.ortakU.uSahneRenk },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vP;
        void main(){
          #ifdef USE_INSTANCING
            vec4 wp = modelMatrix * instanceMatrix * vec4(position,1.0);
            vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          #else
            vec4 wp = modelMatrix * vec4(position,1.0);
            vN = normalize(mat3(modelMatrix) * normal);
          #endif
          vP = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uSalon; uniform vec3 uSahneRenk;
        varying vec3 vN; varying vec3 vP;
        void main(){
          vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vP);
          vec3 R = reflect(-V, N);
          vec3 pirinc = vec3(0.78, 0.56, 0.24);
          float ust = smoothstep(-0.2, 0.9, R.y);
          float serit = pow(max(R.y, 0.0), 6.0) * 1.6 + pow(max(dot(R, normalize(vec3(-0.4,0.3,0.86))),0.0), 24.0) * 2.2;
          float alt = pow(max(-R.y, 0.0), 2.0) * 0.5;
          vec3 c = pirinc * (0.05 + 0.3 * ust + serit) * (0.12 + uSalon * 0.9) + pirinc * vec3(1.0,0.7,0.4) * alt * uSalon * 0.9;
          c += pirinc * uSahneRenk * (0.5 + 1.5 * pow(max(dot(R, vec3(0.0,0.0,-1.0)),0.0), 3.0));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.pirinc = pirinc;
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, d.W * 1.5 + 8, 14, 1), pirinc);
    ray.rotation.z = PI / 2;
    ray.position.set(0, d.yRay, 0);
    this.grup.add(ray);
    const halkaG = new THREE.TorusGeometry(0.082, 0.014, 8, 22);
    halkaG.rotateY(PI / 2);
    const adet = this.sol.nSeg + 1 + this.sag.nSeg + 1;
    this.halkalar = new THREE.InstancedMesh(halkaG, pirinc, adet);
    this.halkalar.frustumCulled = false;
    this.grup.add(this.halkalar);
    this._m = new THREE.Matrix4();
    this._e = new THREE.Euler();
    this._qt = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(1, 1, 1);
    // rayın üstü: karanlık alınlık
    const alin = new THREE.Mesh(
      new THREE.PlaneGeometry(d.W * 1.6 + 8, 3),
      new THREE.MeshBasicMaterial({ color: 0x020304 })
    );
    alin.position.set(0, d.yRay + 1.56, -0.5);
    this.grup.add(alin);
    this.halkaYaz();
  }

  halkaYaz() {
    const d = this.dunya;
    let n = 0;
    for (const k of this.kanatlar) {
      for (let i = 0; i <= k.nSeg; i++) {
        const yat = Math.max(-0.5, Math.min(0.5, -k.qv[i] * 0.06)) * k.yon;
        this._e.set(0, 0, yat);
        this._qt.setFromEuler(this._e);
        this._v.set(k.yon * k.q[i], d.yRay - 0.05, k.a.zOfs * 0.3);
        this._m.compose(this._v, this._qt, this._s);
        this.halkalar.setMatrixAt(n++, this._m);
      }
    }
    this.halkalar.instanceMatrix.needsUpdate = true;
  }

  // 0..1 açıklık; iki kanadın ortalaması
  get aciklik() { return (this.sol.aciklik + this.sag.aciklik) / 2; }

  // hedef: 0 kapalı, 1 açık, null serbest
  hedefle(sol, sag) { this.hedef.sol = sol; this.hedef.sag = sag; }

  hemenKoy(sol, sag) {
    const koy = (k, v) => {
      const a = k.a;
      k.q[0] = -a.bindirme + v * (a.qAcik + a.bindirme);
      k._qe = new Float32Array(k.q);
      k.halkaSinir(1 / 60, true);
      k.qv.fill(0);
      k.ustYaz();
      for (let j = 1; j < k.rows; j++) for (let i = 0; i < k.cols; i++) {
        const kk = (j * k.cols + i) * 4, t = i * 4;
        k.p[kk] = k.p[t]; k.p[kk + 1] = a.yUst - j * k.dy; k.p[kk + 2] = k.p[t + 2];
      }
      k.o.set(k.p);
      k.golgeYaz();
    };
    koy(this.sol, sol);
    koy(this.sag, sag);
    this.halkaYaz();
  }

  adim(dtGercek, hareketsiz) {
    const h = 1 / 60 / this.altAdim;
    this.kalan += Math.min(dtGercek, 1 / 20);
    let tur = 0;
    const azami = this.altAdim * 3;
    while (this.kalan >= h && tur < azami) {
      this.kalan -= h;
      this.t += h;
      this.tekAdim(h);
      tur++;
    }
    if (this.kalan > h * azami) this.kalan = 0;
    if (tur > 0) {
      for (const k of this.kanatlar) { k.golgeYaz(); k.havSol(); }
      this.halkaYaz();
    }
    this.firca.guc = 0; this.firca.vx = 0; this.firca.vy = 0;
  }

  tekAdim(h) {
    const [sol, sag] = this.kanatlar;
    for (const k of this.kanatlar) {
      k.tutGuncelle();
      k.halkaAdim(h);
    }
    // motor
    let solSabit = false, sagSabit = false;
    const motor = (k, hedef) => {
      const a = k.a;
      const hq = -a.bindirme + hedef * (a.qAcik + a.bindirme);
      const fark = hq - k.q[0];
      let v = fark * 3.2;
      const vm = 5.2;
      if (v > vm) v = vm; else if (v < -vm) v = -vm;
      k.qv[0] += (v - k.qv[0]) * Math.min(1, h * 7);
    };
    if (this.hedef.sol !== null && !sol.tutulan) { motor(sol, this.hedef.sol); solSabit = true; }
    if (this.hedef.sag !== null && !sag.tutulan) { motor(sag, this.hedef.sag); sagSabit = true; }
    for (const k of this.kanatlar) k.halkaIlerle(h);
    // halat: baş halkalar aynalı
    if (this.bagli) {
      let usta = null;
      if (sol.tutulan && !sag.tutulan) usta = sol;
      else if (sag.tutulan && !sol.tutulan) usta = sag;
      if (usta) {
        usta.halkaSinir(h, false);
        const diger = usta === sol ? sag : sol;
        diger.q[0] += (usta.q[0] - diger.q[0]) * Math.min(1, h * 14);
        diger.halkaSinir(h, true);
      } else {
        sol.halkaSinir(h, solSabit);
        sag.halkaSinir(h, sagSabit);
        if (!sol.tutulan && !sag.tutulan && this.hedef.sol === null && this.hedef.sag === null) {
          const ort = (sol.q[0] + sag.q[0]) / 2;
          const f = Math.min(1, h * 6);
          sol.q[0] += (ort - sol.q[0]) * f;
          sag.q[0] += (ort - sag.q[0]) * f;
        }
      }
    } else {
      sol.halkaSinir(h, solSabit);
      sag.halkaSinir(h, sagSabit);
    }
    for (const k of this.kanatlar) {
      k.ustYaz();
      k.ilerle(h, this.t, this.firca);
      k.coz(this.tekrar);
    }
  }

  // --- işaretçi ---
  isinYaz(isin) {
    const f = this.firca;
    f.ox = isin.origin.x; f.oy = isin.origin.y; f.oz = isin.origin.z;
    f.dx = isin.direction.x; f.dy = isin.direction.y; f.dz = isin.direction.z;
    return f;
  }

  bul(isin, esik = 0.6) {
    const f = this.isinYaz(isin);
    let en = null, enK = null;
    for (const k of this.kanatlar) {
      const r = k.enYakin(f, esik);
      if (r && (!en || r.d2 < en.d2 - (k === this.sag ? 0.01 : 0))) { en = r; enK = k; }
    }
    return en ? { kanat: enK, id: en.id } : null;
  }

  asagi(isin) {
    const b = this.bul(isin, 0.7);
    if (!b) return false;
    this.birak();
    const t = b.kanat.tut(b.id);
    this.tutan = b.kanat;
    this.duzlemZ = t.hz;
    const f = this.firca;
    const tz = (this.duzlemZ - f.oz) / f.dz;
    this.tutOfs = { x: t.hx - (f.ox + f.dx * tz), y: t.hy - (f.oy + f.dy * tz) };
    this.hedef.sol = this.hedef.sag = null;
    return true;
  }

  hareket(isin, basili, hizDunya) {
    const f = this.isinYaz(isin);
    if (basili && this.tutan && this.tutan.tutulan) {
      const t = this.tutan.tutulan;
      const z = this.duzlemZ + 0.35;
      const tz = (z - f.oz) / f.dz;
      t.tx = f.ox + f.dx * tz + this.tutOfs.x;
      t.ty = f.oy + f.dy * tz + this.tutOfs.y;
      t.tz = z;
      this.tutan.havCiz(t.id, 0.6);
    } else if (hizDunya) {
      const hiz = Math.hypot(hizDunya.x, hizDunya.y);
      f.guc = Math.min(0.03, hiz * 0.11);
      f.vx = hizDunya.x; f.vy = hizDunya.y;
      if (hiz > 0.002) {
        const b = this.bul(isin, 0.35);
        if (b) b.kanat.havCiz(b.id, Math.min(1, 0.35 + hiz * 6));
        else for (const k of this.kanatlar) k.havSon = null;
      }
    }
  }

  birak() {
    for (const k of this.kanatlar) { k.birak(); k.havSon = null; }
    this.tutan = null;
  }

  // afiş çekimi için: kumaşın halini sakla ve geri koy
  durumAl() {
    return this.kanatlar.map((k) => ({ q: k.q.slice(), qv: k.qv.slice(), p: k.p.slice(), o: k.o.slice() }));
  }

  durumKoy(d) {
    this.kanatlar.forEach((k, i) => {
      k.q.set(d[i].q); k.qv.set(d[i].qv); k.p.set(d[i].p); k.o.set(d[i].o);
      k.golgeYaz();
    });
    this.halkaYaz();
  }

  dagit() {
    for (const k of this.kanatlar) { k.dagit(); k.mat.dispose(); }
    this.tGobo.dispose();
    this.halkalar.geometry.dispose();
    this.pirinc.dispose();
  }
}
