// Пролог: пустыня, змея, самолёт, полёт над пустыней и городом
import { THREE, G, canvasTex, lerp, clamp, smooth, ramp, rng } from './lib.js';
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, roughness = 0.7, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness }, o));
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.25 }, o));
function mk(geom, mat, parent, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geom, mat); m.position.set(...pos); m.scale.set(...scl); m.rotation.set(...rot); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const BOX = new THREE.BoxGeometry(1, 1, 1);

// ---------- змея: жёлтая, с мягкими «мультяшными» глазами, как у остальных персонажей ----------
export function makeSnake() {
  const root = new THREE.Group();
  const skinTex = canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#e8b830'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 32; i++) { x.strokeStyle = 'rgba(150,100,10,0.35)'; x.lineWidth = 2; x.beginPath(); x.arc(i * 16 + (j % 2) * 8, j * 22, 10, 0.2, PI - 0.2); x.stroke(); }
    // ромбы на спине (u = вокруг тела, 0.25 — спина)
    x.fillStyle = '#9a6418'; for (let i = 0; i < 11; i++) { const cx = i * 48 + 20, cy = h * 0.25; x.beginPath(); x.moveTo(cx, cy - 22); x.lineTo(cx + 18, cy); x.lineTo(cx, cy + 22); x.lineTo(cx - 18, cy); x.fill(); }
    x.fillStyle = '#f8e6a8'; x.fillRect(0, h * 0.62, w, h * 0.26);
  });
  const skin = gloss(0xffffff, { map: skinTex, roughness: 0.42, clearcoat: 0.5 });
  const NR = 70, NS = 16;
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(NR * (NS + 1) * 3), uv = new Float32Array(NR * (NS + 1) * 2), idx = [];
  for (let i = 0; i < NR; i++) for (let s = 0; s <= NS; s++) {
    uv.set([i / (NR - 1), s / NS], (i * (NS + 1) + s) * 2);
    if (i < NR - 1 && s < NS) { const a = i * (NS + 1) + s, b = a + NS + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const body = new THREE.Mesh(geo, skin); body.castShadow = true; body.frustumCulled = false; root.add(body);

  // голова (смотрит в +z локально)
  const head = new THREE.Group(); root.add(head);
  const hm = gloss(0xeabc36, { roughness: 0.42, clearcoat: 0.5 });
  mk(G.sphere, hm, head, [0, 0, 0.05], [0.2, 0.15, 0.25]);
  mk(G.sphere, hm, head, [0, -0.02, 0.2], [0.14, 0.09, 0.14]);
  mk(G.sphere, std(0xf8e6a8, 0.5), head, [0, -0.075, 0.1], [0.14, 0.07, 0.2]);
  const eyes = [];
  for (const s of [-1, 1]) {
    const E = new THREE.Group(); E.position.set(s * 0.11, 0.1, 0.15); E.rotation.y = s * 0.35; head.add(E);
    mk(G.sphere, gloss(0xffffff), E, [0, 0, 0], [0.072, 0.082, 0.045]);
    mk(G.sphere, gloss(0x3f8f4a), E, [0, 0, 0.022], [0.057, 0.068, 0.033]);
    mk(G.sphere, std(0x0d0808, 0.3), E, [0, 0, 0.048], [0.027, 0.045, 0.012]);
    mk(G.sphere, new THREE.MeshBasicMaterial({ color: 0xffffff }), E, [0.02, 0.026, 0.06], [0.016, 0.016, 0.008]);
    eyes.push(E);
    mk(G.sphere, std(0x6a4410, 0.6), head, [s * 0.045, 0.01, 0.325], [0.012, 0.01, 0.01]);
  }
  const mouth = mk(G.sphere, std(0x6a1a1a, 0.6), head, [0, -0.05, 0.28], [0.08, 0.012, 0.05]);
  const tongue = new THREE.Group(); tongue.position.set(0, -0.05, 0.31); head.add(tongue);
  const tm = std(0xd8344a, 0.4);
  mk(BOX, tm, tongue, [0, 0, 0.07], [0.022, 0.008, 0.14]);
  for (const s of [-1, 1]) mk(BOX, tm, tongue, [s * 0.022, 0, 0.165], [0.012, 0.008, 0.07], [0, s * 0.5, 0]);

  // o: headX — позиция головы по x; raise 0..1; talk 0..1; t — время; moving 0..1; tilt
  function update(o) {
    const { headX, raise, talk, t, moving, tilt = 0 } = o;
    const L = 3.4, pts = [];
    const slither = t * 5.5 * moving;
    for (let i = 0; i < NR; i++) {
      const u = i / (NR - 1); // 0 — голова, 1 — хвост
      const d = u * L;
      const up = raise * Math.pow(clamp(1 - d / 1.15), 1.6) * 0.82;
      const wave = Math.sin(d * 4.2 - slither) * 0.24 * clamp((d - 0.25) / 0.7) * (1 - 0.35 * u);
      const x = headX + d - raise * 0.35 * smooth(clamp(d / 1.1));
      const r = 0.13 * (u < 0.08 ? 0.82 + u * 2.25 : u > 0.45 ? Math.max(0.06, 1 - (u - 0.45) / 0.57) : 1);
      pts.push({ p: V(x, r * 0.85 + up, wave), r });
    }
    const T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0), Z = V(0, 0, 1);
    for (let i = 0; i < NR; i++) {
      T.subVectors(pts[Math.min(NR - 1, i + 1)].p, pts[Math.max(0, i - 1)].p).normalize();
      N.crossVectors(Z, T).normalize(); if (N.y < 0) N.negate(); B.crossVectors(T, N).normalize();
      const { p, r } = pts[i];
      for (let s = 0; s <= NS; s++) {
        const a = (s / NS) * 2 * PI; // s/NS=0.25 -> спина (N)
        const cb = Math.cos(a) * r, sn = Math.sin(a) * r * 0.92;
        const k = (i * (NS + 1) + s) * 3;
        pos[k] = p.x + B.x * cb + N.x * sn; pos[k + 1] = p.y + B.y * cb + N.y * sn; pos[k + 2] = p.z + B.z * cb + N.z * sn;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    const h = pts[0].p;
    head.position.set(h.x - 0.08, h.y + 0.02, h.z);
    head.rotation.set(-0.12 * raise, -PI / 2 + 0.55 * raise, tilt, 'YXZ');
    mouth.scale.y = 0.01 + 0.05 * talk; mouth.position.y = -0.055 - 0.025 * talk;
    const fl = (t % 1.7) < 0.35 ? Math.sin(((t % 1.7) / 0.35) * PI) : 0;
    tongue.visible = fl > 0.02 && talk < 0.05; tongue.scale.z = fl; tongue.rotation.x = Math.sin(t * 40) * 0.2;
    const bl = ((t + 0.5) % 3.9) < 0.13 ? 0.12 : 1; eyes.forEach(E => E.scale.y = bl);
  }
  return { root, head, update };
}

// ---------- самолёт-биплан (нос в сторону +x) ----------
export function makePlane() {
  const root = new THREE.Group();
  const red = gloss(0xc23b2c), cream = gloss(0xf1e2bc), dark = std(0x2b2b30, 0.5), metal = std(0xb9bec6, 0.3, { metalness: 0.9 }), wood = std(0x9a6a3a, 0.5);
  const prof = [[0.05, -2.5], [0.18, -2.2], [0.38, -1.5], [0.55, -0.6], [0.6, 0.4], [0.58, 1.2], [0.5, 1.7], [0.001, 1.75]].map(p => new THREE.Vector2(p[0], p[1]));
  mk(new THREE.LatheGeometry(prof, 28), red, root, [0, 1.15, 0], [1, 1, 1], [0, 0, -PI / 2]);
  mk(new THREE.CylinderGeometry(0.52, 0.56, 0.45, 28), metal, root, [1.72, 1.15, 0], [1, 1, 1], [0, 0, -PI / 2]);
  for (const x of [0.45, -0.75]) { mk(new THREE.TorusGeometry(0.36, 0.06, 10, 28), wood, root, [x, 1.72, 0], [1, 1, 1], [PI / 2, 0, 0]); }
  const wing = (y, x, span) => {
    mk(BOX, cream, root, [x, y, 0], [0.85, 0.09, span]);
    for (const s of [-1, 1]) { mk(new THREE.CylinderGeometry(0.425, 0.425, 0.09, 24), cream, root, [x, y, s * span / 2], [1, 1, 1]); mk(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20), red, root, [x, y + 0.001, s * (span / 2 - 0.25)]); }
  };
  wing(0.82, 0.75, 4.6); wing(2.65, 0.95, 5.2);
  for (const s of [-1, 1]) for (const [x, z] of [[0.5, 1.9], [1.1, 1.9], [0.8, 0.55]]) mk(new THREE.CylinderGeometry(0.03, 0.03, 1.85, 8), wood, root, [x, 1.73, s * z]);
  // хвост
  mk(BOX, cream, root, [-2.25, 1.25, 0], [0.55, 0.06, 1.8]);
  mk(BOX, red, root, [-2.3, 1.65, 0], [0.5, 0.75, 0.07], [0, 0, 0.18]);
  mk(new THREE.CylinderGeometry(0.25, 0.25, 0.071, 20), red, root, [-2.4, 2.0, 0], [1, 1, 1], [PI / 2, 0, 0]);
  // шасси
  for (const s of [-1, 1]) {
    mk(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 8), dark, root, [1.0, 0.55, s * 0.5], [1, 1, 1], [-s * 0.45, 0, 0]);
    mk(new THREE.TorusGeometry(0.2, 0.09, 12, 24), dark, root, [1.0, 0.29, s * 0.72]);
    mk(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 16), cream, root, [1.0, 0.29, s * 0.72], [1, 1, 1], [PI / 2, 0, 0]);
  }
  mk(new THREE.TorusGeometry(0.09, 0.05, 8, 16), dark, root, [-2.1, 0.72, 0]);
  mk(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 6), dark, root, [-2.05, 0.92, 0]);
  // винт
  const prop = new THREE.Group(); prop.position.set(2.02, 1.15, 0); root.add(prop);
  mk(new THREE.ConeGeometry(0.17, 0.35, 20), metal, prop, [0.08, 0, 0], [1, 1, 1], [0, 0, -PI / 2]);
  for (const a of [0, PI]) { const g = new THREE.Group(); g.rotation.x = a; prop.add(g); mk(G.sphere, wood, g, [0, 0.55, 0], [0.04, 0.55, 0.1]); }
  const disc = mk(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ color: 0xd8d0c0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), root, [2.03, 1.15, 0], [1, 1, 1], [0, PI / 2, 0]); disc.castShadow = false;
  const smoke = []; for (let i = 0; i < 10; i++) { const m = mk(G.sphere, new THREE.MeshStandardMaterial({ color: 0x8a8580, transparent: true, opacity: 0, depthWrite: false }), root); m.castShadow = false; smoke.push(m); }
  return { root, prop, disc, smoke };
}

// ---------- мир пролога ----------
export function buildPrologue() {
  const g = new THREE.Group(); const h = { g };
  const skyT = canvasTex(1024, 512, (x, w, hh) => {
    const gr = x.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#3f86d8'); gr.addColorStop(0.42, '#9fd0f2'); gr.addColorStop(0.52, '#ffe6bd'); gr.addColorStop(1, '#e8b878'); x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    const r = rng(31); x.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 22; i++) { const cx = r() * w, cy = 90 + r() * 130, s = 10 + r() * 18; for (let j = 0; j < 5; j++) { x.beginPath(); x.ellipse(cx + j * s * 0.9, cy + Math.sin(j * 2) * 4, s, s * 0.45, 0, 0, 7); x.fill(); } }
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.MeshBasicMaterial({ map: skyT, toneMapped: false, fog: false })); g.add(sky);
  const world = new THREE.Group(); g.add(world); h.world = world;
  const sandTex = canvasTex(256, 256, (x, w, hh) => { x.fillStyle = '#e3b975'; x.fillRect(0, 0, w, hh); const r = rng(4); for (let i = 0; i < 2600; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,230,180,0.35)' : 'rgba(160,110,60,0.25)'; x.fillRect(r() * w, r() * hh, 1.5, 1.5); } x.strokeStyle = 'rgba(160,115,65,0.18)'; x.lineWidth = 3; for (let j = 0; j < 16; j++) { x.beginPath(); for (let i = 0; i <= w; i += 8) x.lineTo(i, j * 16 + Math.sin(i / w * 12.566 + j) * 4); x.stroke(); } }, [60, 40]);
  const sg = new THREE.PlaneGeometry(240, 160, 240, 160); sg.rotateX(-PI / 2);
  const p = sg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 30, z = p.getZ(i);
    const far = smooth(clamp((Math.hypot(Math.max(0, Math.abs(x) - 8), Math.max(0, Math.abs(z) - 5))) / 14));
    p.setX(i, x); p.setY(i, far * (1.6 * Math.sin(x * 0.11 + z * 0.07) + 1.1 * Math.sin(z * 0.19 - x * 0.05) + 1.5));
  }
  sg.computeVertexNormals();
  const desert = new THREE.Group(); world.add(desert); h.desert = desert;
  const sand = new THREE.Mesh(sg, std(0xffffff, 0.95, { map: sandTex })); sand.receiveShadow = true; desert.add(sand);
  const r = rng(8);
  for (let i = 0; i < 40; i++) { const x = -25 + r() * 70, z = (r() > 0.5 ? 1 : -1) * (6 + r() * 22); mk(new THREE.DodecahedronGeometry(1, 0), std(0xa57b52, 0.9), desert, [x, 0.6 + r(), z], [0.3 + r() * 0.8, 0.2 + r() * 0.5, 0.3 + r() * 0.7], [r(), r() * 6, r()]); }
  // город (начинается впереди по курсу)
  const city = new THREE.Group(); city.position.x = 70; world.add(city);
  mk(BOX, std(0x6f7a72, 0.95), city, [70, 0.5, 0], [150, 2.4, 150]);
  for (let x = 0; x < 140; x += 9) mk(BOX, std(0x45474c, 0.9), city, [x + 1, 1.72, 0], [2.2, 0.05, 150]);
  for (let z = -45; z <= 45; z += 9) mk(BOX, std(0x45474c, 0.9), city, [70, 1.73, z], [150, 0.05, 2.2]);
  const wins = col => canvasTex(128, 256, (x, w, hh) => { x.fillStyle = col; x.fillRect(0, 0, w, hh); const rr = rng(col.length + col.charCodeAt(2)); for (let j = 8; j < hh - 12; j += 22) for (let i = 8; i < w - 12; i += 20) { x.fillStyle = rr() > 0.7 ? '#ffe2a0' : '#5d7f9e'; x.fillRect(i, j, 12, 13); } });
  const mats = ['#d9cbb5', '#c77f62', '#9fb4bd', '#e6e0d2', '#b9a06f'].map(c => std(0xffffff, 0.8, { map: wins(c) }));
  const roof = std(0x7a6a60, 0.85);
  for (let x = 5.5; x < 136; x += 9) for (let z = -40.5; z <= 40.5; z += 9) {
    for (const [dx, dz] of [[-1.5, -1.5], [1.6, 1.4]]) { if (r() < 0.2) continue; const bh = 1.5 + r() * r() * 6.5, bw = 2 + r() * 1.4, m = mats[(r() * 5) | 0]; mk(BOX, [m, m, roof, roof, m, m], city, [x + dx, 1.7 + bh / 2, z + dz], [bw, bh, bw]); }
  }
  // ящик с инструментами
  const kit = new THREE.Group(); g.add(kit); h.toolbox = kit;
  mk(BOX, gloss(0x2f6f9a), kit, [0, 0.14, 0], [0.55, 0.28, 0.3]);
  mk(new THREE.TorusGeometry(0.13, 0.025, 8, 20, PI), std(0x2b2b30, 0.5), kit, [0, 0.28, 0]);
  // гаечный ключ
  const wrench = () => { const w = new THREE.Group(); const m = std(0xc3c8d0, 0.25, { metalness: 0.9 }); mk(BOX, m, w, [0, -0.16, 0], [0.045, 0.32, 0.025]); mk(new THREE.TorusGeometry(0.06, 0.025, 8, 18, PI * 1.5), m, w, [0, -0.36, 0], [1, 1, 1], [0, 0, -PI * 0.25]); return w; };
  h.wrench = wrench();
  // свет
  h.hemi = new THREE.HemisphereLight(0xcfe6ff, 0xc79a62, 0.8); g.add(h.hemi);
  h.sun = new THREE.DirectionalLight(0xfff0d0, 1.9); h.sun.position.set(6, 10, 7); g.add(h.sun, h.sun.target);
  h.sun.castShadow = true; h.sun.shadow.mapSize.set(2048, 2048);
  const c = h.sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -9; c.near = 1; c.far = 40; h.sun.shadow.bias = -0.0006; h.sun.shadow.normalBias = 0.03;
  return h;
}
