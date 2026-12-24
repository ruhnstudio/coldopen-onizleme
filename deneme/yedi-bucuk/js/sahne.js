// Perdenin arkasındaki sahne: zemin (yansımalı), fon duvarı, ışık demetleri, toz ve basit eşyalar.
// Her akşamın kendi ışığı ve dekoru ON_AYAR içinde.
import * as THREE from '../vendor/three.module.min.js';

const PI = Math.PI;
const YUKARI = new THREE.Vector3(0, 1, 0);

// ---------- yardımcılar ----------
function ag(geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const a = new THREE.Mesh(geo, m);
  a.position.set(x, y, z);
  a.rotation.set(rx, ry, rz);
  a.castShadow = true;
  a.receiveShadow = true;
  return a;
}
const kutu = (w, h, d, m, x, y, z, rx, ry, rz) => ag(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
const sil = (r1, r2, h, m, x, y, z, seg = 18) => ag(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z);
// iki nokta arasında çubuk
function cubuk(a, b, r, m, seg = 8) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const uz = d.length();
  const c = ag(new THREE.CylinderGeometry(r, r, uz, seg), m);
  c.position.copy(va).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(YUKARI, d.normalize());
  return c;
}

function malzemeKur() {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  return {
    metal: S({ color: 0x1b1d20, metalness: 0.55, roughness: 0.42 }),
    krom: S({ color: 0x8a8d90, metalness: 0.8, roughness: 0.3 }),
    ahsap: S({ color: 0x6b4526, roughness: 0.62 }),
    acikAhsap: S({ color: 0xa67c4e, roughness: 0.7 }),
    siyah: S({ color: 0x101112, roughness: 0.75 }),
    kumas: S({ color: 0x8c6418, roughness: 0.95 }),
    kagit: S({ color: 0xe6dcc6, roughness: 0.95, side: THREE.DoubleSide }),
    pirinc: S({ color: 0xb48a3a, metalness: 0.65, roughness: 0.32 }),
    deri: S({ color: 0xd8cdb8, roughness: 0.6 }),
    renk: {},
  };
}

// ---------- eşya ----------
function esyaKur(M, ad, o = {}) {
  const g = new THREE.Group();
  g.userData.isiyan = [];
  const isiyan = (r, gg, b, geo, x, y, z) => {
    const m = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const a = new THREE.Mesh(geo, m);
    a.position.set(x, y, z);
    g.add(a);
    g.userData.isiyan.push({ m, renk: [r, gg, b] });
    return a;
  };
  const renkli = (hex) => (M.renk[hex] ||= new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, side: THREE.DoubleSide }));

  switch (ad) {
    case 'iskemle': {
      const m = o.koyu ? M.siyah : M.ahsap;
      g.add(kutu(0.95, 0.07, 0.92, m, 0, 1.0, 0));
      for (const [x, z] of [[-0.41, 0.39], [0.41, 0.39]]) g.add(cubuk([x * 1.06, 0, z * 1.08], [x, 1.0, z], 0.038, m));
      for (const x of [-0.41, 0.41]) g.add(cubuk([x * 1.06, 0, -0.47], [x, 2.08, -0.5], 0.04, m));
      g.add(kutu(0.9, 0.3, 0.05, m, 0, 1.9, -0.5));
      g.add(kutu(0.86, 0.09, 0.04, m, 0, 1.45, -0.49));
      g.add(cubuk([-0.42, 0.42, 0.4], [0.42, 0.42, 0.4], 0.022, m));
      break;
    }
    case 'tabure': {
      const yuk = o.yuk || 1.08;
      g.add(sil(0.42, 0.4, 0.08, M.acikAhsap, 0, yuk, 0, 24));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.4;
        g.add(cubuk([Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46], [Math.cos(a) * 0.26, yuk, Math.sin(a) * 0.26], 0.035, M.metal));
      }
      const halka = ag(new THREE.TorusGeometry(0.36, 0.018, 6, 24), M.metal, 0, yuk * 0.4, 0, PI / 2);
      g.add(halka);
      break;
    }
    case 'piyanoTabure': {
      g.add(kutu(1.5, 0.16, 0.74, M.siyah, 0, 1.02, 0));
      g.add(kutu(1.42, 0.07, 0.66, M.kumas, 0, 1.13, 0));
      for (const [x, z] of [[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]]) g.add(cubuk([x * 1.04, 0, z * 1.1], [x, 0.95, z], 0.045, M.siyah));
      break;
    }
    case 'mikrofon': {
      g.add(sil(0.4, 0.44, 0.05, M.metal, 0, 0.025, 0, 28));
      g.add(sil(0.028, 0.028, 3.0, M.krom, 0, 1.5, 0, 10));
      g.add(sil(0.05, 0.05, 0.14, M.metal, 0, 3.0, 0, 10));
      const u = o.kol === false ? [0, 3.34, 0] : [0.52, 3.3, 0.36];
      if (o.kol !== false) g.add(cubuk([-0.3, 2.86, -0.2], u, 0.02, M.krom));
      else g.add(cubuk([0, 3.0, 0], u, 0.022, M.krom));
      const kap = cubuk(u, [u[0] + 0.12, u[1] - 0.02, u[2] + 0.26], 0.055, M.metal, 12);
      g.add(kap);
      g.add(ag(new THREE.SphereGeometry(0.095, 14, 10), M.krom, u[0] + 0.15, u[1] - 0.025, u[2] + 0.32));
      break;
    }
    case 'notaSehpa': {
      g.add(sil(0.026, 0.026, 2.25, M.metal, 0, 1.3, 0, 8));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2 + 0.5;
        g.add(cubuk([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [0, 0.62, 0], 0.02, M.metal));
      }
      const tabla = new THREE.Group();
      tabla.position.set(0, 2.55, 0.02);
      tabla.rotation.x = -0.34;
      tabla.add(kutu(1.02, 0.7, 0.025, M.metal, 0, 0, 0));
      tabla.add(kutu(1.02, 0.03, 0.12, M.metal, 0, -0.35, 0.06));
      tabla.add(kutu(0.78, 0.56, 0.012, M.kagit, 0, 0.0, 0.022));
      g.add(tabla);
      if (o.isik) {
        g.add(cubuk([0, 2.92, 0.0], [0, 3.08, 0.3], 0.014, M.metal));
        isiyan(3.2, 2.2, 1.1, new THREE.BoxGeometry(0.5, 0.035, 0.06), 0, 3.06, 0.31);
      }
      break;
    }
    case 'masa': {
      const en = o.en || 4.4;
      g.add(kutu(en, 0.1, 1.7, M.acikAhsap, 0, 1.66, 0));
      for (const x of [-en / 2 + 0.5, en / 2 - 0.5]) {
        g.add(cubuk([x - 0.0, 0, -0.75], [x, 1.62, -0.35], 0.05, M.ahsap));
        g.add(cubuk([x - 0.0, 0, 0.75], [x, 1.62, 0.35], 0.05, M.ahsap));
        g.add(cubuk([x, 0.7, -0.57], [x, 0.7, 0.57], 0.035, M.ahsap));
      }
      const renkler = o.kagit || [0xe6dcc6, 0xc9a45c, 0xe6dcc6, 0x9c3b2a, 0x2c6e73];
      renkler.forEach((r, i) => {
        const x = -en / 2 + 0.6 + (i * (en - 1.2)) / Math.max(1, renkler.length - 1);
        g.add(kutu(0.62, 0.012 + (i % 2) * 0.03, 0.84, renkli(r), x, 1.725 + (i % 2) * 0.015, (i % 2 ? 0.15 : -0.12), 0, (i * 0.7) % 0.6 - 0.3, 0));
      });
      g.add(sil(0.09, 0.09, 0.34, M.krom, en / 2 - 0.42, 1.88, -0.5, 12));
      g.add(ag(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 12), M.kagit, -en / 2 + 0.45, 1.78, 0.52, PI / 2, 0, 0.3));
      break;
    }
    case 'sarkit': {
      const y = o.y || 4.3;
      g.add(sil(0.012, 0.012, 12, M.siyah, 0, y + 6.25, 0, 6));
      const ab = ag(new THREE.CylinderGeometry(0.09, 0.62, 0.42, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x14181a, metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }), 0, y + 0.1, 0);
      ab.castShadow = false;
      g.add(ab);
      isiyan(7, 4.6, 2.2, new THREE.SphereGeometry(0.1, 14, 10), 0, y - 0.02, 0);
      g.userData.lamba = [0, y - 0.12, 0];
      break;
    }
    case 'ayakliLamba': {
      g.add(sil(0.36, 0.4, 0.05, M.metal, 0, 0.025, 0, 24));
      g.add(sil(0.024, 0.024, 3.1, M.pirinc, 0, 1.55, 0, 8));
      const ab = isiyan(1.5, 0.95, 0.42, new THREE.CylinderGeometry(0.3, 0.44, 0.56, 24, 1, true), 0, 3.3, 0);
      ab.material.side = THREE.DoubleSide;
      g.userData.lamba = [0, 3.2, 0];
      break;
    }
    case 'hayalet': {
      g.add(sil(0.4, 0.44, 0.06, M.metal, 0, 0.03, 0, 24));
      g.add(sil(0.026, 0.026, 3.1, M.metal, 0, 1.55, 0, 8));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2;
        g.add(cubuk([Math.cos(a) * 0.07, 3.1, Math.sin(a) * 0.07], [Math.cos(a) * 0.15, 3.3, Math.sin(a) * 0.15], 0.008, M.krom, 5));
        g.add(cubuk([Math.cos(a) * 0.15, 3.3, Math.sin(a) * 0.15], [0, 3.56, 0], 0.008, M.krom, 5));
      }
      isiyan(9, 6.4, 3.4, new THREE.SphereGeometry(0.1, 14, 10), 0, 3.3, 0);
      g.userData.lamba = [0, 3.3, 0];
      break;
    }
    case 'filmPerde': {
      const w = o.en || 6.6, h = w * 0.62;
      g.add(kutu(w + 0.22, h + 0.22, 0.06, M.siyah, 0, 1.5 + h / 2, -0.04));
      g.add(cubuk([-w / 2, 0, 0.1], [-w / 2, 1.5 + h, -0.04], 0.04, M.metal));
      g.add(cubuk([w / 2, 0, 0.1], [w / 2, 1.5 + h, -0.04], 0.04, M.metal));
      g.add(cubuk([-w / 2 - 0.6, 0, 0.3], [-w / 2 + 0.6, 0, -0.2], 0.04, M.metal));
      g.add(cubuk([w / 2 - 0.6, 0, -0.2], [w / 2 + 0.6, 0, 0.3], 0.04, M.metal));
      const m = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uK: { value: 0 }, uMod: { value: o.mod || 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: /* glsl */ `
          uniform float uT, uK, uMod; varying vec2 vUv;
          float kar(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float g2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
            return mix(mix(kar(i), kar(i+vec2(1,0)), f.x), mix(kar(i+vec2(0,1)), kar(i+vec2(1,1)), f.x), f.y); }
          void main(){
            vec2 p = vUv - 0.5;
            float vin = 1.0 - dot(p, p) * 1.5;
            vec3 c;
            if (uMod < 0.5) {
              // sessiz film: titreyen ışık, çizik, bulut gibi geçen gölgeler
              float fl = 0.82 + 0.18 * kar(vec2(floor(uT * 18.0), 3.0));
              float sek = g2(vUv * vec2(2.2, 1.6) + vec2(uT * 0.11, 0.0)) * 0.55 + g2(vUv * 5.0 - uT * 0.07) * 0.25;
              float ciz = step(0.992, kar(vec2(floor(vUv.x * 260.0), floor(uT * 12.0)))) * 0.5;
              float tane = kar(vUv * 240.0 + floor(uT * 24.0)) * 0.16;
              c = vec3(1.0, 0.93, 0.8) * (0.3 + sek + ciz + tane) * fl;
            } else if (uMod < 1.5) {
              // belgesel: ufuk çizgisi, yavaş değişen gök
              float f = floor(uT / 7.0), k = smoothstep(0.0, 1.0, fract(uT / 7.0) * 6.0);
              float h0 = kar(vec2(f, 1.0)), h1 = kar(vec2(f - 1.0, 1.0));
              float uf = mix(0.3 + h1 * 0.3, 0.3 + h0 * 0.3, k);
              vec3 gok = mix(vec3(0.95, 0.6, 0.32), vec3(0.35, 0.62, 0.78), mix(h1, h0, k));
              vec3 yer = gok * vec3(0.16, 0.17, 0.2);
              float d = smoothstep(uf - 0.004, uf + 0.004, vUv.y + g2(vec2(vUv.x * 7.0 + f, f)) * 0.07);
              c = mix(yer, gok * (0.6 + 0.6 * (vUv.y - uf)), d) * 1.1;
            } else {
              // uzun plan: yol, ağır ağır akan ufuk ışığı
              float uf = 0.44;
              float gun = smoothstep(0.5, 0.0, abs(vUv.y - uf)) ;
              vec3 gok = mix(vec3(0.06, 0.1, 0.22), vec3(0.95, 0.45, 0.2), pow(gun, 3.0));
              float yol = smoothstep(0.012, 0.0, abs(p.x) - (uf - vUv.y) * 0.5) * step(vUv.y, uf);
              float cizgi = step(0.5, fract((uf - vUv.y) * 9.0 / (0.05 + (uf - vUv.y)) * 0.08 - uT * 0.35)) * smoothstep(0.006, 0.0, abs(p.x)) * step(vUv.y, uf);
              c = gok * (vUv.y > uf ? 1.0 : 0.1) + vec3(0.05, 0.05, 0.06) * yol + vec3(0.9, 0.8, 0.5) * cizgi * 0.6;
            }
            gl_FragColor = vec4(c * vin * uK * 1.25, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      e.position.set(0, 1.5 + h / 2, 0);
      g.add(e);
      g.userData.ekran = m;
      g.userData.lamba = [0, 1.5 + h / 2, 1.6];
      break;
    }
    case 'merdiven': {
      const h = 4.7;
      for (const z of [-0.42, 0.42]) {
        g.add(cubuk([-0.72, 0, z * 1.25], [0, h, z * 0.8], 0.045, M.acikAhsap, 6));
        g.add(cubuk([0.86, 0, z * 1.25], [0, h, z * 0.8], 0.04, M.acikAhsap, 6));
      }
      for (let i = 1; i <= 6; i++) {
        const k = i / 7;
        g.add(kutu(0.2, 0.05, 0.84 + (1 - k) * 0.2 * 0.84, M.acikAhsap, -0.72 * (1 - k), h * k, 0, 0, 0, 0));
      }
      g.add(kutu(0.5, 0.06, 0.72, M.acikAhsap, 0, h, 0));
      g.add(cubuk([-0.36, h * 0.5, 0.52], [0.43, h * 0.5, 0.52], 0.014, M.metal, 5));
      break;
    }
    case 'davul': {
      // bas davul
      const bas = ag(new THREE.CylinderGeometry(0.8, 0.8, 0.95, 32), M.siyah, 0, 0.82, 0, PI / 2, 0, 0);
      g.add(bas);
      g.add(ag(new THREE.CylinderGeometry(0.76, 0.76, 0.97, 32), M.deri, 0, 0.82, 0, PI / 2, 0, 0));
      g.add(ag(new THREE.TorusGeometry(0.8, 0.03, 8, 40), M.krom, 0, 0.82, 0.48));
      g.add(ag(new THREE.TorusGeometry(0.8, 0.03, 8, 40), M.krom, 0, 0.82, -0.48));
      // trampet
      g.add(sil(0.02, 0.02, 1.4, M.krom, -1.25, 0.7, 0.5, 8));
      g.add(sil(0.5, 0.5, 0.26, M.krom, -1.25, 1.52, 0.5, 28));
      g.add(sil(0.47, 0.47, 0.27, M.deri, -1.25, 1.522, 0.5, 28));
      for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(cubuk([-1.25 + Math.cos(a) * 0.45, 0, 0.5 + Math.sin(a) * 0.45], [-1.25, 0.6, 0.5], 0.016, M.krom, 5)); }
      // tom
      g.add(sil(0.62, 0.6, 0.95, M.siyah, 1.35, 1.1, 0.35, 28));
      g.add(sil(0.59, 0.59, 0.02, M.deri, 1.35, 1.58, 0.35, 28));
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; g.add(cubuk([1.35 + Math.cos(a) * 0.72, 0, 0.35 + Math.sin(a) * 0.72], [1.35 + Math.cos(a) * 0.62, 1.2, 0.35 + Math.sin(a) * 0.62], 0.016, M.krom, 5)); }
      // ziller
      for (const [x, z, y, eg] of [[-1.9, -0.5, 3.05, 0.2], [1.9, -0.7, 3.3, -0.16]]) {
        g.add(sil(0.02, 0.02, y, M.krom, x, y / 2, z, 8));
        for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(cubuk([x + Math.cos(a) * 0.5, 0, z + Math.sin(a) * 0.5], [x, 0.7, z], 0.016, M.krom, 5)); }
        const zil = ag(new THREE.CylinderGeometry(0.06, 0.72, 0.07, 36), M.pirinc, x, y + 0.02, z, eg, 0, eg * 0.6);
        g.add(zil);
      }
      // tabure
      g.add(sil(0.36, 0.36, 0.14, M.siyah, 0, 1.22, -1.5, 24));
      g.add(sil(0.03, 0.03, 1.2, M.krom, 0, 0.6, -1.5, 8));
      break;
    }
    case 'basamak': {
      const en = o.en || 7.2;
      for (let i = 0; i < 3; i++) g.add(kutu(en, 0.46 * (i + 1), 0.95, M.siyah, 0, 0.23 * (i + 1), -i * 0.95));
      break;
    }
    case 'sovale': {
      g.add(cubuk([-0.72, 0, 0.3], [-0.1, 3.7, -0.12], 0.04, M.acikAhsap, 6));
      g.add(cubuk([0.72, 0, 0.3], [0.1, 3.7, -0.12], 0.04, M.acikAhsap, 6));
      g.add(cubuk([0, 0, -1.0], [0, 3.6, -0.14], 0.04, M.acikAhsap, 6));
      g.add(kutu(1.5, 0.07, 0.14, M.acikAhsap, 0, 1.25, 0.2));
      const t = new THREE.Group();
      t.position.set(0, 2.42, 0.1);
      t.rotation.x = -0.11;
      t.add(kutu(1.62, 2.26, 0.04, M.kagit, 0, 0, 0));
      t.add(kutu(1.62, 0.86, 0.045, renkli(o.renk || 0x9c3b2a), 0, -0.7, 0.002));
      t.add(ag(new THREE.CircleGeometry(0.42, 32), renkli(o.renk2 || 0x1d2a33), 0.2, 0.42, 0.026));
      g.add(t);
      break;
    }
    case 'ip': {
      const en = o.en || 7, y = o.y || 4.3;
      const sark = 0.22;
      const N = 14;
      let once = null;
      for (let i = 0; i <= N; i++) {
        const u = i / N, x = -en / 2 + u * en, yy = y - sark * 4 * u * (1 - u);
        if (once) g.add(cubuk(once, [x, yy, 0], 0.012, M.siyah, 5));
        once = [x, yy, 0];
      }
      const renkler = o.renkler || [0xe6dcc6, 0x9c3b2a, 0xc9a45c, 0xe6dcc6, 0x2c6e73, 0xd9d2c0, 0x1d2a33];
      renkler.forEach((r, i) => {
        const u = (i + 0.5) / renkler.length, x = -en / 2 + u * en, yy = y - sark * 4 * u * (1 - u);
        const hh = 1.15 + (i % 3) * 0.12, ww = 0.82;
        const s = kutu(ww, hh, 0.012, renkli(r), x, yy - hh / 2 - 0.05, 0, 0.03 * ((i % 3) - 1), 0.16 * ((i % 4) - 1.5), 0.02 * ((i % 2) - 0.5));
        g.add(s);
        if (o.baski) {
          const ic = i % 2 ? 0x16181a : 0x9c3b2a;
          g.add(kutu(ww * 0.66, hh * 0.5, 0.016, renkli(r === 0x1d2a33 ? 0xe6dcc6 : ic), x, yy - hh / 2 - 0.05, 0.002, s.rotation.x, s.rotation.y, s.rotation.z));
        }
        for (const dx of [-0.26, 0.26]) g.add(kutu(0.05, 0.16, 0.04, M.acikAhsap, x + dx, yy - 0.04, 0));
      });
      break;
    }
    case 'barMasa': {
      g.add(sil(0.4, 0.44, 0.05, M.metal, 0, 0.025, 0, 24));
      g.add(sil(0.04, 0.04, 2.3, M.metal, 0, 1.15, 0, 10));
      g.add(sil(0.62, 0.62, 0.06, M.ahsap, 0, 2.33, 0, 32));
      g.add(sil(0.075, 0.06, 0.26, M.krom, 0.2, 2.49, 0.1, 12));
      g.add(sil(0.075, 0.06, 0.26, M.krom, -0.24, 2.49, -0.08, 12));
      break;
    }
    case 'barTabure': {
      g.add(sil(0.34, 0.38, 0.04, M.metal, 0, 0.02, 0, 24));
      g.add(sil(0.03, 0.03, 1.65, M.krom, 0, 0.84, 0, 8));
      g.add(sil(0.36, 0.34, 0.1, M.kumas, 0, 1.7, 0, 24));
      g.add(ag(new THREE.TorusGeometry(0.26, 0.016, 6, 24), M.krom, 0, 0.6, 0, PI / 2));
      break;
    }
    case 'sehpa': {
      g.add(sil(0.46, 0.46, 0.05, M.ahsap, 0, 1.2, 0, 28));
      g.add(sil(0.03, 0.03, 1.2, M.metal, 0, 0.6, 0, 8));
      g.add(sil(0.3, 0.34, 0.04, M.metal, 0, 0.02, 0, 20));
      g.add(sil(0.1, 0.12, 0.4, M.krom, 0.1, 1.42, 0.05, 14));
      g.add(sil(0.06, 0.05, 0.2, M.krom, -0.2, 1.32, -0.08, 12));
      break;
    }
  }
  g.traverse((n) => { if (n.isMesh && n.material && n.material.isMeshBasicMaterial) { n.castShadow = false; n.receiveShadow = false; } });
  return g;
}

// ---------- akşamların ışık ve dekoru ----------
// spot: [x, y, z] konum, [x, z] yerdeki hedef, renk, güç, yarım açı (derece)
const S = (p, h, renk, guc, aci, o = {}) => ({ p, h, renk, guc, aci, ...o });
const SICAK = [1, 0.74, 0.44], BEYAZ = [1, 0.94, 0.84], MAVI = [0.42, 0.6, 1], KIZIL = [1, 0.3, 0.14], KEHRIBAR = [1, 0.58, 0.2];

export const ON_AYAR = {
  piyano: {
    duvar: { ust: [0.012, 0.035, 0.075], alt: [0.004, 0.012, 0.03], desen: 'piyano', desenRenk: [1, 0.6, 0.26], desenGuc: 1.25 },
    spot: [S([-3.4, 8.2, -1.6], [-0.2, -4.8], SICAK, 1500, 15), S([4.6, 8.4, -7.5], [1.2, -5.2], MAVI, 520, 22, { demet: 0.5 })],
    esya: [['piyanoTabure', -1.0, -4.9, PI + 0.14], ['piyanoTabure', 1.05, -4.7, PI - 0.1], ['notaSehpa', 3.5, -6.3, -0.5, { isik: 1 }]],
    perde: [1, 0.62, 0.3],
  },
  sessiz: {
    duvar: { ust: [0.02, 0.018, 0.016], alt: [0.008, 0.007, 0.006] },
    spot: [S([-5.2, 7.6, -3.2], [-3.9, -4.2], SICAK, 620, 12), null],
    nokta: { renk: [1, 0.93, 0.8], guc: 26, titrek: 1 },
    esya: [['filmPerde', 0.6, -8.6, 0, { mod: 0 }], ['iskemle', -3.9, -4.3, 0.75], ['notaSehpa', -3.0, -3.9, 0.9, { isik: 1 }], ['mikrofon', -4.7, -3.6, 0.5, { kol: false }]],
    perde: [0.95, 0.88, 0.74],
  },
  kolaj: {
    duvar: { ust: [0.05, 0.03, 0.012], alt: [0.012, 0.008, 0.004] },
    spot: [S([0, 8.6, -4.6], [0, -4.6], SICAK, 900, 24, { demet: 0.55 }), S([-5.5, 8, -7], [-2.5, -6.5], [1, 0.5, 0.25], 260, 26, { demet: 0 })],
    nokta: { renk: [1, 0.66, 0.34], guc: 22, lamba: 1 },
    esya: [['masa', 0, -4.7, 0, {}], ['sarkit', -1.0, -4.7, 0, { y: 4.4 }], ['sarkit', 1.2, -4.7, 0, { y: 4.4 }], ['tabure', -1.5, -3.4, 0], ['tabure', 0.6, -3.3, 0.5], ['tabure', 2.9, -4.9, 0.2], ['tabure', -3.0, -4.6, 1]],
    perde: [1, 0.66, 0.34],
  },
  soylesi: {
    duvar: { ust: [0.008, 0.016, 0.03], alt: [0.004, 0.006, 0.012], desen: 'pencere', desenRenk: [0.5, 0.68, 1], desenGuc: 0.8 },
    spot: [S([-2.6, 8.2, -1.8], [-0.9, -4.6], BEYAZ, 820, 15), S([2.8, 8.2, -1.8], [1.1, -4.6], SICAK, 760, 15)],
    nokta: { renk: [1, 0.62, 0.3], guc: 9, lamba: 1 },
    esya: [['iskemle', -1.45, -4.7, 0.5], ['iskemle', 1.5, -4.6, -0.5], ['sehpa', 0.02, -5.1, 0], ['mikrofon', -2.2, -3.7, 0.9], ['mikrofon', 2.3, -3.6, 2.2], ['ayakliLamba', 3.6, -6.2, 0]],
    perde: [0.9, 0.8, 0.7],
  },
  koro: {
    duvar: { ust: [0.09, 0.045, 0.012], alt: [0.02, 0.008, 0.004], desen: 'serit', desenRenk: [1, 0.62, 0.3], desenGuc: 0.5 },
    spot: [S([-2.4, 8.6, -3.5], [-2.2, -6.0], SICAK, 800, 19), S([2.4, 8.6, -3.5], [2.2, -6.0], SICAK, 800, 19), S([0, 8.4, -0.8], [0, -3.5], BEYAZ, 620, 11)],
    ekDemet: [S([-3.6, 8.6, -6.4], [-3.4, -6.4], SICAK, 500, 9), S([-1.2, 8.6, -6.4], [-1.15, -6.4], SICAK, 500, 9), S([1.2, 8.6, -6.4], [1.15, -6.4], SICAK, 500, 9), S([3.6, 8.6, -6.4], [3.4, -6.4], SICAK, 500, 9)],
    esya: [['basamak', 0, -5.6, 0, { en: 7.6 }], ['notaSehpa', 0, -3.5, PI, {}]],
    perde: [1, 0.7, 0.4],
  },
  belgesel: {
    duvar: { ust: [0.006, 0.012, 0.018], alt: [0.003, 0.005, 0.008] },
    spot: [null, null],
    nokta: { renk: [0.6, 0.72, 0.85], guc: 30 },
    esya: [['filmPerde', 0, -8.6, 0, { mod: 1, en: 7.6 }], ['iskemle', -2.3, -3.6, PI, { koyu: 1 }], ['iskemle', -0.75, -3.5, PI, { koyu: 1 }], ['iskemle', 0.8, -3.6, PI, { koyu: 1 }], ['iskemle', 2.35, -3.5, PI + 0.3, { koyu: 1 }]],
    perde: [0.55, 0.68, 0.8],
  },
  dortlu: {
    duvar: { ust: [0.03, 0.03, 0.032], alt: [0.012, 0.012, 0.013] },
    spot: [S([0.4, 9, -3.6], [0, -4.9], BEYAZ, 1500, 25, { demet: 0.6 }), null],
    esya: [['iskemle', -2.5, -4.2, 0.75], ['iskemle', -0.95, -5.5, 0.25], ['iskemle', 0.95, -5.5, -0.25], ['iskemle', 2.5, -4.2, -0.75],
      ['notaSehpa', -1.75, -3.4, 0.75, { isik: 1 }], ['notaSehpa', -0.65, -4.3, 0.25, { isik: 1 }], ['notaSehpa', 0.65, -4.3, -0.25, { isik: 1 }], ['notaSehpa', 1.75, -3.4, -0.75, { isik: 1 }],
      ['merdiven', 5.2, -7.6, 0.5]],
    perde: [0.9, 0.9, 0.86],
  },
  afisler: {
    duvar: { ust: [0.035, 0.03, 0.024], alt: [0.012, 0.01, 0.008] },
    spot: [S([-1.5, 8.4, -2.4], [-0.6, -6.0], BEYAZ, 1000, 27, { demet: 0.4 }), S([3.4, 8.2, -1.4], [2.7, -4.0], SICAK, 640, 12)],
    esya: [['ip', -0.2, -6.6, 0, { en: 8.2, y: 4.5 }], ['sovale', -3.3, -5.0, 0.4, {}], ['iskemle', 2.7, -4.1, -0.5], ['mikrofon', 3.5, -3.3, 2.4]],
    perde: [1, 0.88, 0.7],
  },
  defter: {
    duvar: { ust: [0.04, 0.022, 0.008], alt: [0.01, 0.006, 0.003], desen: 'pencere', desenRenk: [1, 0.62, 0.32], desenGuc: 0.45 },
    spot: [S([0, 8.6, -4.6], [0, -4.6], SICAK, 760, 22, { demet: 0.4 }), null],
    nokta: { renk: [1, 0.66, 0.34], guc: 26, lamba: 1 },
    esya: [['masa', 0, -4.7, 0, { kagit: [0xe6dcc6, 0xe6dcc6, 0x2c6e73, 0xc9a45c, 0xe6dcc6, 0x9c3b2a] }], ['sarkit', 0, -4.7, 0, { y: 4.2 }], ['tabure', -1.2, -3.4, 0], ['tabure', 1.3, -3.3, 0.5], ['tabure', -2.8, -5.3, 1], ['ayakliLamba', 4.1, -6.0, 0]],
    perde: [1, 0.66, 0.34],
  },
  uzunplan: {
    duvar: { ust: [0.01, 0.012, 0.03], alt: [0.004, 0.005, 0.012], desen: 'tren', desenRenk: [1, 0.7, 0.36], desenGuc: 0.5, kay: 0.035 },
    spot: [S([2.6, 8, -2.2], [2.9, -4.0], KEHRIBAR, 520, 11), null],
    nokta: { renk: [0.95, 0.5, 0.26], guc: 22 },
    esya: [['filmPerde', -0.6, -8.6, 0, { mod: 2, en: 7.2 }], ['iskemle', 2.9, -4.0, PI - 0.5]],
    perde: [0.95, 0.5, 0.28],
  },
  vurmali: {
    duvar: { ust: [0.04, 0.008, 0.004], alt: [0.012, 0.003, 0.002], desen: 'daire', desenRenk: [1, 0.26, 0.08], desenGuc: 1.2 },
    spot: [S([-3.6, 8.4, -8.6], [-0.4, -4.4], KIZIL, 1300, 20, { demet: 1.1 }), S([3.4, 8.4, -1.8], [0.6, -4.6], KEHRIBAR, 900, 17), S([4.4, 8.2, -8], [3.3, -4.2], KIZIL, 500, 12)],
    esya: [['davul', -0.3, -5.0, 0.25], ['mikrofon', 3.3, -3.9, 2.3], ['notaSehpa', 3.9, -4.9, -0.6, {}]],
    perde: [1, 0.36, 0.14],
  },
  isik: {
    duvar: { ust: [0.01, 0.012, 0.016], alt: [0.004, 0.005, 0.006] },
    spot: [S([-4.2, 8.6, -3], [-2.6, -5.2], MAVI, 1000, 12, { demet: 1.2 }), S([0, 8.8, -6.5], [0, -4.6], KEHRIBAR, 1100, 12, { demet: 1.2 }), S([4.2, 8.6, -3], [2.6, -5.2], KIZIL, 1000, 12, { demet: 1.2 })],
    nokta: { renk: [1, 0.8, 0.55], guc: 7, lamba: 1 },
    dongu: 1,
    esya: [['hayalet', 0, -4.6, 0], ['merdiven', -4.4, -6.6, -0.4], ['iskemle', 3.9, -6.2, -0.9, { koyu: 1 }]],
    perde: [0.9, 0.7, 0.5],
  },
  baski: {
    duvar: { ust: [0.03, 0.034, 0.03], alt: [0.01, 0.012, 0.01] },
    spot: [S([-0.5, 8.6, -2.6], [0.2, -6.4], BEYAZ, 1000, 28, { demet: 0.35 }), S([-2.2, 8.4, -2], [-1.6, -4.2], SICAK, 760, 15)],
    nokta: { renk: [1, 0.66, 0.34], guc: 14, lamba: 1 },
    esya: [['ip', 0.6, -7.0, 0, { en: 8.6, y: 4.7, baski: 1, renkler: [0xe6dcc6, 0xe6dcc6, 0xc9a45c, 0xe6dcc6, 0x1d2a33, 0xe6dcc6, 0xe6dcc6] }], ['masa', -1.6, -4.3, 0.12, { en: 3.6, kagit: [0xe6dcc6, 0x16181a, 0x9c3b2a, 0xe6dcc6] }], ['sarkit', -1.6, -4.3, 0, { y: 4.3 }], ['tabure', -0.8, -3.1, 0], ['tabure', 2.2, -4.6, 0.4]],
    perde: [1, 0.86, 0.66],
  },
  gece: {
    duvar: { ust: [0.006, 0.014, 0.02], alt: [0.003, 0.005, 0.008], desen: 'yazi', desenRenk: [1, 0.42, 0.16], desenGuc: 1.5, yazi: 'açık' },
    spot: [S([-0.4, 8.4, -1.8], [0, -4.6], [0.7, 0.8, 1], 760, 16), S([4.4, 8.2, -8], [2.2, -5], KEHRIBAR, 560, 18, { demet: 0.6 })],
    esya: [['barMasa', 0, -4.7, 0], ['barTabure', -1.35, -4.5, 0], ['barTabure', 1.35, -4.6, 0], ['mikrofon', -2.5, -3.7, 0.8], ['mikrofon', 2.5, -3.6, 2.3]],
    perde: [1, 0.5, 0.24],
  },
};

// ---------- fon duvarına düşen desenler ----------
// Kırmızı kanal: ışık deseni. Yeşil kanal: gölge silüeti.
function desenCiz(c, ad, o = {}) {
  const W = c.canvas.width, H = c.canvas.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.filter = 'none';
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  const R = (v) => `rgb(${Math.round(v * 255)},0,0)`;
  const G = (v) => `rgb(0,${Math.round(v * 255)},0)`;
  if (ad === 'piyano') {
    // büyük ışık dairesi
    const gr = c.createRadialGradient(W * 0.5, H * 0.52, 20, W * 0.5, H * 0.52, H * 0.6);
    gr.addColorStop(0, R(1)); gr.addColorStop(0.62, R(0.72)); gr.addColorStop(0.9, R(0.12)); gr.addColorStop(1, R(0));
    c.fillStyle = gr;
    c.fillRect(0, 0, W, H);
    // kuyruklu piyano gölgesi (kapak açık)
    c.filter = 'blur(5px)';
    c.fillStyle = G(1);
    const x0 = W * 0.26, y0 = H * 0.62, bw = W * 0.5, bh = H * 0.1;
    c.beginPath();
    c.moveTo(x0, y0); c.lineTo(x0 + bw * 0.9, y0);
    c.quadraticCurveTo(x0 + bw * 1.02, y0 + bh * 0.5, x0 + bw * 0.9, y0 + bh);
    c.lineTo(x0, y0 + bh); c.closePath(); c.fill();
    // klavye çıkıntısı
    c.fillRect(x0 - bw * 0.04, y0 + bh * 0.2, bw * 0.08, bh * 0.8);
    // kapak
    c.beginPath();
    c.moveTo(x0 + bw * 0.06, y0 + 2); c.lineTo(x0 + bw * 0.86, y0 - H * 0.36); c.lineTo(x0 + bw * 0.93, y0 - H * 0.345); c.lineTo(x0 + bw * 0.9, y0 + 2); c.closePath(); c.fill();
    // kapak çubuğu
    c.lineWidth = 5; c.strokeStyle = G(1);
    c.beginPath(); c.moveTo(x0 + bw * 0.62, y0); c.lineTo(x0 + bw * 0.7, y0 - H * 0.27); c.stroke();
    // nota sehpası
    c.fillRect(x0 + bw * 0.03, y0 - H * 0.075, bw * 0.12, H * 0.075);
    // ayaklar
    for (const k of [0.08, 0.5, 0.84]) {
      c.beginPath(); c.moveTo(x0 + bw * k - 9, y0 + bh); c.lineTo(x0 + bw * k + 9, y0 + bh); c.lineTo(x0 + bw * k + 5, H * 1.0); c.lineTo(x0 + bw * k - 5, H * 1.0); c.closePath(); c.fill();
    }
    // pedallar
    c.fillRect(x0 + bw * 0.2, y0 + bh, 8, H * 0.17);
    c.fillRect(x0 + bw * 0.25, y0 + bh, 8, H * 0.17);
    c.fillRect(x0 + bw * 0.18, y0 + bh + H * 0.16, bw * 0.1, 10);
  } else if (ad === 'pencere') {
    c.filter = 'blur(7px)';
    for (const bx of [0.2, 0.56]) {
      const x = W * bx, y = H * 0.1, w = W * 0.2, h = H * 0.72, eg = W * 0.07;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        const cx = x + (i * w) / 3 + 5, cy = y + (j * h) / 4 + 5, cw = w / 3 - 10, chh = h / 4 - 10;
        const k0 = (cy - y) / h, k1 = (cy + chh - y) / h;
        c.fillStyle = R(0.9 - j * 0.1);
        c.beginPath();
        c.moveTo(cx + eg * (1 - k0), cy); c.lineTo(cx + cw + eg * (1 - k0), cy);
        c.lineTo(cx + cw + eg * (1 - k1), cy + chh); c.lineTo(cx + eg * (1 - k1), cy + chh);
        c.closePath(); c.fill();
      }
    }
  } else if (ad === 'serit') {
    c.filter = 'blur(22px)';
    for (let i = 0; i < 7; i++) {
      const x = W * (0.08 + i * 0.14);
      const gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, R(0)); gr.addColorStop(0.25, R(0.7)); gr.addColorStop(1, R(0.95));
      c.fillStyle = gr;
      c.fillRect(x - 22, 0, 44, H);
    }
  } else if (ad === 'tren') {
    c.filter = 'blur(9px)';
    for (let i = 0; i < 9; i++) {
      c.fillStyle = R(i % 4 === 3 ? 0.25 : 0.85);
      const x = (i / 9) * W + 12;
      c.beginPath();
      c.moveTo(x + 26, H * 0.3); c.lineTo(x + W / 9 - 20 + 26, H * 0.3); c.lineTo(x + W / 9 - 20, H * 0.56); c.lineTo(x, H * 0.56);
      c.closePath(); c.fill();
    }
  } else if (ad === 'daire') {
    const gr = c.createRadialGradient(W * 0.5, H * 0.78, 10, W * 0.5, H * 0.78, H * 0.66);
    gr.addColorStop(0, R(1)); gr.addColorStop(0.78, R(0.9)); gr.addColorStop(0.82, R(0.16)); gr.addColorStop(1, R(0));
    c.fillStyle = gr;
    c.fillRect(0, 0, W, H);
  } else if (ad === 'yazi') {
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const aile = '"Bricolage Dar", "Arial Narrow", sans-serif';
    c.font = `800 ${H * 0.62}px ${aile}`;
    c.filter = 'blur(26px)';
    c.fillStyle = R(0.55);
    c.fillText(o.yazi || '', W / 2, H * 0.7);
    c.filter = 'blur(1.5px)';
    c.fillStyle = R(1);
    c.fillText(o.yazi || '', W / 2, H * 0.7);
  }
  c.filter = 'none';
  c.globalCompositeOperation = 'source-over';
}

function zeminDokusu() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#17120f';
  x.fillRect(0, 0, 1024, 1024);
  let s = 77;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const N = 8, w = 1024 / N;
  for (let i = 0; i < N; i++) {
    const t = 14 + r() * 16;
    x.fillStyle = `rgb(${t + 8},${t + 3},${t})`;
    x.fillRect(i * w, 0, w, 1024);
    // damar
    for (let k = 0; k < 46; k++) {
      x.strokeStyle = `rgba(${r() < 0.5 ? 0 : 60},${r() < 0.5 ? 0 : 46},${r() < 0.5 ? 0 : 30},${0.05 + r() * 0.1})`;
      x.lineWidth = 0.6 + r() * 1.4;
      const xx = i * w + r() * w;
      x.beginPath(); x.moveTo(xx, 0); x.bezierCurveTo(xx + r() * 8 - 4, 340, xx + r() * 8 - 4, 680, xx, 1024); x.stroke();
    }
    x.fillStyle = 'rgba(0,0,0,0.75)';
    x.fillRect(i * w, 0, 2, 1024);
    // tahta ek yeri
    const y = r() * 1024;
    x.fillRect(i * w, y, w, 2);
    x.fillRect(i * w, (y + 512) % 1024, w, 2);
  }
  // sürtünme izleri
  for (let k = 0; k < 90; k++) {
    x.strokeStyle = `rgba(150,140,125,${0.015 + r() * 0.035})`;
    x.lineWidth = 1 + r() * 5;
    const a = r() * 1024, b = r() * 1024, l = 30 + r() * 220, an = r() * 6.28;
    x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(an) * l, b + Math.sin(an) * l); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export class Sahne {
  constructor(dunya, renderer, secenek = {}) {
    this.dunya = dunya;
    this.telefon = !!secenek.telefon;
    this.grup = new THREE.Group();
    this.kayan = new THREE.Group(); // perdeye göre yana kayabilen her şey
    this.grup.add(this.kayan);
    this.M = malzemeKur();
    this.sx = dunya.dikey ? 0.56 : Math.min(1, dunya.W / 13);
    this.isik = 0; // perde açıklığından gelen
    this.gecis = 1; // akşam değişimindeki karartma
    this.secili = null;
    this.bekleyen = null;
    this.t = 0;
    this.sizinti = new THREE.Color(0, 0, 0);
    this.onbellek = new Map();
    const z0 = dunya.zemin;

    // --- zemin ---
    const zw = dunya.W * 2.4 + 16, zd = 13;
    this.rt = new THREE.WebGLRenderTarget(64, 64, {
      type: secenek.yarimYok ? THREE.UnsignedByteType : THREE.HalfFloatType, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
    });
    this.uYansi = { value: this.rt.texture };
    this.uYansiMat = { value: new THREE.Matrix4() };
    this.uYansiGuc = { value: 1 };
    const dok = zeminDokusu();
    dok.repeat.set(zw / 5, zd / 5);
    const zm = new THREE.MeshStandardMaterial({ map: dok, roughness: 0.5, metalness: 0.0, color: 0xffffff });
    zm.onBeforeCompile = (sh) => {
      sh.uniforms.tYansi = this.uYansi;
      sh.uniforms.uYansiMat = this.uYansiMat;
      sh.uniforms.uYansiGuc = this.uYansiGuc;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uYansiMat;\nvarying vec4 vYansi;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvYansi = uYansiMat * modelMatrix * vec4(transformed, 1.0);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D tYansi;\nuniform float uYansiGuc;\nvarying vec4 vYansi;')
        .replace('#include <opaque_fragment>', /* glsl */ `
          vec2 yuv = vYansi.xy / vYansi.w;
          float yfr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
          float ytah = clamp(diffuseColor.r * 7.0, 0.0, 1.0);
          vec3 yan = textureLod(tYansi, yuv, 1.2 + ytah * 2.6).rgb;
          outgoingLight += yan * (0.05 + 0.8 * yfr) * (0.55 + 0.45 * ytah) * uYansiGuc;
          #include <opaque_fragment>`);
    };
    this.zemin = new THREE.Mesh(new THREE.PlaneGeometry(zw, zd), zm);
    this.zemin.rotation.x = -PI / 2;
    this.zemin.position.set(0, z0, 1.3 - zd / 2);
    this.zemin.receiveShadow = true;
    this.grup.add(this.zemin);
    // sahne önü: zeminin kalınlığı
    const on = new THREE.Mesh(new THREE.PlaneGeometry(zw, 3), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    on.position.set(0, z0 - 1.5, 1.3);
    this.grup.add(on);
    this.on = on;

    // --- fon duvarı ---
    this.desenT = document.createElement('canvas');
    this.desenT.width = 1024; this.desenT.height = 576;
    this.desenC = this.desenT.getContext('2d');
    this.tDesen = new THREE.CanvasTexture(this.desenT);
    this.tDesen.wrapS = THREE.RepeatWrapping;
    this.tDesen.wrapT = THREE.ClampToEdgeWrapping;
    this.tDesen.generateMipmaps = false;
    this.tDesen.minFilter = this.tDesen.magFilter = THREE.LinearFilter;
    const dw = dunya.W * 2.4 + 20, dh = 15;
    const gorunen = dunya.W * (24 / 14);
    const desenEn = Math.min(15, gorunen * (dunya.dikey ? 1.15 : 0.78));
    this.duvarU = {
      uUst: { value: new THREE.Color() }, uAlt: { value: new THREE.Color() },
      uK: { value: 0 }, tDesen: { value: this.tDesen },
      uDesenRenk: { value: new THREE.Color() }, uDesenGuc: { value: 0 },
      uDesenKutu: { value: new THREE.Vector4(0, z0 + desenEn * 0.5625 * 0.5 + (dunya.dikey ? 2.4 : 0.6), desenEn, desenEn * 0.5625) },
      uKay: { value: 0 }, uTekrar: { value: 0 },
    };
    this.duvar = new THREE.Mesh(
      new THREE.PlaneGeometry(dw, dh),
      new THREE.ShaderMaterial({
        uniforms: this.duvarU,
        vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: /* glsl */ `
          uniform vec3 uUst, uAlt, uDesenRenk; uniform float uK, uDesenGuc, uKay, uTekrar; uniform vec4 uDesenKutu; uniform sampler2D tDesen;
          varying vec3 vP;
          float kar(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          float g2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
            return mix(mix(kar(i), kar(i+vec2(1,0)), f.x), mix(kar(i+vec2(0,1)), kar(i+vec2(1,1)), f.x), f.y); }
          void main(){
            float y = clamp((vP.y + 4.6) / 12.0, 0.0, 1.0);
            vec3 c = mix(uAlt, uUst, smoothstep(0.0, 0.75, y)) * (2.2 - 1.2 * smoothstep(0.0, 14.0, abs(vP.x)));
            vec2 d = (vP.xy - uDesenKutu.xy) / uDesenKutu.zw + 0.5;
            d.x += uKay;
            float ic = step(0.0, d.y) * step(d.y, 1.0) * mix(step(0.0, d.x) * step(d.x, 1.0), 1.0, uTekrar);
            vec2 t = texture2D(tDesen, vec2(d.x, 1.0 - d.y)).rg * ic;
            c += uDesenRenk * t.r * uDesenGuc * 0.22;
            c *= 1.0 - 0.93 * t.g;
            // sıva dokusu
            float dok = g2(vP.xy * 3.0) * 0.5 + g2(vP.xy * 17.0) * 0.3 + kar(floor(vP.xy * 60.0)) * 0.2;
            c *= 0.72 + 0.56 * dok;
            gl_FragColor = vec4(c * uK, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      })
    );
    this.duvar.position.set(0, z0 + dh / 2, -10.4);
    this.kayan.add(this.duvar);

    // --- ışıklar ---
    this.spot = [];
    this.spotHedef = [];
    for (let i = 0; i < 3; i++) {
      const l = new THREE.SpotLight(0xffffff, 0, 60, 0.3, 0.75, 1.6);
      l.position.set(0, 8, -3);
      l.target.position.set(0, z0, -4);
      if (i < 2) {
        l.castShadow = true;
        l.shadow.mapSize.set(this.telefon ? 512 : 1024, this.telefon ? 512 : 1024);
        l.shadow.bias = -0.0006;
        l.shadow.normalBias = 0.02;
        l.shadow.radius = 5;
        l.shadow.camera.near = 2;
        l.shadow.camera.far = 30;
      }
      this.kayan.add(l, l.target);
      this.spot.push(l);
    }
    this.nokta = new THREE.PointLight(0xffffff, 0, 30, 1.7);
    this.kayan.add(this.nokta);
    this.yari = new THREE.HemisphereLight(0x8fa3b0, 0x1a130e, 0);
    this.grup.add(this.yari);

    // --- ışık demetleri ---
    this.demetGrup = new THREE.Group();
    this.kayan.add(this.demetGrup);
    this.demetler = [];

    // --- toz ---
    const N = this.telefon ? 220 : 620;
    const tp = new Float32Array(N * 3), tr = new Float32Array(N);
    let s = 9;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) {
      tp[i * 3] = (r() - 0.5) * Math.max(8, dunya.W * 0.95 * this.sx + 5);
      tp[i * 3 + 1] = z0 + 0.2 + r() * 8.6;
      tp[i * 3 + 2] = -0.9 - r() * 8.2;
      tr[i] = r();
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
    tg.setAttribute('aR', new THREE.BufferAttribute(tr, 1));
    this.tozU = {
      uT: { value: 0 }, uK: { value: 0 }, uPx: { value: 1 },
      uSP: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uSD: { value: [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0)] },
      uSC: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uSA: { value: new THREE.Vector3(2, 2, 2) },
    };
    this.toz = new THREE.Points(tg, new THREE.ShaderMaterial({
      uniforms: this.tozU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aR; uniform float uT, uPx; uniform vec3 uSP[3], uSD[3], uSC[3], uSA;
        varying vec3 vC;
        void main(){
          vec3 p = position;
          p.x += sin(uT * (0.11 + aR * 0.13) + aR * 40.0) * 0.5;
          p.y += sin(uT * (0.07 + aR * 0.09) + aR * 70.0) * 0.4 + mod(uT * (0.015 + aR * 0.02), 1.0) * 0.0;
          p.z += cos(uT * (0.09 + aR * 0.1) + aR * 20.0) * 0.4;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vec3 c = vec3(0.0);
          for (int i = 0; i < 3; i++) {
            vec3 d = wp.xyz - uSP[i];
            float l = length(d);
            float k = dot(d / l, uSD[i]);
            float ca = uSA[i];
            c += uSC[i] * smoothstep(ca, ca + (1.0 - ca) * 0.5, k) / (1.0 + l * l * 0.03);
          }
          vC = c * (0.4 + aR * 0.9);
          vec4 mv = viewMatrix * wp;
          gl_PointSize = uPx * (1.2 + aR * 2.6) * (16.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uK; varying vec3 vC;
        void main(){
          vec2 q = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.05, length(q));
          gl_FragColor = vec4(vC * a * uK * 0.5, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.toz.frustumCulled = false;
    this.kayan.add(this.toz);

    this.esyaGrup = new THREE.Group();
    this.esyaGrup.position.y = z0;
    this.kayan.add(this.esyaGrup);

    this.sanal = new THREE.PerspectiveCamera();
    this.sanal.matrixAutoUpdate = true;
    this._bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this._c = new THREE.Vector3();
    this.yansiOlcek = this.telefon ? 0.34 : 0.5;
  }

  boyut(w, h, px) {
    this.rt.setSize(Math.max(64, Math.round(w * px * this.yansiOlcek)), Math.max(64, Math.round(h * px * this.yansiOlcek)));
    this.tozU.uPx.value = px;
  }

  // akşamı seç; hemen değilse kısa bir karartmayla geçer
  ayarla(ad, hemen) {
    if (!ON_AYAR[ad]) return;
    if (hemen || this.secili === null) {
      this.kur(ad);
      this.gecis = 1;
      this.bekleyen = null;
    } else if (ad !== this.secili || this.bekleyen) {
      this.bekleyen = ad === this.secili ? null : ad;
    }
  }

  kur(ad) {
    const a = ON_AYAR[ad];
    const d = this.dunya, z0 = d.zemin, sx = this.sx;
    this.secili = ad;
    this.ayar = a;
    // eşya
    if (this.aktifEsya) this.esyaGrup.remove(this.aktifEsya);
    let g = this.onbellek.get(ad);
    if (!g) {
      g = new THREE.Group();
      g.userData.parca = [];
      for (const [tur, x, z, ry, o] of a.esya) {
        const e = esyaKur(this.M, tur, o || {});
        e.position.set(x * sx, 0, z);
        e.rotation.y = ry || 0;
        if (d.dikey && (tur === 'filmPerde' || tur === 'basamak' || tur === 'ip' || tur === 'masa')) e.scale.setScalar(tur === 'masa' ? 0.8 : 0.6);
        g.add(e);
        g.userData.parca.push(e);
      }
      this.onbellek.set(ad, g);
    }
    this.aktifEsya = g;
    this.esyaGrup.add(g);
    g.updateMatrixWorld(true);
    // lamba (nokta ışığı) yeri
    this.noktaTaban = null;
    if (a.nokta) {
      let yer = null;
      for (const e of g.userData.parca) if (e.userData.lamba) { yer = e.localToWorld(new THREE.Vector3(...e.userData.lamba)); if (a.nokta.lamba) break; }
      if (yer) { this.kayan.worldToLocal(yer); this.nokta.position.copy(yer); }
      else this.nokta.position.set(0, z0 + 3, -5);
      this.noktaTaban = a.nokta;
      this.nokta.color.setRGB(...a.nokta.renk);
    }
    // spotlar
    this.spotTaban = [];
    for (let i = 0; i < 3; i++) {
      const s = a.spot[i];
      const l = this.spot[i];
      if (!s) { this.spotTaban.push(null); l.intensity = 0; continue; }
      l.position.set(s.p[0] * sx, s.p[1], s.p[2]);
      l.target.position.set(s.h[0] * sx, z0, s.h[1]);
      l.angle = (s.aci * PI) / 180;
      l.penumbra = s.yumusak ?? 0.7;
      l.color.setRGB(...s.renk);
      l.target.updateMatrixWorld();
      this.spotTaban.push(s);
    }
    // demetler
    for (const m of this.demetler) { m.geometry.dispose(); this.demetGrup.remove(m); }
    this.demetler = [];
    const liste = [...a.spot.filter(Boolean), ...(a.ekDemet || [])];
    for (const s of liste) {
      const guc = (s.demet ?? 1) * 1;
      if (guc <= 0) continue;
      this.demetler.push(this.demetKur(s, guc));
    }
    // duvar
    const du = this.duvarU;
    du.uUst.value.setRGB(...a.duvar.ust);
    du.uAlt.value.setRGB(...a.duvar.alt);
    du.uDesenGuc.value = a.duvar.desen ? a.duvar.desenGuc : 0;
    du.uTekrar.value = a.duvar.desen === 'tren' || a.duvar.desen === 'serit' ? 1 : 0;
    du.uKay.value = 0;
    if (a.duvar.desen) {
      du.uDesenRenk.value.setRGB(...a.duvar.desenRenk);
      desenCiz(this.desenC, a.duvar.desen, a.duvar);
      this.tDesen.needsUpdate = true;
    }
    this.sizintiTaban = a.perde;
  }

  demetKur(s, guc) {
    const z0 = this.dunya.zemin, sx = this.sx;
    const a = new THREE.Vector3(s.p[0] * sx, s.p[1], s.p[2]);
    const b = new THREE.Vector3(s.h[0] * sx, z0, s.h[1]);
    const yon = b.clone().sub(a);
    const L = yon.length();
    yon.normalize();
    const R = Math.tan((s.aci * PI) / 180) * L * 0.86;
    const geo = new THREE.CylinderGeometry(0.06, R, L, 40, 1, true);
    geo.translate(0, -L / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { uRenk: { value: new THREE.Color(...s.renk) }, uK: { value: 0 }, uL: { value: L }, uT: this.tozU.uT, uGuc: { value: guc } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec3 vN, vP; varying float vY;
        void main(){
          vY = -position.y;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uRenk; uniform float uK, uL, uT, uGuc; varying vec3 vN, vP; varying float vY;
        float kar(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float g2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(kar(i), kar(i+vec2(1,0)), f.x), mix(kar(i+vec2(0,1)), kar(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec3 V = normalize(cameraPosition - vP);
          float k = pow(abs(dot(normalize(vN), V)), 2.4);
          float u = vY / uL;
          float az = (1.0 / (1.0 + vY * vY * 0.035)) * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.82, 1.0, u) * 0.75);
          float duman = 0.62 + 0.5 * g2(vP.xy * 0.9 + vec2(uT * 0.05, -uT * 0.03)) + 0.2 * g2(vP.xy * 3.1 - uT * 0.06);
          gl_FragColor = vec4(uRenk * (k * az * duman * uK * uGuc * 0.34), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), yon);
    m.frustumCulled = false;
    m.renderOrder = 5;
    this.demetGrup.add(m);
    return m;
  }

  // dt: saniye, isik: 0..1 (perde ne kadar açık)
  adim(dt, isik, hareketsiz) {
    this.t += dt;
    this.isik = isik;
    if (this.bekleyen) {
      this.gecis -= dt / 0.26;
      if (this.gecis <= 0 || hareketsiz) { this.gecis = hareketsiz ? 1 : 0; this.kur(this.bekleyen); this.bekleyen = null; }
    } else if (this.gecis < 1) this.gecis = Math.min(1, this.gecis + dt / 0.55);
    const g = this.gecis * this.gecis * (3 - 2 * this.gecis);
    const k = isik * g;
    this.k = k;
    const t = this.t, a = this.ayar;
    if (!a) return;
    const tu = this.tozU;
    for (let i = 0; i < 3; i++) {
      const s = this.spotTaban[i], l = this.spot[i];
      if (!s) { tu.uSC.value[i].set(0, 0, 0); l.intensity = 0; continue; }
      let guc = s.guc;
      if (a.dongu) {
        // ışıklar kendi provasını yapıyor: ağır ağır yer ve güç değiştirir
        const f = t * 0.35 + i * 2.1;
        l.target.position.x = (s.h[0] + Math.sin(f) * 1.6) * this.sx;
        l.target.position.z = s.h[1] + Math.cos(f * 0.8) * 0.9;
        l.target.updateMatrixWorld();
        guc *= 0.55 + 0.45 * Math.sin(f * 1.3 + 1.0);
        const m = this.demetler[i];
        if (m) {
          this._c.copy(l.target.position).sub(l.position).normalize();
          m.quaternion.setFromUnitVectors(YUKARI.clone().negate(), this._c);
          m.material.uniforms.uGuc.value = (s.demet ?? 1) * (0.55 + 0.45 * Math.sin(f * 1.3 + 1.0));
        }
      }
      l.intensity = guc * k;
      l.getWorldPosition(tu.uSP.value[i]);
      this._c.setFromMatrixPosition(l.target.matrixWorld).sub(tu.uSP.value[i]).normalize();
      tu.uSD.value[i].copy(this._c);
      tu.uSC.value[i].set(s.renk[0], s.renk[1], s.renk[2]).multiplyScalar((guc / 900) * ((s.demet ?? 1) ? 1 : 0.4));
      tu.uSA.value.setComponent(i, Math.cos(l.angle));
    }
    let titrek = 1;
    if (this.noktaTaban) {
      if (this.noktaTaban.titrek) titrek = 0.82 + 0.18 * Math.abs(Math.sin(Math.floor(t * 18) * 12.9898) * 43758.5453 % 1);
      this.nokta.intensity = this.noktaTaban.guc * k * titrek;
    } else this.nokta.intensity = 0;
    this.yari.intensity = 0.05 * k;
    this.duvarU.uK.value = k;
    if (a.duvar.kay) this.duvarU.uKay.value = (t * a.duvar.kay) % 1;
    tu.uT.value = t;
    tu.uK.value = k;
    for (const m of this.demetler) m.material.uniforms.uK.value = k;
    if (this.aktifEsya) {
      for (const e of this.aktifEsya.userData.parca) {
        for (const o of e.userData.isiyan) o.m.color.setRGB(o.renk[0] * k, o.renk[1] * k, o.renk[2] * k);
        if (e.userData.ekran) { e.userData.ekran.uniforms.uT.value = t; e.userData.ekran.uniforms.uK.value = k; }
      }
    }
    this.sizinti.setRGB(...this.sizintiTaban).multiplyScalar(k);
    this.esyaGrup.visible = this.demetGrup.visible = this.toz.visible = this.duvar.visible = k > 0.002;
  }

  // zemindeki yansıma için sahneyi aynalanmış kameradan çiz
  yansit(renderer, sahne, kamera) {
    const z0 = this.dunya.zemin;
    const v = this.sanal;
    kamera.getWorldPosition(this._c);
    v.position.set(this._c.x, 2 * z0 - this._c.y, this._c.z);
    v.up.set(0, -1, 0);
    v.lookAt(this._c.x, 2 * z0 - this._c.y, this._c.z - 1);
    v.updateMatrixWorld(true);
    v.projectionMatrix.copy(kamera.projectionMatrix);
    v.projectionMatrix.elements[8] *= -1;
    v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    this.uYansiMat.value.copy(this._bias).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    this.zemin.visible = false;
    this.on.visible = false;
    const onceki = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(sahne, v);
    renderer.setRenderTarget(onceki);
    this.zemin.visible = true;
    this.on.visible = true;
  }

  dagit() {
    this.rt.dispose();
    this.tDesen.dispose();
  }
}
