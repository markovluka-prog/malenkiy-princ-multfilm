import { THREE, G, mk, rbox, stripesTex, leopardTex, lerp, clamp, rng } from './lib.js';
import * as M from './pbr_chars.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0);
const memoG = new Map();
const geo = (k, f) => { if (!memoG.has(k)) memoG.set(k, f()); return memoG.get(k); };
const sphHQ = () => geo('sphHQ', () => new THREE.SphereGeometry(1, 44, 30));
const sph = (parent, mat, pos, scl, rot, g) => mk(g || G.sphere, mat, parent, pos, scl, rot || [0, 0, 0], false);
const capG = (r, len, a = 6, b = 14) => geo(`cap${r},${len},${a},${b}`, () => new THREE.CapsuleGeometry(r, len, a, b));
const capsule = (parent, r, len, mat, y) => mk(capG(r, len), mat, parent, [0, y, 0], [1, 1, 1], [0, 0, 0], false);
function ring(parent, rx, rz, tube, mat, pos, rot) { // кольцо в горизонтальной плоскости
  const a = (rx + rz) / 2, g = geo(`ring${(tube / a).toFixed(3)}`, () => new THREE.TorusGeometry(1, tube / a, 8, 40));
  return mk(g, mat, parent, pos, [rx, rz, a], rot || [PI / 2, 0, 0], false);
}
function band(parent, rt, rb, h, mat, pos) { // открытая юбка/воротник
  const g = geo(`band${rt},${rb},${h}`, () => new THREE.CylinderGeometry(rt, rb, h, 40, 1, true));
  const m = mk(g, mat, parent, pos, 1, [0, 0, 0], false); return m;
}
const domePos = (r, th, ph) => [-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)];
const HC = V(0, 0.01, -0.005);
const sp = (th, ph, r) => V(...domePos(r, th, ph)).add(HC);
const darken = (hex, k) => { const c = new THREE.Color(hex).multiplyScalar(k); return c.getHex(); };
const white = new THREE.MeshBasicMaterial({ color: 0xffffff });

// ---------- пряди волос: один меш из множества тонких трубок с цветом на вершинах ----------
const STRAND_W = 3.0, STRAND_N = 0.22;
class Strands {
  constructor(hex, taper = true) { this.p = []; this.c = []; this.i = []; this.n = 0; this.base = new THREE.Color(hex); this.taper = taper; }
  col(R) { return this.base.clone().multiplyScalar(0.92 + R() * 0.16); }
  add(pts, r0, col, sides = 8) {
    r0 *= STRAND_W; const m = pts.length, base = this.n, T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0), ref = V(0, 0, 1);
    for (let k = 0; k < m; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(m - 1, k + 1)];
      T.subVectors(b, a).normalize(); ref.set(0, 0, 1); if (Math.abs(T.z) > 0.9) ref.set(1, 0, 0);
      N.crossVectors(T, ref).normalize(); B.crossVectors(T, N);
      const u = k / (m - 1), rad = this.taper ? r0 * (0.4 + 0.6 * Math.sqrt(Math.max(0, 1 - u * u))) : r0;
      for (let s = 0; s < sides; s++) {
        const a2 = s / sides * 2 * PI, cx = Math.cos(a2) * rad, sy = Math.sin(a2) * rad;
        this.p.push(pts[k].x + N.x * cx + B.x * sy, pts[k].y + N.y * cx + B.y * sy, pts[k].z + N.z * cx + B.z * sy);
        this.c.push(col.r, col.g, col.b);
      }
    }
    for (let k = 0; k < m - 1; k++) for (let s = 0; s < sides; s++) {
      const a = base + k * sides + s, b = base + k * sides + (s + 1) % sides, c = base + (k + 1) * sides + s, d = base + (k + 1) * sides + (s + 1) % sides;
      this.i.push(a, c, b, b, c, d);
    }
    this.n += m * sides;
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = false; return m;
  }
}
// прядь вдоль поверхности головы
function lay(S, R, a) {
  const n = a.n || 7, pts = [];
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1), th = lerp(a.th0, a.th1, u), ph = lerp(a.ph0, a.ph1, u) + (a.wob || 0) * Math.sin(u * PI * 1.6), rr = (a.r || 0.368) + (a.lift ?? 0.008) * (1 - u * 0.3) + (a.bulge || 0) * Math.sin(u * PI);
    pts.push(sp(th, ph, rr));
  }
  if (a.hang) {
    const last = pts[pts.length - 1].clone(), nrm = last.clone().sub(HC).normalize(); nrm.y = 0; nrm.normalize();
    for (let j = 1; j <= 3; j++) { const u = j / 3; pts.push(last.clone().addScaledVector(nrm, 0.014 * u + (a.out || 0) * u * u).add(V((a.fx || 0) * u * u, -a.hang * u, (a.fz || 0) * u * u))); }
  }
  S.add(pts, a.w || 0.017, S.col(R));
}
function tuft(S, R, th, ph, len, w, bend, droop = 0.25) {
  const root = sp(th, ph, 0.35), nrm = root.clone().sub(HC).normalize(), dir = nrm.clone().multiplyScalar(0.5).add(V(0, 0.75, 0)).normalize();
  const bv = V(R() - 0.5, 0, R() - 0.5).normalize().multiplyScalar(bend), pts = [];
  for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(root.clone().addScaledVector(dir, len * u).addScaledVector(bv, len * u * u).add(V(0, -len * droop * u * u, 0))); }
  S.add(pts, w, S.col(R));
}
const wrap = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };

function buildHair(Hh, H, C, o, lod) {
  const hc = o.hair, mats = M.hairMats(hc), R = rng(o.seed * 13 + 7), q = lod ? 0.25 : 1;
  const style = o.hairStyle, N = n => Math.max(3, Math.round(n * q * STRAND_N));
  const dome = (r, th1) => { const g = geo(`dome${r}${th1}`, () => new THREE.SphereGeometry(1, 36, 14, 0, 2 * PI, 0, th1)); const m = new THREE.Mesh(g, mats.shell); m.scale.set(r, r * 0.99, r); m.position.set(0, 0.01, -0.005); Hh.add(m); return m; };
  const shell = (r, th0, th1, gap, center = [0, 0.01, -0.005]) => { const g = geo(`shell${r}${th0}${th1}${gap}`, () => new THREE.SphereGeometry(1, 36, 18, PI / 2 + gap, 2 * PI - 2 * gap, th0, th1 - th0)); const m = new THREE.Mesh(g, mats.shell); m.scale.set(r, r * 0.99, r); m.position.set(...center); Hh.add(m); return m; };
  const S = new Strands(hc), pm = (th, ph) => 0;
  // линия роста: докуда спускаются волосы по углу
  const lineEnd = (ph, front, side, back) => { const d = Math.abs(wrap(ph - PI / 2)); return d < 0.9 ? front : d < 1.5 ? lerp(front, side, (d - 0.9) / 0.6) : lerp(side, back, clamp((d - 1.5) / 1.2)); };
  if (style === 'prince') {
    dome(0.362, 0.95); shell(0.362, 0.95, 2.35, 0.95);
    for (let i = 0; i < N(30); i++) { const th = 0.1 + R() * 0.85, ph = R() * 2 * PI; const L0 = 0.13 + R() * 0.1, bd = 0.5 + R() * 0.5; for (let j = 0; j < 4; j++) tuft(S, R, th + (R() - 0.5) * 0.12, ph + (R() - 0.5) * 0.16, L0 * (0.8 + R() * 0.4), 0.034, bd, 0.45); }
    for (let i = 0; i < N(28); i++) { const ph = PI / 2 + (R() - 0.5) * 1.5, sd = Math.sign(ph - PI / 2) || 1; lay(S, R, { th0: 0.3, ph0: ph - sd * 0.1, th1: 0.84 + R() * 0.08, ph1: ph + sd * 0.2, hang: 0.015 + R() * 0.04, fx: -sd * 0.05, fz: 0.03, w: 0.019, out: 0.02, n: 8 }); }
    for (let i = 0; i < N(44); i++) { const sd = R() > 0.5 ? 1 : -1, d = 0.9 + R() * 1.9, ph = PI / 2 + sd * d, te = 1.5 + R() * 0.7; lay(S, R, { th0: 0.5 + R() * 0.3, ph0: ph, th1: te, ph1: ph + sd * 0.15, hang: 0.03, w: 0.02, fx: sd * 0.04, out: 0.02, n: 8 }); }
    for (let i = 0; i < N(26); i++) { const ph = -PI / 2 + (R() - 0.5) * 1.8; lay(S, R, { th0: 1.0, ph0: ph, th1: 2.1 + R() * 0.3, ph1: ph, hang: 0.05, w: 0.02, out: 0.045, fz: -0.05, n: 7 }); }
  } else if (style === 'short') {
    dome(0.362, 1.0); shell(0.362, 1.0, 1.75, 0.85);
    for (let i = 0; i < N(70); i++) { const ph = R() * 2 * PI, te = lineEnd(ph, 1.02 + R() * 0.08, 1.5, 1.8), sd = Math.sign(wrap(ph - PI / 2)) || 1; lay(S, R, { th0: 0.1 + R() * 0.2, ph0: ph, th1: te, ph1: ph + sd * 0.1, hang: 0.025, fx: sd * 0.015, w: 0.017, n: 7 }); }
    for (let i = 0; i < N(14); i++) tuft(S, R, 0.2 + R() * 0.5, R() * 2 * PI, 0.07 + R() * 0.04, 0.014, 0.5, 0.1);
  } else if (style === 'bob') {
    dome(0.365, 1.0); shell(0.365, 1.0, 2.5, 1.0, [0, 0, -0.03]);
    for (const s of [-1, 1]) { const m = sph(Hh, mats.shell, [s * 0.3, -0.16, -0.02], [0.1, 0.2, 0.16], null, sphHQ()); }
    for (let i = 0; i < N(90); i++) { const ph = R() * 2 * PI, d = Math.abs(wrap(ph - PI / 2)), sd = Math.sign(wrap(ph - PI / 2)) || 1; const front = d < 0.8; lay(S, R, { th0: 0.1 + R() * 0.3, ph0: ph, th1: front ? 1.0 + R() * 0.05 : 1.55 + R() * 0.35, ph1: ph, hang: front ? 0.03 : 0.1 + R() * 0.06, fx: -sd * (front ? 0 : 0.05), out: front ? 0 : 0.03, fz: front ? 0.02 : -0.01, w: 0.018, n: 8, r: 0.375 }); }
  } else if (style === 'braids') {
    dome(0.365, 1.0); shell(0.365, 1.0, 2.0, 1.0, [0, 0, -0.02]);
    for (let i = 0; i < N(70); i++) { const ph = R() * 2 * PI, te = lineEnd(ph, 1.0 + R() * 0.06, 1.5, 1.9), sd = Math.sign(wrap(ph - PI / 2)) || 1; lay(S, R, { th0: 0.1 + R() * 0.2, ph0: ph, th1: te, ph1: ph + sd * 0.12, hang: 0.02, w: 0.017, n: 7, r: 0.372 }); }
  } else if (style === 'bun') {
    dome(0.362, 1.0); shell(0.362, 1.0, 2.0, 0.9);
    for (let i = 0; i < N(70); i++) { const ph = R() * 2 * PI, te = lineEnd(ph, 1.0 + R() * 0.06, 1.45, 1.7), sd = Math.sign(wrap(ph - PI / 2)) || 1; lay(S, R, { th0: 0.1 + R() * 0.3, ph0: ph, th1: te, ph1: ph + sd * 0.1, hang: 0.01, w: 0.016, n: 7 }); }
    const bun = new THREE.Group(); bun.position.set(0, 0.34, -0.2); Hh.add(bun);
    sph(bun, mats.shell, [0, 0, 0], [0.12, 0.115, 0.12], null, sphHQ());
    const SB = new Strands(hc); const nb = lod ? 14 : 70;
    for (let i = 0; i < nb; i++) { const f0 = R() * 6.28, tw = (R() > 0.5 ? 1 : -1) * (0.8 + R() * 0.8), pts = []; const tilt = (R() - 0.5) * 0.5; for (let k = 0; k <= 9; k++) { const t = k / 9 * PI; pts.push(V(Math.sin(t) * Math.cos(f0 + t * tw) * 0.14, Math.cos(t) * 0.135 + tilt * Math.sin(t) * 0.1, Math.sin(t) * Math.sin(f0 + t * tw) * 0.14)); } SB.add(pts, 0.024, SB.col(R)); }
    bun.add(SB.mesh(mats.strand));
    ring(bun, 0.1, 0.1, 0.012, M.plain(0x2a2a30, 0.5), [0, -0.1, 0], [PI / 2, 0, 0]);
  } else if (style === 'cap') {
    dome(0.362, 1.0); shell(0.362, 1.0, 1.8, 0.9);
    for (let i = 0; i < N(70); i++) { const ph = R() * 2 * PI, te = lineEnd(ph, 1.0 + R() * 0.06, 1.45, 1.75), sd = Math.sign(wrap(ph - PI / 2)) || 1; lay(S, R, { th0: 0.1 + R() * 0.3, ph0: ph, th1: te, ph1: ph + sd * 0.1, hang: 0.015, w: 0.016, n: 7 }); }
    const g = new THREE.Group(); g.position.set(0, 0.15, -0.34); H.add(g); C.sway.push(g);
    const SP = new Strands(hc), ns = lod ? 8 : 26;
    for (let i = 0; i < ns; i++) { const a0 = R() * 6.28, rr = 0.04 * Math.sqrt(R()), pts = []; for (let k = 0; k <= 7; k++) { const u = k / 7; pts.push(V(Math.cos(a0) * rr * (1 + u * 0.7) + Math.sin(u * 5 + i) * 0.012 * u, -0.01 - u * 0.4, -0.02 * Math.sin(u * 3) + Math.sin(a0) * rr * (1 + u * 0.7) - u * 0.04)); } SP.add(pts, 0.022, SP.col(R)); }
    g.add(SP.mesh(mats.strand)); ring(g, 0.05, 0.05, 0.014, M.plain(0xf06a9a, 0.6), [0, -0.01, -0.01], [PI / 2, 0, 0]);
  }
  Hh.add(S.mesh(mats.strand));
  // косички
  if (style === 'braids') {
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.31, -0.13, -0.04); H.add(g); C.sway.push(g);
      const SB = new Strands(hc, false), sg = new Strands(hc), L = 0.4, nn = lod ? 14 : 30;
      for (let st = 0; st < 3; st++) for (let rep = 0; rep < (lod ? 1 : 2); rep++) {
        const pts = []; for (let k = 0; k <= nn; k++) { const u = k / nn, y = -0.05 - u * L, ph = u * 14 + st * 2.094 + rep * 0.3, rad = 0.032 * (1 - u * 0.35); pts.push(V(s * u * 0.04 + Math.sin(ph) * rad, y, Math.cos(ph) * rad * 0.9)); }
        SB.add(pts, 0.026 * (1 - rep * 0.2), SB.col(R), 5);
      }
      g.add(SB.mesh(mats.strand));
      for (let i = 0; i < (lod ? 4 : 12); i++) { const a0 = R() * 6.28, pts = []; for (let k = 0; k <= 4; k++) { const u = k / 4; pts.push(V(s * 0.05 + Math.cos(a0) * 0.02 * (1 + u), -0.45 - u * 0.1, Math.sin(a0) * 0.02 * (1 + u))); } sg.add(pts, 0.015, sg.col(R)); }
      g.add(sg.mesh(mats.strand));
      sph(g, M.plain(0xf06a9a, 0.4), [s * 0.04, -0.455, 0], [0.04, 0.04, 0.04]);
      sph(g, M.plain(0xf06a9a, 0.4), [s * 0.0, -0.045, 0], [0.04, 0.03, 0.04]);
    }
  }
}

// ---------- лицо: глаза, веки, брови, нос, уши, рот ----------
function buildFace(H, C, o, skinH, skinB, lod) {
  C.eyes = []; C.irises = []; C.brows = [];
  const lipMat = M.glossy(o.lip || 0xb35a58, 0.35, { clearcoat: 0.5 });
  if (!lod) {
    // уши
    for (const s of [-1, 1]) {
      sph(H, skinH, [s * 0.322, -0.02, -0.01], [0.04, 0.068, 0.05], [0, 0, s * 0.12]);
      sph(H, M.plain(darken(o.skin, 0.8), 0.6), [s * 0.343, -0.02, 0.0], [0.016, 0.042, 0.03], [0, 0, s * 0.12]);
      sph(H, skinH, [s * 0.328, -0.065, 0.005], [0.022, 0.022, 0.026]);
    }
    // нос
    sph(H, skinH, [0, -0.045, 0.318], [0.028, 0.025, 0.03]);
    for (const s of [-1, 1]) { sph(H, skinH, [s * 0.021, -0.053, 0.31], [0.014, 0.014, 0.015]); sph(H, M.plain(0x5a2a26, 0.8), [s * 0.0115, -0.061, 0.322], [0.006, 0.004, 0.004]); }
  } else {
    for (const s of [-1, 1]) sph(H, skinB, [s * 0.325, -0.02, -0.01], [0.05, 0.065, 0.04]);
    sph(H, skinB, [0, -0.04, 0.325], [0.03, 0.026, 0.028]);
  }
  // глаза
  const eyeMat = M.irisMat(o.eye), scl = M.scleraMat(), lidMat = M.skinBody(darken(o.skin, 0.9)), lashMat = M.plain(0x1c1410, 0.5);
  const capGeom = geo('irisCap', () => { const g = new THREE.SphereGeometry(1, 20, 8, 0, 2 * PI, 0, 1.15); g.rotateX(PI / 2); const p = g.attributes.position, uv = g.attributes.uv, k = Math.sin(1.15); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / k * 0.5 + 0.5, p.getY(i) / k * 0.5 + 0.5); return g; });
  for (const s of [-1, 1]) {
    const E = new THREE.Group(); E.position.set(s * 0.125, 0.02, 0.292); H.add(E);
    if (lod) {
      sph(E, M.plain(0x2a1d1a, 0.4), [0, 0, 0.01], [0.05, 0.065, 0.03]); sph(E, white, [0.014, 0.02, 0.035], [0.015, 0.015, 0.01]); C.irises.push(E);
    } else {
      sph(E, scl, [0, 0, 0], [0.082, 0.094, 0.04], null, sphHQ());
      const I = new THREE.Group(); I.position.z = 0.012; E.add(I);
      mk(capGeom, M.glossy(o.eye, 0.25, { clearcoat: 1 }), I, [0, 0, 0.012], [0.074, 0.088, 0.03], [0, 0, 0], false);
      sph(I, M.plain(0x0d0808, 0.3), [0, 0, 0.038], [0.04, 0.05, 0.016]);
      sph(I, white, [0.024, 0.03, 0.05], [0.02, 0.02, 0.009]); sph(I, white, [-0.016, -0.022, 0.046], [0.009, 0.009, 0.006]);
      C.irises.push(I);
    }
    C.eyes.push(E);
  }
  // брови: отдельные пряди
  if (!lod) {
    const bm = M.plain(darken(o.browHex ?? o.hair, 0.72), 0.55);
    for (const s of [-1, 1]) {
      const B = new THREE.Group(); B.position.set(s * 0.125, 0.14, 0.28); H.add(B);
      mk(rbox(0.11, 0.02, 0.02, 0.009), bm, B, [0, 0, 0.032], [1, 1, 1], [0, 0, 0], false).castShadow = false;
      B.userData.side = s; C.brows.push(B);
    }
  }
  // рот
  const M2 = new THREE.Group(); M2.position.set(0, -0.125, 0.318); H.add(M2);
  const smileG = geo('smile', () => new THREE.TorusGeometry(1, 0.17, 6, 20, PI));
  C.smileM = mk(smileG, lipMat, M2, [0, 0.02, 0], [0.065, 0.065, 0.05], [0, 0, PI], false); C.smileM.castShadow = false;
  const openM = new THREE.Group(); openM.position.set(0, -0.01, -0.005); M2.add(openM); C.openM = openM;
  mk(G.sphere, M.plain(0x3d1111, 0.6), openM, [0, 0, 0], [1, 1, 0.6], [0, 0, 0], false);
  if (!lod) {
    mk(rbox(1.3, 0.34, 0.5, 0.15), M.plain(0xf7f2ea, 0.3), openM, [0, 0.58, 0.28], 1, [0, 0, 0], false);
    mk(G.sphere, M.plain(0xc9605f, 0.4), openM, [0, -0.5, 0.2], [0.65, 0.36, 0.5], [0, 0, 0], false);
    mk(G.torus, lipMat, openM, [0, 0, 0.2], [1.08, 1.08, 1.4], [0, 0, 0], false);
  }
  openM.visible = false;
}

// ---------- кисть руки с пальцами ----------
function buildHand(E, o, skinB, side, lod) {
  const hand = mk(lod ? G.sphere : geo('handG', () => new THREE.SphereGeometry(1, 28, 20).scale(1, 0.9, 0.72)), skinB, E, [0, -0.29, 0], [0.072, 0.075, 0.072], [0, 0, 0], false);
  const F = [];
  if (lod) return { hand, F };
  const nailM = M.glossy(0xf1c9bd, 0.25, { clearcoat: 0.8 });
  const lens = [[0.82, 0.55], [0.95, 0.6], [0.86, 0.55], [0.66, 0.45]], xs = [-0.52, -0.18, 0.17, 0.5];
  const fing = (x, y, z, L1, L2, r, thumb) => {
    const f = new THREE.Group(); f.position.set(x, y, z); hand.add(f);
    const cap1 = capG(r, L1 - 2 * r, 3, 8), cap2 = capG(r * 0.92, L2 - 2 * r, 3, 8);
    mk(cap1, skinB, f, [0, -L1 / 2, 0], 1, [0, 0, 0], false);
    const k = new THREE.Group(); k.position.y = -L1; f.add(k);
    mk(cap2, skinB, k, [0, -L2 / 2, 0], 1, [0, 0, 0], false);
    mk(G.sphere, nailM, k, [0, -L2 + r * 1.2, -r * 0.7], [r * 0.7, r * 1.0, r * 0.35], [0, 0, 0], false);
    return { f, k, thumb };
  };
  xs.forEach((x, i) => F.push(fing(x, -0.55, 0.0 + (i === 1 || i === 2 ? 0 : 0.0), lens[i][0], lens[i][1], i === 3 ? 0.15 : 0.18, false)));
  const th = fing(-side * 0.78, -0.25, 0.3, 0.55, 0.45, 0.2, true); th.f.rotation.set(-0.5, 0, side * 0.55); F.push(th);
  return { hand, F };
}

// ---------- обувь ----------
function buildShoe(foot, o, kind, col, lod) {
  const shoeG = new THREE.Group(); foot.add(shoeG);
  const sock = sph(foot, M.fabric('rib', 0xf4efe6, [3, 2]), [0, 0.005, 0], [0.088, 0.062, 0.14], null, lod ? G.sphere : sphHQ()); sock.visible = false;
  const dark = darken(col, 0.45);
  if (lod) { sph(shoeG, M.plain(col, 0.7), [0, 0.0, 0], [0.088, 0.066, 0.14]); return { shoeG, sock }; }
  if (kind === 'sneaker') {
    const up = M.fabric('weave', col, [3, 3], { roughness: 0.8 }), rub = M.plain(col === 0x1e1e22 ? 0xd8d8dc : 0xf6f3ec, 0.6);
    sph(shoeG, up, [0, 0.008, 0], [0.088, 0.058, 0.14], null, sphHQ());
    sph(shoeG, rub, [0, -0.006, 0.075], [0.086, 0.05, 0.068], null, sphHQ());
    mk(rbox(0.17, 0.03, 0.3, 0.014), rub, shoeG, [0, -0.052, 0.01], 1, [0, 0, 0], false);
    mk(rbox(0.172, 0.01, 0.302, 0.004), M.plain(0xb9b9bd, 0.6), shoeG, [0, -0.044, 0.01], 1, [0, 0, 0], false);
    sph(shoeG, rub, [0, 0.03, -0.125], [0.06, 0.03, 0.03]); // задник
    const lace = M.plain(0xfdfdfb, 0.85);
    mk(rbox(0.05, 0.012, 0.09, 0.005), up, shoeG, [0, 0.059, -0.025], 1, [-0.45, 0, 0], false); // язычок
    for (let i = 0; i < 4; i++) { const z = 0.02 - i * 0.03, y = 0.056 - i * 0.004 + (z > 0 ? 0 : 0); const zz = z + 0.02; mk(capG(0.004, 0.045, 3, 6), lace, shoeG, [0, 0.048 + 0.012 * (0.5 - Math.abs(z)), zz * 0.9 + 0.04], 1, [0, 0, PI / 2 + (i % 2) * 0.1], false); }
    mk(rbox(0.012, 0.02, 0.1, 0.004), M.plain(o.shoeAccent || 0xe0554f, 0.5), shoeG, [0.087, 0.0, 0.0], 1, [0, 0, 0.3], false);
    mk(rbox(0.012, 0.02, 0.1, 0.004), M.plain(o.shoeAccent || 0xe0554f, 0.5), shoeG, [-0.087, 0.0, 0.0], 1, [0, 0, -0.3], false);
  } else if (kind === 'boot') {
    const up = M.fabric('leather', col, [2, 2]), sole = M.plain(0x24190f, 0.8);
    sph(shoeG, up, [0, 0.008, 0], [0.088, 0.06, 0.14], null, sphHQ());
    mk(rbox(0.175, 0.034, 0.3, 0.014), sole, shoeG, [0, -0.05, 0.01], 1, [0, 0, 0], false);
    mk(rbox(0.16, 0.03, 0.07, 0.01), sole, shoeG, [0, -0.07, -0.08], 1, [0, 0, 0], false);
    mk(rbox(0.05, 0.012, 0.09, 0.005), up, shoeG, [0, 0.06, -0.03], 1, [-0.4, 0, 0], false);
    for (let i = 0; i < 3; i++) mk(capG(0.004, 0.05, 3, 6), M.plain(0xd9cfae, 0.8), shoeG, [0, 0.052 - i * 0.002, 0.045 - i * 0.032], 1, [0, 0, PI / 2], false);
    sph(shoeG, M.plain(0x5a4630, 0.5, 0.7), [0.03, 0.058, 0.03], [0.008, 0.008, 0.008]); sph(shoeG, M.plain(0x5a4630, 0.5, 0.7), [-0.03, 0.058, 0.03], [0.008, 0.008, 0.008]);
  } else if (kind === 'bootR') {
    const up = M.fabric('leather', col, [2, 2], { clearcoat: 0.5, roughness: 0.38 }), sole = M.plain(0x3a2218, 0.7);
    sph(shoeG, up, [0, 0.008, 0], [0.088, 0.062, 0.14], null, sphHQ());
    mk(rbox(0.178, 0.032, 0.3, 0.014), sole, shoeG, [0, -0.052, 0.01], 1, [0, 0, 0], false);
    mk(rbox(0.15, 0.03, 0.07, 0.01), sole, shoeG, [0, -0.07, -0.08], 1, [0, 0, 0], false);
    mk(geo('toecap', () => new THREE.TorusGeometry(1, 0.05, 5, 22, PI)), M.plain(darken(col, 0.7), 0.5), shoeG, [0, 0.0, 0.05], [0.082, 0.082, 0.082], [PI / 2 - 0.5, 0, 0], false);
  } else { // 'shoe' туфли
    const up = M.glossy(col, 0.2, { clearcoat: 1 });
    sph(shoeG, up, [0, 0.006, 0], [0.086, 0.052, 0.14], null, sphHQ());
    mk(rbox(0.165, 0.022, 0.3, 0.01), M.plain(0x15151a, 0.6), shoeG, [0, -0.048, 0.01], 1, [0, 0, 0], false);
    mk(rbox(0.07, 0.04, 0.05, 0.01), M.plain(0x15151a, 0.6), shoeG, [0, -0.055, -0.09], 1, [0, 0, 0], false);
  }
  return { shoeG, sock };
}

export function makeChar(opt) {
  const o = Object.assign({
    skin: 0xf2c7a0, hair: 0x3a2a24, hairStyle: 'short', top: 0x88aadd, topMap: null, sleeve: null, sleeveMap: null,
    pants: 0x334466, shoes: 0xffffff, scale: 1, headS: 1, eye: 0x3a5a8a, lod: false, seed: 1, skirt: 0, shorts: false,
    shinColor: null, blush: true, extras: [], cardigan: null, topFab: 'knit', pantsFab: 'weave', shoeKind: 'sneaker'
  }, opt);
  const lod = o.lod;
  const C = { o };
  const root = new THREE.Group(); const body = new THREE.Group(); body.scale.setScalar(o.scale); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.56; body.add(hips);
  C.root = root; C.body = body; C.hips = hips;
  const sleeveCol = o.sleeve ?? o.top;
  // материалы
  const skinB = lod ? M.lodMat(o.skin) : M.skinBody(o.skin);
  const skinH = lod ? skinB : M.skinHead(o.skin, { blush: o.blush, freckles: o.freckles, seed: o.seed });
  const fab = (kind, col, rep, extra) => lod ? M.lodMat(col) : M.fabric(kind, col, rep, extra);
  const topMat = fab(o.topFab, o.top, [2, 2]);
  const sleeveMat = o.sleeveMap ? (lod ? M.lodMat(sleeveCol) : M.fabric('knit', 0xffffff, [1, 1], { map: o.sleeveMap, bumpScale: 1.2 })) : fab(o.topFab, sleeveCol, [2, 2]);
  const pantsMat = fab(o.pantsFab, o.pants, o.pantsFab === 'cord' ? [1, 1] : [2, 3]);
  const shinMat = o.shinColor ? fab(o.shoeKind === 'bootR' ? 'leather' : 'weave', o.shinColor, [2, 2]) : pantsMat;
  const trimMat = c => lod ? M.lodMat(c) : M.fabric('rib', c, [2, 1]);
  const gold = M.plain(0xe2b13c, 0.28, 0.9);

  const hipM = sph(hips, pantsMat, [0, 0, 0], [0.2, 0.14, 0.17], null, lod ? null : sphHQ());
  if (o.skirt) {
    const skm = lod ? M.lodMat(o.skirt) : M.fabric('cord', o.skirt, [1, 1]);
    band(hips, 0.2, 0.33, 0.36, skm, [0, -0.15, 0]).material = skm; hips.children[hips.children.length - 1].material.side = THREE.DoubleSide;
    if (!lod) { ring(hips, 0.328, 0.328, 0.012, M.plain(darken(o.skirt, 0.8), 0.7), [0, -0.325, 0]); ring(hips, 0.205, 0.18, 0.014, M.glossy(darken(o.skirt, 0.55), 0.4), [0, 0.035, 0]); }
  }
  if (o.belt && !lod) { ring(hips, 0.188, 0.162, 0.014, M.glossy(o.belt, 0.4), [0, 0.07, 0]); }

  // ноги
  C.setBoots = null;
  function leg(side) {
    const L = new THREE.Group(); L.position.set(side * 0.1, -0.02, 0); hips.add(L);
    const thLen = o.shorts ? 0.05 : 0.13;
    capsule(L, 0.095, thLen, pantsMat, o.shorts ? -0.11 : -0.15);
    if (o.shorts && !lod) ring(L, 0.098, 0.098, 0.012, M.fabric('rib', darken(o.pants, 0.92), [2, 1]), [0, -0.15, 0]);
    const K = new THREE.Group(); K.position.y = -0.27; L.add(K);
    if (o.shorts) sph(K, skinB, [0, 0.01, 0], [0.085, 0.085, 0.085]); else if (!lod) sph(K, pantsMat, [0, 0.0, 0], [0.093, 0.093, 0.093]);
    const sh = capsule(K, 0.085, 0.1, shinMat, -0.14);
    if (!lod && !o.shorts && !o.shinColor && o.cuff !== false) ring(K, 0.088, 0.088, 0.013, M.fabric(o.pantsFab, darken(o.pants, 0.88), [1, 1]), [0, -0.2, 0]);
    if (o.shoeKind === 'bootR' && !lod) ring(K, 0.087, 0.087, 0.012, M.fabric('leather', darken(o.shinColor, 0.8), [2, 1]), [0, -0.1, 0]);
    const foot = new THREE.Group(); foot.position.set(0, -0.275, 0.045); K.add(foot);
    const sh2 = buildShoe(foot, o, o.shoeKind, o.shoes, lod); foot.userData = sh2;
    return { L, K, sh, foot };
  }
  const legL = leg(1), legR = leg(-1);

  // торс
  const T = new THREE.Group(); hips.add(T); C.torso = T;
  const tm = sph(T, topMat, [0, 0.2, 0], [0.2, 0.26, 0.17], null, lod ? null : sphHQ());
  C.torsoMesh = tm;
  const surf = (y, ax = 0) => { const dy = y - 0.2, k = Math.sqrt(Math.max(0.001, 1 - (dy / 0.26) ** 2)); return [0.2 * k * Math.sin(ax), 0.17 * k * Math.cos(ax)]; };
  const nrmRot = y => { const dy = y - 0.2, z = surf(y)[1]; return -Math.atan2(dy / 0.0676, z / 0.0289); };
  if (o.cardigan) {
    for (const s of [-1, 1]) {
      const g = geo(`cardi${s}`, () => new THREE.SphereGeometry(1, 20, 14, s > 0 ? PI / 2 - 1.55 : PI / 2 + 0.55, 1.0, 0.25, 2.6));
      const m = new THREE.Mesh(g, fab('wool', o.cardigan, [2, 2], { side: THREE.DoubleSide })); m.scale.set(0.206, 0.266, 0.176); m.position.y = 0.2; T.add(m);
    }
  }
  if (o.decal) {
    const g = geo('decal', () => new THREE.SphereGeometry(1, 20, 16, PI / 2 - 0.5, 1.0, 0.75, 1.1));
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: o.decal, roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color(0xffeedd), bumpMap: lod ? null : topMat.bumpMap, bumpScale: 1.3 })); m.scale.set(0.206, 0.266, 0.176); m.position.y = 0.2; T.add(m);
  }
  if (o.buttons) {
    const bm = M.plain(0xf0cd6a, 0.22, 0.95);
    for (let i = 0; i < 4; i++) {
      const y = 0.33 - i * 0.075, z = surf(y)[1];
      mk(G.cyl, bm, T, [0, y, z + 0.004], [0.017, 0.006, 0.017], [PI / 2 + nrmRot(y) * -1, 0, 0], false);
      if (!lod) { mk(G.torus, bm, T, [0, y, z + 0.007], [0.016, 0.016, 0.01], [nrmRot(y), 0, 0], false); for (const dx of [-0.004, 0.004]) sph(T, M.plain(0x6a4a10, 0.5), [dx, y + 0.003, z + 0.0075], [0.0016, 0.0016, 0.001]); }
    }
    if (!lod) { // планка и карманы
      mk(rbox(0.03, 0.36, 0.01, 0.004), M.fabric('weave', darken(o.top, 0.93), [1, 1]), T, [0, 0.2, 0.171], [1, 1, 1], [0, 0, 0], false);
      for (const s of [-1, 1]) { mk(rbox(0.07, 0.014, 0.018, 0.005), topMat, T, [s * 0.09, 0.1, 0.152], 1, [0.35, s * 0.35, 0], false); }
    }
  }
  if (o.collarColor && !lod) {
    const cm = M.fabric('weave', o.collarColor, [3, 1]);
    band(T, 0.09, 0.115, 0.075, cm, [0, 0.445, -0.005]).material = cm; T.children[T.children.length - 1].material.side = THREE.DoubleSide;
    ring(T, 0.11, 0.1, 0.011, o.buttons ? gold : cm, [0, 0.482, -0.005]); ring(T, 0.117, 0.108, 0.012, o.buttons ? gold : cm, [0, 0.409, -0.005]);
    if (!o.buttons) for (const s of [-1, 1]) mk(geo('flap', () => new THREE.ConeGeometry(1, 1, 3)), cm, T, [s * 0.05, 0.385, 0.13], [0.04, 0.09, 0.012], [0.35, 0, s * 0.45 + PI], false);
  } else if (o.collarColor) ring(T, 0.15, 0.15, 0.03, M.lodMat(o.collarColor), [0, 0.43, 0]);
  if (o.kerchief) {
    const km = M.fabric('silk', o.kerchief, [1, 1], { roughness: 0.4, sheen: 1 });
    if (o.fleece) { ring(T, 0.155, 0.14, 0.038, M.fabric('wool', o.fleece, [3, 1]), [0, 0.405, 0.0]); }
    const b = band(T, 0.1, 0.165, 0.08, km, [0, 0.44, 0]); b.material = km; km.side = THREE.DoubleSide;
    ring(T, 0.168, 0.16, 0.027, km, [0, 0.4, 0.0]); ring(T, 0.105, 0.1, 0.022, km, [0, 0.48, 0.0]);
    sph(T, km, [0, 0.37, 0.15], [0.045, 0.045, 0.035]);
    const c = mk(G.cone, km, T, [0, 0.3, 0.155], [0.06, 0.15, 0.025], [0, 0, 0], false); c.quaternion.setFromUnitVectors(up, V(0, -1, 0.5).normalize());
  }
  if (o.zip && !lod) {
    const zm = M.plain(0x2a2420, 0.6), mm = M.plain(0xb9bcc2, 0.25, 0.95);
    for (let i = 0; i < 17; i++) { const y = 0.4 - i * 0.022, z = surf(y)[1] + 0.003; mk(rbox(0.016, 0.014, 0.008, 0.003), i % 2 ? mm : zm, T, [0, y, z], 1, [nrmRot(y) * -1 * 0 + nrmRot(y), 0, 0], false); }
    mk(rbox(0.026, 0.05, 0.012, 0.005), mm, T, [0, 0.17, surf(0.17)[1] + 0.008], 1, [nrmRot(0.17), 0, 0], false);
  }
  if (o.glasses) {
    const gg = new THREE.Group(); gg.position.set(0, 0.34, 0.158); gg.rotation.x = -0.25; T.add(gg);
    const fm = M.glossy(0x2a2024, 0.25, { clearcoat: 1 }), lm = new THREE.MeshPhysicalMaterial({ color: 0xdde8f0, roughness: 0.05, transparent: true, opacity: 0.22, clearcoat: 1 });
    for (const s of [-1, 1]) { mk(geo('gtor', () => new THREE.TorusGeometry(0.05, 0.0085, 8, 28)), fm, gg, [s * 0.062, 0, 0]); mk(geo('glens', () => new THREE.CircleGeometry(0.05, 20)), lm, gg, [s * 0.062, 0, 0]); mk(capG(0.005, 0.07, 3, 6), fm, gg, [s * 0.112, 0.0, -0.035], 1, [PI / 2, 0, 0]); }
    mk(capG(0.006, 0.026, 3, 6), fm, gg, [0, 0.01, 0], 1, [0, 0, PI / 2]);
  }
  if (o.pockets) for (const s of [-1, 1]) {
    const pm = fab('wool', o.pockets, [1, 1]);
    mk(rbox(0.09, 0.07, 0.03, 0.01), pm, T, [s * 0.1, 0.07, 0.15], 1, [0.3, s * 0.3, 0], false);
    if (!lod) mk(rbox(0.09, 0.02, 0.034, 0.006), M.fabric('wool', darken(o.pockets, 0.85), [1, 1]), T, [s * 0.1, 0.095, 0.158], 1, [0.3, s * 0.3, 0], false);
  }
  if (o.vest && !lod) { /* зарезервировано */ }

  // шея и голова
  const N = new THREE.Group(); N.position.set(0, 0.46, 0); T.add(N); C.neck = N;
  if (!lod) mk(capG(0.07, 0.06, 4, 12), skinB, N, [0, 0.02, 0], 1, [0, 0, 0], false);
  const H = new THREE.Group(); H.position.set(0, 0.3, 0); H.scale.setScalar(o.headS); N.add(H); C.head = H;
  const headG = lod ? G.sphere : geo('headG', () => { // чуть уже к подбородку
    const g = new THREE.SphereGeometry(1, 56, 38), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const k = 1 - 0.2 * y * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 - 0.06 * y * y)); } }
    g.computeVertexNormals(); return g;
  });
  mk(headG, skinH, H, [0, 0, 0], [0.34, 0.33, 0.33], [0, 0, 0], false);
  buildFace(H, C, o, skinH, skinB, lod);
  const Hh = new THREE.Group(); H.add(Hh); C.hairG = Hh; C.sway = [];
  buildHair(Hh, H, C, o, lod);

  // руки
  C.hands = [];
  function arm(side) {
    const S = new THREE.Group(); S.position.set(side * 0.215, 0.38, 0); T.add(S);
    sph(S, sleeveMat, [0, 0, 0], [0.072, 0.072, 0.072]);
    capsule(S, 0.07, 0.15, sleeveMat, -0.15);
    const E = new THREE.Group(); E.position.y = -0.3; S.add(E);
    sph(E, sleeveMat, [0, 0, 0], [0.066, 0.066, 0.066]);
    capsule(E, 0.065, 0.13, sleeveMat, -0.13);
    if (!lod && o.cuffs !== false) ring(E, 0.066, 0.066, 0.015, M.fabric('rib', o.cuffColor ?? darken(sleeveCol, o.sleeveMap ? 1 : 0.9), [3, 1]), [0, -0.235, 0]);
    const { hand, F } = buildHand(E, o, skinB, side, lod);
    C.hands.push({ F, side });
    return { S, E, hand };
  }
  const armL = arm(1), armR = arm(-1);
  C.armL = armL; C.armR = armR; C.legL = legL; C.legR = legR;

  const anchor = new THREE.Object3D(); anchor.position.set(0, 0.44, -0.07); T.add(anchor); C.neckAnchor = anchor;
  const anchor2 = new THREE.Object3D(); anchor2.position.set(0.03, 0.34, -0.1); T.add(anchor2); C.neckAnchor2 = anchor2;
  C.right = new THREE.Object3D(); T.add(C.right); C.right.position.set(1, 0.4, 0);

  root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
  H.traverse(m => { if (m.isMesh) m.castShadow = false; });

  // ---------- поза ----------
  let bootsState = null;
  C.setBoots = function (on) {
    if (on === bootsState) return; bootsState = on;
    for (const lg of [legL, legR]) {
      lg.sh.material = on ? shinMat : skinB;
      lg.foot.userData.shoeG.visible = on; lg.foot.userData.sock.visible = !on;
    }
  };
  C.reset = function () {
    C.p = { walk: 0, amt: 0, sit: 0, aL: null, aR: null, hx: 0, hy: 0, hz: 0, tx: 0, ty: 0, tz: 0, bounce: 0, sq: 1, look: [0, 0], blink: -1, brow: [0, 0], smile: 0.5, open: 0, hand: 0, lg: null, lgL: null, lgR: null, hipY: null, boots: true };
    root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.visible = true; root.scale.setScalar(1); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
  };
  C.reset();
  C.apply = function (t) {
    const p = C.p, seed = o.seed;
    const s = Math.sin(p.walk), c = Math.cos(p.walk), A = p.amt;
    const la = s * 0.75 * A;
    const sit = p.sit;
    const swingL = la, swingR = -la;
    legL.L.rotation.x = lerp(-swingL, -PI / 2 + 0.05, sit); legR.L.rotation.x = lerp(-swingR, -PI / 2 + 0.05, sit);
    legL.L.rotation.z = sit * 0.06; legR.L.rotation.z = -sit * 0.06;
    legL.K.rotation.x = lerp(Math.max(0, c) * 0.9 * A, PI / 2 - 0.1, sit); legR.K.rotation.x = lerp(Math.max(0, -c) * 0.9 * A, PI / 2 - 0.1, sit);
    if (p.lg) { for (const lg of [legL, legR]) { lg.L.rotation.x = p.lg[0]; lg.K.rotation.x = p.lg[1]; } }
    if (p.lgL) { legL.L.rotation.x = p.lgL[0]; legL.K.rotation.x = p.lgL[1]; }
    if (p.lgR) { legR.L.rotation.x = p.lgR[0]; legR.K.rotation.x = p.lgR[1]; }
    C.setBoots(p.boots);
    hips.position.y = lerp(0.56 + Math.abs(c) * 0.045 * A, 0.63, sit) + p.bounce;
    if (p.hipY !== null) hips.position.y = p.hipY;
    hips.scale.set(1 / Math.sqrt(p.sq), p.sq, 1 / Math.sqrt(p.sq));
    const br = 0.012 * Math.sin(6.283 * 0.35 * t + seed * 3);
    T.rotation.set(p.tx - sit * 0.02, p.ty + s * 0.18 * A, p.tz);
    T.scale.set(1, 1 + br, 1);
    const defL = [-(-la) * 1.0 * 0.9, 0.09 + 0.01 * Math.sin(t * 1.3 + seed), 0.1 + 0.25 * A * (s > 0 ? 0 : 0.3) + sit * 0.3];
    const defR = [-(la) * 1.0 * 0.9, -0.09 - 0.01 * Math.sin(t * 1.3 + seed), 0.1 + 0.25 * A * (s > 0 ? 0.3 : 0) + sit * 0.3];
    const aL = p.aL || defL, aR = p.aR || defR;
    armL.S.rotation.set(aL[0], 0, aL[1]); armL.E.rotation.set(-(aL[2]), 0, aL[3] || 0);
    armR.S.rotation.set(aR[0], 0, aR[1]); armR.E.rotation.set(-(aR[2]), 0, aR[3] || 0);
    if (!lod) { // пальцы: расслабленно, p.hand = сжатие 0..1
      const hd = clamp(p.hand || 0, 0, 1);
      for (const h of C.hands) h.F.forEach((fg, i) => {
        if (fg.thumb) { fg.f.rotation.x = -0.5 - hd * 0.5; fg.k.rotation.x = -0.25 - hd * 0.6; return; }
        const rel = 0.3 + (i % 3) * 0.04; fg.f.rotation.x = -(rel + hd * 1.1); fg.k.rotation.x = -(0.35 + hd * 1.0); fg.f.rotation.z = (i - 1.5) * -0.05 * (1 - hd) * h.side;
      });
    }
    N.rotation.set(0, 0, 0);
    H.rotation.set(p.hx + 0.02 * Math.sin(t * 0.9 + seed), p.hy, p.hz + 0.02 * Math.sin(t * 0.7 + seed * 2));
    // лицо
    let bl = p.blink;
    if (bl < 0) { const ph = (t + seed * 1.37) % 3.4; bl = ph < 0.14 ? Math.sin(PI * ph / 0.14) : 0; }
    for (const E of C.eyes) E.scale.set(1, Math.max(0.08, 1 - bl * 0.92), 1);
    for (const I of C.irises) { if (lod) continue; I.position.x = clamp(p.look[0], -1, 1) * 0.028; I.position.y = clamp(p.look[1], -1, 1) * 0.03; }
    C.brows.forEach(B => { const sd = B.userData.side; B.rotation.z = sd * -p.brow[0]; B.position.y = 0.14 + p.brow[1] * 0.03; });
    const sm = p.smile; C.smileM.scale.set(0.065, 0.065 * (Math.abs(sm) < 0.12 ? 0.12 * (sm < 0 ? -1 : 1) : sm), 0.05);
    C.smileM.visible = p.open < 0.35;
    C.openM.visible = p.open > 0.04; C.openM.scale.set(0.045 + p.open * 0.02, 0.01 + p.open * 0.05, 0.02);
    C.openM.position.y = -0.01 - p.open * 0.02;
    for (const g of C.sway) { g.rotation.z = 0.12 * Math.sin(t * 3 + seed) + p.hy * -0.2; g.rotation.x = 0.1 * Math.sin(t * 2.3 + seed) - p.hx * 0.5; }
  };
  C.setYaw = (dx, dz) => { root.rotation.y = Math.atan2(dx, dz); };
  return C;
}

// ----- character presets -----
export const SKIN = [0xf6d0a8, 0xe9b98d, 0xc98f63, 0xf2c7a0, 0xdca87c];
export function makePrince() {
  return makeChar({ skin: 0xf8d6b0, hair: 0xf2bf45, hairStyle: 'prince', top: 0xf3e6c0, sleeve: 0xf3e6c0, pants: 0xf3e6c0, shorts: true, shinColor: 0xc3392c, shoes: 0xc3392c, shoeKind: 'bootR', eye: 0x4a8fd0, buttons: true, collarColor: 0xe9cf8f, scale: 1.08, headS: 1.08, seed: 3, topFab: 'weave', pantsFab: 'weave', cuffColor: 0xe0d09c, lashes: 1.1, browHex: 0xb98a2c });
}
export function makePilot() {
  return makeChar({ skin: 0xe2b087, hair: 0x5b3b22, hairStyle: 'short', top: 0x7a5b37, sleeve: 0x7a5b37, pants: 0x3b4658, shoes: 0x4a3322, shoeKind: 'boot', eye: 0x4a3322, kerchief: 0xe27b3a, fleece: 0xb89868, zip: true, belt: 0x3a2a1a, scale: 1.32, headS: 0.82, seed: 11, pockets: 0x6a4d2d, blush: false, topFab: 'wool', pantsFab: 'denim', cuffColor: 0x4a3a28 });
}
export function makeTeacher() {
  return makeChar({ skin: 0xf3cba5, hair: 0x7b3a22, hairStyle: 'bun', top: 0x2f8088, sleeve: 0x2f8088, pants: 0x3a3a4a, skirt: 0x2f5560, shoes: 0x2a2a30, shoeKind: 'shoe', eye: 0x5a3a22, scale: 1.3, headS: 0.84, seed: 5, collarColor: 0xf1e6d2, lashes: 1.5, lip: 0xb04a4e, belt: 0x1d3a40, topFab: 'knit', cuffColor: 0xf1e6d2 });
}
export function makeGirlGlasses() {
  return makeChar({ skin: 0xf4cba3, hair: 0x3a2a26, hairStyle: 'bob', top: 0xfafafa, decal: leopardTex(), cardigan: 0xd9c4a2, sleeve: 0x8a6a4a, sleeveMap: stripesTex('#7a5238', '#f5eee2', 7), pants: 0xf09ab5, pantsFab: 'cord', shoes: 0xffffff, shoeKind: 'sneaker', eye: 0x4a3322, glasses: true, seed: 17, scale: 1.0, lashes: 1.4, freckles: true, cuffColor: 0xd9c4a2 });
}
export function makeGirlBraids() {
  return makeChar({ skin: 0xf6d0a8, hair: 0x9b5a2c, hairStyle: 'braids', top: 0xb69ad9, sleeve: 0xb69ad9, pants: 0x3f5f93, pantsFab: 'denim', skirt: 0x4a6fa5, shoes: 0xf2f2f2, shoeKind: 'sneaker', shoeAccent: 0xb69ad9, eye: 0x3a6a4a, seed: 23, scale: 0.97, lashes: 1.4, freckles: true });
}
export function makeBully(i) {
  const cols = [[0x3c5ba8, 0x2e3b57, 0x23221f], [0xa94a3d, 0x3b3f4d, 0xe2c14a]];
  const [t, p, h] = cols[i % 2];
  return makeChar({ skin: [0xe6b48a, 0xd39c72][i % 2], hair: [0x2a2420, 0x8b5a2b][i % 2], hairStyle: 'short', top: t, pants: p, pantsFab: 'denim', shoes: 0x1e1e22, shoeKind: 'sneaker', shoeAccent: 0xe2c14a, eye: 0x3a2a22, seed: 31 + i, scale: 1.05, blush: false, belt: 0x2a2420, cuffColor: darken(t, 0.8) });
}
const TOPS = [0xe85d5d, 0x5aa9e6, 0x7bc67b, 0xf2b84b, 0xb785d9, 0x4fc3c3, 0xff8fb1, 0x8aa1b8];
const HAIRS = [0x2a2420, 0x6b4426, 0xb8803c, 0x1f1a1a, 0x8a3b22, 0xd4a84a];
export function makeKid(i) {
  const r = rng(1000 + i * 77);
  const girl = r() > 0.5;
  return makeChar({ skin: SKIN[(r() * 5) | 0], hair: HAIRS[(r() * 6) | 0], hairStyle: girl ? (r() > 0.5 ? 'cap' : 'bob') : 'short', top: TOPS[(r() * 8) | 0], pants: [0x35405a, 0x4a4a52, 0x55433a][(r() * 3) | 0], shoes: 0xeeeeee, scale: 0.92 + r() * 0.12, seed: 50 + i, lod: true, blush: false });
}
