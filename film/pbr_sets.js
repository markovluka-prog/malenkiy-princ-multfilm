// Процедурные PBR-текстуры и хелперы для декораций (sets.js).
import { THREE, rng } from './lib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- шум ----------
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
// тайловый value-noise: x,y в клетках, период px,py клеток
export function vn(x, y, px, py, s = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
  const X0 = ((x0 % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((y0 % py) + py) % py, Y1 = (Y0 + 1) % py;
  const a = hash(X0, Y0, s), b = hash(X1, Y0, s), c = hash(X0, Y1, s), d = hash(X1, Y1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, p, oct = 4, s = 0) { let v = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { v += a * vn(x * f, y * f, p * f, p * f, s + i * 17); n += a; a *= 0.5; f *= 2; } return v / n; }

const cache = new Map();
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mkTex(c, srgb = true, rep = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
// заполняет три карты (цвет, bump, шероховатость) по пиксельной функции f(x,y)->[r,g,b,bump,rough] (0..255 / 0..1)
function make3(N, f, M = N) {
  const cc = cv(N, M), cb = cv(N, M), cr = cv(N, M);
  const xc = cc.getContext('2d'), xb = cb.getContext('2d'), xr = cr.getContext('2d');
  const ic = xc.createImageData(N, M), ib = xb.createImageData(N, M), ir = xr.createImageData(N, M);
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, v = f(x, y);
    ic.data[o] = v[0]; ic.data[o + 1] = v[1]; ic.data[o + 2] = v[2]; ic.data[o + 3] = 255;
    const b = v[3] * 255; ib.data[o] = ib.data[o + 1] = ib.data[o + 2] = b; ib.data[o + 3] = 255;
    const r = v[4] * 255; ir.data[o] = 0; ir.data[o + 1] = r; ir.data[o + 2] = 0; ir.data[o + 3] = 255;
  }
  xc.putImageData(ic, 0, 0); xb.putImageData(ib, 0, 0); xr.putImageData(ir, 0, 0);
  return { cc, cb, cr, xc, xb, xr, N, M };
}
function finish(o, rough = true) { return { map: mkTex(o.cc), bumpMap: mkTex(o.cb, false), roughnessMap: rough ? mkTex(o.cr, false) : null }; }
function memo(key, fn) { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); }

// ---------- дерево ----------
// base: hex, planks: число досок по ширине, rings: частота колец
export function wood(name, base, { N = 1024, planks = 8, rings = 9, contrast = 0.22, gap = 0.5, segs = 2, seed = 3 } = {}) {
  return memo('wood' + name, () => {
    const [br, bg, bb] = hex(base), ph = N / planks; const R = rng(seed + 11);
    const rowSeg = []; for (let j = 0; j < planks; j++) { const o = R() * N, a = []; for (let k = 0; k < segs; k++) a.push((o + k * N / segs + (R() - 0.5) * N * 0.12) % N); rowSeg.push({ a: a.sort((p, q) => p - q), tone: 0.88 + R() * 0.24, seed: (R() * 1000) | 0, off: R() * 5 }); }
    const o = make3(N, (x, y) => {
      const j = Math.floor(y / ph), yy = y - j * ph, row = rowSeg[j];
      let seg = 0; for (let k = 0; k < row.a.length; k++) if (x >= row.a[k]) seg = k + 1; seg = seg % row.a.length;
      const sid = row.seed + seg * 31;
      let d = Math.min(yy, ph - yy); for (const s of row.a) d = Math.min(d, Math.abs(x - s));
      const gp = d < 1.6 ? 1 : (d < 3 ? 0.4 : 0);
      const u = x / N * 3, v = y / N * 3;
      const warp = 1.8 * fbm(u * 0.8 + sid, v * 0.6, 3, 2, sid) , yl = yy / ph;
      const g = (yl * rings + warp + 1.5 * vn(x / N * 6, yy / 40, 6, 100000, sid)) ; const ring = g - Math.floor(g);
      const grain = Math.pow(ring, 2.2) * 0.8 + 0.2 * vn(x / N * 60, yy / 5, 60, 100000, sid + 5);
      const streak = vn(x / N * 40, yy / 0.9, 40, 100000, sid + 9);
      let k = row.tone * (1 - contrast * 0.5 + contrast * grain) * (0.94 + 0.12 * streak);
      const kk = k * (1 - gp * gap);
      return [Math.min(255, br * kk), Math.min(255, bg * kk), Math.min(255, bb * kk), gp ? 0.05 : 0.55 + 0.35 * grain - 0.1 * streak, gp ? 1 : 0.42 + 0.3 * grain + 0.1 * streak];
    });
    return finish(o);
  });
}
// мелкий ламинат/столешница без досок
export function laminate(name, base, seed = 5) {
  return memo('lam' + name, () => {
    const [br, bg, bb] = hex(base);
    const o = make3(512, (x, y) => {
      const s = 0.93 + 0.1 * vn(x / 512 * 8, y / 2.5, 8, 512, seed) + 0.04 * vn(x / 512 * 64, y / 1.5, 64, 512, seed + 1), w = 0.5 + 0.5 * fbm(x / 512 * 3, y / 512 * 3, 3, 3, seed + 2);
      const k = s * (0.97 + 0.04 * w);
      return [br * k, bg * k, bb * k, 0.5 + 0.2 * s, 0.38 + 0.2 * w];
    });
    return finish(o);
  });
}
// ---------- штукатурка ----------
export function plaster() { return memo('plaster', () => { const o = make3(512, (x, y) => { const f = fbm(x / 512 * 6, y / 512 * 6, 6, 3, 2), n = vn(x / 512 * 128, y / 512 * 128, 128, 128, 4) * 0.5 + vn(x / 512 * 256, y / 512 * 256, 256, 256, 5) * 0.5; const k = 0.93 + 0.05 * f + 0.03 * n; return [255 * k, 255 * k, 255 * k, 0.3 + 0.7 * n, 0.82 + 0.1 * f]; }); return finish(o); }); }
// ---------- бетон ----------
export function concrete() {
  return memo('concrete', () => {
    const o = make3(512, (x, y) => {
      const f = fbm(x / 512 * 4, y / 512 * 4, 4, 5, 8), n = vn(x / 512 * 200, y / 512 * 200, 200, 200, 3), pit = vn(x / 512 * 90, y / 512 * 90, 90, 90, 12) > 0.9 ? 0.55 : 1;
      const k = (0.8 + 0.28 * f + 0.06 * n) * pit; return [255 * k, 255 * k, 252 * k, (0.25 + 0.5 * f + 0.2 * n) * (pit < 1 ? 0.3 : 1), 0.86 + 0.1 * n];
    });
    return finish(o);
  });
}
// ---------- плитка (шахматка / терраццо / метро) ----------
export function tiles(name, { n = 4, c1 = 0xe3dccd, c2 = 0xc9bfae, grout = 0x9a9a94, terrazzo = false, N = 1024, checker = true, seed = 4 } = {}) {
  return memo('tiles' + name, () => {
    const a = hex(c1), b = hex(c2), gr = hex(grout), ts = N / n; const R = rng(seed);
    const tint = []; for (let i = 0; i < n * n; i++) tint.push(0.96 + R() * 0.08);
    const chips = []; if (terrazzo) for (let i = 0; i < 900; i++) chips.push([R() * N, R() * N, 1.5 + R() * 4, R()]);
    const o = make3(N, (x, y) => {
      const tx = Math.floor(x / ts), ty = Math.floor(y / ts), lx = x - tx * ts, ly = y - ty * ts, d = Math.min(lx, ly, ts - lx, ts - ly);
      if (d < 2.2) return [gr[0], gr[1], gr[2], 0.0, 0.95];
      const c = checker && ((tx + ty) & 1) ? b : a, t = tint[(ty % n) * n + (tx % n)];
      const sp = 0.97 + 0.05 * vn(x / N * 140, y / N * 140, 140, 140, 7) + 0.04 * fbm(x / N * 5, y / N * 5, 5, 3, 9);
      const edge = d < 6 ? 0.88 + 0.12 * (d - 2.2) / 3.8 : 1;
      return [c[0] * t * sp, c[1] * t * sp, c[2] * t * sp, 0.6 * edge + 0.08 * sp, 0.18 + 0.2 * vn(x / N * 30, y / N * 30, 30, 30, 2)];
    });
    if (terrazzo) { const x = o.xc; for (const [cx, cy, r, k] of chips) { x.fillStyle = k > 0.66 ? 'rgba(140,130,120,0.8)' : k > 0.33 ? 'rgba(210,200,185,0.9)' : 'rgba(90,92,96,0.7)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } }
    return finish(o);
  });
}
export function subway() { // кафель "кирпичиком", период 0.6 x 0.6 м
  return memo('subway', () => {
    const N = 512, rows = 8, rh = N / rows, bw = N / 4;
    const o = make3(N, (x, y) => {
      const r = Math.floor(y / rh), ly = y - r * rh, xo = (x + (r & 1) * bw / 2) % bw, d = Math.min(xo, bw - xo, ly, rh - ly);
      if (d < 2.5) return [175, 172, 165, 0.05, 0.95];
      const t = 0.96 + 0.05 * hash(Math.floor((x + (r & 1) * bw / 2) / bw), r, 3), e = d < 7 ? 0.9 + 0.1 * d / 7 : 1;
      return [246 * t, 244 * t, 238 * t, 0.7 * e, 0.12 + 0.1 * vn(x / N * 40, y / N * 40, 40, 40, 1)];
    });
    return finish(o);
  });
}
// ---------- ткань ----------
export function fabric(name = 'f', { N = 256, scale = 4, stitch = false, seed = 2 } = {}) {
  return memo('fab' + name, () => {
    const o = make3(N, (x, y) => {
      const cs = N / (N / scale), cx = Math.floor(x / scale), cy = Math.floor(y / scale), lx = (x % scale) / scale, ly = (y % scale) / scale;
      const over = ((cx + cy) & 1) ? Math.sin(lx * Math.PI) : Math.sin(ly * Math.PI);
      const k = 0.78 + 0.2 * over + 0.05 * hash(cx, cy, seed) , b = 0.4 + 0.5 * over;
      return [255 * k, 255 * k, 255 * k, b, 0.88];
    });
    return finish(o);
  });
}
// подушка со швом/стёжкой: единичный UV на грань; цвет задаётся color материала
export function cushionTex() {
  return memo('cushion', () => {
    const N = 256;
    const o = make3(N, (x, y) => {
      const e = Math.min(x, y, N - 1 - x, N - 1 - y), seam = Math.abs(e - 14) < 2.2 ? 1 : 0, edge = Math.max(0, 1 - e / 40);
      const w = ((x >> 1) + (y >> 1)) & 1, k = 0.82 + 0.08 * w + 0.07 * vn(x / 8, y / 8, 32, 32, 1) - 0.1 * edge + (seam ? -0.18 : 0);
      return [255 * k, 255 * k, 255 * k, seam ? 0.1 : (0.65 + 0.2 * (1 - edge) + 0.05 * w), 0.9];
    });
    // стёжка-ромб + пуговица
    const x = o.xb; x.strokeStyle = 'rgba(0,0,0,0.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(N / 2, 40); x.lineTo(N - 40, N / 2); x.lineTo(N / 2, N - 40); x.lineTo(40, N / 2); x.closePath(); x.stroke();
    x.fillStyle = 'rgba(0,0,0,1)'; x.beginPath(); x.arc(N / 2, N / 2, 9, 0, 7); x.fill();
    o.xc.strokeStyle = 'rgba(0,0,0,0.25)'; o.xc.lineWidth = 3; o.xc.beginPath(); o.xc.moveTo(N / 2, 40); o.xc.lineTo(N - 40, N / 2); o.xc.lineTo(N / 2, N - 40); o.xc.lineTo(40, N / 2); o.xc.closePath(); o.xc.stroke();
    o.xc.fillStyle = 'rgba(0,0,0,0.5)'; o.xc.beginPath(); o.xc.arc(N / 2, N / 2, 8, 0, 7); o.xc.fill();
    return finish(o);
  });
}
// ковёр (круглый, на крышке цилиндра UV = диск)
export function rugTex() {
  return memo('rug', () => {
    const N = 1024, c = cv(N, N), x = c.getContext('2d'), cb = cv(N, N), xb = cb.getContext('2d');
    const C = N / 2, R = rng(3);
    const ring = (r0, r1, col) => { x.fillStyle = col; x.beginPath(); x.arc(C, C, r1, 0, 7); x.arc(C, C, r0, 0, 7, true); x.fill('evenodd'); };
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
    x.fillStyle = '#c9533b'; x.beginPath(); x.arc(C, C, C, 0, 7); x.fill();
    ring(C * 0.92, C * 0.96, '#f3d9a4');
    // орнамент ромбы по внешнему кольцу
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = C * 0.84; x.save(); x.translate(C + Math.cos(a) * r, C + Math.sin(a) * r); x.rotate(a + 0.785); x.fillStyle = i % 2 ? '#f3d9a4' : '#2f5f7a'; x.fillRect(-12, -12, 24, 24); x.fillStyle = '#c9533b'; x.fillRect(-5, -5, 10, 10); x.restore(); }
    ring(C * 0.72, C * 0.78, '#f3d9a4'); ring(C * 0.60, C * 0.72, '#3b6e8c');
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, r = C * 0.66; x.fillStyle = '#f3d9a4'; x.beginPath(); x.arc(C + Math.cos(a) * r, C + Math.sin(a) * r, 11, 0, 7); x.fill(); }
    ring(C * 0.5, C * 0.6, '#f3d9a4'); x.fillStyle = '#f3d9a4'; x.beginPath(); x.arc(C, C, C * 0.5, 0, 7); x.fill();
    // цветок в центре
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.save(); x.translate(C, C); x.rotate(a); x.fillStyle = i % 2 ? '#c9533b' : '#3b6e8c'; x.beginPath(); x.ellipse(0, -C * 0.3, 28, C * 0.17, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#e8b73a'; x.beginPath(); x.arc(C, C, 40, 0, 7); x.fill();
    // ворс
    const id = x.getImageData(0, 0, N, N), ibd = xb.createImageData(N, N);
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) { const o = (yy * N + xx) * 4, n = hash(xx, yy, 9), k = 0.86 + 0.28 * n; id.data[o] *= k; id.data[o + 1] *= k; id.data[o + 2] *= k; ibd.data[o] = ibd.data[o + 1] = ibd.data[o + 2] = 90 + 150 * n; ibd.data[o + 3] = 255; }
    x.putImageData(id, 0, 0); xb.putImageData(ibd, 0, 0);
    return { map: mkTex(c, true, false), bumpMap: mkTex(cb, false, false) };
  });
}
// ---------- металл: мелкие царапины ----------
export function brushed() { return memo('brushed', () => { const o = make3(256, (x, y) => { const n = vn(x / 256 * 4, y * 0.9, 4, 256, 3); return [255, 255, 255, 0.5 + 0.5 * n, 0.3 + 0.25 * n]; }); return finish(o); }); }
// ---------- постеры ----------
export function poster(kind, w = 512, h = 700) {
  return memo('poster' + kind, () => {
    const c = cv(w, h), x = c.getContext('2d'), R = rng(kind * 13 + 5);
    const cols = ['#fff3c4', '#cfe8f7', '#f9d4d4', '#d9f0cf'][kind % 4]; x.fillStyle = cols; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#3a3a40'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = '#2f3a5a'; x.font = 'bold 64px Arial'; x.textAlign = 'center'; x.fillText(['АБВГД', 'ПЛАНЕТЫ', 'КАРТА', 'ЧИТАЙ!'][kind % 4], w / 2, 90);
    if (kind % 4 === 0) { for (let i = 0; i < 12; i++) { x.fillStyle = ['#e8473f', '#2f7bd9', '#3fa65a', '#f0a030'][i % 4]; x.font = 'bold 110px Arial'; x.fillText('АБВГДЕЖЗИЙКЛ'[i], 90 + (i % 3) * 170, 230 + ((i / 3) | 0) * 130); } }
    else if (kind % 4 === 1) { x.fillStyle = '#10163a'; x.fillRect(30, 120, w - 60, h - 160); for (let i = 0; i < 60; i++) { x.fillStyle = '#fff'; x.fillRect(R() * (w - 80) + 40, R() * (h - 200) + 130, 2, 2); } for (let i = 0; i < 7; i++) { x.fillStyle = ['#f0c24a', '#e8793a', '#4f9bd9', '#d94f4f', '#9bd96a', '#c9a0e0', '#e0e0e0'][i]; x.beginPath(); x.arc(110 + (i % 2) * 280 + R() * 40, 190 + i * 70, 14 + R() * 22, 0, 7); x.fill(); } }
    else if (kind % 4 === 2) { x.fillStyle = '#8cc4e8'; x.fillRect(30, 130, w - 60, h - 180); x.fillStyle = '#7bb86a'; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(80 + R() * 340, 200 + R() * 400, 40 + R() * 70, 25 + R() * 40, R() * 3, 0, 7); x.fill(); } }
    else { x.fillStyle = '#e8473f'; x.beginPath(); x.arc(w / 2, 340, 130, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 54px Arial'; x.fillText('КНИГА', w / 2, 355); x.fillStyle = '#3a3a40'; x.font = '32px Arial'; x.fillText('это интересно', w / 2, 560); }
    const t = mkTex(c, true, false); return { map: t };
  });
}

// ---------- материалы ----------
let ENV = 1; export const setEnv = v => { ENV = v; }; export const getEnv = () => ENV;
export function std(o = {}) {
  const o2 = Object.assign({ roughness: 0.8, metalness: 0 }, o); delete o2.env; const m = new THREE.MeshStandardMaterial(o2); m.envMapIntensity = o.env ?? ENV; return m;
}
export function phys(o = {}) { const o2 = Object.assign({ roughness: 0.5, metalness: 0 }, o); delete o2.env; const m = new THREE.MeshPhysicalMaterial(o2); m.envMapIntensity = o.env ?? ENV; return m; }
// материал с PBR-набором: tile = метров на период текстуры
export function tm(set, o = {}) {
  const o2 = Object.assign({}, o); delete o2.tile; const m = std(Object.assign({ map: set.map, bumpMap: set.bumpMap, roughnessMap: set.roughnessMap, bumpScale: 1.5 }, o2));
  m.userData.tile = o.tile || 1; return m;
}
export const unlit = (o = {}) => new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o));
export function lampMat(color = 0xfff4d8, k = 4) { return std({ color: 0x222222, emissive: color, emissiveIntensity: k, roughness: 0.4 }); }

// ---------- батч-слияние статичной геометрии ----------
const rbc = new Map();
export function rbox(w, h, d, r = 0.02, seg = 2) {
  const k = [w, h, d, r, seg].join(','); if (!rbc.has(k)) rbc.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005, d / 2 - 0.0005))); return rbc.get(k);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
export function worldUV(g, tile) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; const k = 1 / tile;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) * k, p.getY(i) * k); else if (ay >= az) uv.setXY(i, p.getX(i) * k, p.getZ(i) * k); else uv.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
}
export class Batch {
  constructor() { this.m = new Map(); }
  add(geom, mat, pos = [0, 0, 0], scl = 1, rot = [0, 0, 0]) {
    let g = geom.index ? geom.toNonIndexed() : geom.clone(); _e.set(...rot); _q.setFromEuler(_e); const s = typeof scl === 'number' ? [scl, scl, scl] : scl; _m.compose(_p.set(...pos), _q, _s.set(...s)); g.applyMatrix4(_m);
    if (mat.userData.tile) worldUV(g, mat.userData.tile);
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  box(w, h, d, mat, pos, rot = [0, 0, 0], r = 0.02) { return this.add(rbox(w, h, d, r), mat, pos, 1, rot); }
  flush(parent) {
    for (const [mat, list] of this.m) {
      const g = list.length === 1 ? list[0] : mergeGeometries(list, false); if (!g) { console.warn('merge fail'); continue; }
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = !mat.userData.noShadow && !mat.transparent; mesh.receiveShadow = true; parent.add(mesh);
    }
    this.m.clear();
  }
}
// отдельный меш с PBR (для анимируемых частей) и локальным UV
export function mesh(geom, mat, parent, pos = [0, 0, 0], scl = 1, rot = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geom, mat); m.position.set(...pos); if (typeof scl === 'number') m.scale.setScalar(scl); else m.scale.set(...scl); m.rotation.set(...rot); m.castShadow = shadow && !mat.transparent; m.receiveShadow = true; if (parent) parent.add(m); return m;
}
// слить список {geom,mat,pos,scl,rot} в группу из нескольких мешей (локальные координаты)
export function mergedGroup(parent, build) { const b = new Batch(); build(b); b.flush(parent); }
