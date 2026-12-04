# Добавляет сцену S7 (сон + поющая роза + титры) в film.js. Запускать, когда агенты закончили правки film.js.
f = open('film.js').read()
def rep(old, new, cnt=1):
    global f
    assert old in f, 'anchor not found: ' + old[:60]
    f = f.replace(old, new, cnt)

rep("import { SC, SUBS, WALKS, T_END, FPS } from './timeline.js';",
    "import { SC, SUBS, WALKS, T_END, FPS, SONG } from './timeline.js';\nimport { buildRose } from './rose.js';")
rep("[hall, cls, home, kit].forEach(s => scene.add(s.g));",
    "[hall, cls, home, kit].forEach(s => scene.add(s.g));\n  const roseSet = buildRose(); scene.add(roseSet.g);")
rep("[hall, cls, home, kit].forEach(s => s.g.visible = false);", "[hall, cls, home, kit].forEach(s => s.g.visible = false); roseSet.g.visible = false;")

# Принц засыпает в конце кухни
rep("    // pilot pours then sits",
"""    { const dz = smooth(ramp(lt, 5.4, 8.3)); if (dz > 0) { P.p.hx += 0.5 * dz; P.p.hz = 0.14 * dz; P.p.tx = 0.25 * dz; P.p.smile = lerp(0.5, 0.3, dz); P.p.blink = smooth(ramp(lt, 5.8, 8.0)) * 0.97; } }
    // pilot pours then sits""")

s7 = r'''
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
      kit.lamp.intensity = 4;
      camShots(lt, [sh(5.8, [0.7, 1.55, 2.9], [1.15, 1.3, 1.7], [0.95, 1.0, -0.4], [1.15, 0.98, -0.4], 40, 34)]);
    } else {
      roseSet.g.visible = true; setBG(0x0b0d2e);
      roseSet.update(lt, songState(lt), t);
      camShots(lt, [sh(37, [1.9, 1.9, 6.4], [1.5, 1.95, 5.2], [1.9, 1.85, 0], [1.6, 1.85, 0], 40, 38)]);
    }
  };
'''
rep("  // ---- credits / title 2D ----", s7 + "\n  // ---- credits / title 2D ----")

# which(): scenes list
rep("for (const k of ['title', 's1', 's2', 's3', 's4', 's5', 's6', 'credits'])", "for (const k of ['title', 's1', 's2', 's3', 's4', 's5', 's6', 's7'])")
rep("return ['credits', SC.credits[1] - SC.credits[0], SC.credits[1] - SC.credits[0]];", "return ['s7', SC.s7[1] - SC.s7[0], SC.s7[1] - SC.s7[0]];")
# убрать ветку credits в renderAt
import re
m = re.search(r"    if \(key === 'credits'\) \{.*?return; \}\n", f, re.S)
assert m, 'credits branch'
f = f[:m.start()] + f[m.end():]

overlay = r'''
    if (key === 's7') drawS7(c, lt, dur);
'''
rep("    drawSub(c, key, lt);", overlay + "    drawSub(c, key, lt);")
rep("const noIn = key === 's2' || key === 's3', noOut = key === 's1' || key === 's2';", "const noIn = key === 's2' || key === 's3', noOut = key === 's1' || key === 's2' || key === 's7';")
rep("if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, W, H); }\n  }\n  return { renderAt",
    "if (f > 0) { c.fillStyle = `rgba(0,0,0,${f})`; c.fillRect(0, 0, W, H); }\n    if (key === 's7') { const fo = ramp(lt, dur - 1.4, dur); if (fo > 0) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); } }\n  }\n  return { renderAt")

drawS7 = r'''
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
'''
rep("  // ---------- master ----------", drawS7 + "\n  // ---------- master ----------")
open('film.js', 'w').write(f)
print('patched ok')
