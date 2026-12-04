import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = t => { t = clamp(t); return t * t; };
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
// 0->1->0 pulse between a..b with soft edges
export const pulse = (t, a, b, e = 0.15) => smooth(ramp(t, a, a + e)) * (1 - smooth(ramp(t, b - e, b)));
export const spring = (u, f = 14, d = 7) => u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(f * u);
export function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function kf(t, k, ease = smooth) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return lerp(k[i - 1][1], k[i][1], ease(u)); }
  return k[k.length - 1][1];
}
export const kfv = (t, k, ease = smooth) => [0, 1, 2].map(i => kf(t, k.map(e => [e[0], e[1][i]]), ease));
export const noise1 = (x, s = 0) => Math.sin(x * 1.7 + s) * 0.5 + Math.sin(x * 2.9 + s * 2.3) * 0.3 + Math.sin(x * 5.3 + s * 0.7) * 0.2;

// ---------- materials ----------
const gradTex = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts, (k, v) => (v && v.isTexture) ? v.uuid : v);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: gradTex }, opts));
  matCache.set(key, m); return m;
}
export const glow = (color, opts = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, opts));
export const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x2a1b17, side: THREE.BackSide });
export const OUTLINE_K = { v: 0.012 };

export const G = {
  sphere: new THREE.SphereGeometry(1, 22, 15),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  cone: new THREE.ConeGeometry(1, 1, 14),
  torus: new THREE.TorusGeometry(1, 0.2, 8, 24),
};
const rbCache = new Map();
export function rbox(w, h, d, r = 0.03) {
  const k = [w, h, d, r].join(',');
  if (!rbCache.has(k)) rbCache.set(k, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)));
  return rbCache.get(k);
}
export function addOutline(mesh, k = OUTLINE_K.v) {
  const g = mesh.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const s = new THREE.Vector3(); g.boundingBox.getSize(s); s.multiplyScalar(0.5).multiply(mesh.scale);
  const o = new THREE.Mesh(g, OUTLINE);
  o.scale.set(1 + k / Math.max(s.x, 1e-3), 1 + k / Math.max(s.y, 1e-3), 1 + k / Math.max(s.z, 1e-3));
  o.userData.outline = true; o.castShadow = false; o.receiveShadow = false;
  mesh.add(o); return o;
}
// generic mesh helper
export function mk(geom, mat, parent, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0], ol = false, shadow = true) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(...pos); m.scale.set(...(typeof scl === 'number' ? [scl, scl, scl] : scl)); m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  if (ol) addOutline(m, typeof ol === 'number' ? ol : OUTLINE_K.v);
  return m;
}
export const box = (w, h, d, color, parent, pos, rot, r = 0.03, ol = false, opts) => mk(rbox(w, h, d, r), toon(color, opts), parent, pos, [1, 1, 1], rot, ol);
export const cyl = (rt, h, color, parent, pos, rot) => mk(G.cyl, toon(color), parent, pos, [rt, h, rt], rot);

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export const stripesTex = (c1, c2, n = 6) => canvasTex(64, 128, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(0, i * h / n, w, h / n + 1); } });
export function leopardTex() {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#f7f1e6'; x.fillRect(0, 0, w, h);
    const r = rng(7);
    // leopard head-ish print: cream/orange patch with rosettes
    x.fillStyle = '#e8a64a'; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 40); x.fill();
    for (let i = 0; i < 46; i++) {
      const px = 24 + r() * (w - 48), py = 24 + r() * (h - 48), s = 8 + r() * 11, a = r() * 6.28;
      x.strokeStyle = '#3b2418'; x.lineWidth = 4 + r() * 3; x.beginPath(); x.arc(px, py, s, a, a + 4.6); x.stroke();
      x.fillStyle = '#b86f26'; x.beginPath(); x.arc(px, py, s * 0.45, 0, 7); x.fill();
    }
  });
}
export function skyTex(top, bot, cloud = true) {
  return canvasTex(512, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (cloud) { const r = rng(5); x.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 7; i++) { const cx = r() * w, cy = 40 + r() * 260, s = 30 + r() * 40; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(cx + j * s * 0.7, cy + Math.sin(j) * 8, s * (0.6 + 0.3 * Math.sin(j * 1.7)), 0, 7); x.fill(); } } }
  });
}
export function cityTex(night = true) {
  return canvasTex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b1f4a'); g.addColorStop(0.55, '#4b3a78'); g.addColorStop(0.85, '#d9805f'); g.addColorStop(1, '#f2b27a');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; x.beginPath(); x.arc(r() * w, r() * h * 0.45, 0.8 + r() * 1.6, 0, 7); x.fill(); }
    for (let layer = 0; layer < 3; layer++) {
      const base = h - 30 - layer * 18; x.fillStyle = ['#2a2250', '#221b40', '#171230'][layer];
      let px = -10; while (px < w) {
        const bw = 40 + r() * 70, bh = 70 + r() * (140 + layer * 20) - layer * 20; x.fillRect(px, base - bh, bw, bh + 40);
        if (layer > 0) for (let wy = base - bh + 10; wy < base - 4; wy += 14) for (let wx = px + 6; wx < px + bw - 8; wx += 12) if (r() > 0.45) { x.fillStyle = r() > 0.3 ? '#ffd27a' : '#ffe9b0'; x.fillRect(wx, wy, 5, 7); }
        x.fillStyle = ['#2a2250', '#221b40', '#171230'][layer]; px += bw + 4 + r() * 10;
      }
    }
    // bokeh
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,${190 + r() * 50 | 0},${110 + r() * 60 | 0},${0.12 + r() * 0.15})`; x.beginPath(); x.arc(r() * w, h * (0.55 + r() * 0.4), 6 + r() * 14, 0, 7); x.fill(); }
  });
}
export function sparkTex() {
  return canvasTex(128, 128, (x, w, h) => {
    const c = w / 2; const g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.15, 'rgba(255,240,180,0.8)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,240,0.95)';
    x.beginPath(); x.moveTo(c, 2); x.lineTo(c + 5, c - 5); x.lineTo(w - 2, c); x.lineTo(c + 5, c + 5); x.lineTo(c, h - 2); x.lineTo(c - 5, c + 5); x.lineTo(2, c); x.lineTo(c - 5, c - 5); x.closePath(); x.fill();
  });
}
