// Процедурные PBR-текстуры и материалы для персонажей (canvas -> Three.js)
import { THREE, rng } from './lib.js';

const PI = Math.PI;
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const css = (h, k = 1, a = 1) => {
  const r = Math.min(255, ((h >> 16) & 255) * k) | 0, g = Math.min(255, ((h >> 8) & 255) * k) | 0, b = Math.min(255, (h & 255) * k) | 0;
  return `rgba(${r},${g},${b},${a})`;
};
function toTex(c, srgb, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}
function speckle(x, w, h, r, n, k, a) { // зерно
  for (let i = 0; i < n; i++) { x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; x.fillRect(r() * w, r() * h, k * (0.5 + r()), k * (0.5 + r())); }
}

// ---------------- ткани ----------------
function fabricCanvases(kind, hex) {
  const S = 256, c = cv(S, S), b = cv(S, S), x = c.getContext('2d'), y = b.getContext('2d');
  x.fillStyle = css(hex); x.fillRect(0, 0, S, S); y.fillStyle = '#707070'; y.fillRect(0, 0, S, S);
  const r = rng((hex % 9973) + kind.length * 31 + 5);
  if (kind === 'knit') {
    const n = 16, w = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const cx = i * w + w / 2 + (j % 2 ? w / 2 : 0), cy = j * w + w / 2;
      for (const dx of [0, -S, S]) {
        const X = cx + dx; if (X < -w || X > S + w) continue;
        for (const [ctx, col, k] of [[x, css(hex, 0.7), 0.42], [x, css(hex, 1.14), 0.28], [y, '#303030', 0.42], [y, '#d8d8d8', 0.27]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w * k; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(X - w * 0.3, cy - w * 0.34); ctx.lineTo(X, cy + w * 0.34); ctx.moveTo(X + w * 0.3, cy - w * 0.34); ctx.lineTo(X, cy + w * 0.34); ctx.stroke();
        }
      }
    }
  } else if (kind === 'rib') { // резинка манжет/воротника
    const n = 20;
    for (let i = 0; i < n; i++) {
      const X = i * S / n;
      let g = x.createLinearGradient(X, 0, X + S / n, 0); g.addColorStop(0, css(hex, 0.7)); g.addColorStop(0.5, css(hex, 1.15)); g.addColorStop(1, css(hex, 0.7)); x.fillStyle = g; x.fillRect(X, 0, S / n + 1, S);
      g = y.createLinearGradient(X, 0, X + S / n, 0); g.addColorStop(0, '#202020'); g.addColorStop(0.5, '#f0f0f0'); g.addColorStop(1, '#202020'); y.fillStyle = g; y.fillRect(X, 0, S / n + 1, S);
    }
  } else if (kind === 'weave') {
    const n = 96, w = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const on = (i + j) % 2; x.fillStyle = css(hex, on ? 1.035 : 0.95); x.fillRect(i * w, j * w, w, w);
      y.fillStyle = on ? '#9a9a9a' : '#606060'; y.fillRect(i * w, j * w, w, w);
    }
  } else if (kind === 'cord') { // вельвет
    const n = 14;
    for (let i = 0; i < n; i++) {
      const X = i * S / n;
      let g = x.createLinearGradient(X, 0, X + S / n, 0); g.addColorStop(0, css(hex, 0.62)); g.addColorStop(0.3, css(hex, 1.1)); g.addColorStop(0.7, css(hex, 1.1)); g.addColorStop(1, css(hex, 0.62)); x.fillStyle = g; x.fillRect(X, 0, S / n + 1, S);
      g = y.createLinearGradient(X, 0, X + S / n, 0); g.addColorStop(0, '#101010'); g.addColorStop(0.4, '#f4f4f4'); g.addColorStop(0.6, '#f4f4f4'); g.addColorStop(1, '#101010'); y.fillStyle = g; y.fillRect(X, 0, S / n + 1, S);
    }
  } else if (kind === 'denim') {
    for (let i = -S; i < S * 2; i += 3) {
      x.strokeStyle = css(hex, 0.88 + r() * 0.24, 0.4); x.lineWidth = 1.2; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + S, S); x.stroke();
      y.strokeStyle = r() > 0.5 ? '#b0b0b0' : '#404040'; y.lineWidth = 1.4; y.beginPath(); y.moveTo(i, 0); y.lineTo(i + S, S); y.stroke();
    }
  } else if (kind === 'leather') {
    for (let i = 0; i < 2600; i++) {
      const px = r() * S, py = r() * S, s = 1.5 + r() * 3.5; x.fillStyle = r() > 0.5 ? css(hex, 0.78, 0.5) : css(hex, 1.15, 0.4); x.beginPath(); x.arc(px, py, s, 0, 7); x.fill();
      y.fillStyle = r() > 0.4 ? 'rgba(20,20,20,.5)' : 'rgba(230,230,230,.4)'; y.beginPath(); y.arc(px, py, s, 0, 7); y.fill();
    }
  } else if (kind === 'wool') {
    for (let i = 0; i < 3200; i++) {
      const px = r() * S, py = r() * S, a = r() * 6.28, l = 3 + r() * 7;
      x.strokeStyle = r() > 0.5 ? css(hex, 0.75, 0.7) : css(hex, 1.2, 0.6); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
      y.strokeStyle = r() > 0.5 ? '#222' : '#eee'; y.beginPath(); y.moveTo(px, py); y.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); y.stroke();
    }
  } else { // 'silk' / гладкая ткань
    speckle(x, S, S, r, 800, 2, 0.05);
  }
  speckle(x, S, S, r, 1400, 1.4, 0.06); speckle(y, S, S, r, 1400, 1.4, 0.12);
  // складки (только в bump + лёгкое затемнение)
  if (kind !== 'leather') for (let i = 0; i < 7; i++) {
    const px = r() * S, py = r() * S, a = -0.9 + r() * 1.8, l = 50 + r() * 90, ca = Math.cos(a), sa = Math.sin(a);
    const g = y.createLinearGradient(px - sa * 8, py + ca * 8, px + sa * 8, py - ca * 8); g.addColorStop(0, 'rgba(0,0,0,0.0)'); g.addColorStop(0.35, 'rgba(255,255,255,0.28)'); g.addColorStop(0.65, 'rgba(0,0,0,0.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    y.strokeStyle = g; y.lineWidth = 16; y.lineCap = 'round'; y.beginPath(); y.moveTo(px - ca * l / 2, py - sa * l / 2); y.lineTo(px + ca * l / 2, py + sa * l / 2); y.stroke();
  }
  return [c, b];
}
const FAB = { knit: [0.9, 1.0, 2.5], rib: [0.9, 1.0, 2.5], weave: [0.8, 0.5, 0.3], cord: [0.85, 1.0, 1.8], denim: [0.75, 0.5, 1.1], leather: [0.42, 0.0, 1.3], wool: [0.95, 1.0, 1.6], silk: [0.5, 0.35, 0.5] };
export function fabric(kind, hex, rep = [2, 2], extra = {}) {
  return memo(`fab${kind}${hex}${rep}${JSON.stringify(extra, (k, v) => v && v.isTexture ? v.uuid : v)}`, () => {
    const [c, b] = fabricCanvases(kind, hex); const f = FAB[kind] || FAB.silk;
    const m = new THREE.MeshPhysicalMaterial(Object.assign({
      color: 0xffffff, map: toTex(c, true, ...rep), bumpMap: toTex(b, false, ...rep), bumpScale: f[2], roughness: f[0], metalness: 0,
      sheen: f[1], sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.45), sheenRoughness: 0.55,
      clearcoat: kind === 'leather' ? 0.35 : 0, clearcoatRoughness: 0.4
    }, extra));
    return m;
  });
}
// упрощённая ткань для фоновых детей
const lodBump = () => memo('lodbump', () => { const [, b] = fabricCanvases('weave', 0x808080); return toTex(b, false, 3, 3); });
export function lodMat(hex) { return memo('lod' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, bumpMap: lodBump(), bumpScale: 0.6 })); }
export function plain(hex, rough = 0.5, metal = 0, extra = {}) {
  return memo(`pl${hex}${rough}${metal}${JSON.stringify(extra)}`, () => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: rough, metalness: metal }, extra)));
}
export function glossy(hex, rough = 0.3, extra = {}) {
  return memo(`gl${hex}${rough}${JSON.stringify(extra)}`, () => new THREE.MeshPhysicalMaterial(Object.assign({ color: hex, roughness: rough, clearcoat: 0.6, clearcoatRoughness: 0.25 }, extra)));
}

// ---------------- кожа ----------------
const poreBump = () => memo('pore', () => {
  const S = 256, c = cv(S, S), x = c.getContext('2d'), r = rng(99); x.fillStyle = '#909090'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.3})`; x.beginPath(); x.arc(r() * S, r() * S, 0.6 + r() * 0.8, 0, 7); x.fill(); }
  for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.2})`; x.beginPath(); x.arc(r() * S, r() * S, 1 + r() * 2, 0, 7); x.fill(); }
  return toTex(c, false, 5, 3);
});
function skinExtra(hex) {
  const c = new THREE.Color(hex);
  return { roughness: 0.52, metalness: 0, bumpMap: poreBump(), bumpScale: 0.35, sheen: 0.7, sheenColor: new THREE.Color(1, 0.55, 0.45).lerp(c, 0.3), sheenRoughness: 0.45, clearcoat: 0.12, clearcoatRoughness: 0.5 };
}
export function skinBody(hex) {
  return memo('skb' + hex, () => {
    const S = 128, c = cv(S, S), x = c.getContext('2d'), r = rng(hex % 777 + 1); x.fillStyle = css(hex); x.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { x.fillStyle = r() > 0.5 ? css(hex, 0.93, 0.35) : css(hex, 1.05, 0.3); x.beginPath(); x.arc(r() * S, r() * S, 1 + r() * 3, 0, 7); x.fill(); }
    return new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, map: toTex(c, true, 2, 2) }, skinExtra(hex)));
  });
}
// карта лица на сфере головы (равнопромежуточная: центр лица u=0.25, v=0.5)
export function skinHead(hex, o = {}) {
  return memo(`skh${hex}${o.blush}${o.freckles}${o.seed}${o.brow}`, () => {
    const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d'), r = rng(o.seed || 3);
    x.fillStyle = css(hex); x.fillRect(0, 0, W, H);
    const blob = (u, v, rx, ry, col, a) => { x.save(); x.translate(u * W, v * H); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
    for (let i = 0; i < 1800; i++) { x.fillStyle = r() > 0.5 ? css(hex, 0.92, 0.3) : css(hex, 1.06, 0.3); x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 3.5, 0, 7); x.fill(); }
    const warm = 'rgba(224,110,100,A)', deep = 'rgba(150,70,60,A)';
    if (o.blush !== false) { blob(0.145, 0.565, 30, 17, warm, 0.5); blob(0.355, 0.565, 30, 17, warm, 0.5); }
    blob(0.25, 0.575, 9, 9, warm, 0.35); // кончик носа
    blob(0.25, 0.47, 70, 8, 'rgba(120,80,70,A)', 0.0);
    blob(0.19, 0.5, 20, 6, deep, 0.16); blob(0.31, 0.5, 20, 6, deep, 0.16); // тени у век
    blob(0.19, 0.545, 22, 5, 'rgba(160,100,110,A)', 0.14); blob(0.31, 0.545, 22, 5, 'rgba(160,100,110,A)', 0.14);
    blob(0.25, 0.65, 13, 5, deep, 0.28); // губы
    blob(0.25, 0.617, 15, 3, deep, 0.2);
    blob(0.0, 0.52, 18, 14, warm, 0.5); blob(0.5, 0.52, 18, 14, warm, 0.0);
    blob(0.5, 0.52, 20, 14, warm, 0.4); // уши (u=0 и 0.5 по бокам)
    if (o.freckles) for (let i = 0; i < 90; i++) {
      const side = r() > 0.5 ? 0.145 : 0.355, u = r() > 0.35 ? 0.25 + (r() - 0.5) * 0.12 : side + (r() - 0.5) * 0.08, v = 0.54 + r() * 0.05;
      x.fillStyle = `rgba(165,100,62,${0.2 + r() * 0.25})`; x.beginPath(); x.arc(u * W, v * H, 0.5 + r() * 0.8, 0, 7); x.fill();
    }
    return new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, map: toTex(c, true) }, skinExtra(hex)));
  });
}

// ---------------- глаза ----------------
export function irisMat(hex) {
  return memo('iris' + hex, () => {
    const S = 128, c = cv(S, S), x = c.getContext('2d'), r = rng(hex % 311 + 2), m = S / 2;
    x.fillStyle = css(hex, 0.3); x.fillRect(0, 0, S, S);
    let g = x.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, css(hex, 1.5)); g.addColorStop(0.3, css(hex, 1.25)); g.addColorStop(0.62, css(hex, 0.95)); g.addColorStop(0.86, css(hex, 0.55)); g.addColorStop(1, css(hex, 0.22));
    x.fillStyle = g; x.beginPath(); x.arc(m, m, m, 0, 7); x.fill();
    for (let i = 0; i < 130; i++) { const a = r() * 6.28, r0 = m * (0.28 + r() * 0.1), r1 = m * (0.6 + r() * 0.35); x.strokeStyle = r() > 0.5 ? css(hex, 1.6, 0.35) : css(hex, 0.45, 0.4); x.lineWidth = 0.8 + r(); x.beginPath(); x.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); x.lineTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1); x.stroke(); }
    x.strokeStyle = css(hex, 1.7, 0.5); x.lineWidth = 2; x.beginPath(); x.arc(m, m, m * 0.38, 0, 7); x.stroke();
    g = x.createRadialGradient(m, m, 0, m, m, m * 0.3); g.addColorStop(0, '#050404'); g.addColorStop(0.85, '#0a0807'); g.addColorStop(1, 'rgba(10,8,7,0)'); x.fillStyle = g; x.beginPath(); x.arc(m, m, m * 0.32, 0, 7); x.fill();
    return new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: toTex(c, true), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1 });
  });
}
export const scleraMat = () => memo('sclera', () => {
  const S = 64, c = cv(S, S), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 36); g.addColorStop(0, '#fbf8f4'); g.addColorStop(0.7, '#f0e8e2'); g.addColorStop(1, '#d9b8b0'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  return new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.05 });
});

// ---------------- волосы ----------------
export function hairMats(hex) {
  return memo('hair' + hex, () => {
    const W = 128, H = 128, c = cv(W, H), b = cv(W, H), x = c.getContext('2d'), y = b.getContext('2d'), r = rng(hex % 551 + 3);
    x.fillStyle = css(hex, 0.8); x.fillRect(0, 0, W, H); y.fillStyle = '#808080'; y.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const X = r() * W, w = 2 + r() * 4; x.fillStyle = r() > 0.5 ? css(hex, 1.06, 0.25) : css(hex, 0.92, 0.25); x.fillRect(X, 0, w, H); }
    const shell = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: toTex(c, true, 4, 1), bumpMap: toTex(b, false, 4, 1), bumpScale: 0.15, roughness: 0.55, sheen: 0.25, sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.5), clearcoat: 0.1, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
    const strand = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.4), sheenRoughness: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
    return { shell, strand };
  });
}
