import { pulse, THREE, G, toon, glow, mk, box, cyl, canvasTex, lerp, clamp, smooth, ramp, spring, kf, rng, noise1, easeOut } from './lib.js';
import * as CH from './chars.js';
import * as S from './sets.js';
import { SC, SUBS, WALKS, T_END, FPS, SONG } from './timeline.js';
import { buildRose } from './rose.js';
import { buildPrologue, makeSnake, makePlane } from './prologue.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpAng = (a, b, u) => { let d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + d * u; };
const lerpA = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

export function createFilm(renderer, W = 1920, H = 1080) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 200);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const ctx = out.getContext('2d');

  // ---------- build ----------
  const hall = S.buildHall(), cls = S.buildClass(), home = S.buildHome(), kit = S.buildKitchen();
  [hall, cls, home, kit].forEach(s => scene.add(s.g));
  const roseSet = buildRose(); scene.add(roseSet.g);
  const pro = buildPrologue(); scene.add(pro.g);
  const snake = makeSnake(); pro.g.add(snake.root);
  const plane = makePlane(); pro.g.add(plane.root);
  const P = CH.makePrince(), PL = CH.makePilot(), T = CH.makeTeacher(), GG = CH.makeGirlGlasses(), GB = CH.makeGirlBraids();
  const BU = [CH.makeBully(0), CH.makeBully(1)];
  const KID = Array.from({ length: 12 }, (_, i) => CH.makeKid(i));
  const ALL = [P, PL, T, GG, GB, ...BU, ...KID];
  ALL.forEach(c => scene.add(c.root));
  mk(G.torus, toon(0xe8b73a), P.torso, [0, 0.44, 0], [0.17, 0.17, 0.4], [PI / 2, 0, 0], true);

  // props
  function makeBook(col) { const b = new THREE.Group(); box(0.26, 0.03, 0.34, col, b, [-0.125, 0, 0], [0, 0, -0.2], 0.01, true); box(0.26, 0.03, 0.34, col, b, [0.125, 0, 0], [0, 0, 0.2], 0.01, true); box(0.24, 0.02, 0.32, 0xfaf5e6, b, [-0.125, 0.02, 0], [0, 0, -0.2], 0.005); box(0.24, 0.02, 0.32, 0xfaf5e6, b, [0.125, 0.02, 0], [0, 0, 0.2], 0.005); return b; }
  const bookP = makeBook(0x8b3a2e); bookP.position.set(0, 0.16, 0.3); bookP.rotation.set(-0.7, 0, 0); P.torso.add(bookP);
  const bookL = makeBook(0x2e5a8b); bookL.position.set(0, 0.28, 0.27); bookL.rotation.set(-1.1, 0, 0); PL.torso.add(bookL);
  const paper = new THREE.Group(); {
    const tex = canvasTex(256, 340, (x, w, h) => { x.fillStyle = '#fffdf3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a4aa0'; x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(60, 150); x.lineTo(70, 240); x.quadraticCurveTo(128, 270, 186, 240); x.lineTo(196, 150); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(190, 170); x.quadraticCurveTo(250, 150, 238, 100); x.lineTo(214, 112); x.stroke(); x.beginPath(); x.arc(128, 150, 68, PI, 0); x.stroke(); x.beginPath(); x.moveTo(70, 130); x.quadraticCurveTo(40, 80, 80, 70); x.stroke();
      x.fillStyle = '#6ab0ff'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(236 + i * 2, 118 + i * 20, 5, 0, 7); x.fill(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); paper.add(m); m.rotation.x = -PI / 2; m.position.set(0, 0, 0.06);
  }
  P.armR.hand.add(paper); paper.scale.setScalar(1.0);
  const glassCup = new THREE.Group(); mk(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 14), new THREE.MeshToonMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.75, gradientMap: toon(0).gradientMap }), glassCup, [0, 0.0, 0.0]); mk(G.cyl, toon(0x6ab8f0), glassCup, [0, 0.01, 0], [0.055, 0.1, 0.055]); GB.armR.hand.add(glassCup);
  const kettle2 = new THREE.Group(); mk(G.sphere, toon(0xd9d9de), kettle2, [0, 0, 0], [0.16, 0.15, 0.16], [0, 0, 0], true); mk(G.cone, toon(0xd9d9de), kettle2, [0, 0.05, 0.2], [0.045, 0.172, 0.045], [0.95, 0, 0], true); mk(G.sphere, toon(0x2a2a2e), kettle2, [0, 0.16, 0], [0.03, 0.025, 0.03]); mk(G.torus, toon(0x2a2a2e), kettle2, [0, 0.04, -0.19], [0.1, 0.1, 0.4], [0, PI / 2, 0]); scene.add(kettle2);
  const KET_TIP = V(0, 0.10, 0.27), KET_HANDLE = V(0, 0.04, -0.2); // носик и ручка в системе чайника
  // чашки: открытый корпус + диск чая, уровень которого растёт (по умолчанию чашка полная)
  const cupSetup = (c) => { const body = c.children[0], disc = c.children[1]; body.geometry = new THREE.CylinderGeometry(0.1, 0.075, 0.13, 16, 1, true); body.material = body.material.clone(); body.material.side = THREE.DoubleSide; disc.material = disc.material.clone(); disc.material.color.setHex(0xb5651d); };
  kit.cups.forEach(cupSetup);
  function cupFill(c, f) { const disc = c.children[1]; const y = lerp(0.02, 0.118, f), r = lerp(0.0745, 0.0985, y / 0.13) - 0.003; disc.position.y = y; disc.scale.set(r, 0.008, r); disc.material.color.setHex(0xe9e1d2).lerp(new THREE.Color(0xb5651d), smooth(ramp(f, 0.0, 0.2))); return c.position.y + y + 0.004; }
  function handWorld(c, arm, t) { c.apply(t); arm.hand.updateWorldMatrix(true, false); return arm.hand.getWorldPosition(V(0, 0, 0)); }
  // грубое обратное кинематики руки: подбирает [rotX, rotZ, elbowX, elbowZ], чтобы кисть пришла в мировую точку tgt
  function reachHand(c, arm, tgt, init, t) {
    c.apply(t); const h = arm.hand, v = V(0, 0, 0);
    const err = (a) => { arm.S.rotation.set(a[0], 0, a[1]); arm.E.rotation.set(-a[2], 0, a[3]); h.updateWorldMatrix(true, false); h.getWorldPosition(v); return v.distanceToSquared(tgt) + 2e-4 * ((a[0] - init[0]) ** 2 + (a[1] - init[1]) ** 2 + (a[2] - init[2]) ** 2 + (a[3] - init[3]) ** 2); };
    const lo = [-3.0, -2.6, 0, 0], hi = [1.2, 1.2, 2.6, 0]; let a = init.slice(), e = err(a);
    for (let st = 0.4; st > 0.004; st *= 0.6) for (let it = 0; it < 3; it++) { let imp = false; for (let k = 0; k < 3; k++) for (const d of [st, -st]) { const b = a.slice(); b[k] = clamp(b[k] + d, lo[k], hi[k]); const eb = err(b); if (eb < e - 1e-12) { a = b; e = eb; imp = true; } } if (!imp) break; }
    arm.S.rotation.set(a[0], 0, a[1]); arm.E.rotation.set(-a[2], 0, a[3]); h.updateWorldMatrix(true, false); h.getWorldPosition(v);
    const miss = Math.sqrt(v.distanceToSquared(tgt)); if (globalThis.DBGIK) console.log('IK', t.toFixed(2), miss.toFixed(3), a.map(x => x.toFixed(2)).join(','));
    return { a, miss };
  }
  const boots = new THREE.Group(); for (const x of [0, 0.22]) { const b = new THREE.Group(); mk(G.cyl, toon(0xc3392c), b, [0, 0.2, 0], [0.09, 0.4, 0.09], [0, 0, 0], true); mk(G.sphere, toon(0xc3392c), b, [0, 0.05, 0.07], [0.09, 0.07, 0.15], [0, 0, 0], true); b.position.x = x; b.rotation.z = x ? 0.0 : 0.0; boots.add(b); } scene.add(boots);
  // flower pot
  const pot = new THREE.Group(); scene.add(pot);
  const soil = mk(G.cyl, toon(0x8a6a45), pot, [0, 0.31, 0], [0.2, 0.03, 0.2]);
  mk(new THREE.CylinderGeometry(0.24, 0.17, 0.32, 18), toon(0xc9663a), pot, [0, 0.16, 0], 1, [0, 0, 0], true); mk(G.torus, toon(0xb8532c), pot, [0, 0.32, 0], [0.24, 0.24, 0.5], [PI / 2, 0, 0]);
  mk(G.cyl, toon(0x4fa04a), pot, [0, 0.55, 0], [0.025, 0.5, 0.025]);
  for (let i = 0; i < 6; i++) mk(G.sphere, toon(0xe8473f), pot, [Math.cos(i * 1.047) * 0.11, 0.84, Math.sin(i * 1.047) * 0.11], [0.09, 0.05, 0.09], [0, -i * 1.047, 0.4], true);
  mk(G.sphere, toon(0xf2c23a), pot, [0, 0.85, 0], 0.07, [0, 0, 0], true);
  for (const s of [-1, 1]) mk(G.sphere, toon(0x4fa04a), pot, [s * 0.12, 0.5, 0], [0.13, 0.04, 0.07], [0, 0, s * 0.5], true);
  // water drops
  const drops = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0x7fc4ff })); m.scale.set(0.018, 0.026, 0.018); scene.add(m); drops.push(m); }
  const teaStream = mk(G.cyl, toon(0xb5651d), scene, [0, 0, 0], [0.012, 1, 0.012], [0, 0, 0], false, false);

  // ---------- scarf ----------
  const scarfTex = canvasTex(32, 256, (x, w, h) => { x.fillStyle = '#f0c24a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c98a1c'; x.fillRect(0, h * 0.86, w, 7); x.fillRect(0, h * 0.91, w, 4); x.fillStyle = '#f7dd8a'; x.fillRect(0, 0, w, 5); });
  const scarf = (() => {
    const N = 18, seg = 0.13, Wd = 0.22;
    const p = Array.from({ length: N }, () => V(0, 0, 0)), pr = Array.from({ length: N }, () => V(0, 0, 0));
    const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), idx = [];
    for (let i = 0; i < N; i++) { uv.set([0, i / (N - 1), 1, i / (N - 1)], i * 4); if (i < N - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: scarfTex, side: THREE.DoubleSide, gradientMap: toon(0).gradientMap })); mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh);
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2a1b17, side: THREE.BackSide })); // thin dark underlay not needed
    const st = { N, seg, p, pr, mesh, t: 0, key: null, tmp: V(0, 0, 0) };
    st.reset = (a0, a1) => { for (let i = 0; i < N; i++) { p[i].set(a0.x, a0.y - i * seg * 0.9, a0.z + i * 0.01); pr[i].copy(p[i]); } };
    st.step = (dt, a0, a1, wind, t, cols) => {
      const g = -7.0, tmp = st.tmp;
      for (let i = 2; i < N; i++) {
        tmp.copy(p[i]).sub(pr[i]).multiplyScalar(0.982); pr[i].copy(p[i]);
        const k = (0.4 + 0.9 * i / N) * (1 + 0.55 * Math.sin(t * 4.1 + i * 0.9));
        p[i].add(tmp); p[i].x += wind[0] * k * dt * dt; p[i].y += (g + wind[1] * k) * dt * dt; p[i].z += wind[2] * k * dt * dt;
      }
      for (let it = 0; it < 7; it++) {
        p[0].copy(a0); p[1].copy(a1);
        for (let i = 0; i < N - 1; i++) {
          const a = p[i], b = p[i + 1]; tmp.copy(b).sub(a); const d = tmp.length() || 1e-6; const diff = (d - seg) / d;
          if (i < 1) { b.addScaledVector(tmp, -diff); } else if (i === 1 && false) { } else { const wa = i < 2 ? 0 : 0.5; a.addScaledVector(tmp, diff * (i < 2 ? 0 : 0.5)); b.addScaledVector(tmp, -diff * (i < 2 ? 1 : 0.5)); }
        }
        for (let i = 0; i < N - 2; i++) { const a = p[i], b = p[i + 2]; tmp.copy(b).sub(a); const d = tmp.length() || 1e-6; const tgt = seg * 1.92; if (d < tgt) { const diff = (d - tgt) / d * 0.25; if (i >= 2) a.addScaledVector(tmp, diff * 0.5); b.addScaledVector(tmp, -diff * 0.5); } }
        for (let i = 2; i < N; i++) {
          for (const c of cols) { tmp.copy(p[i]).sub(c.p); const l = tmp.length(); if (l < c.r && l > 1e-6) p[i].addScaledVector(tmp, (c.r - l) / l); }
          if (p[i].y < 0.03) { p[i].y = 0.03; pr[i].x = lerp(pr[i].x, p[i].x, 0.5); pr[i].z = lerp(pr[i].z, p[i].z, 0.5); }
        }
      }
    };
    st.write = (side0, t) => {
      const q = st.mesh.geometry.attributes.position.array; const tan = V(0, 0, 0), sd = V(0, 0, 0), cr = V(0, 0, 0);
      for (let i = 0; i < N; i++) {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(N - 1, i + 1)]; tan.copy(b).sub(a).normalize();
        sd.copy(side0); sd.addScaledVector(tan, -sd.dot(tan)); if (sd.lengthSq() < 1e-6) sd.set(0, 1, 0); sd.normalize();
        const ang = 0.35 * Math.sin(i * 0.7 + t * 3.0) * (i / N); cr.crossVectors(tan, sd); sd.multiplyScalar(Math.cos(ang)).addScaledVector(cr, Math.sin(ang));
        const w = Wd * 0.5 * (i === N - 1 ? 1.05 : 1);
        q[i * 6] = p[i].x - sd.x * w; q[i * 6 + 1] = p[i].y - sd.y * w; q[i * 6 + 2] = p[i].z - sd.z * w;
        q[i * 6 + 3] = p[i].x + sd.x * w; q[i * 6 + 4] = p[i].y + sd.y * w; q[i * 6 + 5] = p[i].z + sd.z * w;
      }
      st.mesh.geometry.attributes.position.needsUpdate = true; st.mesh.geometry.computeVertexNormals(); st.mesh.geometry.computeBoundingSphere();
    };
    st.polyline = (pts, side) => { // static laying along polyline
      const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { L.push(tot); tot += pts[i].distanceTo(pts[i - 1]); } L.push(tot);
      for (let k = 0; k < N; k++) { const d = tot * k / (N - 1); let i = 1; while (i < pts.length - 1 && L[i] < d) i++; const u = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); p[k].copy(pts[i - 1]).lerp(pts[i], clamp(u)); }
      st.write(side, 0);
    };
    return st;
  })();

  // ---------- helpers ----------
  const hideAll = () => { ALL.forEach(c => { c.reset(); c.root.visible = false; }); [hall, cls, home, kit].forEach(s => s.g.visible = false); roseSet.g.visible = false; pro.g.visible = false; if (pro.wrench.parent) pro.wrench.parent.remove(pro.wrench); boots.visible = false; pot.visible = false; bookP.visible = bookL.visible = paper.visible = glassCup.visible = kettle2.visible = false; drops.forEach(d => d.visible = false); teaStream.visible = false; scarf.mesh.visible = false; };
  const show = (...cs) => cs.forEach(c => c.root.visible = true);
  const place = (c, x, y, z, yaw = 0) => { c.root.position.set(x, y, z); c.root.rotation.y = yaw; };
  function polyAt(pts, u) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]) + Math.abs(pts[i][1] - pts[i - 1][1]) * 0.2);
    const tot = L[L.length - 1] || 1; const d = clamp(u) * tot; let i = 1; while (i < pts.length - 1 && L[i] < d) i++;
    const f = clamp((d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]));
    const a = pts[i - 1], b = pts[i]; return { p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)], d: [b[0] - a[0], b[2] - a[2]] };
  }
  function walk(c, id, lt, pts, opt = {}) {
    const [, t0, t1, f] = WALKS[id]; const u = clamp((lt - t0) / (t1 - t0));
    const r = polyAt(pts, u); c.root.position.set(...r.p); c.root.rotation.y = Math.atan2(r.d[0], r.d[1]);
    const on = lt > t0 && lt < t1; c.p.amt = on ? (opt.amt ?? 1) * smooth(ramp(lt, t0, t0 + 0.15)) * (1 - smooth(ramp(lt, t1 - 0.2, t1))) : 0; c.p.walk = 2 * PI * f * (lt - t0);
    return u;
  }
  const spk = (sc, who, lt) => SUBS.some(s => s[0] === sc && s[3].startsWith(who) && lt >= s[1] && lt <= s[2]);
  const talk = (c, on, lt, sm = 0.3) => { if (on) { c.p.open = 0.25 + 0.3 * Math.abs(Math.sin(lt * 13 + c.o.seed)); c.p.smile = sm; } };
  const REST_L = null;
  const earsL = [-0.15, 1.25, 0.25, 1.9], earsR = [-0.15, -1.25, 0.25, -1.9];
  const gl = (a, b, c) => a;

  // seating (classroom)
  const rowZ = cls.rows, colX = cls.cols;
  const seatXZ = (cx, sx, rz) => [cx + sx * 0.62, rz + 0.55];
  const SEAT = {
    prince: seatXZ(0, -1, rowZ[1]), girl: seatXZ(0, -1, rowZ[2]), braids: seatXZ(-3.4, 1, rowZ[0]),
    b0: seatXZ(3.4, -1, rowZ[2]), b1: seatXZ(3.4, 1, rowZ[2]),
    kids: [seatXZ(-3.4, -1, rowZ[0]), seatXZ(0, -1, rowZ[0]), seatXZ(0, 1, rowZ[0]), seatXZ(3.4, -1, rowZ[0]), seatXZ(3.4, 1, rowZ[0]),
      seatXZ(-3.4, -1, rowZ[1]), seatXZ(-3.4, 1, rowZ[1]), seatXZ(0, 1, rowZ[1]), seatXZ(3.4, -1, rowZ[1]),
      seatXZ(-3.4, -1, rowZ[2]), seatXZ(-3.4, 1, rowZ[2]), seatXZ(0, 1, rowZ[2])]
  };
  function sitAt(c, xz, lt, k = 1, yaw = PI) { c.root.position.set(xz[0], 0, xz[1] + 0.07); c.root.rotation.y = yaw; c.p.sit = k; c.p.aL = [-0.55 * k, 0.12, 0.9 * k, 0]; c.p.aR = [-0.55 * k, -0.12, 0.9 * k, 0]; }
  function tiltChair(cx, sx, rz, theta, chr) {
    const ch = cls.chairs[`${cx}|${sx}|${rz}`]; ch.outer.rotation.set(theta, PI, 0);
    const pivot = V(cx + sx * 0.62, 0, rz + 0.8); const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), theta);
    const rel = V(chr.root.position.x - pivot.x, chr.root.position.y, chr.root.position.z - pivot.z).applyQuaternion(q);
    chr.root.position.set(pivot.x + rel.x, rel.y, pivot.z + rel.z); chr.root.quaternion.premultiply(q);
  }
  function classKids(lt, key, opts = {}) {
    const st = { smile: 0.4 };
    BU.forEach(b => show(b)); show(GB);
    const sB = [SEAT.b0, SEAT.b1];
    BU.forEach((b, i) => { sitAt(b, sB[i], lt); b.p.smile = 0.7; });
    sitAt(GB, SEAT.braids, lt);
    KID.forEach((k, i) => { if ([1, 2, 7].includes(i)) { k.root.visible = false; return; } show(k); sitAt(k, SEAT.kids[i], lt); k.p.smile = 0.45; k.p.hy = 0.12 * Math.sin(lt * 0.5 + i); });
  }

  // ---------- lighting per set ----------
  const bg = new THREE.Color(0xd5e6f2); scene.background = bg;
  function setBG(hex) { bg.setHex(hex); }

  // ---------- camera ----------
  const camShots = (lt, shots) => {
    let a = 0;
    for (const s of shots) {
      if (lt < s.b || s === shots[shots.length - 1]) {
        const u0 = clamp((lt - a) / (s.b - a)); const u = s.lin ? u0 : smooth(u0);
        const p = [0, 1, 2].map(i => lerp(s.p0[i], s.p1[i], u)), l = [0, 1, 2].map(i => lerp(s.l0[i], s.l1[i], u));
        cam.position.set(...p); cam.lookAt(...l); cam.fov = lerp(s.f0 ?? 40, s.f1 ?? s.f0 ?? 40, u); cam.updateProjectionMatrix(); return;
      }
      a = s.b;
    }
  };
  const sh = (b, p0, p1, l0, l1, f0 = 40, f1 = f0, lin = true) => ({ b, p0, p1, l0, l1: l1 || l0, f0, f1, lin });
  let shakeAmp = 0;

  // ---------- scenes ----------
  const winds = {
    s1: (lt, t) => lt < 4 ? [-2.4 * (1 - ramp(lt, 2.5, 4)) - 0.7, 0.7, 0.4] : (lt > 8 && lt < 10.5 ? [-1.8, 0.4, -0.9] : [-0.5, 0.15, 0.1]),
    s2: () => [0.3, 0.1, -0.2], s3: () => [-0.2, 0.1, 0.2], s4: (lt) => [-2.0, 0.6, 0.5 + 0.5 * Math.sin(lt)], s5: () => [-0.3, 0.05, 0], s6: () => [0, 0, 0], p1: (lt) => [-1.3, 0.35, 0.5 * Math.sin(lt * 1.3)], p2: (lt) => lt < 6 ? [-0.8, 0.2, 0.2] : [-13, 3.2, 1.2 * Math.sin(lt * 5)]
  };
  const SCEN = {};

  // ---- S1: hall ----
  SCEN.s1 = (lt, t) => {
    hall.g.visible = true; setBG(0xcfe3f4);
    const door = hall.door; door.rotation.y = -kf(lt, [[0.4, 0], [1.7, 1.6]], smooth); // створка открывается ВНУТРЬ холла: Лётчик толкает её снаружи, никого не задевает
    hall.doorLight.intensity = kf(lt, [[0.3, 0], [1.6, 9], [6, 6]]);
    // pilot
    show(P, PL);
    const pilotPts = [[0.9, 0, 10.8], [0.2, 0, 8.0], [-1.5, 0, 5.5], [-3.6, 0, 3.2]];
    if (lt < 1.0) { walk(PL, 's1_pilot_in', lt, [[0.9, 0, 12.6], [0.9, 0, 10.8]]); PL.root.rotation.y = PI; }
    else if (lt < 8.0) { place(PL, 0.9, 0, 10.8, PI); PL.p.aR = [0, -1.3 + 0.05 * Math.sin(lt), 0.15, 0]; }
    else { walk(PL, 's1_pilot', lt, pilotPts); if (lt > 11.5) PL.root.rotation.y = lerpAng(PL.root.rotation.y, -0.5, smooth(ramp(lt, 11.5, 12.2))); }
    // prince path
    const inPts = [[0.2, 0, 12.4], [0.2, 0, 8.3]], slowPts = [[0.2, 0, 8.3], [-2.2, 0, 7.2], [-2.2, 0, 5.6]], railPts = [[-2.2, 0, 5.6], [-5.0, 0, 3.2]];
    if (lt < 2.6) walk(P, 's1_prince_in', lt, inPts, { amt: 0.9 });
    else if (lt < 7.2) { const u = walk(P, 's1_prince_slow', lt, slowPts, { amt: 0.6 }); if (lt < 4.6) { place(P, 0.2, 0, 8.3, PI); P.p.amt = 0; } }
    else if (lt < 9.5) { place(P, -2.2, 0, 5.6, PI); walk(P, 's1_prince_rail', lt, railPts, { amt: 1.2 }); }
    else if (lt < 16.5) { place(P, -5.0, 0, 3.2, 0); P.root.rotation.y = lerpAng(Math.atan2(-2.8, -2.4), 0.55, smooth(ramp(lt, 9.4, 10.0))); }
    else { walk(P, 's1_prince_up', lt, [[-5.0, 0, 3.2], [-3.8, 0, 1.2], [-3.5, 0, -0.8]]); }
    if (lt >= 2.6 && lt < 4.6) P.root.rotation.y = PI;
    if (lt >= 4.6 && lt < 8.0) { /* yaw follows path */ }
    P.p.hy = kf(lt, [[2.6, 0], [3.2, -0.5], [3.9, 0.5], [4.6, 0]]) ; P.p.hx = kf(lt, [[2.6, 0], [3.4, -0.3], [4.6, -0.3], [5.0, 0]]);
    P.p.smile = 0.6; P.p.brow = [-0.1, 0.6]; P.p.look = [Math.sin(lt * 1.5) * 0.4, 0.2];
    if (lt > 7.0 && lt < 8.2) { P.p.hx = -0.12 - 0.1 * Math.abs(Math.sin((lt - 7.0) * 7)); P.p.brow = [-0.35, -0.2]; P.p.smile = 0.15; P.p.blink = 0.4; P.p.look = [0, 0.5]; }
    if (lt >= 9.5 && lt < 10.1) { P.p.aL = [-0.5, 0.3, 1.2, 0]; }
    // bell reaction
    const rf = lt - 10.15;
    if (lt >= 10.0 && lt < 10.15) { P.p.sq = 1 + 0.05 * ramp(lt, 10.0, 10.15) * -1; }
    if (rf >= 0) {
      P.p.bounce = 0.14 * Math.max(0, Math.sin(clamp(rf / 0.32) * PI)); P.p.sq = rf < 0.32 ? 1 + 0.12 * Math.sin(clamp(rf / 0.32) * PI) : 1 - 0.12 * Math.exp(-(rf - 0.32) * 8) * Math.cos((rf - 0.32) * 18);
      const u = spring(lt - 10.35, 16, 8) * (1 - smooth(ramp(lt, 15.6, 16.2)));
      P.p.aL = lerpA([0.0, 0.1, 0.1, 0], earsL, clamp(u, 0, 1.25)); P.p.aR = lerpA([0.0, -0.1, 0.1, 0], earsR, clamp(u, 0, 1.25));
      P.p.blink = lt < 11.6 ? 1 : (lt < 12.4 ? 0.5 : -1); P.p.open = lt < 10.6 ? 0.9 : 0; P.p.smile = lt < 11.6 ? -0.5 : 0.1; P.p.brow = [0.5 * (lt < 12 ? 1 : 0), 0.3]; P.p.tx = lt < 12.2 ? 0.1 : 0; P.p.hx = lt < 12.2 ? 0.1 : 0;
      if (lt > 12.4 && lt < 14.6) { P.p.hx = 0.18; talk(P, true, lt, 0.1); P.p.brow = [-0.25, 0.2]; P.p.aL = lerpA([0.0, 0.1, 0.1, 0], earsL, 0.7 * (1 - smooth(ramp(lt, 14.2, 14.9)))); P.p.aR = lerpA([0.0, -0.1, 0.1, 0], earsR, 0.7 * (1 - smooth(ramp(lt, 14.2, 14.9)))); }
      if (lt > 14.8 && lt < 16.5) { P.p.hx = -0.1; P.p.smile = 0.5; P.p.look = [0.8, 0.2]; }
      if (lt > 15.6 && lt < 16.4) P.p.aL = lerpA([0, 0.1, 0.1, 0], [-0.7, 0.4, 1.5, 0], smooth(ramp(lt, 15.6, 15.9)) * (1 - smooth(ramp(lt, 16.1, 16.4))));
    }
    if (lt >= 16.4) { P.p.hx = -0.1; P.p.smile = 0.4; }
    if (lt >= 15.6 && lt < 16.5) { /* scarf adjust */ }
    // pilot hand on shoulder & talk
    if (lt >= 11.6) {
      PL.p.aR = lerpA([0, -0.1, 0.1, 0], [-0.25, -1.15, 0.2, 0], smooth(ramp(lt, 11.8, 12.4))); if (lt > 16.2) PL.p.aR = lerpA(PL.p.aR, [0, -0.1, 0.1, 0], smooth(ramp(lt, 16.2, 16.8)));
      talk(PL, spk('s1', 'ЛЁТЧИК', lt), lt, 0.5); PL.p.smile = Math.max(PL.p.smile, 0.5); PL.p.hy = 0.35; PL.p.hx = 0.1;
    }
    // sitters on steps
    const sits = [[1.2, 2], [3.2, 3], [4.4, 2], [0.4, 4], [2.0, 0]];
    KID.slice(8, 12).concat([KID[7]]).forEach((k, i) => { show(k); const [x, si] = sits[i]; const top = (si + 1) * 0.5, zf = -1 - si * 1.1; place(k, x, top - 0.51, zf - 0.4 + 0.0, 0); k.p.sit = 1; k.p.aL = [-0.5, 0.1, 0.8, 0]; k.p.aR = [-0.5, -0.1, 0.8, 0]; k.p.hy = 0.3 * Math.sin(lt * 0.6 + i * 2); k.p.smile = 0.5; });
    // runners
    for (let i = 0; i < 7; i++) {
      const k = KID[i], t0 = 7.2 + i * 0.18, z0 = 4.2 + (i % 4) * 0.9, sp = 6.0 + (i % 3) * 0.5, x0 = 8 + (i % 2) * 2;
      const pts = [[x0, 0, z0], [-3.6, 0, z0 - 0.6], [-3.5, 0, -0.8], [-3.5, 4.5, -10.2]];
      const len = Math.hypot(x0 + 3.6, 0.6) + 5 + 10; const d = (lt - t0) * sp; if (d < 0 || d > len + 1) { k.root.visible = false; continue; }
      show(k); let r;
      if (d < Math.hypot(x0 + 3.6, 0.6)) { const f = d / Math.hypot(x0 + 3.6, 0.6); r = [lerp(x0, -3.6, f), 0, lerp(z0, z0 - 0.6, f)]; k.root.rotation.y = -PI / 2; }
      else { const f = clamp((d - Math.hypot(x0 + 3.6, 0.6)) / 15); const z = lerp(z0 - 0.6, -10, f); r = [lerp(-3.6, -3.5, f), S.stepY(z), z]; k.root.rotation.y = PI; }
      k.root.position.set(...r); k.p.amt = 1.5; k.p.walk = 2 * PI * 3.2 * (lt - t0); k.p.aL = null; k.p.smile = 0.7; k.p.open = 0.3;
    }
    // bell
    const br = lt - 10.0; hall.rings.forEach((m, i) => { const u = (br - i * 0.18); m.material.opacity = (u > 0 && u < 0.9) ? 0.7 * (1 - u / 0.9) : 0; const s = 0.3 + Math.max(0, u) * 2.2; m.scale.set(s, s, s); });
    hall.bell.rotation.x = br > 0 && br < 1.7 ? 0.12 * Math.sin(br * 70) * (1 - br / 1.7) : 0;
    shakeAmp = (lt > 10.0 && lt < 10.9) ? 0.05 * (1 - (lt - 10.0) / 0.9) : 0;
    camShots(lt, [
      sh(3.0, [-1.6, 1.5, 1.5], [-0.8, 1.5, 3.8], [0.4, 1.5, 9.6], [0.3, 1.4, 9.4], 42),
      sh(4.6, [1.1, 1.5, 4.4], [0.9, 1.5, 4.9], [0.2, 1.35, 8.3], [0.2, 1.35, 8.3], 34),
      sh(6.0, [0.2, 1.3, 7.8], [0.2, 1.3, 7.8], [0.2, 2.2, -4.5], [0.2, 7.2, -2.0], 50),
      sh(7.0, [0.4, 0.35, 5.2], [-0.2, 0.35, 4.6], [-1.2, 0.25, 6.6], [-2.1, 0.25, 5.8], 40),
      sh(8.0, [-2.0, 1.55, 3.7], [-2.0, 1.55, 4.1], [-2.2, 1.55, 5.6], [-2.2, 1.55, 5.6], 32),
      sh(10.0, [4.5, 2.0, 9.0], [3.5, 2.0, 8.0], [-2.0, 1.2, 3.0], [-3.0, 1.2, 3.0], 46),
      sh(10.5, [-4.0, 5.3, 5.0], [-4.2, 5.4, 4.6], [-6.1, 5.6, 2.5], [-6.1, 5.6, 2.5], 40),
      sh(12.3, [-2.3, 1.5, 6.2], [-2.6, 1.5, 5.6], [-4.9, 1.3, 3.2], [-4.9, 1.3, 3.2], 38),
      sh(16.3, [-2.8, 1.55, 6.8], [-3.2, 1.5, 6.0], [-4.2, 1.2, 3.2], [-4.2, 1.2, 3.2], 40, 34),
      sh(17.5, [-3.8, 0.7, 4.2], [-3.6, 0.8, 3.6], [-3.5, 2.0, -5], [-3.5, 2.6, -6], 50),
    ]);
  };

  // ---- S2: math class ----
  SCEN.s2 = (lt, t) => {
    cls.g.visible = true; setBG(0xbfdcf0);
    classKids(lt, 's2');
    // chalk board
    cls.drawBoard(ramp(lt, 3.5, 5.0));
    // prince walk + sit
    show(P, T, GG);
    const seat = SEAT.prince;
    if (lt < 2.0) { walk(P, 's2_prince', lt, [[-1.7, 0, 3.2], [-1.7, 0, -0.45]], { amt: 0.9 }); }
    else { const u = smooth(ramp(lt, 2.0, 2.7)); const x = lerp(-1.7, seat[0], u), z = lerp(-0.45, seat[1] + 0.07, u); place(P, x, 0, z, lerpAng(PI, PI, u)); P.root.rotation.y = lerpAng(Math.atan2(0.0, -1), PI, 1); P.p.sit = u; if (u < 1) { P.root.rotation.y = lerpAng(PI / 2 + 0.0, PI, smooth(ramp(lt, 2.0, 2.4))); } P.p.aL = lerpA([0, 0.1, 0.1, 0], [-0.55, 0.12, 0.9, 0], u); P.p.aR = lerpA([0, -0.1, 0.1, 0], [-0.55, -0.12, 0.9, 0], u); }
    P.p.smile = 0.3;
    if (lt >= 2.7 && lt < 4.0) { P.p.hx = kf(lt, [[2.7, 0], [3.0, 0.5], [3.6, 0.5], [4.0, -0.1]]); P.p.hy = kf(lt, [[3.6, 0], [4.0, 0]]); }
    if (lt >= 2.7 && lt < 4.2) { P.p.hy = kf(lt, [[2.7, 0], [3.2, 0], [3.6, -0.8], [4.2, -0.8]]); P.p.hx = kf(lt, [[2.7, 0], [3.0, 0.5], [3.4, 0.5], [3.6, -0.15], [4.2, -0.25]]); P.p.look = [-0.8, 0.2]; }
    if (lt >= 4.2 && lt < 5.4) { P.p.hy = kf(lt, [[4.2, -0.8], [4.6, 0]]); P.p.hx = kf(lt, [[4.2, -0.25], [4.6, 0]]); }
    if (lt >= 5.4 && lt < 6.6) { P.p.hz = kf(lt, [[5.4, 0], [5.9, 0.28]]); P.p.brow = [-0.3, -0.3]; P.p.smile = -0.2; P.p.hx = 0.05; }
    if (lt >= 6.4) {
      const ru = smooth(ramp(lt, 6.4, 7.4)); P.p.aR = lerpA([-0.55, -0.12, 0.9, 0], [0.2, -2.9, 0.15, 0], ru); P.p.hz = lt < 13.5 ? 0.18 : lerp(0.18, 0, smooth(ramp(lt, 13.5, 14.5)));
      if (lt < 6.8) P.p.hz = kf(lt, [[6.4, 0.28], [6.8, 0.15]]);
      P.p.brow = [-0.15, 0.2]; P.p.smile = 0.3; talk(P, spk('s2', 'ПРИНЦ', lt), lt, 0.3);
      if (lt > 13.8) P.p.aR = lerpA([0.2, -2.9, 0.15, 0], [-0.55, -0.12, 0.9, 0], smooth(ramp(lt, 13.8, 14.6)));
    }
    P.p.hx = P.p.hx || 0;
    if (lt > 14.2) { P.p.hz = 0; P.p.hx = 0; P.p.smile = 0.3; P.p.hy = 0; }
    if (lt >= 15.5) { const tu = smooth(ramp(lt, 15.8, 16.6)); P.p.ty = 1.35 * tu; P.p.hy = 1.0 * tu; P.p.smile = 0.5 + 0.5 * tu; P.p.look = [0.4, 0]; }
    if (lt >= 18.4) { P.p.ty = 1.35 * (1 - smooth(ramp(lt, 18.4, 19.0))); P.p.hy = lerp(1.0, -0.8, smooth(ramp(lt, 18.4, 19.0))); P.p.look = [-0.8, 0.2]; P.p.open = 0.15 + 0.2 * Math.abs(Math.sin(lt * 7)); }
    // teacher
    const tx = -0.6, tz = -6.3;
    place(T, tx, 0, tz, PI);
    const wr = ramp(lt, 3.5, 5.0);
    if (lt < 3.4) { T.p.aR = [-0.3, -0.2, 0.3, 0]; }
    else if (lt < 5.4) { T.p.aR = [-2.4 + 0.15 * Math.sin(lt * 14), -0.5, 0.5, 0]; T.root.position.x = tx + 0.8 * wr; }
    else { T.root.rotation.y = lerpAng(PI, 0.2, smooth(ramp(lt, 5.4, 6.0))); T.p.aR = [-0.4, -0.3, 0.4, 0]; T.root.position.x = tx + 0.8; }
    T.p.hx = lt > 7.6 && lt < 8.1 ? 0.2 * Math.sin((lt - 7.6) * 12.5) : 0; T.p.smile = 0.4;
    if (lt > 12.8 && lt < 14.6) { T.p.brow = [0.4, 1]; T.p.open = 0.45; T.p.smile = 0.0; T.p.aR = [-0.6, -0.3, 0.9, 0]; }
    if (lt >= 16.8 && lt < 17.2) { T.p.hx = 0.15 * Math.sin((lt - 16.8) * 30); T.p.aL = [-1.2, 0.2, 1.8, 0]; T.p.open = 0.3; }
    if (lt >= 17.0) { talk(T, spk('s2', 'УЧИТЕЛЬНИЦА', lt), lt, 0.0); T.p.brow = [0.3, 0.5]; if (lt > 17.4) T.p.aL = null; T.root.rotation.y = 0.2; }
    // girl
    sitAt(GG, SEAT.girl, lt); GG.p.smile = 0.4;
    if (lt > 15.2 && lt < 17.0) { const lu = smooth(ramp(lt, 15.0, 15.5)) * (1 - smooth(ramp(lt, 16.6, 17.2))); GG.p.tx = 0.4 * lu; GG.p.hx = 0.1 * lu; talk(GG, lt > 15.3 && lt < 16.7, lt, 0.3); GG.p.brow = [-0.2, 0.3]; }
    // laughter
    if (lt > 14.1 && lt < 15.8) {
      const a = Math.min(1, ramp(lt, 14.1, 14.4)) * (1 - ramp(lt, 15.2, 15.8));
      KID.forEach((k, i) => { if (!k.root.visible) return; k.p.open = 0.5 * a; k.p.smile = 0.9; k.p.bounce = 0.02 * a * Math.abs(Math.sin(lt * 17 + i)); k.p.hz = 0.1 * a * Math.sin(lt * 13 + i * 2); k.p.blink = 0.5 * a; });
      BU.forEach((b, i) => { b.p.open = 0.8 * a; b.p.smile = 1; b.p.bounce = 0.04 * a * Math.abs(Math.sin(lt * 15 + i)); b.p.aL = [-1.0 * a, 0.5, 0.2, 0]; b.p.blink = 0.6 * a; });
    }
    camShots(lt, [
      sh(2.6, [-5.8, 3.0, -4.6], [-4.8, 2.6, -3.6], [-1.6, 0.9, 1.8], [-1.0, 0.9, 0.5], 42),
      sh(4.0, [-0.1, 1.55, -2.3], [-0.2, 1.5, -2.1], [-0.62, 1.3, -0.45], [-0.62, 1.3, -0.45], 34),
      sh(5.4, [-2.2, 2.5, 5.0], [-1.8, 2.4, 4.0], [0.5, 1.7, -6.5], [0.3, 1.7, -6.5], 40),
      sh(6.4, [-0.2, 1.45, -2.0], [-0.3, 1.45, -1.8], [-0.62, 1.35, -0.45], [-0.62, 1.35, -0.45], 30),
      sh(7.8, [-2.4, 1.7, -2.6], [-2.0, 1.6, -2.3], [-0.5, 1.5, -0.45], [-0.5, 1.5, -0.45], 36),
      sh(13.0, [0.0, 1.5, -2.5], [-0.35, 1.45, -1.9], [-0.62, 1.35, -0.45], [-0.62, 1.35, -0.45], 34, 29),
      sh(14.2, [0.8, 1.7, -3.2], [0.8, 1.7, -3.4], [-0.6, 1.65, -6.3], [-0.6, 1.65, -6.3], 35),
      sh(15.4, [-5.5, 2.4, -4.5], [-5.0, 2.3, -3.9], [1.0, 1.0, 1.5], [1.0, 1.0, 1.5], 46),
      sh(16.9, [1.6, 1.5, -1.7], [1.4, 1.5, -1.5], [-0.62, 1.3, 0.7], [-0.62, 1.4, 0.9], 40),
      sh(18.4, [1.0, 1.6, -3.0], [0.9, 1.65, -3.2], [-0.6, 1.65, -6.3], [-0.6, 1.65, -6.3], 38),
      sh(19.5, [-0.3, 1.6, -2.2], [-0.5, 1.55, -1.8], [-0.62, 1.35, -0.45], [-0.62, 1.35, -0.45], 30),
    ]);
  };

  // ---- S3: reading ----
  SCEN.s3 = (lt, t) => {
    cls.g.visible = true; setBG(0xbfdcf0); cls.drawBoard(0);
    classKids(lt, 's3'); show(P, T, GG);
    const seat = SEAT.prince; const front = [0.2, 0, -5.4];
    // prince
    if (lt < 0.9) { const u = smooth(ramp(lt, 0.2, 0.8)); place(P, lerp(seat[0], -1.7, u), 0, lerp(seat[1] + 0.07, -0.45, u), PI); P.p.sit = 1 - u; P.p.aL = lerpA([-0.55, 0.12, 0.9, 0], [0, 0.1, 0.1, 0], u); P.p.aR = lerpA([-0.55, -0.12, 0.9, 0], [0, -0.1, 0.1, 0], u); P.root.rotation.y = lerpAng(PI, PI, u); }
    else if (lt < 2.4) { walk(P, 's3_prince', lt, [[-1.7, 0, -0.45], [-1.7, 0, -4.4], [0.2, 0, -5.4]], { amt: 1.1 }); }
    else if (lt < 10.2) { place(P, 0.2, 0, -5.4, lerpAng(PI, 0.0, smooth(ramp(lt, 2.3, 2.8)))); }
    else { walk(P, 's3_back', lt, [[0.2, 0, -5.4], [-0.9, 0, -4.0], [-1.7, 0, -2.0]], { amt: 1.0 }); P.p.hx = 0.05; P.p.smile = 0.5; }
    if (lt >= 10.95) { sitAt(P, seat, lt); P.p.amt = 0; }
    // book
    if (lt > 2.2 && lt < 10.4) {
      bookP.visible = true; const grab = smooth(ramp(lt, 2.2, 2.9)); const down = smooth(ramp(lt, 6.4, 7.0));
      P.p.aL = lerpA([0, 0.1, 0.1, 0], [-1.05, 0.28, 1.15, 0], grab * (1 - down) + 0.0); P.p.aR = lerpA([0, -0.1, 0.1, 0], [-1.05, -0.28, 1.15, 0], grab * (1 - down));
      bookP.position.y = lerp(0.05, 0.14, grab); bookP.rotation.x = -0.7 + 0.5 * down; bookP.position.z = 0.3 + 0.05 * down;
      if (lt > 4.3) { bookP.rotation.z = 0; }
      if (lt > 6.4) { P.p.aL = lerpA([-1.05, 0.28, 1.15, 0], [-0.1, 0.12, 0.2, 0], down); P.p.aR = lerpA([-1.05, -0.28, 1.15, 0], [-0.1, -0.12, 0.2, 0], down); bookP.rotation.x = -0.7 + 1.0 * down; bookP.position.set(0.15 * down, lerp(0.14, -0.15, down), lerp(0.3, 0.2, down)); }
    }
    if (lt > 2.8 && lt < 6.4) {
      P.p.hx = lt < 4.2 ? 0.4 : (lt < 4.6 ? 0.3 : 0.4); P.p.look = [Math.sin(lt * 2.4) * 0.6, -0.8]; P.p.smile = 0.2;
      if (lt > 3.7 && lt < 4.8) { P.p.blink = smooth(ramp(lt, 3.7, 4.0)) * (1 - smooth(ramp(lt, 4.5, 4.8))); P.p.brow = [0.2, 0.3]; P.p.hx = 0.05; }
      if (lt > 4.8) { P.p.smile = 0.6; P.p.hx = 0.25; talk(P, lt < 6.2 && lt > 5.0, lt, 0.5); }
    }
    if (lt > 6.3 && lt < 10.2) { P.p.hx = 0; P.p.look = [0, 0.1]; P.p.smile = 0.2; talk(P, lt < 9.7, lt, 0.25); P.p.brow = [-0.2, 0.1]; }
    // teacher
    const tsit = smooth(ramp(lt, 9.0, 10.0));
    if (lt < 9.0) { place(T, -3.0, 0, -5.4, 1.2); T.p.aR = lt < 2.0 ? [-0.8, -0.8, 0.3, 0] : null; T.root.rotation.y = lerpAng(PI, 0.9, smooth(ramp(lt, 0.0, 0.6))); T.p.smile = 0.3; if (lt < 6.4) T.root.rotation.y = lerpAng(T.root.rotation.y, 0.9, 1); if (lt > 6.4 && lt < 9) { T.p.smile = 0; T.p.brow = [0.2, 0.4]; } }
    else { const x = lerp(-3.0, -4.6, tsit), z = lerp(-5.4, -4.95, tsit); place(T, x, 0, z + 0.07 * tsit, lerpAng(0.9, PI, tsit)); T.p.sit = tsit; T.p.aL = lerpA([0, 0.1, 0.1, 0], [-0.5, 0.1, 0.8, 0], tsit); T.p.aR = lerpA([0, -0.1, 0.1, 0], [-0.5, -0.1, 0.8, 0], tsit); T.p.brow = [0.2, 0.3]; }
    // girl nod
    GG.p.smile = 0.4; if (lt > 10.9) { GG.p.hx = 0.25 * Math.max(0, Math.sin((lt - 10.9) * 9)) * (1 - ramp(lt, 11.6, 12.0)); GG.p.smile = 0.9; }
    // kids glance + react
    KID.forEach((k, i) => { if (!k.root.visible) return; k.p.smile = 0.45; const gl_ = smooth(ramp(lt, 5.2, 5.6)) * (1 - smooth(ramp(lt, 6.4, 6.8))); k.p.hy = (i % 2 ? 0.7 : -0.7) * gl_; if (lt > 5.2 && lt < 6.0) { k.p.smile = 0.9; k.p.open = 0.25 * (1 - ramp(lt, 5.4, 6.0)); } if (lt > 6.4) { k.p.smile = 0.1; k.p.hy = 0; k.p.hx = 0; } });
    // bullies rock until silence
    const rock = (lt < 8.2 ? 1 : 1 - smooth(ramp(lt, 8.2, 8.9)));
    BU.forEach((b, i) => { b.p.smile = lt < 6.4 ? 0.8 : 0; if (lt > 6.4) { b.p.hx = 0; } if (lt > 9.1) { b.p.hx = 0.6 * smooth(ramp(lt, 9.1, 9.7)) * (i === 0 ? 1 : 0.3); b.p.smile = -0.2; } });
    const th = (i) => 0.3 * rock * (0.5 + 0.5 * Math.sin(2 * PI * 0.9 * lt + i * 1.5));
    tiltChair(3.4, -1, rowZ[2], th(0), BU[0]); tiltChair(3.4, 1, rowZ[2], th(1), BU[1]);
    // prince chair if returning not needed
    camShots(lt, [
      sh(2.2, [-5.5, 2.5, 5.0], [-4.5, 2.4, 3.5], [-1.5, 1.0, -1.5], [-0.8, 1.0, -3.0], 42),
      sh(3.6, [0.2, 1.15, -3.5], [0.2, 1.2, -3.7], [0.2, 1.05, -5.3], [0.2, 1.05, -5.3], 36),
      sh(5.2, [0.0, 1.6, -2.7], [0.15, 1.6, -3.3], [0.2, 1.5, -5.4], [0.2, 1.5, -5.4], 38, 32),
      sh(6.3, [2.2, 1.7, -2.6], [2.0, 1.7, -2.2], [-0.2, 1.0, 1.0], [-0.2, 1.0, 1.0], 48),
      sh(8.6, [-0.4, 1.6, -2.4], [-0.1, 1.6, -2.9], [0.2, 1.5, -5.4], [0.2, 1.5, -5.4], 36, 32),
      sh(10.2, [1.6, 1.8, -3.0], [1.2, 1.8, -2.5], [-0.5, 1.0, 1.5], [-0.5, 1.0, 1.5], 46),
      sh(10.9, [2.6, 2.0, -3.6], [2.4, 2.0, -3.2], [-0.8, 1.1, -4.2], [-1.4, 1.1, -3.0], 42),
      sh(12.0, [1.0, 1.5, -0.8], [0.7, 1.5, -0.5], [-0.62, 1.45, 1.2], [-0.62, 1.45, 1.2], 32),
    ]);
  };

  // ---- S4: recess on the stairs ----
  SCEN.s4 = (lt, t) => {
    hall.g.visible = true; setBG(0xcfe3f4); hall.doorLight.intensity = 0; hall.door.rotation.y = 0;
    show(P, GB); pot.visible = true; pot.position.set(2.2, 1.0, -2.35); pot.scale.setScalar(0.7);
    const watering = ramp(lt, 10.3, 11.3);
    soil.material = toon(new THREE.Color(0x8a6a45).lerp(new THREE.Color(0x3a281a), smooth(watering)).getHex());
    // prince
    const A = [[-3.5, 2.5, -5.9], [-3.5, 0.5, -1.9], [-0.5, 0.5, -1.55], [2.2, 0.5, -1.55]];
    let pyaw = PI;
    if (lt >= 8.6) pyaw = lerpAng(PI, PI / 2, smooth(ramp(lt, 8.6, 9.4)));
    if (lt >= 9.6) pyaw = lerpAng(PI / 2, PI, smooth(ramp(lt, 9.6, 10.2)));
    if (lt >= 11.3) pyaw = lerpAng(PI, PI / 2, smooth(ramp(lt, 11.3, 11.8)));
    if (lt < 2.8) { walk(P, 's4_prince', lt, A, { amt: 1.0 }); const u = clamp(lt / 2.8); const r = polyAt(A, u).p; P.root.position.y = r[1]; }
    else if (lt < 12.0) { place(P, 2.2, 0.5, -1.55, pyaw); }
    else { walk(P, 's4_up', lt, [[2.2, 0.5, -1.55], [0.4, 0.5, -1.55]]); }
    if (lt >= 2.8 && lt < 4.8) { P.p.hy = kf(lt, [[2.8, 0], [3.2, 0.0]]); P.p.hx = 0.35 * smooth(ramp(lt, 2.8, 3.3)); P.p.smile = 0.6; }
    if (lt >= 3.8 && lt < 4.8) { P.p.aR = lerpA([0, -0.1, 0.1, 0], [-0.2, -0.45, 1.6, 0], smooth(ramp(lt, 3.8, 4.3))); P.p.hx = 0.1; }
    let paperAR = null;
    if (lt >= 4.7 && lt < 9.3) {
      paper.visible = lt < 8.95; paper.position.set(0.0, -0.1, 0.0);
      const tilt = smooth(ramp(lt, 5.0, 5.5)); const wob = lt > 5.5 && lt < 7.2 ? 0.1 * Math.sin((lt - 5.5) * 6) : 0;
      paperAR = lerpA(lerpA([-0.2, -0.45, 1.6, 0], [-1.35, -0.1, 0.9, 0], tilt), [-0.6, -0.15, 2.0, 0], smooth(ramp(lt, 8.5, 8.9)));
      P.p.aR = paperAR; paper.rotation.set(0.0, 0, (-0.5 * tilt) - wob);
      P.p.hx = 0.45 * tilt; P.p.look = [0, -0.8]; P.p.smile = 0.7;
      const tip = (lt > 5.2 && lt < 7.2) ? 0.06 * Math.sin(clamp((lt - 5.2) / 2.0) * PI) : 0; P.root.position.y = 0.5 + tip; P.p.bounce = 0;
      if (lt > 8.0) { P.p.hx = 0.25; P.p.hy = lerp(0, 0.6, smooth(ramp(lt, 8.0, 8.6))); P.p.look = [0.6, 0]; }
    }
    if (lt >= 9.3 && lt < 12.0) { P.p.hx = 0.2; P.p.hy = lt < 9.6 ? 0.6 : lerp(0.6, 0.0, smooth(ramp(lt, 9.6, 10.2))); P.p.look = [0.3, 0.1]; P.p.smile = 0.9; if (lt > 11.3) P.p.hy = lerp(0.0, 0.5, smooth(ramp(lt, 11.3, 11.8))); talk(P, lt > 10.3 && lt < 12.0, lt, 0.8); }
    if (lt >= 12.0) { paper.visible = false; P.p.smile = 0.8; }
    // girl with braids: ВХОДИТ ходьбой издалека со стаканом, передаёт его Принцу из рук в руки
    const GP = [[8.8, 0.5, -1.85], [5.4, 0.5, -1.75], [3.05, 0.5, -1.55]];
    const carryAR = [-0.9, -0.1, 1.4, 0], GOFF = V(0, 0.085, 0);
    let G0 = null;
    glassCup.visible = false; scene.add(glassCup);
    if (lt < 4.3) { GB.root.visible = false; }
    else if (lt < 12.0) {
      GB.root.visible = true;
      if (lt < 7.6) walk(GB, 's4_girl', lt, GP, { amt: 0.9 }); else place(GB, 3.05, 0.5, -1.55, -PI / 2);
      GB.p.aR = carryAR; GB.p.smile = 0.6; GB.p.hx = 0.05; talk(GB, lt > 8.3 && lt < 9.7, lt, 0.5);
      // положение стакана: несёт в руке -> протягивает к точке встречи Mp -> Принц несёт к цветку -> держит у груди
      const carryPos = handWorld(GB, GB.armR, t).add(GOFF);
      const Mp = V(2.62, 1.3, -1.6), potP = V(2.2, 1.6, -2.13), chestP = V(2.38, 1.25, -1.78);
      const aGive = smooth(ramp(lt, 8.5, 9.3)), aPour = smooth(ramp(lt, 9.6, 10.2)), aBack = smooth(ramp(lt, 11.2, 11.8));
      G0 = carryPos.clone().lerp(Mp, aGive).lerp(potP, aPour).lerp(chestP, aBack);
      const tiltG = kf(lt, [[10.0, 0], [10.4, 1.1], [11.1, 1.1], [11.4, 0]], smooth);
      // девочка протягивает руку со стаканом (IK), после передачи опускает руку
      if (lt >= 8.5 && lt < 10.1) {
        const ik = reachHand(GB, GB.armR, (lt < 9.6 ? G0 : Mp).clone().sub(GOFF), carryAR, t);
        const w = smooth(ramp(lt, 8.5, 9.1)) * (1 - smooth(ramp(lt, 9.6, 10.1)));
        GB.p.aR = lerpA(lt < 9.6 ? carryAR : [0, -0.1, 0.1, 0], ik.a, w); GB.p.tx = 0.12 * w;
      } else if (lt >= 10.1) GB.p.aR = [0, -0.1, 0.1, 0];
      if (lt > 11.2) { const sg = Math.sin(clamp((lt - 11.2) / 0.7) * PI); GB.p.aL = [0, 0.1 + 0.6 * sg, 0.1, 0]; GB.p.aR = [0, -0.1 - 0.6 * sg, 0.1, 0]; GB.p.bounce = 0.04 * sg; GB.p.hz = 0.15 * sg; GB.p.smile = 0.9; }
      // Принц берёт стакан обеими руками, поливает цветок
      if (lt >= 8.95) {
        const wI = smooth(ramp(lt, 8.95, 9.5)) * (1 - 0 * aBack);
        const side = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), P.root.rotation.y);
        const iL = reachHand(P, P.armL, G0.clone().addScaledVector(side, 0.075), [-0.5, 0.2, 1.0, 0], t), iR = reachHand(P, P.armR, G0.clone().addScaledVector(side, -0.075), [-0.5, -0.2, 1.0, 0], t);
        P.p.aL = lerpA([0, 0.1, 0.1, 0], iL.a, wI); P.p.aR = lerpA(paperAR || [-0.6, -0.15, 2.0, 0], iR.a, wI);
      }
      // стакан: наклон и вода
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-tiltG, 0, 0));
      glassCup.position.copy(G0); glassCup.quaternion.copy(q); glassCup.visible = true;
      const flow = ramp(lt, 10.35, 10.5) * (1 - ramp(lt, 11.05, 11.2));
      const wl = lerp(0.1, 0.012, smooth(ramp(lt, 10.35, 11.1))); const water = glassCup.children[1]; water.scale.set(0.055, wl, 0.055); water.position.y = -0.04 + wl / 2;
      if (flow > 0.5) { const lip = V(0, 0.07, -0.06).applyQuaternion(q).add(G0); const soilY = 1.0 + 0.31 * 0.7 + 0.01; drops.forEach((d, i) => { const f = ((lt * 2.4 + i / drops.length) % 1); d.visible = true; d.position.set(lip.x, lip.y - (lip.y - soilY) * f * f, lip.z); d.scale.set(0.02, 0.05, 0.02); }); }
      if (lt >= 12.0) glassCup.visible = false;
    }
    else { walk(GB, 's4_up', lt, [[3.05, 0.5, -1.55], [1.3, 0.5, -1.15]]); }
    if (lt >= 12.0 && lt < 13.0) { glassCup.visible = true; P.p.aR = [-0.9, -0.1, 1.4, 0]; const h2 = handWorld(P, P.armR, t); glassCup.position.copy(h2).add(GOFF); glassCup.quaternion.identity(); glassCup.children[1].scale.set(0.055, 0.012, 0.055); }
    // other kids
    const sit = (k, x, si, face = 0) => { const top = (si + 1) * 0.5; place(k, x, top - 0.51, -1 - si * 1.1 - 0.45, face); k.p.sit = 1; k.p.aL = [-0.5, 0.1, 0.8, 0]; k.p.aR = [-0.5, -0.1, 0.8, 0]; };
    const watch = smooth(ramp(lt, 5.4, 6.0)) * (1 - smooth(ramp(lt, 8.6, 9.2)));
    const faceP = (k) => { const dx = 2.2 - k.root.position.x; return Math.atan2(dx, -2.0 - k.root.position.z) ; };
    [[0, 0.2, 1], [1, -0.4, 2], [2, 1.0, 3], [3, 5.2, 1], [4, 3.4, 4]].forEach(([i, x, si]) => { const k = KID[i]; show(k); sit(k, x, si); k.p.hy = 0; if (lt > 5.4) { const yaw = k.root.rotation.y; const d = faceP(k); k.p.hy = clamp(lerpAng(0, d, 1) * -0.0, -1, 1); k.root.rotation.y = lerpAng(0, d * 0.6, watch); } k.p.smile = lt > 5.4 && lt < 8.8 ? 0.2 : 0.6; if (lt > 5.4 && lt < 8.8) k.p.brow = [0.2, 0.5]; });
    { const k = KID[5]; show(k); place(k, 4.6, 0.5, -1.0, -0.6); k.p.aL = [0, 0.1, 0.1, 0]; k.p.aR = lerpA([0, -0.1, 0.1, 0], [-0.1, -2.2, 1.9, 0], smooth(ramp(lt, 5.8, 6.2)) * (1 - smooth(ramp(lt, 8.4, 8.8)))); k.p.aR[3] = 0; k.p.hz = 0.2 * watch; if (lt > 5.8 && lt < 8.5) { k.p.aR = [-0.1 + 0.0, -1.2, 1.2, -1.2 + 0.4 * Math.sin(lt * 14)]; } k.p.smile = 0.5; }
    { const k = KID[6]; show(k); place(k, 0.5, 0.5, -0.4, 2.4); k.p.amt = 0; }
    scarf.mesh.visible = true;
    camShots(lt, [
      sh(2.8, [-6.5, 1.3, 3.0], [-5.0, 1.6, 2.2], [-3.5, 1.6, -3.5], [-1.0, 1.2, -1.8], 44),
      sh(3.8, [3.6, 1.9, -3.7], [3.2, 1.9, -3.6], [2.2, 1.35, -2.0], [2.2, 1.35, -2.0], 40),
      sh(4.3, [1.0, 1.95, -3.3], [1.2, 1.95, -3.3], [2.2, 1.4, -1.9], [2.2, 1.4, -1.9], 32),
      sh(7.3, [0.4, 1.6, 1.4], [0.8, 1.6, 1.2], [4.4, 1.0, -1.7], [3.6, 1.1, -1.7], 42),
      sh(9.7, [4.4, 2.0, -3.7], [4.1, 2.0, -3.5], [2.55, 1.4, -1.75], [2.55, 1.4, -1.75], 30),
      sh(11.4, [1.0, 2.7, -3.5], [1.2, 2.7, -3.4], [2.2, 1.45, -2.1], [2.2, 1.45, -2.1], 34),
      sh(13.0, [2.9, 1.5, 1.9], [2.6, 1.5, 1.7], [2.4, 1.3, -1.6], [1.8, 1.3, -1.5], 36),
    ]);
  };

  // ---- S5: apartment ----
  SCEN.s5 = (lt, t) => {
    home.g.visible = true; setBG(0x15122a); show(P, PL);
    home.clockM.rotation.z = -(t * 0.05); home.clockH.rotation.z = -(t * 0.004); home.star.scale.setScalar(1 + 0.18 * Math.sin(t * 4.2) + 0.9 * ramp(lt, 12.2, 14.5)); home.star.material.opacity = 0.8 + 0.2 * Math.sin(t * 3);
    // pilot in armchair
    const ac = home.armchair.position; const chairYaw = -1.2;
    const rise = smooth(ramp(lt, 14.4, 15.0)); const walkU = smooth(ramp(lt, 15.0, 15.7)); const sitDown = smooth(ramp(lt, 15.6, 16.0));
    const seatP = [2.5 + 0.18, 0.5 - 0.07]; // seat centre of armchair roughly
    if (lt < 14.4) { place(PL, seatP[0] + 0.12, 0.0 + 0.0, seatP[1] + 0.1, chairYaw); PL.p.sit = 1; PL.root.position.y = 0.0; PL.p.hipY = 0.8 / 1.32; }
    else { const x = lerp(seatP[0] + 0.12, 1.0, walkU), z = lerp(seatP[1] + 0.1, 0.95, walkU); place(PL, x, 0, z, lerpAng(chairYaw, -1.57, smooth(ramp(lt, 14.4, 15.2)))); PL.p.sit = 1 - rise * (1 - sitDown); PL.p.hipY = lerp(0.8 / 1.32, 0.56, rise); if (sitDown > 0) { PL.p.sit = 0; PL.p.hipY = lerp(0.56, 0.16, sitDown); PL.p.lg = [lerp(0, -1.6, sitDown), lerp(0, 1.7, sitDown)]; } PL.p.amt = walkU > 0 && walkU < 1 ? 0.9 : 0; PL.p.walk = 2 * PI * 2.2 * lt; }
    if (lt < 3.8) { bookL.visible = true; PL.p.aL = [-0.95, 0.25, 1.25, 0]; PL.p.aR = [-0.95, -0.25, 1.25, 0]; PL.p.hx = 0.35; PL.p.hy = -0.0; PL.p.smile = 0.3; }
    else { PL.p.hx = 0.1; if (lt > 3.8 && lt < 4.4) { bookL.visible = true; PL.p.aL = lerpA([-0.95, 0.25, 1.25, 0], [-0.3, 0.2, 0.8, 0], smooth(ramp(lt, 3.8, 4.4))); PL.p.aR = lerpA([-0.95, -0.25, 1.25, 0], [-0.3, -0.2, 0.8, 0], smooth(ramp(lt, 3.8, 4.4))); } else if (lt < 14.4) { PL.p.aL = [-0.3, 0.2, 0.8, 0]; PL.p.aR = [-0.3, -0.2, 0.8, 0]; } PL.p.hy = lt > 4 && lt < 14.4 ? 0.0 : 0.0; PL.p.smile = lt > 9.4 && lt < 10.8 ? 0.8 : 0.35; PL.p.look = [-0.5, 0]; }
    // prince
    const entry = [[-4.5, 0, 1.0], [-2.6, 0, 1.0]];
    const rugSeat = [-0.4, 0, 0.9];
    if (lt < 1.8) { walk(P, 's5_prince', lt, entry, { amt: 0.55 }); P.p.hx = 0.3; P.p.smile = -0.2; P.p.aL = [0.0, 0.08, 0.1, 0]; }
    else if (lt < 2.8) { place(P, -2.6, 0, 1.0, 0.3); P.p.hx = 0.35; P.p.smile = -0.1;
      const b1 = lt > 1.9 && lt < 2.2, b2 = lt > 2.3 && lt < 2.6; if (b1) { P.p.lgL = [-0.5, 1.2]; P.p.tz = 0.1; } if (b2) { P.p.lgR = [-0.5, 1.2]; P.p.tz = -0.1; }
      P.p.aL = [-0.4, 0.4, 0.8, 0]; P.p.aR = [-0.4, -0.4, 0.8, 0];
      if (lt > 2.3) { /* scarf off */ } }
    else { const u = smooth(ramp(lt, 2.8, 3.9)); const x = lerp(-2.6, rugSeat[0], u), z = lerp(1.0, rugSeat[2], u); place(P, x, 0, z, lerpAng(0.3, 0.75, smooth(ramp(lt, 2.8, 3.2)))); P.p.amt = u > 0 && u < 1 ? 0.5 : 0; P.p.walk = 2 * PI * 1.6 * (lt - 2.8); P.p.hx = 0.3;
      const sd = smooth(ramp(lt, 3.6, 4.3)); P.p.hipY = lerp(0.56, 0.17, sd); if (sd > 0) { P.p.amt = 0; P.p.lg = [lerp(0, -1.75, sd), lerp(0, 1.9, sd)]; P.p.aL = [-0.95 * sd, 0.3, 0.6 * sd, 0]; P.p.aR = [-0.95 * sd, -0.3, 0.6 * sd, 0]; P.p.tx = 0.12 * sd; P.p.hy = 0.55 * sd; } P.p.smile = -0.1; }
    P.p.boots = lt < 2.4;
    boots.visible = lt >= 2.4; boots.position.set(-4.1, 0, 1.7); boots.rotation.y = 0.4;
    if (lt > 4.3) {
      const hold = 1; P.p.hx = lt > 6.1 && lt < 6.9 ? 0.45 : 0.25; if (lt >= 6.9) P.p.hx = lerp(0.45, 0.0, smooth(ramp(lt, 6.9, 7.3)));
      P.p.hy = lt > 6.1 && lt < 6.9 ? 0.0 : 0.55; P.p.smile = lt > 6.9 ? 0.2 : -0.2; talk(P, spk('s5', 'ПРИНЦ', lt), lt, 0.2);
      if (lt > 8.8 && lt < 9.2) P.p.smile = 0.5; if (lt > 9.2) { P.p.smile = 0.5; P.p.hx = -0.05; }
      if (lt > 12.4) { const pu = smooth(ramp(lt, 12.2, 12.9)); const pd = lt > 14.5 ? 1 - smooth(ramp(lt, 14.5, 15.0)) : 1; P.p.aL = lerpA([-0.95, 0.3, 0.6, 0], [-0.2, 2.3, 0.1, 0], pu * pd); P.p.hy = lerp(0.55, -0.5, pu * pd); P.p.hx = -0.35 * pu; P.p.smile = 0.7; }
    }
    // scarf on floor
    scarf.mesh.visible = lt >= 2.6;
    if (lt >= 2.6) scarf.polyline([V(-4.0, 0.04, 2.6), V(-3.7, 0.04, 2.8), V(-3.3, 0.04, 2.55), V(-3.0, 0.04, 2.8), V(-2.6, 0.04, 2.55), V(-2.2, 0.04, 2.7)], V(0, 0, 1));
    // lamp flicker
    home.lamp.intensity = 16 + 0.5 * Math.sin(t * 6);
    camShots(lt, [
      sh(1.9, [0.5, 1.7, 5.8], [-0.2, 1.6, 5.2], [-2.2, 1.0, 1.0], [-3.0, 1.0, 1.0], 44),
      sh(3.2, [-2.8, 0.75, 3.8], [-3.4, 0.55, 3.2], [-3.1, 0.35, 1.5], [-3.8, 0.3, 1.5], 36),
      sh(6.9, [-0.2, 1.3, 5.2], [0.4, 1.2, 4.8], [1.0, 0.9, 0.6], [1.0, 0.85, 0.6], 42, 38),
      sh(9.2, [-0.6, 1.05, 4.4], [-0.3, 1.0, 4.0], [0.4, 0.8, 0.9], [0.4, 0.8, 0.9], 34, 31),
      sh(12.2, [1.2, 1.4, 3.8], [1.6, 1.3, 3.6], [2.0, 0.9, 0.4], [2.0, 0.95, 0.4], 34),
      sh(14.4, [0.6, 1.6, 2.2], [0.9, 2.5, -0.8], [0.4, 1.6, -1.0], [1.0, 2.85, -4.1], 40, 30),
      sh(16.0, [0.2, 1.3, 4.2], [0.2, 1.3, 4.0], [0.5, 0.7, 0.9], [0.5, 0.7, 0.9], 40),
    ]);
  };

  // ---- S6: kitchen ----
  SCEN.s6 = (lt, t) => {
    kit.g.visible = true; setBG(0x15122a); show(P, PL); kit.kettle.visible = false;
    kit.star.scale.setScalar(1 + 0.2 * Math.sin(t * 4)); kit.star.material.opacity = 0.9;
    kit.chairL.outer.rotation.y = PI / 2; kit.chairR.outer.rotation.y = -PI / 2; kit.chairL.outer.position.set(-1.35, 0, -0.4); kit.chairR.outer.position.set(1.35, 0, -0.4);
    kit.cups.forEach((c, i) => c.position.x = (i ? 0.5 : -0.5));
    // prince sitting on right
    place(P, 1.17, 0, -0.4, -PI / 2); P.p.sit = 1;
    const warm = smooth(ramp(lt, 2.2, 3.0)); P.p.aL = lerpA([-0.5, 0.1, 0.9, 0], [-1.25, 0.35, 1.1, 0], warm); P.p.aR = lerpA([-0.5, -0.1, 0.9, 0], [-1.25, -0.35, 1.1, 0], warm);
    P.p.smile = 0.5; P.p.hx = 0.1 + 0.1 * warm; if (lt > 4) P.p.look = [-0.3, -0.2];
    P.p.hy = 0;
    { const dz = smooth(ramp(lt, 5.4, 8.3)); if (dz > 0) { P.p.hx += 0.5 * dz; P.p.hz = 0.14 * dz; P.p.tx = 0.25 * dz; P.p.smile = lerp(0.5, 0.3, dz); P.p.blink = smooth(ramp(lt, 5.8, 8.0)) * 0.97; } }
    // pilot pours then sits
    const pu = smooth(ramp(lt, 2.7, 3.5));
    let fill0 = 1, fill1 = 1; teaStream.visible = false;
    if (lt < 2.7) {
      const cupsP = kit.cups.map(c => V(c.position.x, 0, c.position.z)); const PLroot = V(-0.1, 0, 0.85);
      place(PL, PLroot.x, 0, PLroot.z, PI + 0.4); PL.p.aL = [-0.2, 0.2, 0.4, 0]; PL.p.hx = 0.3; PL.p.smile = 0.4;
      const yawTo = (c) => Math.atan2(c.x - PLroot.x, c.z - PLroot.z);
      const tilt = kf(lt, [[0, 0], [0.5, 0], [0.85, 0.6], [1.4, 0.6], [1.55, 0.0], [1.65, 0.0], [1.85, 0.6], [2.1, 0.6], [2.3, 0]], smooth);
      const cm = smooth(ramp(lt, 1.4, 1.7)), a1 = smooth(ramp(lt, 0.0, 0.7)), a2 = smooth(ramp(lt, 2.1, 2.5));
      const yaw = lerp(yawTo(cupsP[0]), yawTo(cupsP[1]), cm);
      const tipW = V(lerp(cupsP[0].x, cupsP[1].x, cm), 1.08, -0.4);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ'));
      const pourPos = tipW.clone().sub(KET_TIP.clone().applyQuaternion(q));
      const restPos = V(-0.1, 1.0, 0.3), tablePos = V(0.0, 0.99, -0.4);
      const pos = restPos.clone().lerp(pourPos, a1).lerp(tablePos, a2);
      const yawF = lerp(lerp(PI + 0.4, yaw, a1), PI, a2), tiltF = tilt * (1 - a2);
      kettle2.rotation.set(tiltF, yawF, 0, 'YXZ'); kettle2.position.copy(pos); kettle2.updateMatrixWorld(true);
      // уровень чая и вертикальная струя из носика в чашку
      fill0 = smooth(ramp(lt, 0.95, 1.4)); fill1 = smooth(ramp(lt, 1.8, 2.1));
      const tip = KET_TIP.clone().applyMatrix4(kettle2.matrixWorld);
      kit.cups.forEach((c, i) => { const dx = tip.x - c.position.x, dz = tip.z - c.position.z; const f = i ? fill1 : fill0; const lvl = cupFill(c, f);
        if (tiltF > 0.45 && Math.hypot(dx, dz) < 0.03 && lt > (i ? 1.72 : 0.85) && lt < (i ? 2.12 : 1.42)) { const len = tip.y - lvl; teaStream.visible = true; teaStream.position.set(tip.x, lvl + len / 2, tip.z); teaStream.scale.set(0.012, len, 0.012); teaStream.quaternion.identity(); } });
      // рука Лётчика держит ручку чайника
      const hp = KET_HANDLE.clone().applyMatrix4(kettle2.matrixWorld);
      const ik = reachHand(PL, PL.armR, hp, [-1.2, -0.2, 1.0, 0], t); const free = smooth(ramp(lt, 2.4, 2.7));
      PL.p.aR = lerpA(ik.a, [-1.0, -0.2, 1.0, 0], free);
      kettle2.visible = true;
    }
    else { kit.cups.forEach(c => cupFill(c, 1)); kettle2.position.set(0.0, 0.99, -0.4); kettle2.rotation.set(0, PI, 0); kettle2.visible = true;
      place(PL, lerp(-0.1, -1.1, pu), 0, lerp(0.85, -0.4, pu), lerpAng(PI + 0.4, PI / 2, pu)); PL.p.sit = pu; PL.p.hipY = lerp(0.56, 0.8 / 1.32, pu); PL.p.aL = lerpA([-0.2, 0.2, 0.4, 0], [-1.2, 0.3, 1.1, 0], pu); PL.p.aR = lerpA([-1.0, -0.2, 1.0, 0], [-1.2, -0.3, 1.1, 0], pu); PL.p.smile = 0.5; PL.p.hx = 0.1; PL.p.hy = 0; PL.p.amt = pu > 0 && pu < 1 ? 0.6 : 0; PL.p.walk = 2 * PI * 2 * lt; }
    // steam
    kit.steam.forEach(s => { const c = kit.cups[s.c]; const ph = ((t * 0.5 + s.i / 6) % 1); s.m.position.set(c.position.x + 0.03 * Math.sin(ph * 9 + s.i), 0.95 + ph * 0.45, c.position.z + 0.02 * Math.cos(ph * 7)); s.m.scale.setScalar(0.03 + ph * 0.05); s.m.material.opacity = (lt > (s.c ? 2.0 : 1.2) ? 0.45 : 0) * (1 - ph) * Math.min(1, ph * 6); });
    // scarf on chair
    scarf.mesh.visible = true; scarf.polyline([V(1.5, 1.02, -0.62), V(1.62, 1.04, -0.5), V(1.76, 0.85, -0.45), V(1.78, 0.55, -0.4), V(1.76, 0.25, -0.36), V(1.7, 0.05, -0.3)], V(0, 0, 1));
    // pendulum lamp glow
    kit.lamp.intensity = 7 + 0.3 * Math.sin(t * 5);
    const kf2 = (lt - 3.0) / 5.5; const u = smooth(clamp(kf2));
    camShots(lt, [
      sh(2.2, [0.3, 1.5, -2.6], [0.3, 1.5, -2.6], [-0.1, 1.0, 0.2], [0.0, 1.0, 0.2], 38),
      sh(3.4, [0.0, 1.35, 2.0], [0.0, 1.3, 1.8], [1.0, 1.05, -0.4], [1.0, 1.05, -0.4], 38),
      { b: 8.5, p0: [0.0, 1.3, 1.8], p1: [0.0, 2.2, 8.2], l0: [0.6, 1.0, -0.4], l1: [0.0, 1.7, -3.5], f0: 34, f1: 38, lin: false },
    ]);
  };



  // ---- P1: пустыня и змея ----
  SCEN.p1 = (lt, t) => {
    pro.g.visible = true; setBG(0x9fd0f2); show(P); snake.root.visible = true; plane.root.visible = false; pro.toolbox.visible = false;
    pro.world.position.set(0, 0, 0);
    const come = smooth(ramp(lt, 0.4, 4.0)), raise = smooth(ramp(lt, 3.6, 4.5));
    const headX = lerp(6.2, 1.2, come);
    snake.update({ headX, raise, talk: spk('p1', 'ЗМЕЯ', lt) ? Math.abs(Math.sin(lt * 12)) : 0, t, moving: 1 - 0.85 * raise, tilt: 0.28 * smooth(ramp(lt, 8.8, 9.5)) });
    place(P, 0, 0, 0, 0.35);
    const notice = smooth(ramp(lt, 2.2, 3.2));
    P.p.hy = 0.75 * notice; P.p.hx = 0.2 * notice; P.p.look = [0.8 * notice, -0.4 * notice]; P.p.smile = 0.45 - 0.35 * notice; P.p.ty = 0.2 * notice;
    if (lt > 6.4) { const no = ramp(lt, 6.5, 7.8); P.p.hy = 0.75 * (1 - Math.sin(no * PI)) + (no > 0 && no < 1 ? 0.4 * Math.sin(no * PI * 4) : 0); P.p.smile = -0.15; P.p.brow = [-0.3, 0.2]; P.root.position.x = -0.22 * smooth(ramp(lt, 6.5, 7.4)); }
    talk(P, spk('p1', 'ПРИНЦ', lt), lt, 0);
    if (lt > 7.9) { P.p.hy = 0.55; P.p.hx = 0.15; P.p.smile = 0.1; P.p.look = [0.7, -0.3]; talk(P, spk('p1', 'ПРИНЦ', lt), lt, 0); }
    camShots(lt, [
      sh(3.6, [-1.5, 2.2, 7.8], [0.2, 1.7, 5.6], [1.2, 0.8, 0], [1.6, 0.8, 0], 40),
      sh(6.4, [1.9, 1.25, 3.6], [1.7, 1.2, 3.1], [0.6, 0.98, 0], [0.6, 0.98, 0], 38, 36),
      sh(8.6, [0.9, 1.5, 3.0], [0.7, 1.5, 2.6], [0.0, 1.3, 0], [-0.05, 1.3, 0], 36, 34),
      sh(10.0, [0.5, 1.5, 4.4], [0.4, 1.8, 5.4], [0.5, 0.9, 0], [0.5, 0.9, 0], 40),
    ]);
  };

  // ---- P2: ремонт самолёта и полёт ----
  SCEN.p2 = (lt, t) => {
    pro.g.visible = true; setBG(0x9fd0f2); show(P, PL); snake.root.visible = false; plane.root.visible = true;
    const run = clamp(lt - 5.0, 0, 20);
    // самолёт стоит на месте, мир движется навстречу
    const dist = run < 2.5 ? 2.0 * run * run : 12.5 + 10 * (run - 2.5);
    const alt = 15 * smooth(ramp(lt, 6.6, 10.0));
    pro.world.position.set(-dist, -alt, 0);
    const flying = lt >= 5.0;
    pro.toolbox.visible = !flying;
    plane.prop.rotation.x = flying ? t * 43 : 0.6 + (lt > 4.2 ? (lt - 4.2) * (lt - 4.2) * 20 : 0);
    plane.disc.material.opacity = 0.28 * smooth(ramp(lt, 4.3, 5.2));
    plane.smoke.forEach((s, i) => { const u = (t * 1.4 + i / 10) % 1; const on = lt > 4.0 && lt < 8.0; s.position.set(1.5 - u * 2.2, 0.8 + u * 0.5, 0.55 + Math.sin(i * 3) * 0.15); s.scale.setScalar(0.07 + u * 0.28); s.material.opacity = on ? 0.45 * (1 - u) * Math.min(1, u * 5) : 0; });
    const bob = lt > 8 ? Math.sin(t * 2.1) * 0.07 : (flying ? Math.sin(t * 31) * 0.008 : 0);
    plane.root.position.set(0, bob, 0); plane.root.rotation.set(lt > 9 ? 0.04 * Math.sin(t * 1.3) : 0, 0, 0.07 * smooth(ramp(lt, 6.6, 7.8)) * (1 - 0.8 * smooth(ramp(lt, 9, 11))));
    if (!flying) {
      // ремонт: Лётчик у мотора с ключом, Принц подаёт инструмент
      pro.toolbox.visible = true; pro.toolbox.position.set(2.0, 0, 1.55);
      const tap = Math.max(0, Math.sin(lt * 2 * PI * 1.5));
      place(PL, 2.45, 0, 0.9, -PI * 0.7); PL.p.aR = [-1.35 - 0.35 * tap, -0.15, 0.55 + 0.35 * tap, 0]; PL.p.aL = [-0.9, 0.2, 0.9, 0]; PL.p.hx = 0.08; PL.p.smile = 0.4;
      PL.armR.hand.add(pro.wrench); pro.wrench.position.set(0, 0, 0); pro.wrench.scale.setScalar(1 / 0.075 * 0.75);
      if (PL.armR.hand.scale.x > 0.5) pro.wrench.scale.setScalar(0.9);
      place(P, 1.25, 0, 1.55, 1.25); const give = pulse(lt, 1.6, 3.6, 0.5);
      P.p.aL = [-1.25 * give, 0.2, 0.5, 0]; P.p.aR = [-1.25 * give - 0.1, -0.2, 0.5, 0]; P.p.smile = 0.7; P.p.hx = -0.12; P.p.look = [0.2, 0.4];
      if (lt > 3.6) { PL.p.hy = 0.6 * smooth(ramp(lt, 3.6, 4.1)); PL.p.smile = 0.9; P.p.bounce = 0.07 * Math.abs(Math.sin((lt - 4) * 8)) * pulse(lt, 4.0, 5.0, 0.1); P.p.smile = 0.9; P.p.open = 0.25 * pulse(lt, 4.0, 5.0, 0.2); }
    } else {
      // в кабинах: Лётчик впереди, Принц сзади
      for (const [c, x, hipTop, sc] of [[PL, 0.45, 1.5, 1.32], [P, -0.75, 1.47, 1.08]]) {
        place(c, x, hipTop - 0.63 * sc + bob, 0, PI / 2); c.p.sit = 1; c.p.aL = [-1.0, 0.1, 0.8, 0]; c.p.aR = [-1.0, -0.1, 0.8, 0]; c.p.smile = 0.8;
      }
      P.p.hy = -0.7 * pulse(lt, 8.5, 12.0, 0.6) - 0.9 * pulse(lt, 12.5, 15.6, 0.6); P.p.hx = 0.28 * pulse(lt, 12.5, 15.6, 0.6); P.p.open = 0.3 * pulse(lt, 11.6, 13.6, 0.3);
    }
    camShots(lt, [
      sh(2.4, [6.2, 2.4, 7.2], [5.2, 2.0, 5.8], [1.2, 1.1, 0.6], [1.7, 1.1, 0.9], 40),
      sh(5.0, [2.3, 1.6, 5.6], [2.0, 1.55, 4.9], [1.8, 1.0, 1.1], [1.8, 1.05, 1.1], 38),
      sh(7.4, [6.5, 1.8, 7.5], [4.5, 2.3, 7.8], [0.0, 1.5, 0], [0.0, 1.7, 0], 42),
      sh(10.6, [-5.5, 3.4, 6.5], [-3.0, 3.8, 7.5], [0.3, 1.5, 0], [0.5, 1.2, 0], 44),
      sh(12.6, [2.6, 2.9, 3.6], [1.8, 2.9, 3.8], [-0.3, 2.0, 0], [-0.3, 2.0, 0], 38),
      sh(16.0, [-6.5, 5.5, 7.0], [-9.5, 7.0, 10.0], [1.5, 0.2, -1], [2.5, -0.5, -2], 46),
    ]);
  };

  // ---- S7: Принц засыпает → поющая роза + титры ----
  function songState(lt) {
    const st = { amp: 0, vow: 'a', midi: 64, long: false, u: 0, len: 0 };
    for (const [n0, d, m, v] of SONG) { if (lt >= n0 && lt < n0 + d + 0.08) { const u = lt - n0; st.amp = Math.min(1, u / 0.06) * (1 - smooth(ramp(u, d - 0.08, d + 0.08))) * (0.82 + 0.18 * Math.sin(u * 34)); st.vow = v; st.midi = m; st.len = d; st.u = u; st.long = d > 0.9; break; } }
    return st;
  }
  SCEN.s7 = (lt, t) => {
    if (lt < 5.8) {
      kit.g.visible = true; setBG(0x15122a); show(P, PL);
      kit.star.scale.setScalar(1 + 0.2 * Math.sin(t * 4)); kit.star.material.opacity = 0.9;
      kit.chairL.outer.rotation.y = PI / 2; kit.chairR.outer.rotation.y = -PI / 2; kit.chairL.outer.position.set(-1.35, 0, -0.4); kit.chairR.outer.position.set(1.35, 0, -0.4);
      kit.cups.forEach((c, i) => c.position.x = (i ? 0.5 : -0.5));
      place(P, 1.17, 0, -0.4, -PI / 2); P.p.sit = 1; P.p.tx = 0.5; P.p.hx = 0.5; P.p.hz = 0.22; P.p.blink = 1; P.p.smile = 0.3; P.p.aL = [-1.4, 0.35, 0.5, 0]; P.p.aR = [-1.4, -0.35, 0.5, 0]; P.p.bounce = 0.005 * Math.sin(t * 1.6);
      place(PL, -1.1, 0, -0.4, PI / 2); PL.p.sit = 1; PL.p.hipY = 0.8 / 1.32; PL.p.aL = [-1.2, 0.3, 1.1, 0]; PL.p.aR = [-1.2, -0.3, 1.1, 0]; PL.p.smile = 0.5; PL.p.hx = 0.1; PL.p.look = [0.8, -0.2];
      scarf.mesh.visible = true; scarf.polyline([V(1.5, 1.05, -0.7), V(1.38, 1.1, -0.55), V(1.25, 1.12, -0.4), V(1.12, 1.08, -0.28), V(1.0, 1.0, -0.15), V(0.95, 0.9, -0.05)], V(0, 1, 0));
      kit.lamp.intensity = 4; kit.steam.forEach(s => { s.m.material.opacity = 0; }); kit.kettle.visible = true; teaStream.visible = false;
      camShots(lt, [sh(5.8, [0.7, 1.55, 2.9], [1.15, 1.3, 1.7], [0.95, 1.0, -0.4], [1.15, 0.98, -0.4], 40, 34)]);
    } else {
      roseSet.g.visible = true; setBG(0x0b0d2e);
      roseSet.update(lt, songState(lt), t);
      camShots(lt, [sh(37, [1.9, 1.9, 6.4], [1.5, 1.95, 5.2], [1.9, 1.85, 0], [1.6, 1.85, 0], 40, 38)]);
    }
  };

  // ---- credits / title 2D ----
  function stars(c, t, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0e1034'); g.addColorStop(0.65, '#2b2260'); g.addColorStop(1, '#6b3d6e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rng(77); for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h * 0.8, s = 1 + r() * 2.6, ph = r() * 6; c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + ph)); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); } c.globalAlpha = 1;
    // little planet
    const cx = w * 0.5, cy = h * 1.35, R = h * 0.62; c.fillStyle = '#3f8f5a'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.fillStyle = '#56ad6f'; c.beginPath(); c.arc(cx - R * 0.2, cy - R * 0.06, R * 0.93, 3.6, 5.5); c.lineTo(cx, cy); c.fill();
    // rose
    const rx = cx + w * 0.07, ry = cy - R + 4; c.strokeStyle = '#2f7a3a'; c.lineWidth = 5; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx, ry - 52); c.stroke(); c.fillStyle = '#e8473f'; c.beginPath(); c.arc(rx, ry - 62, 15, 0, 7); c.fill(); c.fillStyle = '#c0332f'; c.beginPath(); c.arc(rx + 3, ry - 60, 8, 0, 7); c.fill();
    // volcano
    c.fillStyle = '#6a4a3a'; c.beginPath(); c.moveTo(cx - w * 0.13 - 40, ry + 2); c.lineTo(cx - w * 0.13, ry - 38); c.lineTo(cx - w * 0.13 + 40, ry + 2); c.fill();
    // tiny prince silhouette
    const px = cx - w * 0.03, py = ry; c.fillStyle = '#f3e6c0'; c.beginPath(); c.roundRect(px - 9, py - 46, 18, 30, 6); c.fill(); c.fillStyle = '#f8d6b0'; c.beginPath(); c.arc(px, py - 56, 12, 0, 7); c.fill(); c.fillStyle = '#f2bf45'; c.beginPath(); c.arc(px, py - 62, 12, PI, 0); c.fill(); c.fillStyle = '#c3392c'; c.fillRect(px - 9, py - 16, 7, 16); c.fillRect(px + 2, py - 16, 7, 16);
    c.strokeStyle = '#f0c24a'; c.lineWidth = 6; c.beginPath(); c.moveTo(px - 6, py - 42); c.quadraticCurveTo(px - 40 + 8 * Math.sin(t * 2), py - 30, px - 55 + 10 * Math.sin(t * 2.3), py - 40 + 6 * Math.sin(t * 2.7)); c.stroke();
  }
  const FONT = '"Helvetica Neue","Arial","Segoe UI",sans-serif';
  function centerText(c, s, y, size, color = '#fff6d8', alpha = 1, weight = '700') { c.globalAlpha = alpha; c.font = `${weight} ${size}px ${FONT}`; c.textAlign = 'center'; c.fillStyle = color; c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = size * 0.2; c.fillText(s, W / 2, y); c.shadowBlur = 0; c.globalAlpha = 1; }

  function drawTitle(c, lt, d) {
    stars(c, lt, W, H);
    const a = smooth(ramp(lt, 0.2, 1.0)) * (1 - smooth(ramp(lt, d - 0.35, d)));
    centerText(c, 'Маленький принц', H * 0.3, H * 0.12, '#ffe9a0', a);
    centerText(c, 'в городской школе', H * 0.42, H * 0.075, '#fff6d8', smooth(ramp(lt, 0.7, 1.4)) * (1 - smooth(ramp(lt, d - 0.35, d))), '500');
  }
  function drawCredits(c, lt, d) {
    stars(c, lt + 5, W, H);
    const card = (a, b, fn) => { const al = smooth(ramp(lt, a, a + 0.5)) * (1 - smooth(ramp(lt, b - 0.5, b))); if (al > 0) fn(al); };
    card(0, 2.4, al => { centerText(c, 'Маленький принц в городской школе', H * 0.4, H * 0.07, '#ffe9a0', al); centerText(c, 'по мотивам сказки Антуана де Сент-Экзюпери', H * 0.5, H * 0.04, '#fff6d8', al, '400'); });
    card(2.4, 5.6, al => { centerText(c, 'АВТОРЫ', H * 0.2, H * 0.045, '#ffcf6a', al, '600');
      centerText(c, 'Аня Охотская', H * 0.33, H * 0.08, '#fff6d8', al); centerText(c, 'сценарист · дизайнер · монтажёр', H * 0.40, H * 0.04, '#d9d2f2', al, '400');
      centerText(c, 'Марков Лука', H * 0.53, H * 0.08, '#fff6d8', al); centerText(c, '3D-моделирование · создание картинки', H * 0.60, H * 0.04, '#d9d2f2', al, '400'); });
    card(5.6, d + 1, al => { centerText(c, '6.6 класс · школа № 1533', H * 0.44, H * 0.06, '#fff6d8', al); centerText(c, 'Конец', H * 0.56, H * 0.1, '#ffe9a0', al); });
  }

  // ---------- subtitles ----------
  const NAMECOL = { 'ЗМЕЯ': '#d8e85a', 'ПРИНЦ': '#ffd75e', 'ЛЁТЧИК': '#ffa05a', 'УЧИТЕЛЬНИЦА': '#6fd3d8', 'ДЕВОЧКА': '#ff9cc2', 'ДЕВОЧКА С КОСИЧКАМИ': '#c5a8ff' };
  function wrap(c, text, maxW) { const w = text.split(' '); const lines = []; let cur = ''; for (const s of w) { const tst = cur ? cur + ' ' + s : s; if (c.measureText(tst).width > maxW && cur) { lines.push(cur); cur = s; } else cur = tst; } lines.push(cur); return lines; }
  function drawSub(c, key, lt) {
    const s = SUBS.find(e => e[0] === key && lt >= e[1] && lt <= e[2]); if (!s) return;
    const a = smooth(ramp(lt, s[1], s[1] + 0.15)) * (1 - smooth(ramp(lt, s[2] - 0.15, s[2])));
    const fs = Math.round(H * 0.044); c.font = `600 ${fs}px ${FONT}`; const lines = wrap(c, s[4], W * 0.7);
    const lh = fs * 1.25, bh = lines.length * lh + fs * 1.5, bw = Math.max(...lines.map(l => c.measureText(l).width)) + fs * 1.6;
    const x = W / 2 - bw / 2, y = H - bh - H * 0.05; c.globalAlpha = a * 0.78; c.fillStyle = '#14122a'; c.beginPath(); c.roundRect(x, y, bw, bh, fs * 0.5); c.fill(); c.globalAlpha = a;
    c.textAlign = 'left'; c.fillStyle = NAMECOL[s[3].split(' (')[0]] || '#fff'; c.font = `700 ${Math.round(fs * 0.62)}px ${FONT}`; c.fillText(s[3], x + fs * 0.8, y + fs * 0.9);
    c.fillStyle = '#ffffff'; c.font = `${s[3].includes('за кадром') ? 'italic ' : ''}600 ${fs}px ${FONT}`; lines.forEach((l, i) => c.fillText(l, x + fs * 0.8, y + fs * 1.0 + (i + 1) * lh - fs * 0.15)); c.globalAlpha = 1;
  }
  function comicText(c, s, x, y, size, rot, a, col = '#ffec6a') { c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.lineWidth = size * 0.16; c.strokeStyle = '#7a1f12'; c.lineJoin = 'round'; c.strokeText(s, 0, 0); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }


  // ---------- chapter cards (переходы между уроками) ----------
  function cardInfo(key, lt, dur) {
    if (key === 's1' && lt > dur - 0.6) return ['Урок математики', ramp(lt, dur - 0.6, dur - 0.05), 'apples'];
    if (key === 's2' && lt < 1.0) return ['Урок математики', 1 - smooth(ramp(lt, 0.3, 1.0)), 'apples'];
    if (key === 's2' && lt > dur - 0.6) return ['Урок чтения', ramp(lt, dur - 0.6, dur - 0.05), 'book'];
    if (key === 's3' && lt < 1.0) return ['Урок чтения', 1 - smooth(ramp(lt, 0.3, 1.0)), 'book'];
    return null;
  }
  function drawCard(c, title, a, icon) {
    c.save(); c.globalAlpha = Math.min(1, a * 1.0);
    c.fillStyle = '#2f5a49'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) c.fillRect((i * 173) % W, (i * 97) % H, 260, 36);
    c.strokeStyle = '#b98b57'; c.lineWidth = H * 0.03; c.strokeRect(H * 0.015, H * 0.015, W - H * 0.03, H - H * 0.03);
    c.font = `700 ${H * 0.13}px "Comic Sans MS","Marker Felt","Chalkboard SE",${FONT}`; c.textAlign = 'center'; c.fillStyle = '#f7f3e6'; c.shadowColor = 'rgba(255,255,255,0.35)'; c.shadowBlur = 6;
    c.fillText(title, W / 2, H * 0.48);
    c.shadowBlur = 0; c.strokeStyle = '#f7f3e6'; c.lineWidth = H * 0.008; c.lineCap = 'round'; c.lineJoin = 'round';
    if (icon === 'apples') { for (let i = 0; i < 3; i++) { const cx = W / 2 + (i - 1) * H * 0.16, cy = H * 0.68; c.beginPath(); c.arc(cx, cy, H * 0.055, 0, 7); c.stroke(); c.beginPath(); c.moveTo(cx, cy - H * 0.055); c.lineTo(cx + H * 0.012, cy - H * 0.085); c.stroke(); } }
    else { const cx = W / 2, cy = H * 0.68, w = H * 0.16, h = H * 0.09; c.beginPath(); c.moveTo(cx, cy - h); c.lineTo(cx - w, cy - h * 0.7); c.lineTo(cx - w, cy + h * 0.8); c.lineTo(cx, cy + h); c.lineTo(cx + w, cy + h * 0.8); c.lineTo(cx + w, cy - h * 0.7); c.closePath(); c.moveTo(cx, cy - h); c.lineTo(cx, cy + h); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - w * 0.85, cy - h * 0.3 + i * h * 0.4); c.lineTo(cx - w * 0.15, cy - h * 0.05 + i * h * 0.4); c.stroke(); } }
    c.restore();
  }


  // ---------- S7 overlays: Z-Z-Z, вспышка перехода, титры рядом с розой ----------
  const _v = V(0, 0, 0);
  function drawS7(c, lt, dur) {
    if (lt < 5.8) {
      P.head.getWorldPosition(_v); _v.project(cam); const sx = (_v.x * 0.5 + 0.5) * W, sy = (-_v.y * 0.5 + 0.5) * H;
      for (let i = 0; i < 3; i++) { const u = ((lt * 0.45 + i / 3) % 1); c.save(); c.globalAlpha = Math.sin(u * PI) * 0.9; c.font = `800 ${H * (0.05 + 0.035 * u + i * 0.01)}px ${FONT}`; c.fillStyle = '#e9f0ff'; c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 6; c.textAlign = 'center'; c.fillText(i % 2 ? 'z' : 'Z', sx + H * 0.12 + u * H * 0.12 + Math.sin(u * 6 + i) * 10, sy - H * 0.1 - u * H * 0.22); c.restore(); }
    }
    const fl = lt < 5.8 ? smooth(ramp(lt, 4.7, 5.8)) : 1 - smooth(ramp(lt, 5.8, 6.9));
    if (fl > 0) { const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H); g.addColorStop(0, `rgba(255,243,200,${fl * 0.96})`); g.addColorStop(1, `rgba(255,190,150,${fl * 0.9})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (lt < 6.6) return;
    // титры справа от розы
    const x0 = W * 0.56, card = (a, b, fn) => { const al = smooth(ramp(lt, a, a + 0.7)) * (1 - smooth(ramp(lt, b - 0.7, b))); if (al > 0.01) fn(al); };
    const L = (s, y, size, col, al, wt = '700') => { c.save(); c.globalAlpha = al; c.textAlign = 'left'; c.font = `${wt} ${size}px ${FONT}`; c.fillStyle = col; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = size * 0.25; c.fillText(s, x0, y); c.restore(); };
    card(7.0, 15.4, al => { L('Маленький принц', H * 0.36, H * 0.072, '#ffe9a0', al); L('в городской школе', H * 0.45, H * 0.072, '#ffe9a0', al); L('по мотивам сказки', H * 0.56, H * 0.036, '#fff6d8', al, '400'); L('Антуана де Сент-Экзюпери', H * 0.61, H * 0.036, '#fff6d8', al, '400'); });
    card(15.0, 26.4, al => { L('АВТОРЫ', H * 0.26, H * 0.04, '#ffcf6a', al, '600'); L('Аня Охотская', H * 0.39, H * 0.066, '#fff6d8', al); L('сценарист · дизайнер · монтажёр', H * 0.445, H * 0.034, '#d9d2f2', al, '400'); L('Марков Лука', H * 0.58, H * 0.066, '#fff6d8', al); L('3D-моделирование · создание картинки', H * 0.635, H * 0.034, '#d9d2f2', al, '400'); });
    card(26.0, 37.0, al => { L('6.6 класс', H * 0.38, H * 0.07, '#fff6d8', al); L('школа № 1533', H * 0.47, H * 0.07, '#fff6d8', al); L('Конец', H * 0.64, H * 0.1, '#ffe9a0', al); });
  }

  // ---------- master ----------
  function which(t) {
    for (const k of ['title', 'p1', 'p2', 's1', 's2', 's3', 's4', 's5', 's6', 's7']) { const [a, b] = SC[k]; if (t >= a && t < b) return [k, t - a, b - a]; }
    return ['s7', SC.s7[1] - SC.s7[0], SC.s7[1] - SC.s7[0]];
  }
  function poseAll(t) {
    const [key, lt] = which(t); hideAll(); shakeAmp = 0;
    if (SCEN[key]) { SCEN[key](lt, t); ALL.forEach(c => { if (c.root.visible) c.apply(t); }); }
    return [key, lt];
  }
  // scarf sim
  let simKey = null, simT = 0;
  const colliders = []; const qq = new THREE.Quaternion(); const vv = V(0, 0, 0);
  function updColliders() {
    P.root.updateMatrixWorld(true); colliders.length = 0; const s = P.o.scale;
    const wp = (o, ox = 0, oy = 0, oz = 0) => o.localToWorld(V(ox, oy, oz));
    colliders.push({ p: wp(P.torso, 0, 0.22, 0), r: 0.25 * s }, { p: wp(P.torso, 0, 0.05, 0), r: 0.24 * s }, { p: wp(P.head, 0, 0, 0), r: 0.36 * s * P.o.headS });
    if (P.p.sit > 0.5) { const q = P.root.position, f = V(Math.sin(P.root.rotation.y), 0, Math.cos(P.root.rotation.y)); for (const hh of [0.55, 0.75, 0.95]) colliders.push({ p: V(q.x - f.x * 0.22, hh, q.z - f.z * 0.22), r: 0.16 }); colliders.push({ p: V(q.x + f.x * 0.0, 0.42, q.z + f.z * 0.0), r: 0.28 }); }
  }
  function scarfAnchors() { P.root.updateMatrixWorld(true); const a0 = P.neckAnchor.getWorldPosition(V(0, 0, 0)), a1 = P.neckAnchor2.getWorldPosition(V(0, 0, 0)); P.torso.getWorldQuaternion(qq); const side = V(1, 0, 0).applyQuaternion(qq); return [a0, a1, side]; }
  const WORN = ['p1', 'p2', 's1', 's2', 's3', 's4'];
  function advanceScarf(t) {
    const [key, lt] = which(t);
    const worn = WORN.includes(key) || (key === 's5' && lt < 2.6);
    if (!worn) { return; }
    const k = key; const a = SC[k][0];
    if (simKey !== k || t < simT - 1e-6) { poseAll(a); const [a0, a1] = scarfAnchors(); scarf.reset(a0, a1); simKey = k; simT = a; for (let i = 0; i < 40; i++) { scarf.step(1 / 60, a0, a1, [0, 0, 0], a, []); } }
    const dt = 1 / 60;
    while (simT + dt <= t + 1e-9) { simT += dt; const [kk, l2] = poseAll(simT); updColliders(); const [a0, a1] = scarfAnchors(); const w = (winds[kk] || (() => [0, 0, 0]))(l2, simT); const g = 1 + 0.5 * noise1(simT * 1.3); scarf.step(dt, a0, a1, [w[0] * g, w[1] * g, w[2] * g], simT, colliders); }
  }

  function renderAt(t) {
    t = clamp(t, 0, T_END - 1e-4);
    advanceScarf(t);
    const [key, lt] = poseAll(t); const dur = which(t)[2];
    const c = ctx; c.clearRect(0, 0, W, H);
    if (key === 'title') { drawTitle(c, lt, dur); return; }
    if (WORN.includes(key) || (key === 's5' && lt < 2.6)) { scarf.mesh.visible = true; updColliders(); const [a0, a1, side] = scarfAnchors(); scarf.write(side, t); }
    // camera shake
    if (shakeAmp > 0) { cam.position.x += shakeAmp * Math.sin(t * 90); cam.position.y += shakeAmp * Math.cos(t * 77); }
    cam.position.x += 0.004 * noise1(t * 0.9); cam.position.y += 0.004 * noise1(t * 0.7 + 3);
    renderer.render(scene, cam);
    c.drawImage(renderer.domElement, 0, 0, W, H);
    // overlays
    if (key === 's1' && lt > 10.0 && lt < 11.6) { const u = lt - 10.0; comicText(c, 'ДЗЫНЬ!!!', W * 0.5 + 6 * Math.sin(u * 60), H * 0.3, H * 0.16 * (1 + 0.2 * Math.max(0, 1 - u * 6)), -0.1 + 0.03 * Math.sin(u * 50), 1 - ramp(lt, 11.0, 11.6)); }
    if (key === 's4' && lt > 12.0 && lt < 12.8) comicText(c, 'ДЗЫНЬ', W * 0.25, H * 0.22, H * 0.09, -0.1, 1 - ramp(lt, 12.3, 12.8));
    if (key === 's2' && lt > 14.3 && lt < 15.5) { const a = 1 - ramp(lt, 14.9, 15.5); comicText(c, 'хи-хи!', W * 0.22, H * 0.26, H * 0.07, -0.15, a, '#ffffff'); comicText(c, 'ха-ха!', W * 0.78, H * 0.3, H * 0.08, 0.12, a, '#ffffff'); }
    // vignette
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.0); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,20,0.28)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);

    if (key === 's7') drawS7(c, lt, dur);
    drawSub(c, key, lt);
    const ci = cardInfo(key, lt, dur); if (ci && ci[1] > 0) drawCard(c, ci[0], ci[1], ci[2]);
    const noIn = key === 's2' || key === 's3', noOut = key === 's1' || key === 's2' || key === 's7';
    const f = Math.max(noIn ? 0 : 1 - ramp(lt, 0, 0.3), noOut ? 0 : ramp(lt, dur - 0.3, dur)); if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, W, H); }
    if (key === 's7') { const fo = ramp(lt, dur - 1.4, dur); if (fo > 0) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); } }
  }
  return { renderAt, out, scene, cam, T_END, FPS, SC };
}
