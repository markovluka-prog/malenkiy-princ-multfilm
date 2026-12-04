import { THREE, G, toon, glow, mk, canvasTex, sparkTex, lerp, clamp, smooth, ramp, rng } from './lib.js';
const PI = Math.PI;

// Поющая роза на маленькой планете (без летящих нот)
export function buildRose() {
  const g = new THREE.Group(); const h = { g };
  // небо
  const skyT = canvasTex(2048, 1024, (x, w, hh) => {
    const gr = x.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#070a26'); gr.addColorStop(0.55, '#241b5a'); gr.addColorStop(1, '#7b3f7e'); x.fillStyle = gr; x.fillRect(0, 0, w, hh);
    const r = rng(21);
    for (let i = 0; i < 6; i++) { const cx = r() * w, cy = r() * hh * 0.6; const rg = x.createRadialGradient(cx, cy, 0, cx, cy, 220); rg.addColorStop(0, 'rgba(160,110,220,0.25)'); rg.addColorStop(1, 'rgba(160,110,220,0)'); x.fillStyle = rg; x.fillRect(cx - 220, cy - 220, 440, 440); }
    for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(255,248,220,${0.3 + r() * 0.7})`; x.beginPath(); x.arc(r() * w, r() * hh * 0.88, 0.8 + r() * 2.2, 0, 7); x.fill(); }
  });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide })));

  // планета
  const R = 3.2, cy0 = -R;
  mk(G.sphere, toon(0x4da569), g, [0, cy0, 0], [R, R, R], [0, 0, 0], 0.02);
  const sy = (x, z) => cy0 + Math.sqrt(Math.max(0.01, R * R - x * x - z * z));
  const r = rng(5);
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 0.4 + r() * 2.4, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.7 + 0.3; if (Math.abs(x) < 0.4 && Math.abs(z) < 0.4) continue; const c = mk(G.cone, toon(i % 3 ? 0x62bd7c : 0x3d8f58), g, [x, sy(x, z) + 0.08, z], [0.07, 0.22, 0.07]); c.rotation.set(0.0, 0, (r() - 0.5) * 0.5); }
  // вулканы
  for (const [x, z, s] of [[-1.9, 0.5, 1.0], [-1.2, 1.2, 0.6]]) { const y = sy(x, z); mk(G.cone, toon(0x6b4a3a), g, [x, y + 0.25 * s, z], [0.38 * s, 0.6 * s, 0.38 * s], [0, 0, 0], true); mk(G.cyl, toon(0xe8573a), g, [x, y + 0.5 * s, z], [0.12 * s, 0.05, 0.12 * s]); }
  // росток баобаба
  { const x = 1.9, z = 0.9, y = sy(x, z); mk(G.cyl, toon(0x4f8f3a), g, [x, y + 0.2, z], [0.03, 0.45, 0.03]); for (const s of [-1, 1]) mk(G.sphere, toon(0x5fb04a), g, [x + s * 0.1, y + 0.45, z], [0.12, 0.04, 0.07], [0, 0, s * 0.5], true); }

  // роза
  const rose = new THREE.Group(); g.add(rose); h.rose = rose;
  const stemC = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.04, 0.5, 0.02), new THREE.Vector3(-0.03, 1.0, 0), new THREE.Vector3(0, 1.45, 0)]);
  mk(new THREE.TubeGeometry(stemC, 20, 0.05, 8), toon(0x3f9a4a), rose, [0, 0, 0], 1, [0, 0, 0], true);
  for (const [y, s] of [[0.35, 1], [0.7, -1]]) mk(G.cone, toon(0x2f7a3a), rose, [s * 0.06, y, 0.04], [0.03, 0.1, 0.03], [0, 0, -s * 1.2]);
  h.arms = [];
  for (const s of [-1, 1]) { // листья-руки
    const p = new THREE.Group(); p.position.set(0, 0.75, 0); rose.add(p); mk(G.sphere, toon(0x4fb05a), p, [s * 0.38, 0, 0], [0.42, 0.07, 0.15], [0, 0, 0], true); h.arms.push({ p, s });
  }
  const B = new THREE.Group(); B.position.set(0, 1.85, 0); rose.add(B); h.B = B;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.3; mk(G.sphere, toon(0xb82240), B, [Math.cos(a) * 0.55, Math.sin(a) * 0.55, -0.3], [0.32, 0.46, 0.12], [0, 0, a - PI / 2], true); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; mk(G.sphere, toon(i % 2 ? 0xd62f4a : 0xe5475f), B, [Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.15], [0.3, 0.42, 0.12], [0, 0, a - PI / 2], true); }
  const head = mk(G.sphere, toon(0xf2607a), B, [0, 0, 0], [0.52, 0.5, 0.46], [0, 0, 0], true); h.head = head;
  for (let i = -1; i <= 1; i++) mk(G.sphere, toon(0xe5475f), B, [i * 0.2, 0.47, 0.02], [0.15, 0.13, 0.13], [0, 0, i * 0.3], true);
  // лицо
  h.eyes = []; h.arcs = [];
  for (const s of [-1, 1]) {
    const E = new THREE.Group(); E.position.set(s * 0.2, 0.08, 0.385); B.add(E);
    mk(G.sphere, toon(0xffffff), E, [0, 0, 0], [0.1, 0.118, 0.04]);
    mk(G.sphere, toon(0x5a2f3a), E, [0, 0, 0.025], [0.066, 0.085, 0.03]); mk(G.sphere, toon(0x1a0f12), E, [0, 0, 0.04], [0.04, 0.052, 0.02]); mk(G.sphere, toon(0xffffff), E, [0.02, 0.028, 0.055], [0.017, 0.017, 0.01]);
    for (let k = 0; k < 3; k++) { const c = mk(G.cone, toon(0x2a1a20), E, [s * (0.07 + k * 0.012), 0.1 + (1 - k) * 0.01, 0.0], [0.012, 0.07, 0.012]); c.rotation.z = -s * (0.5 + k * 0.4); }
    h.eyes.push(E);
    const A = mk(new THREE.TorusGeometry(1, 0.17, 6, 14, PI), toon(0x2a1a20), B, [s * 0.2, 0.06, 0.4], [0.085, 0.085, 0.05]); A.visible = false; h.arcs.push(A);
  }
  h.brows = [];
  for (const s of [-1, 1]) { const b = mk(G.sphere, toon(0xb82240), B, [s * 0.2, 0.235, 0.37], [0.09, 0.016, 0.02], [0, 0, 0]); b.userData.s = s; h.brows.push(b); }
  const M = new THREE.Group(); M.position.set(0, -0.17, 0.43); B.add(M); h.M = M;
  h.smile = mk(new THREE.TorusGeometry(1, 0.15, 6, 16, PI), toon(0x7a1f2a), M, [0, 0.02, 0], [0.09, 0.09, 0.05], [0, 0, PI]);
  h.open = mk(G.sphere, toon(0x6a1520), M, [0, -0.01, 0], [0.1, 0.08, 0.03]); h.tongue = mk(G.sphere, toon(0xf08090), M, [0, -0.045, 0.012], [0.05, 0.03, 0.015]);
  for (const s of [-1, 1]) { const c = mk(G.sphere, new THREE.MeshToonMaterial({ color: 0xff9db0, transparent: true, opacity: 0.6, gradientMap: toon(0).gradientMap }), B, [s * 0.31, -0.04, 0.33], [0.07, 0.045, 0.02], [0, s * 0.8, 0]); c.castShadow = false; }
  // свечение
  const glowTex = canvasTex(128, 128, (x, w, hh) => { const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,210,0.9)'); gr.addColorStop(0.4, 'rgba(255,150,180,0.35)'); gr.addColorStop(1, 'rgba(255,120,160,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, hh); });
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, color: 0xffb0c0 })); gl.scale.set(5, 5, 1); gl.position.set(0, 1.9, -0.8); g.add(gl); h.glow = gl;
  // искорки в небе (звёзды), без нот
  h.tw = [];
  for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); const a = r() * 6.28; s.position.set(Math.cos(a) * 14 + 3, 1 + r() * 9, -12 - r() * 12); s.userData.ph = r() * 6; s.userData.sz = 0.5 + r() * 0.9; g.add(s); h.tw.push(s); }
  h.shoot = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(m); m.userData.off = i * 9 + 4; h.shoot.push(m); }

  // свет
  h.hemi = new THREE.HemisphereLight(0xaab4ff, 0x40305a, 1.0); g.add(h.hemi);
  h.sun = new THREE.DirectionalLight(0xfff0e0, 1.0); h.sun.position.set(3, 5, 6); g.add(h.sun);
  h.pt = new THREE.PointLight(0xffb0b8, 7, 9, 1.8); h.pt.position.set(0.5, 2.2, 3); g.add(h.pt);

  const VOW = { a: [1, 1], o: [0.72, 0.95], u: [0.5, 0.7], e: [1.1, 0.62], i: [1.2, 0.4] };
  // st: {amp, vow, midi, long, u} ; t — общее время
  h.update = (lt, st, t) => {
    const amp = st.amp, v = VOW[st.vow] || VOW.a;
    rose.rotation.z = 0.025 * Math.sin(t * 1.1);
    B.rotation.z = 0.07 * Math.sin(t * 0.9) + 0.04 * (st.midi - 64) / 8 * amp;
    B.rotation.y = -0.18 + 0.08 * Math.sin(t * 0.6);
    B.position.y = 1.85 + 0.025 * Math.sin(t * 2.0) + 0.02 * amp * Math.sin(t * 13);
    head.scale.set(0.52 * (1 + 0.02 * amp), 0.5 * (1 + 0.035 * amp), 0.46);
    // рот
    const show = amp > 0.06; h.open.visible = show; h.tongue.visible = show; h.smile.visible = !show;
    if (show) { h.open.scale.set(0.1 * v[0] * (0.55 + 0.45 * amp), 0.012 + 0.085 * v[1] * amp, 0.03); h.open.position.y = -0.01 - 0.02 * amp * v[1]; h.tongue.scale.set(0.05 * v[0], 0.03 * v[1] * amp + 0.005, 0.015); h.tongue.position.y = -0.045 - 0.04 * amp * v[1]; }
    h.smile.scale.set(0.09, 0.07 + 0.02 * Math.sin(t * 1.5), 0.05);
    // глаза
    const ph = (t + 0.8) % 3.6, bl = ph < 0.13 ? Math.sin(PI * ph / 0.13) : 0;
    const happy = st.long && st.u > 0.35 && st.u < st.len - 0.2;
    h.eyes.forEach(E => { E.visible = !happy; E.scale.set(1, Math.max(0.08, 1 - bl * 0.92), 1); });
    h.arcs.forEach(A => A.visible = happy);
    h.brows.forEach(b => { b.rotation.z = b.userData.s * -0.12 * amp; b.position.y = 0.235 + 0.02 * amp; });
    // листья-руки
    h.arms.forEach(a => { a.p.rotation.z = a.s * (-0.35 + 0.22 * Math.sin(t * 1.7 + (a.s > 0 ? 0 : 1.6)) + 0.12 * amp); a.p.rotation.y = a.s * 0.1 * Math.sin(t * 1.2); });
    // фон
    h.glow.material.opacity = 0.45 + 0.15 * Math.sin(t * 1.3) + 0.15 * amp;
    h.tw.forEach(s => { const k = 0.55 + 0.45 * Math.sin(t * 2.2 + s.userData.ph); s.scale.set(s.userData.sz * k, s.userData.sz * k, 1); s.material.opacity = 0.35 + 0.6 * k; });
    h.shoot.forEach(m => { const u = ((t + m.userData.off) % 13) / 1.4; if (u < 1) { m.material.opacity = Math.sin(u * PI) * 0.9; m.position.set(lerp(10, -2, u), lerp(9, 4, u), -14); m.rotation.z = -0.45; } else m.material.opacity = 0; });
  };
  return h;
}
