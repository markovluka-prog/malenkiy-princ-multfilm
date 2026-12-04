f=open('film.js').read()
def rep(a,b):
    global f
    assert a in f, a[:60]
    f=f.replace(a,b,1)
rep("import { buildRose } from './rose.js';","import { buildRose } from './rose.js';\nimport { buildPrologue, makeSnake, makePlane } from './prologue.js';")
rep("const roseSet = buildRose(); scene.add(roseSet.g);","""const roseSet = buildRose(); scene.add(roseSet.g);
  const pro = buildPrologue(); scene.add(pro.g);
  const snake = makeSnake(); pro.g.add(snake.root);
  const plane = makePlane(); pro.g.add(plane.root);""")
rep("roseSet.g.visible = false; boots","roseSet.g.visible = false; pro.g.visible = false; if (pro.wrench.parent) pro.wrench.parent.remove(pro.wrench); boots")
rep("s6: () => [0, 0, 0]","s6: () => [0, 0, 0], p1: (lt) => [-1.3, 0.35, 0.5 * Math.sin(lt * 1.3)], p2: (lt) => lt < 6 ? [-0.8, 0.2, 0.2] : [-13, 3.2, 1.2 * Math.sin(lt * 5)]")
rep("const WORN = ['s1', 's2', 's3', 's4'];","const WORN = ['p1', 'p2', 's1', 's2', 's3', 's4'];")
rep("for (const k of ['title', 's1',","for (const k of ['title', 'p1', 'p2', 's1',")
scenes = r'''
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
'''
rep("  // ---- S7:", scenes + "\n  // ---- S7:")
rep("ramp, spring,","ramp, spring,") 
f=f.replace("import { THREE,","import { pulse, THREE,",1)
rep("const NAMECOL = { ","const NAMECOL = { 'ЗМЕЯ': '#d8e85a', ")
open('film.js','w').write(f)

t=open('timeline.js').read()
a=t.index("  title:   [0, 2.5],"); b=t.index("export const FPS")
t=t[:a]+'''  title:   [0, 2.5],
  p1: [2.5, 12.5],      // пустыня и змея
  p2: [12.5, 28.5],     // ремонт самолёта и полёт
  s1: [28.5, 46.0],     // холл
  s2: [46.0, 65.5],     // математика
  s3: [65.5, 77.5],     // чтение
  s4: [77.5, 90.5],     // лестница, перемена
  s5: [90.5, 106.5],    // квартира
  s6: [106.5, 115.0],   // кухня
  s7: [115.0, 152.0],   // сон + поющая роза + титры
};
export const T_END = 152.0;
'''+t[b:]
t=t.replace("export const SUBS = [","export const SUBS = [\n  ['p1', 4.5, 6.4, 'ЗМЕЯ', 'Ну что, ты готов?'],\n  ['p1', 7.0, 9.2, 'ПРИНЦ', 'Нет, я передумал.'],",1)
t=t.replace("export const SFX = [","""export const SFX = [
  ['p1', 0.0, 'wind', 5.0, 0.5], ['p1', 4.8, 'wind', 5.2, 0.35], ['p1', 0.5, 'hiss', 3.2, 0.5], ['p1', 6.3, 'hiss', 0.5, 0.4],
  ['p2', 0.3, 'clink', 0.4, 0.5], ['p2', 0.97, 'clink', 0.4, 0.5], ['p2', 1.63, 'clink', 0.4, 0.5], ['p2', 2.3, 'clink', 0.4, 0.5], ['p2', 2.97, 'clink', 0.4, 0.5],
  ['p2', 4.2, 'engine', 11.8, 0.6], ['p2', 7.0, 'wind', 9.0, 0.5],""",1)
open('timeline.js','w').write(t)

a=open('audio.py').read()
a=a.replace("SFX = dict(","""def sfx_hiss(d, vol): return fade(bp(noise(d), 4500, 10000) * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * tt(d))) * vol * 0.4, 0.1, 0.2)
def sfx_engine(d, vol):
    t = tt(d); f = 38 + 42 * np.minimum(1, t / 2.0); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 9)) * (0.75 + 0.25 * np.sin(ph * 0.5)) + bp(noise(d), 100, 900) * 0.25
    return fade(x * vol * 0.22, 0.2, 0.8)
SFX = dict(hiss=sfx_hiss, engine=sfx_engine, """,1)
a=a.replace("for i, m in enumerate([72, 76, 79, 81, 76]):","scene_music('p1', 0.2, 10.0, 60, ['Am', 'F'], 'sparse', 'bell', 0, 0.7, True, 'pad', 31, 1.0)\nscene_music('p2', 0.0, 16.0, 108, ['C', 'F', 'G', 'C'], 'motif', 'pluck', 0, 0.75, True, 'stab', 33, 1.0)\nfor i, m in enumerate([72, 76, 79, 81, 76]):",1)
open('audio.py','w').write(a)
print('ok')
