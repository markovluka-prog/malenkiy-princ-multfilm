import { THREE, G, skyTex, cityTex, sparkTex, rng, smooth } from './lib.js';
import * as P from './pbr_sets.js';
const PI = Math.PI;

// ---------- общие помощники ----------
const SM = (c, o = {}) => P.std(Object.assign({ color: c }, o));
const rough = (c, r = 0.6, o = {}) => P.std(Object.assign({ color: c, roughness: r }, o));
const metal = (c = 0xb8bcc4, r = 0.3, o = {}) => P.std(Object.assign({ color: c, metalness: 1, roughness: r }, o));
const lamp = (c = 0xfff4d8, k = 3.2) => { const m = P.lampMat(c, k); m.userData.noShadow = true; return m; };
const cyl = (B, r, h, m, pos, rot) => B.add(G.cyl, m, pos, [r, h, r], rot || [0, 0, 0]);
const glassMat = (env = 1.5, tint = 0xcfe6ee, op = 0.14) => { const m = P.phys({ color: tint, roughness: 0.03, metalness: 0, transparent: true, opacity: op, env, side: THREE.DoubleSide }); m.depthWrite = false; m.userData.noShadow = true; return m; };
const plane = (w, h, mat, parent, pos, rot, shadow = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; m.castShadow = shadow; parent.add(m); return m; };
function sunShadow(sun, ext, size = 2048, far = 50) { sun.castShadow = true; sun.shadow.mapSize.set(size, size); const sc = sun.shadow.camera; sc.left = -ext[0]; sc.right = ext[0]; sc.top = ext[1]; sc.bottom = -ext[1]; sc.near = 1; sc.far = far; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3; }

// плинтус по периметру прямоугольной комнаты (внутренние грани стен)
function baseboards(B, m, x0, x1, z0, z1, y = 0.07, h = 0.14, skip = {}) {
  const t = 0.03; const w = x1 - x0, d = z1 - z0;
  if (!skip.back) B.box(w, h, t, m, [(x0 + x1) / 2, y, z1 - t / 2], [0, 0, 0], 0.008);
  if (!skip.front) B.box(w, h, t, m, [(x0 + x1) / 2, y, z0 + t / 2], [0, 0, 0], 0.008);
  if (!skip.left) B.box(t, h, d, m, [x0 + t / 2, y, (z0 + z1) / 2], [0, 0, 0], 0.008);
  if (!skip.right) B.box(t, h, d, m, [x1 - t / 2, y, (z0 + z1) / 2], [0, 0, 0], 0.008);
}
function leafCluster(B, m, cx, cy, cz, R, rr, n = 9, sy = 0.8) { // куст из ярких эллипсоидов
  for (let i = 0; i < n; i++) { const a = rr() * 6.283, e = rr() * 0.9, r = R * (0.45 + rr() * 0.55); B.add(G.sphere, m, [cx + Math.cos(a) * r * 0.9, cy + (e - 0.3) * R * sy, cz + Math.sin(a) * r * 0.9], [R * (0.38 + rr() * 0.2), R * (0.22 + rr() * 0.15), R * (0.3 + rr() * 0.15)], [rr() * 1.5, a, rr()]); }
  B.add(G.sphere, m, [cx, cy + 0.05 * R, cz], [R * 0.7, R * 0.55, R * 0.7]);
}
function plant(B, mats, x, z, rr, s = 1) {
  cyl(B, 0.3 * s, 0.5 * s, mats.pot, [x, 0.25 * s, z]); B.add(G.cyl, mats.potRim, [x, 0.5 * s, z], [0.32 * s, 0.05 * s, 0.32 * s]); B.add(G.cyl, mats.soil, [x, 0.49 * s, z], [0.27 * s, 0.03 * s, 0.27 * s]);
  leafCluster(B, mats.leaf, x, 0.9 * s, z, 0.5 * s, rr, 12); leafCluster(B, mats.leaf2, x, 1.0 * s, z, 0.32 * s, rr, 7);
}
function plantMats() { return { pot: rough(0xd8d0c0, 0.55), potRim: rough(0xcfc6b4, 0.5), soil: rough(0x3a2a1e, 0.95), leaf: rough(0x4fa04a, 0.55, { side: THREE.DoubleSide }), leaf2: rough(0x6cbb57, 0.5) }; }
// рюкзак (локальные координаты, фронт к +z)
function backpack(parent, pos, rot, col, matCache) {
  const B = new P.Batch(); const mf = matCache[col] || (matCache[col] = P.tm(P.fabric('pack'), { color: col, tile: 0.25, roughness: 0.85, bumpScale: 0.6 }));
  const strap = matCache.strap || (matCache.strap = rough(0x222226, 0.8)), zip = matCache.zip || (matCache.zip = metal(0xc0c0c0, 0.4));
  B.box(0.32, 0.42, 0.15, mf, [0, 0.21, 0], [0, 0, 0], 0.06); B.box(0.26, 0.2, 0.07, mf, [0, 0.14, 0.1], [0, 0, 0], 0.03);
  B.box(0.3, 0.012, 0.012, zip, [0, 0.31, 0.077], [0, 0, 0], 0.003); B.box(0.04, 0.34, 0.03, strap, [-0.1, 0.22, -0.085], [0, 0, 0], 0.01); B.box(0.04, 0.34, 0.03, strap, [0.1, 0.22, -0.085], [0, 0, 0], 0.01); B.box(0.1, 0.03, 0.03, strap, [0, 0.4, -0.02], [0, 0, 0], 0.01);
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); B.flush(g); parent.add(g); return g;
}

// =================== HALL (stairs-amphitheatre) ===================
export function stepY(z) { // height of walking surface along concrete stairs
  if (z >= -1) return 0;
  const s = Math.min(9, (-1 - z) / 1.1); const i = Math.floor(s); const f = s - i;
  return 0.5 * (i + smooth(Math.min(1, f / 0.25)));
}
export function buildHall() {
  P.setEnv(1.3);
  const g = new THREE.Group(); const h = { g }; const B = new P.Batch(); const r = rng(14); const rp = rng(31);
  const floorM = P.tm(P.tiles('hall', { n: 2, c1: 0xd2c9b9, c2: 0xc9c0b0, checker: false, terrazzo: true, seed: 8 }), { tile: 2.0, roughness: 0.4, bumpScale: 0.5 });
  const concM = P.tm(P.concrete(), { color: 0xcfcfca, tile: 2.0, bumpScale: 1.2 });
  const woodM = P.tm(P.wood('step', 0xd9a86c, { planks: 14, rings: 5, contrast: 0.14, seed: 21, segs: 1, gap: 0.35 }), { tile: 2.4, bumpScale: 0.5 });
  const woodFr = P.tm(P.wood('stepf', 0xcf9d62, { planks: 4, rings: 6, seed: 33 }), { tile: 1.2, bumpScale: 1.0 });
  const nosM = rough(0xe8c690, 0.5); const yellow = rough(0xf2c21b, 0.55, { emissive: 0x3a2c00 });
  const plasterM = P.tm(P.plaster(), { color: 0xf3efe8, tile: 2.5, roughness: 0.9, bumpScale: 0.8 }), plaster2 = P.tm(P.plaster(), { color: 0xeee8dc, tile: 2.5, bumpScale: 0.8 });
  const ceilM = P.tm(P.plaster(), { color: 0xf0eeea, tile: 3, emissive: 0xece8e0, emissiveIntensity: 0.3 });
  const railM = metal(0x1d1d20, 0.35, { metalness: 0.7 }), trim = rough(0x3d2a1e, 0.5);
  const baseM = rough(0xd8d2c6, 0.55);
  const black = rough(0x151518, 0.45, { metalness: 0.6 });
  // floor
  B.box(16, 0.2, 26, floorM, [0, -0.1, 3], [0, 0, 0], 0.02);
  // concrete + wooden steps
  for (let i = 0; i < 9; i++) {
    const top = (i + 1) * 0.5, zc = -1.55 - i * 1.1;
    B.box(4.2, top, 1.1, concM, [-3.5, top / 2, zc], [0, 0, 0], 0.025);
    B.box(6.8, top, 1.1, woodM, [2.2, top / 2, zc], [0, 0, 0], 0.025);
    B.box(6.8, 0.05, 0.07, nosM, [2.2, top + 0.0, zc + 0.52], [0, 0, 0], 0.012);
    B.box(6.8, 0.012, 1.1, woodM, [2.2, top + 0.003, zc], [0, 0, 0], 0.003);
    B.box(4.0, 0.026, 0.14, yellow, [-3.5, top + 0.003, zc + 0.46], [0, 0, 0], 0.01);
    for (let k = 0; k < 8; k++) B.box(0.02, 0.012, 0.1, rough(0xb59a0a, 0.6), [-5.3 + k * 0.5, top + 0.018, zc + 0.46], [0, 0, 0], 0.003);
    B.box(0.02, 0.01, 1.1, rough(0x6e4a28, 0.8), [-0.0 + 0, top + 0.008, zc], [0, 0, 0], 0.002);
  }
  // cushions (мягкие, со швами и пуговицей)
  const cu = P.cushionTex();
  const mGreen = P.tm(cu, { color: 0xb0d646, roughness: 0.92, bumpScale: 1.4 }), mOr = P.tm(cu, { color: 0xf5923a, roughness: 0.92, bumpScale: 1.4 });
  for (let i = 1; i < 9; i += 1) for (let k = 0; k < 2; k++) {
    if (r() > 0.75) continue;
    const top = (i + 1) * 0.5, zc = -1.55 - i * 1.1; const isG = r() > 0.5;
    B.add(P.rbox(1.3, 0.2, 0.85, 0.08, 5), isG ? mGreen : mOr, [0 + k * 3.2 + r() * 1.6 + 0.2, top + 0.1, zc + 0.05], 1, [0, (r() - 0.5) * 0.3, 0]);
  }
  // landing + back wall + class door
  B.box(12.4, 9, 0.3, plasterM, [0, 4.5, -11.3], [0, 0, 0], 0.02);
  B.box(4, 0.1, 1.5, concM, [-3.5, 4.5, -10.6], [0, 0, 0], 0.01);
  baseboards(B, baseM, -6.2, 6.15, -11.15, 9.65, 0.07, 0.14, { right: true });
  // дверь в класс (на площадке)
  const dw = P.tm(P.wood('cdoor', 0xc9783a, { planks: 5, rings: 7, seed: 41 }), { tile: 1.6, bumpScale: 0.8 });
  B.box(1.6, 2.4, 0.12, dw, [-3.5, 4.5 + 1.25, -11.1], [0, 0, 0], 0.03);
  B.box(1.85, 0.1, 0.16, trim, [-3.5, 4.5 + 2.5, -11.08], [0, 0, 0], 0.01); for (const s of [-1, 1]) B.box(0.1, 2.55, 0.16, trim, [-3.5 + s * 0.88, 4.5 + 1.27, -11.08], [0, 0, 0], 0.01);
  for (const dy of [0.6, 1.75]) B.box(1.2, 0.8 + dy * 0.0, 0.02, dw, [-3.5, 4.5 + 0.6 + dy, -11.03], [0, 0, 0], 0.01);
  B.box(0.4, 0.8, 0.05, glassMat(1.2, 0x9fd6e8, 0.55), [-3.5, 4.5 + 1.8, -11.04], [0, 0, 0], 0.02);
  B.box(0.06, 0.06, 0.1, metal(0xc8c8cc, 0.25), [-3.0, 4.5 + 1.2, -11.0], [0, 0, 0], 0.02); B.box(0.18, 0.025, 0.025, metal(0xc8c8cc, 0.25), [-2.93, 4.5 + 1.2, -10.96], [0, 0, 0], 0.01);
  B.box(0.5, 0.14, 0.03, SM(0x1f7a3a, { emissive: 0x2cc060, emissiveIntensity: 1.5, roughness: 0.5 }), [-3.5, 4.5 + 2.75, -11.1], [0, 0, 0], 0.01); // exit
  // left wall
  B.box(0.3, 9, 26, plaster2, [-6.35, 4.5, 3], [0, 0, 0], 0.02);
  // постеры
  { const ps = P.poster(1), ps2 = P.poster(3);
    for (const [z, t, c] of [[5.2, ps, 0x7fc0d6], [3.9, ps2, 0xf2a03d]]) { const fr = SM(0x2b2b30, { roughness: 0.4 }); B.box(0.045, 1.46, 0.96, fr, [-6.18, 3.3, z], [0, 0, 0], 0.01); h['_p' + z] = [t, z]; }
    for (const [t, z] of [[ps, 5.2], [ps2, 3.9]]) plane(0.9, 1.4, P.std({ map: t.map, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g, [-6.135, 3.3, z], [0, PI / 2, 0]); }
  // огнетушитель + розетки + стенд
  B.add(G.cyl, rough(0xc0261e, 0.35, { metalness: 0.3 }), [-6.0, 1.0, 7.2], [0.09, 0.5, 0.09]); B.add(G.sphere, rough(0xc0261e, 0.35), [-6.0, 1.27, 7.2], [0.09, 0.07, 0.09]); B.add(G.cyl, black, [-6.0, 1.3, 7.2], [0.025, 0.08, 0.025]);
  B.box(0.02, 0.06, 0.2, black, [-6.1, 1.28, 7.28], [0, 0, 0], 0.005);
  for (const z of [-2, 7.5, 0.5]) { B.box(0.012, 0.11, 0.11, rough(0xf0eee8, 0.4), [-6.19, 0.5, z], [0, 0, 0], 0.004); B.box(0.006, 0.012, 0.018, black, [-6.19, 0.52, z - 0.02], [0, 0, 0], 0.001); B.box(0.006, 0.012, 0.018, black, [-6.19, 0.52, z + 0.02], [0, 0, 0], 0.001); }
  // railing
  const x0 = -5.55;
  for (let i = 0; i <= 9; i++) { const z = -1 - i * 1.1, y = i * 0.5; cyl(B, 0.03, 1.0, railM, [x0, y + 0.5, z]); B.add(G.cyl, railM, [x0, y + 0.03, z], [0.055, 0.03, 0.055]); }
  const dz = -9.9, dy = 4.5; const len = Math.hypot(dz, dy);
  B.add(G.cyl, railM, [x0, 3.25, -1 + dz / 2], [0.038, len, 0.038], [Math.atan2(dz, dy), 0, 0]);
  B.add(G.cyl, railM, [x0, 2.75, -1 + dz / 2], [0.02, len, 0.02], [Math.atan2(dz, dy), 0, 0]);
  for (let z = 6; z > -1; z -= 1.15) { cyl(B, 0.03, 1.0, railM, [x0, 0.5, z]); B.add(G.cyl, railM, [x0, 0.03, z], [0.055, 0.03, 0.055]); }
  B.add(G.cyl, railM, [x0, 1.0, 2.5], [0.038, 7.0, 0.038], [PI / 2, 0, 0]); B.add(G.cyl, railM, [x0, 0.5, 2.5], [0.02, 7.0, 0.02], [PI / 2, 0, 0]);
  // right glass wall: рамы + стекло
  const glass = glassMat(1.6, 0xd6ecf2, 0.1);
  plane(26, 9, glass, g, [6.3, 4.5, 3], [0, -PI / 2, 0]);
  for (let z = -11; z <= 12; z += 2.2) B.box(0.14, 9, 0.14, black, [6.25, 4.5, z], [0, 0, 0], 0.01);
  for (const y of [2.2, 5.0, 7.6]) B.box(0.14, 0.14, 26, black, [6.25, y, 3], [0, 0, 0], 0.01);
  B.box(0.3, 0.05, 26, rough(0xdcd6ca, 0.4), [6.3, 0.03, 3], [0, 0, 0], 0.01);
  plane(40, 20, new THREE.MeshBasicMaterial({ map: skyTex('#79b6ea', '#e8f3ff'), toneMapped: false }), g, [11, 6, 2], [0, -PI / 2, 0]);
  // ceiling & lamps
  B.box(14, 0.3, 28, ceilM, [0, 8.7, 2], [0, 0, 0], 0.02);
  const lampM = lamp(0xfff4dc, 4.2), bezel = rough(0xe8e8e8, 0.4), cable = rough(0x222222, 0.6);
  for (let i = 0; i < 12; i++) {
    const x = -5 + r() * 10, z = -9 + r() * 17, rr = 0.35 + r() * 0.65;
    if (r() > 0.5) { B.add(G.cyl, bezel, [x, 8.52, z], [rr * 1.1, 0.05, rr * 1.1]); B.add(G.cyl, lampM, [x, 8.49, z], [rr * 0.96, 0.06, rr * 0.96]); }
    else { const y = 6 + r() * 2; cyl(B, 0.012, 8.5 - y, cable, [x, (8.5 + y) / 2, z]); B.add(G.cyl, bezel, [x, y + 0.04, z], [rr * 1.05, 0.04, rr * 1.05]); B.add(G.cyl, lampM, [x, y, z], [rr, 0.07, rr]); }
  }
  // вентиляционный короб вдоль потолка + решётки
  B.add(G.cyl, metal(0xc9cdd2, 0.45), [-5.6, 8.2, 2], [0.28, 26, 0.28], [PI / 2, 0, 0]);
  for (let z = -9; z < 12; z += 3) B.box(0.62, 0.05, 0.1, metal(0x9aa0a8, 0.4), [-5.6, 8.2, z], [0, 0, 0], 0.01);
  // front wall with door gap
  B.box(4.7, 9, 0.3, plasterM, [-3.85, 4.5, 9.8], [0, 0, 0], 0.02);
  B.box(4.7, 9, 0.3, plasterM, [3.85, 4.5, 9.8], [0, 0, 0], 0.02);
  B.box(3.0, 5.7, 0.3, plasterM, [0, 6.15, 9.8], [0, 0, 0], 0.02);
  B.box(0.16, 3.4, 0.4, trim, [-1.4, 1.7, 9.8], [0, 0, 0], 0.02); B.box(0.16, 3.4, 0.4, trim, [1.4, 1.7, 9.8], [0, 0, 0], 0.02); B.box(3.0, 0.16, 0.4, trim, [0, 3.45, 9.8], [0, 0, 0], 0.02);
  B.flush(g);
  // door (анимируется)
  const dg = new THREE.Group(); dg.position.set(1.3, 0, 9.8); g.add(dg); h.door = dg;
  { const D = new P.Batch(); const dwm = P.tm(P.wood('door', 0x7b573b, { planks: 6, rings: 6, seed: 51 }), { tile: 1.6, bumpScale: 0.7 });
    D.box(2.55, 3.3, 0.14, dwm, [-1.27, 1.65, 0], [0, 0, 0], 0.03);
    for (const [py, ph] of [[0.9, 1.1], [2.4, 1.0]]) { D.box(1.8, ph, 0.04, dwm, [-1.27, py, 0.09], [0, 0, 0], 0.03); D.box(1.8, ph, 0.04, dwm, [-1.27, py, -0.09], [0, 0, 0], 0.03); }
    D.box(0.1, 0.6, 0.1, metal(0xc8c8cc, 0.22), [-2.3, 1.5, 0.15], [0, 0, 0], 0.03); D.box(0.1, 0.1, 0.18, metal(0xc8c8cc, 0.22), [-2.3, 1.5, 0.06], [0, 0, 0], 0.03);
    for (const y of [0.5, 1.65, 2.8]) D.add(G.cyl, metal(0x555560, 0.35), [0.0, y, 0], [0.04, 0.16, 0.04]);
    D.flush(dg); }
  // outside: bright
  plane(24, 14, new THREE.MeshBasicMaterial({ map: skyTex('#bfe3ff', '#fff6dc'), toneMapped: false }), g, [0, 6, 14], [0, PI, 0]);
  { const B2 = new P.Batch(); B2.box(14, 0.2, 6, P.tm(P.concrete(), { color: 0xd6d0c4, tile: 2 }), [0, -0.1, 13], [0, 0, 0], 0.02); B2.flush(g); }
  h.doorLight = new THREE.PointLight(0xfff1d0, 0, 22, 1.5); h.doorLight.position.set(0, 3, 11); g.add(h.doorLight);
  // bell on left wall
  const bell = new THREE.Group(); bell.position.set(-6.1, 5.6, 2.5); g.add(bell); h.bell = bell;
  { const Bb = new P.Batch(); Bb.add(G.cyl, P.phys({ color: 0xd8442f, roughness: 0.28, metalness: 0.5, clearcoat: 0.6 }), [0, 0, 0], [0.32, 0.18, 0.32], [0, 0, PI / 2]); Bb.add(G.sphere, metal(0xe8c04a, 0.3), [0.14, 0, 0], [0.12, 0.2, 0.2]); Bb.add(G.cyl, black, [-0.1, 0, 0], [0.34, 0.03, 0.34], [0, 0, PI / 2]); Bb.flush(bell); }
  h.rings = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 36), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, toneMapped: false })); m.rotation.y = PI / 2; m.position.x = 0.3; bell.add(m); h.rings.push(m); }
  // potted plants + рюкзаки на ступенях
  { const B3 = new P.Batch(); const pm = plantMats(); for (const [x, z] of [[-5, 7], [5, 8], [4.8, -0.5]]) plant(B3, pm, x, z, rp); B3.flush(g);
    const mc = {}; backpack(g, [5.25, 2.0, -5.0 - 0.0], [0, 0.5, 0], 0x2f6fb5, mc); backpack(g, [5.1, 3.0, -7.2], [0, -0.4, 0], 0xd34b3a, mc);
    // тетради на ступенях
    const B4 = new P.Batch(); for (const [x, y, z, c, a] of [[4.2, 2.0, -5.3, 0x3b6ea5, 0.3], [4.45, 2.012, -5.25, 0xe8b53c, -0.2], [1.2, 3.0, -7.6, 0x5fa05f, 0.7]]) B4.box(0.21, 0.015, 0.3, rough(c, 0.6), [x, y + 0.01, z], [0, a, 0], 0.004); B4.flush(g); }
  // lighting
  h.hemi = new THREE.HemisphereLight(0xf0f5ff, 0xf4ecdc, 0.75); g.add(h.hemi);
  h.sun = new THREE.DirectionalLight(0xfff0dc, 4.2); h.sun.position.set(14, 14, -2); h.sun.target.position.set(0, 0, -2); g.add(h.sun, h.sun.target);
  sunShadow(h.sun, [14, 12], 4096, 50);
  h.key = new THREE.DirectionalLight(0xfff6ea, 1.9); h.key.position.set(-4, 10, -16); h.key.target.position.set(0, 2, 6); g.add(h.key, h.key.target);
  h.bg = 0xcfe3f4; h.fog = null;
  return h;
}

// =================== CHAIR ===================
const chairMats = {};
export function chairModel(col = 0xf07a22) {
  const env = P.getEnv(); const key = col + '|' + env;
  if (!chairMats[key]) chairMats[key] = { pl: P.phys({ color: col, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4, env }), mt: metal(0x2a2a2e, 0.4, { metalness: 0.8, env }), rb: rough(0x151515, 0.9, { env }) };
  const M = chairMats[key];
  const outer = new THREE.Group(); const inner = new THREE.Group(); inner.position.z = 0.25; outer.add(inner); // pivot at back legs
  const B = new P.Batch();
  B.add(P.rbox(0.52, 0.06, 0.52, 0.025, 3), M.pl, [0, 0.48, 0]);
  B.add(P.rbox(0.5, 0.28, 0.05, 0.02, 3), M.pl, [0, 0.75, -0.25], 1, [0.1, 0, 0]);
  B.add(P.rbox(0.44, 0.035, 0.45, 0.01, 2), M.pl, [0, 0.445, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(B, 0.018, 0.46, M.mt, [sx * 0.22, 0.23, sz * 0.22]); cyl(B, 0.022, 0.025, M.rb, [sx * 0.22, 0.0125, sz * 0.22]); }
  B.box(0.44, 0.02, 0.02, M.mt, [0, 0.2, -0.22], [0, 0, 0], 0.005); B.box(0.44, 0.02, 0.02, M.mt, [0, 0.2, 0.22], [0, 0, 0], 0.005);
  for (const sx of [-1, 1]) B.box(0.02, 0.02, 0.44, M.mt, [sx * 0.22, 0.2, 0], [0, 0, 0], 0.005);
  B.flush(inner);
  return { outer, inner };
}

// =================== CLASSROOM ===================
export function buildClass() {
  P.setEnv(1.1);
  const g = new THREE.Group(); const h = { g, chairs: {}, rows: [-2.6, -1.0, 0.6], cols: [-3.4, 0, 3.4] };
  const B = new P.Batch(); const r = rng(3); const rq = rng(77);
  const floorM = P.tm(P.wood('clsfloor', 0xe0c196, { planks: 10, rings: 7, contrast: 0.18, seed: 61 }), { tile: 2.4, roughness: 0.5, bumpScale: 0.8 });
  const pl = P.plaster(); const peach = P.tm(pl, { color: 0xf8e6c8, tile: 2.5, bumpScale: 0.7 }), peach2 = P.tm(pl, { color: 0xf7dab4, tile: 2.5, bumpScale: 0.7 }), ceilM = P.tm(pl, { color: 0xf6f3ee, tile: 3, emissive: 0xece8e0, emissiveIntensity: 0.28 }), winWall = P.tm(pl, { color: 0xf8e6c8, tile: 2.5 });
  const baseM = rough(0xb98b57, 0.5), white = rough(0xffffff, 0.35), whiteM = rough(0xf2efe8, 0.4);
  B.box(13.4, 0.2, 14.4, floorM, [0, -0.1, -0.2], [0, 0, 0], 0.02);
  B.box(13.4, 4.4, 0.3, peach, [0, 2.1, 6.7], [0, 0, 0], 0.02);
  B.box(13.4, 4.4, 0.3, peach, [0, 2.1, -7.2], [0, 0, 0], 0.02);
  B.box(0.3, 4.4, 14.4, peach2, [-6.7, 2.1, -0.2], [0, 0, 0], 0.02);
  B.box(13.4, 0.3, 14.4, ceilM, [0, 4.35, -0.2], [0, 0, 0], 0.02);
  baseboards(B, baseM, -6.55, 6.55, -7.05, 6.55, 0.07, 0.14);
  // крепёж потолка: карниз
  baseboards(B, rough(0xf4f0e8, 0.5), -6.55, 6.55, -7.05, 6.55, 4.14, 0.1);
  // right wall with windows
  B.box(0.3, 1.0, 14.4, winWall, [6.7, 0.5, -0.2], [0, 0, 0], 0.01);
  B.box(0.3, 0.9, 14.4, winWall, [6.7, 3.95, -0.2], [0, 0, 0], 0.01);
  for (let i = 0; i < 4; i++) { const zz = [-6.9, -2.1, 2.1, 6.3][i]; if (i === 0 || i === 3) B.box(0.3, 2.6, 1.2, winWall, [6.7, 2.3, zz > 0 ? 6.1 : -6.6], [0, 0, 0], 0.01); else B.box(0.3, 2.6, 1.0, winWall, [6.7, 2.3, zz], [0, 0, 0], 0.01); }
  plane(16, 3, new THREE.MeshBasicMaterial({ map: skyTex('#6ab4f0', '#d8efff'), toneMapped: false }), g, [7.4, 2.3, 0], [0, -PI / 2, 0]);
  const gl = glassMat(1.4, 0xd8ecf4, 0.1);
  for (const [a, b] of [[-6.0, -2.6], [-1.6, 1.6], [2.6, 5.5]]) plane(b - a, 2.5, gl, g, [6.5, 2.25, (a + b) / 2], [0, -PI / 2, 0]);
  const pvc = rough(0xfafafa, 0.28);
  for (const z of [-4.2, 0, 4.2, -2.1, 2.1]) B.box(0.1, 2.6, 0.08, pvc, [6.55, 2.3, z], [0, 0, 0], 0.012);
  for (const y of [1.0, 3.6, 2.3]) B.box(0.1, 0.07, 12.4, pvc, [6.55, y, 0], [0, 0, 0], 0.012);
  for (const [a, b] of [[-6.0, -2.6], [-1.6, 1.6], [2.6, 5.5]]) { B.box(0.14, 0.05, b - a, pvc, [6.48, 1.03, (a + b) / 2], [0, 0, 0], 0.01); B.box(0.14, 0.05, b - a, pvc, [6.48, 3.52, (a + b) / 2], [0, 0, 0], 0.01); }
  // ручки окон
  for (const z of [-4.2, 0, 4.2]) { B.box(0.05, 0.12, 0.025, metal(0xdddddd, 0.3), [6.47, 2.25, z + 0.07], [0, 0, 0], 0.008); }
  B.box(0.5, 0.06, 12.8, rough(0xf4efe6, 0.45), [6.45, 1.0, 0], [0, 0, 0], 0.01);
  // радиаторы под окнами
  for (const zc of [-4.3, 0, 4.3]) { const rm = rough(0xf8f8f6, 0.35); B.box(0.07, 0.52, 2.4, rm, [6.38, 0.52, zc], [0, 0, 0], 0.01); for (let k = 0; k < 14; k++) B.box(0.1, 0.5, 0.012, rm, [6.34, 0.52, zc - 1.1 + k * 0.17], [0, 0, 0], 0.004); B.box(0.1, 0.03, 2.5, rm, [6.36, 0.8, zc], [0, 0, 0], 0.008); }
  // плантеры на подоконнике
  { const pm = plantMats(); for (const [z, c] of [[-3.5, 0x58a65a], [1.2, 0x6bbf6e], [5, 0x4e9c58]]) { cyl(B, 0.16, 0.25, pm.pot, [6.3, 1.15, z]); B.add(G.cyl, pm.soil, [6.3, 1.27, z], [0.14, 0.02, 0.14]); const lm = rough(c, 0.5, { side: THREE.DoubleSide }); leafCluster(B, lm, 6.3, 1.5, z, 0.3, rq, 9, 1.0); } }
  // жалюзи-ролло (приподняты): коробы сверху
  for (const [a, b] of [[-6.0, -2.6], [-1.6, 1.6], [2.6, 5.5]]) B.box(0.1, 0.1, b - a, rough(0xe8e4da, 0.5), [6.45, 3.42, (a + b) / 2], [0, 0, 0], 0.02);
  // шкафчики на левой стене
  const cabCols = [0xf0a35a, 0xf6c38a, 0xe8e0d0, 0xf08a3a]; const hnd = metal(0xd8d8dc, 0.3), seam = rough(0x6a4a30, 0.7), cabM = {};
  for (let i = 0; i < 12; i++) {
    const z = -5.6 + i * 0.95; const ci = (r() * 4) | 0; const c = cabCols[ci]; const m = cabM[c] || (cabM[c] = P.tm(P.laminate('cab' + ci, c, 8 + ci), { tile: 0.8, roughness: 0.5, bumpScale: 0.6 }));
    B.box(0.5, 1.2, 0.85, m, [-6.3, 0.62, z], [0, 0, 0], 0.025); B.box(0.5, 1.0, 0.85, m, [-6.3, 1.95, z], [0, 0, 0], 0.025);
    B.box(0.012, 1.1, 0.78, m, [-6.045, 0.62, z], [0, 0, 0], 0.01); B.box(0.012, 0.9, 0.78, m, [-6.045, 1.95, z], [0, 0, 0], 0.01);
    for (const y of [0.62, 1.95]) B.box(0.02, y < 1 ? 0.2 : 0.16, 0.025, hnd, [-6.03, y + (y < 1 ? 0.3 : -0.3), z + 0.3], [0, 0, 0], 0.008);
    B.box(0.006, 1.2, 0.004, seam, [-6.05, 0.62, z + 0.43], [0, 0, 0], 0.001); B.box(0.006, 0.004, 0.84, seam, [-6.05, 1.24, z], [0, 0, 0], 0.001);
  }
  // постеры
  for (let i = 0; i < 4; i++) { const t = P.poster(i); const z = -4.6 + i * 2.4; plane(0.9, 1.2, P.std({ map: t.map, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g, [-6.512, 3.3, z], [0, PI / 2, 0]); B.box(0.02, 1.26, 0.96, rough(0x2b2b30, 0.45), [-6.54, 3.3, z], [0, 0, 0], 0.006); }
  for (let i = 0; i < 3; i++) { const t = P.poster(i + 1); plane(1.0, 1.4, P.std({ map: t.map, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g, [-4 + i * 4, 2.6, 6.512], [0, PI, 0]); B.box(1.06, 1.46, 0.02, rough(0x2b2b30, 0.45), [-4 + i * 4, 2.6, 6.54], [0, 0, 0], 0.006); }
  // выключатели и розетки
  for (const [x, z] of [[-3, 6.52], [3, 6.52], [5.5, 6.52]]) { B.box(0.11, 0.11, 0.012, whiteM, [x, 0.3, z - 0.0], [0, 0, 0], 0.004); B.box(0.012, 0.014, 0.006, rough(0x222222), [x - 0.02, 0.31, z - 0.008], [0, 0, 0], 0.001); B.box(0.012, 0.014, 0.006, rough(0x222222), [x + 0.02, 0.31, z - 0.008], [0, 0, 0], 0.001); }
  B.box(0.08, 0.12, 0.012, whiteM, [-6.0, 1.35, -7.04], [0, 0, 0], 0.004);
  // часы над доской
  { B.add(G.cyl, rough(0xf8f8f6, 0.4), [3.8, 3.5, -7.0], [0.25, 0.04, 0.25], [PI / 2, 0, 0]); B.add(G.cyl, rough(0x222226, 0.4), [3.8, 3.5, -6.975], [0.22, 0.01, 0.22], [PI / 2, 0, 0]); B.box(0.015, 0.16, 0.01, rough(0xf4f4f4), [3.8, 3.54, -6.97]); B.box(0.012, 0.1, 0.01, rough(0xf4f4f4), [3.85, 3.5, -6.97], [0, 0, -1.1]); }
  // board (рама + лоток + мел)
  const frameW = P.tm(P.wood('boardfr', 0xb98b57, { planks: 3, rings: 5, seed: 71 }), { tile: 1.2, bumpScale: 0.8 });
  B.box(5.6, 2.1, 0.12, frameW, [0, 2.0, -7.0], [0, 0, 0], 0.03);
  B.box(5.7, 0.08, 0.2, frameW, [0, 0.93, -6.93], [0, 0, 0], 0.012);
  B.box(0.18, 0.025, 0.07, rough(0xf6f3ea, 0.9), [-1.5, 0.99, -6.9], [0, 0, 0.2], 0.008); B.box(0.15, 0.022, 0.06, rough(0xe0e0a0, 0.9), [-1.25, 0.99, -6.9], [0, 0.6, 0], 0.008); B.box(0.2, 0.05, 0.08, rough(0x3a3a3a, 0.95), [1.8, 1.01, -6.9], [0, 0.1, 0], 0.012);
  h.boardCanvas = document.createElement('canvas'); h.boardCanvas.width = 1024; h.boardCanvas.height = 380;
  h.boardTex = new THREE.CanvasTexture(h.boardCanvas); h.boardTex.colorSpace = THREE.SRGBColorSpace; h.boardTex.anisotropy = 8;
  const boardM = P.std({ map: h.boardTex, bumpMap: h.boardTex, bumpScale: 0.6, roughness: 0.88, metalness: 0, env: 0.3 });
  plane(5.3, 1.9, boardM, g, [0, 2.0, -6.93], [0, 0, 0]);
  h.drawBoard = (p, title) => {
    const c = h.boardCanvas, x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#355f4d'); gr.addColorStop(1, '#2b5242'); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 30; i++) x.fillRect((i * 97) % 1000, (i * 53) % 360, 160, 24);
    x.fillStyle = 'rgba(230,240,230,0.035)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse((i * 211) % 1024, (i * 131) % 380, 160, 30, 0.3 * i, 0, 7); x.fill(); }
    if (p > 0) { const s = '5 яблок − 2 яблока = ?'; x.font = 'bold 96px "Comic Sans MS","Marker Felt","Chalkboard SE",Arial'; x.fillStyle = '#f7f3e6'; x.textBaseline = 'middle'; const w = x.measureText(s).width; x.save(); x.beginPath(); x.rect(0, 0, 70 + (w + 20) * p, 400); x.clip(); x.fillText(s, 70, 150); x.restore();
      if (p > 0.6) { x.strokeStyle = '#f7f3e6'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { const cx = 120 + i * 90, cy = 290; x.beginPath(); x.arc(cx, cy, 26, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx, cy - 26); x.lineTo(cx + 6, cy - 40); x.stroke(); } } }
    h.boardTex.needsUpdate = true;
  };
  h.drawBoard(0);
  // teacher desk
  const deskW = P.tm(P.wood('tdesk', 0xa8744a, { planks: 3, rings: 8, seed: 81 }), { tile: 1.0, bumpScale: 0.6, roughness: 0.55 });
  B.box(1.8, 0.06, 0.8, deskW, [-4.6, 0.8, -5.5], [0, 0, 0], 0.012); for (const sx of [-1, 1]) B.box(0.08, 0.8, 0.7, deskW, [-4.6 + sx * 0.8, 0.4, -5.5], [0, 0, 0], 0.008);
  B.box(1.5, 0.5, 0.02, deskW, [-4.6, 0.55, -5.82], [0, 0, 0], 0.005); B.box(0.5, 0.15, 0.62, deskW, [-4.2, 0.65, -5.5], [0, 0, 0], 0.008); B.box(0.1, 0.02, 0.02, metal(0xd0d0d4, 0.3), [-4.2, 0.65, -5.17], [0, 0, 0], 0.005);
  { const lg = metal(0x8a8f99, 0.3, { metalness: 0.9 }); B.box(0.5, 0.03, 0.35, lg, [-4.4, 0.85, -5.5], [0, 0, 0], 0.01); B.box(0.5, 0.3, 0.02, lg, [-4.4, 1.0, -5.65], [-0.2, 0, 0], 0.01);
    B.box(0.46, 0.26, 0.004, SM(0x0c1722, { emissive: 0x3a6a9a, emissiveIntensity: 0.9, roughness: 0.2 }), [-4.4, 1.0, -5.64], [-0.2, 0, 0], 0.001); }
  B.add(G.cyl, rough(0xf4f1ea, 0.25), [-5.1, 0.88, -5.55], [0.045, 0.09, 0.045]);
  for (let k = 0; k < 3; k++) B.box(0.3, 0.03, 0.22, rough([0x8b3a2e, 0x2e5a8b, 0x3a7a4a][k], 0.6), [-5.4, 0.84 + k * 0.03, -5.4], [0, 0.1 * k, 0], 0.005);
  B.box(0.21, 0.012, 0.3, rough(0xfffdf0, 0.8), [-4.95, 0.836, -5.3], [0, 0.2, 0], 0.002);
  h.tchair = chairModel(0x5a6a7a); h.tchair.outer.position.set(-4.6, 0, -4.7); h.tchair.outer.rotation.y = PI; g.add(h.tchair.outer);
  // ceiling lights: волнистый светильник + круглые
  const lampM = lamp(0xfff2c0, 4.0), bezel = rough(0xececec, 0.4);
  const pts = []; for (let i = 0; i <= 20; i++) { const z = -6 + i * 0.6; pts.push(new THREE.Vector3(1.8 * Math.sin(z * 0.75), 4.18, z)); }
  const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.07, 8);
  const hous = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().setY(4.22))), 100, 0.12, 8);
  B.add(hous, bezel); B.add(tubeGeo, lampM);
  for (const [x, z, rr] of [[-4, -4, 0.9], [4, -3, 0.8], [-3, 2, 1.0], [4, 3, 0.9], [0, 5, 0.7]]) { B.add(G.cyl, bezel, [x, 4.2, z], [rr * 1.08, 0.05, rr * 1.08]); B.add(G.cyl, lampM, [x, 4.17, z], [rr, 0.07, rr]); }
  B.add(G.cyl, metal(0xc9cdd2, 0.45), [5.4, 4.0, -0.2], [0.2, 13, 0.2], [PI / 2, 0, 0]);
  // desks + chairs
  const lam = P.tm(P.laminate('desk', 0xf2e8d5, 12), { tile: 0.9, roughness: 0.35, bumpScale: 0.4 });
  const edgeM = rough(0xd9a566, 0.45), steel = metal(0xa8acb4, 0.32), frameM = metal(0x2a2a2e, 0.4, { metalness: 0.8 });
  const bagCols = [0x2f6fb5, 0xd34b3a, 0x3a9a5a, 0x8a5aa5, 0xe8a030]; const mc = {}; let bi = 0;
  const pk = [0x3b6ea5, 0xd34b3a, 0xe8b53c, 0x5fa05f, 0xf0892a];
  for (const cx of h.cols) for (const rz of h.rows) {
    B.box(2.5, 0.05, 0.72, lam, [cx, 0.74, rz], [0, 0, 0], 0.012);
    B.box(2.5, 0.07, 0.04, edgeM, [cx, 0.73, rz + 0.36], [0, 0, 0], 0.01);
    B.box(2.4, 0.04, 0.05, frameM, [cx, 0.69, rz - 0.3], [0, 0, 0], 0.006); B.box(2.4, 0.04, 0.05, frameM, [cx, 0.69, rz + 0.3], [0, 0, 0], 0.006);
    for (const sx of [-1, 1]) { B.box(0.04, 0.04, 0.6, frameM, [cx + sx * 1.15, 0.69, rz], [0, 0, 0], 0.006); B.box(0.04, 0.03, 0.66, frameM, [cx + sx * 1.15, 0.025, rz], [0, 0, 0], 0.006); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(B, 0.025, 0.68, steel, [cx + sx * 1.15, 0.36, rz + sz * 0.3]); }
    // предметы на парте (по краям, чтобы не мешать)
    if (r() > 0.25) { const sx = r() > 0.5 ? 1 : -1; const c = pk[(r() * 5) | 0]; B.box(0.21, 0.014, 0.3, rough(c, 0.55), [cx + sx * 1.0, 0.775, rz - 0.05], [0, (r() - 0.5) * 0.5, 0], 0.003); B.box(0.2, 0.012, 0.29, rough(0xfffdf0, 0.8), [cx + sx * 1.0, 0.787, rz - 0.05], [0, 0, 0], 0.002); B.add(G.cyl, rough(0x2f6fb5, 0.4), [cx + sx * 0.84, 0.785, rz + 0.1], [0.008, 0.16, 0.008], [0, 0, PI / 2]); }
    if (r() > 0.6) { B.box(0.22, 0.05, 0.08, P.std({ color: pk[(r() * 5) | 0], roughness: 0.7 }), [cx + 0.98, 0.8, rz + 0.18], [0, 0.2, 0], 0.015); }
    for (const sx of [-1, 1]) {
      const ch = chairModel(); ch.outer.position.set(cx + sx * 0.62, 0, rz + 0.55 + 0.25); ch.outer.rotation.y = PI; g.add(ch.outer);
      if (bi++ % 3 === 0) backpack(ch.inner, [0, 0.58, -0.35], [0.0, PI, 0], bagCols[bi % 5], mc);
      h.chairs[`${cx}|${sx}|${rz}`] = ch;
    }
  }
  B.flush(g);
  h.hemi = new THREE.HemisphereLight(0xfffaf0, 0xf2e6cc, 0.85); g.add(h.hemi);
  h.sun = new THREE.DirectionalLight(0xfff3dc, 3.8); h.sun.position.set(12, 10, 1); h.sun.target.position.set(0, 0, 0); g.add(h.sun, h.sun.target);
  sunShadow(h.sun, [9, 8], 4096, 40);
  h.key = new THREE.DirectionalLight(0xfff6ea, 1.3); h.key.position.set(-3, 9, -14); h.key.target.position.set(0, 1, 4); g.add(h.key, h.key.target);
  return h;
}

// =================== HOME (apartment + kitchen) ===================
function windowCity(parent, w, hgt, pos, withStar) {
  const tex = cityTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(...pos); parent.add(m);
  let star = null;
  if (withStar) { star = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); star.position.set(pos[0] + w * 0.28, pos[1] + hgt * 0.3, pos[2] + 0.02); parent.add(star); }
  return { m, star };
}
function frameWindow(B, parent, w, hgt, x, y, z, col = 0xf7f2ea) {
  const fm = rough(col, 0.35), t = 0.12;
  B.box(w + 2 * t, t, 0.2, fm, [x, y + hgt / 2 + t / 2, z], [0, 0, 0], 0.012); B.box(w + 2 * t, t, 0.2, fm, [x, y - hgt / 2 - t / 2, z], [0, 0, 0], 0.012);
  B.box(t, hgt, 0.2, fm, [x - w / 2 - t / 2, y, z], [0, 0, 0], 0.012); B.box(t, hgt, 0.2, fm, [x + w / 2 + t / 2, y, z], [0, 0, 0], 0.012);
  B.box(0.08, hgt, 0.16, fm, [x, y, z], [0, 0, 0], 0.01); B.box(w, 0.06, 0.16, fm, [x, y + hgt * 0.15, z], [0, 0, 0], 0.01); B.box(w + 0.6, 0.08, 0.5, fm, [x, y - hgt / 2 - 0.1, z + 0.2], [0, 0, 0], 0.015);
  B.box(0.05, 0.14, 0.03, metal(0xd4d4d8, 0.3), [x - 0.14, y - 0.1, z + 0.1], [0, 0, 0], 0.008);
  const gm = glassMat(0.5, 0xbfd4ea, 0.08); plane(w, hgt, gm, parent, [x, y, z + 0.06], [0, 0, 0]);
}
function curtain(parent, x, y, z, w, hgt, col, sgn = 1) {
  const geo = new THREE.PlaneGeometry(w, hgt, 36, 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w; p.setZ(i, 0.06 * Math.sin(u * 6.283 * 4.5) + 0.02 * Math.sin(u * 40)); }
  geo.computeVertexNormals();
  const fb = P.fabric('curt', { N: 256, scale: 4 }); const m = P.tm(fb, { color: col, tile: 0.3, roughness: 0.9, side: THREE.DoubleSide, bumpScale: 0.5 });
  const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
export function buildHome() {
  P.setEnv(0.4);
  const g = new THREE.Group(); const h = { g }; const B = new P.Batch(); const r = rng(9); const rb = rng(21);
  const floorM = P.tm(P.wood('homefloor', 0xa97250, { planks: 12, rings: 8, contrast: 0.26, seed: 91 }), { tile: 2.2, roughness: 0.45, bumpScale: 0.9 });
  const pl = P.plaster(); const wallM = P.tm(pl, { color: 0xe9d3ac, tile: 2.5, bumpScale: 0.8 }), wall2 = P.tm(pl, { color: 0xeed9b4, tile: 2.5, bumpScale: 0.8 }), ceilM = P.tm(pl, { color: 0xf4ecdc, tile: 3 });
  const baseM = rough(0xb98b57, 0.45), crown = rough(0xf4ecdc, 0.5);
  B.box(10, 0.2, 9, floorM, [0, -0.1, 0], [0, 0, 0], 0.02);
  B.box(10, 4.2, 0.3, wallM, [0, 2.0, -4.3], [0, 0, 0], 0.02);
  B.box(0.3, 4.2, 9, wall2, [-5.1, 2.0, 0], [0, 0, 0], 0.02);
  B.box(0.3, 4.2, 9, wall2, [5.1, 2.0, 0], [0, 0, 0], 0.02);
  B.box(10.4, 0.3, 9.4, ceilM, [0, 4.2, 0], [0, 0, 0], 0.02);
  B.box(10, 0.18, 0.1, baseM, [0, 0.09, -4.12], [0, 0, 0], 0.012);
  B.box(0.1, 0.18, 9, baseM, [-4.95, 0.09, 0], [0, 0, 0], 0.012); B.box(0.1, 0.18, 9, baseM, [4.95, 0.09, 0], [0, 0, 0], 0.012);
  B.box(10, 0.1, 0.1, crown, [0, 3.98, -4.1], [0, 0, 0], 0.012); B.box(0.1, 0.1, 9, crown, [-4.95, 3.98, 0], [0, 0, 0], 0.012); B.box(0.1, 0.1, 9, crown, [4.95, 3.98, 0], [0, 0, 0], 0.012);
  // розетки
  for (const x of [-1.2, 2.2]) { B.box(0.11, 0.11, 0.012, rough(0xf0eee8, 0.4), [x, 0.4, -4.14], [0, 0, 0], 0.004); }
  // window
  const win = windowCity(g, 3.4, 2.2, [0, 2.2, -4.12], true); h.star = win.star;
  frameWindow(B, g, 3.4, 2.2, 0, 2.2, -4.1);
  B.add(G.cyl, metal(0xb8a070, 0.35), [0, 3.7, -3.9], [0.02, 4.6, 0.02], [0, 0, PI / 2]); for (const s of [-1, 1]) B.add(G.sphere, metal(0xb8a070, 0.35), [s * 2.3, 3.7, -3.9], [0.05, 0.05, 0.05]);
  // door (left wall)
  const dm = P.tm(P.wood('hdoor', 0xb4783f, { planks: 5, rings: 7, seed: 101 }), { tile: 1.3, bumpScale: 0.8 });
  B.box(0.12, 2.9, 1.5, rough(0xf6efe2, 0.4), [-4.92, 1.45, 1.0], [0, 0, 0], 0.02); B.box(0.14, 2.7, 1.3, dm, [-4.88, 1.4, 1.0], [0, 0, 0], 0.03);
  for (const y of [0.85, 2.0]) B.box(0.02, y < 1 ? 1.0 : 0.9, 0.9, dm, [-4.8, y + 0.0 + 0.0, 1.0], [0, 0, 0], 0.02);
  B.box(0.06, 0.1, 0.18, metal(0xd6d6da, 0.22), [-4.8, 1.3, 1.45], [0, 0, 0], 0.02); B.box(0.035, 0.04, 0.12, metal(0xd6d6da, 0.22), [-4.77, 1.3, 1.37], [0, 0, 0], 0.01);
  // mat
  B.box(0.06, 0.02, 1.1, P.tm(P.fabric('mat', { scale: 8 }), { color: 0x5b6b4a, tile: 0.3, roughness: 0.95 }), [-4.1, 0.015, 1.0], [0, 0, 0], 0.005).m;
  // rug
  const rt = P.rugTex(); const rugM = [rough(0xc9533b, 0.95), P.std({ map: rt.map, bumpMap: rt.bumpMap, bumpScale: 2.0, roughness: 0.95 }), rough(0x6a2a1e, 0.95)];
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.05, 72), rugM); rug.position.set(0.2, 0.025, 0.6); rug.receiveShadow = true; rug.castShadow = false; g.add(rug); rug.rotation.y = 0;
  // armchair
  const ac = new THREE.Group(); ac.position.set(2.5, 0, 0.5); ac.rotation.y = -1.2; g.add(ac); h.armchair = ac;
  { const A = new P.Batch(); const fb = P.fabric('chair', { N: 256, scale: 4 }); const up = P.tm(fb, { color: 0x4b9490, tile: 0.35, roughness: 0.92, bumpScale: 0.7 }), up2 = P.tm(fb, { color: 0x3f7f7c, tile: 0.35, roughness: 0.92, bumpScale: 0.7 });
    const cu = P.cushionTex(); const cM = P.tm(cu, { color: 0x5aa8a4, roughness: 0.9, bumpScale: 1.2 });
    A.add(P.rbox(1.3, 0.4, 1.2, 0.12, 5), up, [0, 0.3, 0]); A.add(P.rbox(1.3, 1.0, 0.3, 0.12, 5), up, [0, 0.75, -0.5], 1, [-0.1, 0, 0]);
    for (const s of [-1, 1]) A.add(P.rbox(0.25, 0.6, 1.15, 0.1, 5), up2, [s * 0.62, 0.5, 0]);
    A.add(P.rbox(1.0, 0.2, 1.0, 0.09, 5), cM, [0, 0.55, 0.05]); A.add(P.rbox(0.8, 0.5, 0.12, 0.06, 5), cM, [0, 0.95, -0.34], 1, [-0.12, 0, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.add(G.cyl, rough(0x5a3a22, 0.45), [sx * 0.55, 0.05, sz * 0.5], [0.045, 0.14, 0.04]);
    A.flush(ac); }
  // side table + lamp
  { const wd = P.tm(P.wood('side', 0x9b6a44, { planks: 3, rings: 7, seed: 111 }), { tile: 0.7, bumpScale: 0.7 });
    cyl(B, 0.35, 0.05, wd, [3.6, 0.7, -0.8]); cyl(B, 0.05, 0.7, rough(0x7a5030, 0.5), [3.6, 0.35, -0.8]); cyl(B, 0.22, 0.03, rough(0x7a5030, 0.5), [3.6, 0.015, -0.8]);
    cyl(B, 0.04, 0.5, metal(0x6a5a40, 0.35), [3.6, 0.98, -0.8]); B.add(G.cyl, P.phys({ color: 0xe8e0d0, roughness: 0.2, clearcoat: 1 }), [3.6, 0.78, -0.8], [0.1, 0.06, 0.1]);
    B.box(0.2, 0.03, 0.28, rough(0x8b3a2e, 0.6), [3.38, 0.745, -0.9], [0, 0.4, 0], 0.005); B.box(0.18, 0.025, 0.26, rough(0x2e5a8b, 0.6), [3.38, 0.77, -0.9], [0, 0.35, 0], 0.005);
    B.add(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 16), P.phys({ color: 0xf4f1ea, roughness: 0.2, clearcoat: 0.8 }), [3.82, 0.775, -0.6]); }
  { const sh = new THREE.CylinderGeometry(0.15, 0.3, 0.35, 24, 1, true);
    const lm = new THREE.Mesh(sh, P.std({ color: 0xf6d28a, emissive: 0xffb94a, emissiveIntensity: 1.1, roughness: 0.8, side: THREE.DoubleSide })); lm.position.set(3.6, 1.35, -0.8); lm.castShadow = false; g.add(lm);
    const bulb = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xfff1c0, toneMapped: false })); bulb.position.set(3.6, 1.3, -0.8); bulb.scale.setScalar(0.12); g.add(bulb); }
  // bookshelf
  { const sw = P.tm(P.wood('shelf', 0xa5733f, { planks: 4, rings: 8, seed: 121 }), { tile: 0.8, bumpScale: 0.7 });
    const cx = -3.3, cz = -3.9;
    B.box(2.0, 2.6, 0.04, sw, [cx, 1.3, cz - 0.23], [0, 0, 0], 0.005); for (const s of [-1, 1]) B.box(0.05, 2.6, 0.5, sw, [cx + s * 0.975, 1.3, cz], [0, 0, 0], 0.008); B.box(2.0, 0.05, 0.5, sw, [cx, 2.575, cz], [0, 0, 0], 0.008); B.box(2.0, 0.14, 0.46, sw, [cx, 0.07, cz + 0.02], [0, 0, 0], 0.008);
    const bc = [0xd34b3a, 0x3b6ea5, 0xe8b53c, 0x5fa05f, 0x8a5aa5, 0xf1e6cf]; const gold = metal(0xd4af37, 0.35), paper = rough(0xf2ead6, 0.8), rs = rng(55);
    for (let row = 0; row < 4; row++) { let x = -4.15; for (let i = 0; i < 9; i++) { const wd = 0.1 + r() * 0.08, ht = 0.4 + r() * 0.2; const col = bc[(r() * 6) | 0]; const rz = (r() - 0.5) * 0.05; const px = x + wd / 2, py = 0.38 + row * 0.62 + ht / 2 - 0.2 + 0.02;
        B.box(wd, ht, 0.34, rough(col, 0.55), [px, py, -3.78], [0, 0, rz], 0.008); B.box(wd * 0.92, ht * 0.96, 0.02, paper, [px, py, -3.6], [0, 0, rz], 0.002);
        B.box(wd * 0.8, 0.02 + rs() * 0.02, 0.006, gold, [px, py + ht * 0.25, -3.605], [0, 0, rz], 0.001); x += wd + 0.02; }
      B.box(2.0, 0.05, 0.5, sw, [cx, 0.18 + row * 0.62, cz], [0, 0, 0], 0.008); }
  }
  // toy plane on shelf top
  { const p = new THREE.Group(); p.position.set(-3.3, 2.75, -3.9); g.add(p); const PB = new P.Batch(); const red = P.phys({ color: 0xd34b3a, roughness: 0.4, clearcoat: 0.5 }), cr = rough(0xf1e6cf, 0.6);
    PB.add(G.sphere, red, [0, 0, 0], [0.28, 0.07, 0.07]); PB.box(0.08, 0.02, 0.5, cr, [0, 0.02, 0.0], [0, 0, 0], 0.005); PB.box(0.08, 0.02, 0.5, cr, [0, -0.05, 0], [0, 0, 0], 0.005); PB.box(0.02, 0.1, 0.12, red, [-0.27, 0.07, 0], [0, 0, 0], 0.005); PB.add(G.cyl, metal(0x555555, 0.4), [0.28, 0, 0], [0.03, 0.02, 0.03], [0, 0, PI / 2]); PB.flush(p); }
  // clock
  const clk = new THREE.Group(); clk.position.set(3.4, 3.0, -4.1); g.add(clk);
  { const CB = new P.Batch(); CB.add(G.cyl, rough(0xf8f4ea, 0.4), [0, 0, 0.05], [0.34, 0.06, 0.34], [PI / 2, 0, 0]); CB.add(new THREE.TorusGeometry(1, 0.2, 10, 40), metal(0x3a2a22, 0.4, { metalness: 0.5 }), [0, 0, 0.09], [0.34, 0.34, 0.5]); CB.flush(clk);
    const ct = document.createElement('canvas'); ct.width = ct.height = 256; const cx = ct.getContext('2d'); cx.fillStyle = '#f8f4ea'; cx.fillRect(0, 0, 256, 256); cx.fillStyle = '#2a2420'; cx.font = 'bold 34px Georgia'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283 - 1.5708; cx.fillText(String(i), 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); }
    const tt = new THREE.CanvasTexture(ct); tt.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.CircleGeometry(0.33, 36), P.std({ map: tt, roughness: 0.5 })); face.position.z = 0.082; clk.add(face); }
  h.clockH = new THREE.Group(); h.clockM = new THREE.Group(); clk.add(h.clockH, h.clockM); h.clockH.position.z = 0.1; h.clockM.position.z = 0.11;
  { const hm = rough(0x222222, 0.4), HB = new P.Batch(); HB.box(0.03, 0.18, 0.015, hm, [0, 0.09, 0], [0, 0, 0], 0.004); HB.flush(h.clockH); const MB = new P.Batch(); MB.box(0.02, 0.26, 0.015, hm, [0, 0.13, 0], [0, 0, 0], 0.003); MB.flush(h.clockM); }
  // картина
  { const t = P.poster(2); B.box(0.4, 0.55, 0.05, rough(0x5a3a22, 0.4), [-1.9, 3.1, -4.1], [0, 0, 0], 0.01); plane(0.32, 0.45, P.std({ map: t.map, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g, [-1.9, 3.1, -4.055], [0, 0, 0]); }
  // растение в углу
  { const PB = new P.Batch(); plant(PB, plantMats(), 4.4, -3.2, rb, 1.1); PB.flush(g); }
  // потолочный светильник
  B.add(G.cyl, rough(0xf2eee6, 0.4), [-1.5, 4.04, 2.5], [0.4, 0.06, 0.4]); B.add(G.cyl, lamp(0xffe0a8, 1.2), [-1.5, 4.0, 2.5], [0.33, 0.04, 0.33]);
  B.flush(g);
  curtain(g, -2.3, 2.1, -3.93, 0.7, 3.0, 0xc4573c); curtain(g, 2.3, 2.1, -3.93, 0.7, 3.0, 0xc4573c);
  // lights
  h.hemi = new THREE.HemisphereLight(0x8a8fc0, 0x5a3f30, 0.5); g.add(h.hemi);
  h.lamp = new THREE.PointLight(0xffc27a, 16, 14, 1.8); h.lamp.position.set(3.2, 1.8, -0.4); g.add(h.lamp);
  h.lamp.castShadow = true; h.lamp.shadow.mapSize.set(1024, 1024); h.lamp.shadow.bias = -0.002; h.lamp.shadow.normalBias = 0.03; h.lamp.shadow.camera.near = 0.2; h.lamp.shadow.camera.far = 16;
  h.fill = new THREE.PointLight(0xffd9a0, 6, 14, 1.8); h.fill.position.set(-1.5, 3.4, 2.5); g.add(h.fill);
  h.sun = new THREE.DirectionalLight(0xffcf9a, 0.45); h.sun.position.set(5, 6, 5); h.sun.target.position.set(0, 0, 0); g.add(h.sun, h.sun.target);
  sunShadow(h.sun, [7, 6], 2048, 30);
  return h;
}

export function buildKitchen() {
  P.setEnv(0.55);
  const g = new THREE.Group(); const h = { g }; const B = new P.Batch(); const rb = rng(17);
  const floorM = P.tm(P.tiles('kit', { n: 4, c1: 0xe8e1d3, c2: 0xc9bfae, checker: true, seed: 6 }), { tile: 2.0, roughness: 0.4, bumpScale: 0.6 });
  const pl = P.plaster(); const wallM = P.tm(pl, { color: 0xf1e1c2, tile: 2.5, bumpScale: 0.8 }), ceilM = P.tm(pl, { color: 0xf8f1e4, tile: 3 });
  const sub = P.tm(P.subway(), { tile: 0.6, roughness: 0.25, bumpScale: 0.8 });
  B.box(10, 0.2, 9, floorM, [0, -0.1, 0], [0, 0, 0], 0.02);
  B.box(10, 4.2, 0.3, wallM, [0, 2.0, -4.3], [0, 0, 0], 0.02);
  B.box(0.3, 4.2, 9, wallM, [-5.1, 2.0, 0], [0, 0, 0], 0.02); B.box(0.3, 4.2, 9, wallM, [5.1, 2.0, 0], [0, 0, 0], 0.02);
  B.box(10.4, 0.3, 9.4, ceilM, [0, 4.2, 0], [0, 0, 0], 0.02);
  const bb = rough(0xd9d0be, 0.5); B.box(10, 0.14, 0.04, bb, [0, 0.07, -4.13], [0, 0, 0], 0.008); B.box(0.04, 0.14, 9, bb, [-4.93, 0.07, 0], [0, 0, 0], 0.008); B.box(0.04, 0.14, 9, bb, [4.93, 0.07, 0], [0, 0, 0], 0.008);
  const win = windowCity(g, 3.2, 2.4, [0, 2.3, -4.12], true); h.star = win.star;
  frameWindow(B, g, 3.2, 2.4, 0, 2.3, -4.1);
  // кафель-фартук
  for (const sx of [-1, 1]) B.box(3.3, 1.6, 0.03, sub, [sx * 3.3, 1.75, -4.1], [0, 0, 0], 0.003);
  // counters
  const cab = P.tm(P.laminate('kcab', 0x4f9b9a, 17), { tile: 0.9, roughness: 0.4, bumpScale: 0.3 }), top = P.tm(P.wood('ktop', 0xe0bd8a, { planks: 5, rings: 6, seed: 131 }), { tile: 1.6, roughness: 0.4, bumpScale: 0.5 });
  const cab2 = P.tm(P.laminate('kcab2', 0xf6f0e4, 19), { tile: 0.9, roughness: 0.4, bumpScale: 0.3 }), hnd = metal(0xd0d0d4, 0.25), gap = rough(0x1d2a2a, 0.8);
  for (const sx of [-1, 1]) {
    const cx = sx * 3.3;
    B.box(3.2, 0.9, 0.9, cab, [cx, 0.45, -3.6], [0, 0, 0], 0.025); B.box(3.3, 0.06, 1.0, top, [cx, 0.92, -3.6], [0, 0, 0], 0.015); B.box(3.2, 0.1, 0.9, gap, [cx, 0.05, -3.55], [0, 0, 0], 0.01);
    for (let k = 0; k < 3; k++) { const x = cx - 1.05 + k * 1.05; B.box(0.98, 0.78, 0.02, cab, [x, 0.5, -3.145], [0, 0, 0], 0.012); B.box(0.12, 0.025, 0.03, hnd, [x, 0.8, -3.12], [0, 0, 0], 0.01); B.box(0.008, 0.78, 0.01, gap, [x + 0.52, 0.5, -3.15], [0, 0, 0], 0.002); }
    B.box(3.0, 0.8, 0.5, cab2, [cx, 3.0, -4.0], [0, 0, 0], 0.03);
    for (let k = 0; k < 3; k++) { const x = cx - 0.95 + k * 0.95; B.box(0.9, 0.72, 0.02, cab2, [x, 3.0, -3.745], [0, 0, 0], 0.012); B.box(0.03, 0.16, 0.03, hnd, [x + 0.35, 2.8, -3.72], [0, 0, 0], 0.01); B.box(0.008, 0.76, 0.01, gap, [x + 0.47, 3.0, -3.75], [0, 0, 0], 0.002); }
  }
  // плита (под чайником) и мойка
  B.box(0.62, 0.015, 0.5, P.phys({ color: 0x15161a, roughness: 0.08, clearcoat: 1 }), [-3.3, 0.955, -3.6], [0, 0, 0], 0.004);
  for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.1], [0.14, 0.1]]) B.add(new THREE.TorusGeometry(1, 0.1, 6, 24), rough(0x5a5a60, 0.4, { metalness: 0.6 }), [-3.3 + dx, 0.965, -3.6 + dz], [0.065, 0.065, 0.3], [PI / 2, 0, 0]);
  B.box(0.6, 0.012, 0.42, metal(0xc6c8cc, 0.25), [3.3, 0.955, -3.6], [0, 0, 0], 0.004); B.box(0.5, 0.01, 0.32, rough(0x20252a, 0.3, { metalness: 0.6 }), [3.3, 0.962, -3.6], [0, 0, 0], 0.004);
  B.add(G.cyl, metal(0xd0d4d8, 0.2), [3.3, 1.12, -3.88], [0.02, 0.35, 0.02]); B.add(G.cyl, metal(0xd0d4d8, 0.2), [3.3, 1.28, -3.78], [0.018, 0.2, 0.018], [PI / 2, 0, 0]);
  // банки и утварь на столешнице
  for (let i = 0; i < 3; i++) B.add(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 14), P.phys({ color: [0xf0ddb0, 0xd9a05a, 0xc9d6c0][i], roughness: 0.2, clearcoat: 0.5 }), [-4.4 + i * 0.18, 1.06, -3.9]);
  B.box(0.35, 0.03, 0.25, rough(0xa98458, 0.5), [4.3, 0.975, -3.5], [0, 0.2, 0], 0.01); B.add(G.cyl, metal(0xb88a3a, 0.3), [2.5, 1.06, -3.9], [0.07, 0.2, 0.07]);
  // розетки
  B.box(0.11, 0.11, 0.012, rough(0xf0eee8, 0.4), [-1.9, 1.2, -4.09], [0, 0, 0], 0.004); B.box(0.11, 0.11, 0.012, rough(0xf0eee8, 0.4), [2.0, 1.2, -4.09], [0, 0, 0], 0.004);
  // kettle
  const k = new THREE.Group(); k.position.set(-3.3, 0.95, -3.6); g.add(k); h.kettle = k;
  { const KB = new P.Batch(); const st = metal(0xdadde2, 0.18); const bk = rough(0x2a2a2e, 0.4);
    KB.add(G.sphere, st, [0, 0.22, 0], [0.26, 0.24, 0.26]); KB.add(G.cyl, st, [0, 0.46, 0], [0.1, 0.06, 0.1]); KB.add(G.sphere, bk, [0, 0.53, 0], [0.03, 0.03, 0.03]);
    KB.add(G.cone, st, [0.3, 0.3, 0], [0.06, 0.25, 0.06], [0, 0, -1.0]); KB.box(0.04, 0.3, 0.04, bk, [-0.28, 0.35, 0], [0, 0, 0.4], 0.01); KB.add(G.cyl, bk, [0, 0.0, 0], [0.24, 0.03, 0.24]); KB.flush(k); }
  // table
  const tw = P.tm(P.wood('ktable', 0xe9c48c, { planks: 6, rings: 7, seed: 141 }), { tile: 2.0, roughness: 0.4, bumpScale: 0.6 });
  B.add(new THREE.CylinderGeometry(1, 1, 1, 56), tw, [0, 0.78, -0.4], [0.95, 0.06, 0.95]); B.add(G.cyl, rough(0x7a5030, 0.45), [0, 0.39, -0.4], [0.08, 0.78, 0.08]); B.add(G.cyl, rough(0x7a5030, 0.45), [0, 0.03, -0.4], [0.4, 0.05, 0.4]);
  // скатерть-дорожка, вазочка, фрукты
  B.box(0.3, 0.004, 1.3, rough(0xb8503c, 0.9), [0, 0.812, -0.4], [0, 0, 0], 0.002);
  B.add(new THREE.CylinderGeometry(0.14, 0.09, 0.07, 20, 1, true), P.phys({ color: 0xf4f1ea, roughness: 0.2, clearcoat: 0.8, side: THREE.DoubleSide }), [0, 0.85, -0.4]);
  for (const [x, z, c] of [[-0.05, -0.38, 0xd9402f], [0.06, -0.42, 0xe8a020], [0.0, -0.33, 0x7cb342]]) B.add(G.sphere, P.phys({ color: c, roughness: 0.4, clearcoat: 0.4 }), [x, 0.9, z - 0.02], [0.055, 0.05, 0.055]);
  B.add(G.cyl, rough(0xd8d0c0, 0.4), [0, 0.815, 0.35], [0.12, 0.008, 0.12]); for (let i = 0; i < 5; i++) B.add(G.cyl, rough(0xc89858, 0.8), [Math.cos(i * 1.3) * 0.05, 0.83, 0.35 + Math.sin(i * 1.3) * 0.05], [0.04, 0.012, 0.04]);
  h.chairL = chairModel(0xe8793a); h.chairL.outer.position.set(-1.6, 0, -0.4); h.chairL.outer.rotation.y = -PI / 2; g.add(h.chairL.outer);
  h.chairR = chairModel(0xe8793a); h.chairR.outer.position.set(1.6, 0, -0.4); h.chairR.outer.rotation.y = PI / 2; g.add(h.chairR.outer);
  // cups
  h.cups = []; const cer = P.std({ color: 0xf6f3ec, roughness: 0.25 }), tea = P.std({ color: 0x8a4a14, roughness: 0.1 });
  for (const x of [-0.45, 0.45]) { const c = new THREE.Group(); c.position.set(x, 0.81, -0.4); g.add(c);
    const body = P.mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.13, 24, 1, true), P.std({ color: 0xf6f3ec, roughness: 0.2, side: THREE.DoubleSide }), c, [0, 0.065, 0]);
    P.mesh(G.cyl, tea, c, [0, 0.12, 0], [0.092, 0.01, 0.092], [0, 0, 0], false);
    const CB = new P.Batch(); CB.add(G.torus, cer, [0.1, 0.07, 0], [0.04, 0.04, 0.5], [0, PI / 2, 0]); CB.add(G.cyl, cer, [0, 0.006, 0], [0.16, 0.012, 0.16]); CB.add(G.cyl, cer, [0, 0.01, 0], [0.075, 0.02, 0.075]); CB.flush(c); h.cups.push(c); }
  h.steam = []; const sm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
  for (let c = 0; c < 2; c++) for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(G.sphere, sm.clone()); g.add(m); h.steam.push({ m, c, i }); }
  // pendant lamp
  cyl(B, 0.01, 1.6, rough(0x333333, 0.5), [0, 3.4, -0.4]); B.add(G.cyl, rough(0xf0ece4, 0.4), [0, 4.17, -0.4], [0.12, 0.05, 0.12]);
  B.flush(g);
  { const sg = new THREE.CylinderGeometry(0.15, 0.55, 0.4, 32, 1, true);
    const out = new THREE.Mesh(sg, P.phys({ color: 0xe8a53c, roughness: 0.3, clearcoat: 0.7, metalness: 0.2 })); out.position.set(0, 2.55, -0.4); out.castShadow = false; g.add(out);
    const inn = new THREE.Mesh(sg, P.std({ color: 0xffe9b8, emissive: 0xffc870, emissiveIntensity: 0.9, roughness: 0.6, side: THREE.BackSide })); inn.position.copy(out.position); inn.scale.set(0.97, 0.97, 0.97); inn.castShadow = false; g.add(inn);
    const bulb = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xfff1c0, toneMapped: false })); bulb.position.set(0, 2.45, -0.4); bulb.scale.setScalar(0.14); g.add(bulb); }
  h.hemi = new THREE.HemisphereLight(0xa6a8d0, 0x7a5a44, 0.9); g.add(h.hemi);
  h.lamp = new THREE.PointLight(0xffc27a, 7, 14, 1.8); h.lamp.position.set(0, 2.3, 0.2); g.add(h.lamp);
  h.lamp.castShadow = true; h.lamp.shadow.mapSize.set(1024, 1024); h.lamp.shadow.bias = -0.002; h.lamp.shadow.normalBias = 0.03; h.lamp.shadow.camera.near = 0.3; h.lamp.shadow.camera.far = 16;
  h.sun = new THREE.DirectionalLight(0xffcf9a, 0.4); h.sun.position.set(3, 7, 6); h.sun.target.position.set(0, 0, -1); g.add(h.sun, h.sun.target);
  sunShadow(h.sun, [7, 6], 2048, 30);
  return h;
}
