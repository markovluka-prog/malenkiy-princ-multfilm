import json, wave, numpy as np
TL = json.load(open('timeline.json'))
SR = 44100
SC = TL['SC']; T_END = TL['T_END']
N = int((T_END + 0.6) * SR)
rs = np.random.RandomState(7)
g = lambda sc, lt=0: SC[sc][0] + lt
def mix(buf, x, t, vol=1.0):
    i = int(t * SR)
    if i >= len(buf) or i + len(x) <= 0: return
    a = max(0, -i); b = min(len(x), len(buf) - i)
    buf[i + a:i + b] += x[a:b] * vol
def tt(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rs.randn(int(d * SR))
def fade(x, a=0.01, b=0.02):
    n = len(x); fa = int(a * SR); fb = int(b * SR); x = x.copy()
    if fa: x[:fa] *= np.linspace(0, 1, fa)
    if fb: x[-fb:] *= np.linspace(1, 0, fb)
    return x
mf = lambda m: 440.0 * 2 ** ((m - 69) / 12)

# ---------- instruments ----------
def pluck(m, d=0.9, vol=0.5):
    f = mf(m); t = tt(d); x = np.zeros_like(t)
    for k, (h, a) in enumerate([(1, 1), (2, 0.45), (3, 0.25), (4, 0.12)]): x += a * np.sin(2 * np.pi * f * h * t) * np.exp(-(3 + 2 * k) * t)
    return fade(x * np.minimum(1, t / 0.004) * vol, 0, 0.03)
def bell(m, d=1.6, vol=0.4):
    f = mf(m); t = tt(d); x = np.zeros_like(t)
    for h, a, dc in [(1, 1, 2.2), (2.76, 0.4, 3.5), (5.4, 0.2, 5.5), (8.9, 0.08, 8)]: x += a * np.sin(2 * np.pi * f * h * t) * np.exp(-dc * t)
    return fade(x * vol, 0, 0.05)
def pad(ms, d, vol=0.25, a=0.8, r=1.2):
    t = tt(d); x = np.zeros_like(t)
    for m in ms:
        f = mf(m)
        for det in (-0.004, 0, 0.004): x += np.sin(2 * np.pi * f * (1 + det) * t + det * 50) / 3
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / r)
    return x * e * vol / max(1, len(ms)) * 1.6
def bass(m, d=0.5, vol=0.5):
    f = mf(m); t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return fade(x * np.exp(-4 * t) * np.minimum(1, t / 0.005) * vol, 0, 0.02)
def stab(ms, d=0.3, vol=0.25):
    return sum(pluck(m, d, vol) for m in ms)

# ---------- sfx ----------
def thud(vol=1, f0=95, d=0.18):
    t = tt(d); x = np.sin(2 * np.pi * (f0 * np.exp(-6 * t) + 45) * t) * np.exp(-22 * t); x += 0.25 * bp(noise(d), 300, 1500) * np.exp(-60 * t); return x * vol
def step(vol=0.5, heavy=False, boot=False):
    x = thud(vol, 120 if heavy else 150, 0.12)
    n = bp(noise(0.05), 900 if boot else 400, 3500 if boot else 1800) * np.exp(-90 * tt(0.05)); x[:len(n)] += n * (0.7 if boot else 0.35) * vol
    return x
def sfx_bell(d, vol):
    t = tt(d); am = (np.sin(2 * np.pi * 24 * t) > -0.2).astype(float); am = np.convolve(am, np.ones(60) / 60, 'same')
    x = (np.sin(2 * np.pi * 1380 * t) + 0.6 * np.sin(2 * np.pi * 1840 * t) + 0.3 * np.sin(2 * np.pi * 2760 * t)) * am
    return fade(x * np.minimum(1, t / 0.003) * np.exp(-1.1 * t) * vol * 0.55, 0, 0.1)
def sfx_door(d, vol):
    t = tt(d); f = 110 - 40 * (t / d); x = np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))) / SR)) * 0.5
    x = bp(x, 150, 1400) * np.sin(np.pi * t / d) ** 0.6
    return fade(x * 0.5, 0.05, 0.1) * vol
def sfx_wind(d, vol):
    n = bp(noise(d), 120, 900); t = tt(d); e = 0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t + 1); return fade(n * e * vol * 2.0, 0.3, 0.6)
def sfx_crowd(d, vol):
    t = tt(d); n = bp(noise(d), 250, 2200); e = 0.55 + 0.45 * np.sin(2 * np.pi * 1.3 * t) * np.sin(2 * np.pi * 0.37 * t + 2); x = n * e
    for k in range(int(d * 5)):
        tv = rs.rand() * (d - 0.4); f0 = 220 + rs.rand() * 380; v = tt(0.25); vx = np.sin(2 * np.pi * f0 * v * (1 + 0.1 * np.sin(2 * np.pi * 6 * v))) * np.sin(np.pi * v / 0.25) * 0.15
        i = int(tv * SR); x[i:i + len(vx)] += vx
    return fade(x * vol * 1.4, 0.4, 0.6)
def sfx_run(d, vol):
    x = np.zeros(int(d * SR)); tpos = 0.0
    while tpos < d - 0.15:
        s = step(0.35 + 0.3 * rs.rand(), heavy=rs.rand() > 0.5)[:int(0.1 * SR)]; i = int(tpos * SR); x[i:i + len(s)] += s; tpos += 0.06 + 0.06 * rs.rand()
    return fade(x * vol, 0.2, 0.5)
def sfx_pop(d, vol):
    t = tt(d); return fade(np.sin(2 * np.pi * np.cumsum(900 + 700 * t / d) / SR) * np.exp(-10 * t) * vol, 0.002, 0.03)
def sfx_chair(d, vol):
    t = tt(d); x = bp(np.sign(np.sin(2 * np.pi * np.cumsum(190 + 60 * t / d) / SR)), 300, 1800) * np.sin(np.pi * t / d); return fade(x * vol * 0.6, 0.02, 0.05)
def sfx_chalk(d, vol):
    t = tt(d); n = bp(noise(d), 2500, 8000); e = (np.sin(2 * np.pi * 7 * t) > 0).astype(float); e = np.convolve(e, np.ones(500) / 500, 'same'); return fade(n * e * vol * 0.9, 0.03, 0.05)
def sfx_murmur(d, vol): return fade(bp(noise(d), 200, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.9 * tt(d))) * vol * 1.2, 0.5, 0.8)
def sfx_giggle(d, vol):
    x = np.zeros(int(d * SR))
    for layer in range(3):
        base = 600 + layer * 170 + rs.rand() * 100; tpos = rs.rand() * 0.2
        while tpos < d - 0.2:
            v = tt(0.1); b = np.sin(2 * np.pi * np.cumsum(base * (1 + 0.15 * np.sin(2 * np.pi * 9 * v) + 0.2 * (1 - v / 0.1))) / SR) * np.sin(np.pi * v / 0.1) * 0.3
            b += 0.15 * np.sin(2 * np.pi * np.cumsum(base * 2.7 * (1 + 0.1 * np.sin(2 * np.pi * 9 * v))) / SR) * np.sin(np.pi * v / 0.1)
            i = int(tpos * SR); seg = b[:max(0, len(x) - i)]; x[i:i + len(seg)] += seg; tpos += 0.13 + 0.03 * rs.rand()
    return fade(x * vol * (1 - 0.5 * tt(d) / d), 0.02, 0.2)
def sfx_whisper(d, vol):
    t = tt(d); e = np.clip(np.sin(2 * np.pi * 3.5 * t), 0, 1) ** 0.8; return fade(bp(noise(d), 2500, 7500) * e * vol * 0.5, 0.05, 0.15)
def sfx_tap(d, vol): t = tt(d); return bp(noise(d), 1500, 4000) * np.exp(-90 * t) * vol * 1.5
def sfx_page(d, vol):
    t = tt(d); n = bp(noise(d), 1500, 9000); e = np.sin(np.pi * (t / d) ** 0.7) ** 2; return fade(n * e * vol * 0.8, 0.01, 0.05)
def sfx_water(d, vol):
    t = tt(d); n = bp(noise(d), 700, 3500) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)); x = n * 0.8
    for k in range(int(d * 14)):
        tp = rs.rand() * (d - 0.1); f = 700 + rs.rand() * 900; v = tt(0.06); b = np.sin(2 * np.pi * np.cumsum(f * (1 + 6 * v)) / SR) * np.exp(-50 * v) * 0.25; i = int(tp * SR); x[i:i + len(b)] += b
    return fade(x * vol, 0.1, 0.25)
def sfx_kettle(d, vol):
    t = tt(d); w = np.sin(2 * np.pi * np.cumsum(2500 + 150 * np.sin(2 * np.pi * 5 * t) + 200 * t) / SR) * 0.35 + bp(noise(d), 3000, 8000) * 0.25
    return fade(w * vol * np.sin(np.pi * np.minimum(1, t / d * 1.3)) ** 0.5, 0.1, 0.25)
def sfx_pour(d, vol):
    t = tt(d); x = bp(noise(d), 900, 3800) * 0.6 * np.minimum(1, t / 0.1)
    for k in range(int(d * 10)):
        tp = rs.rand() * (d - 0.1); f = 500 + rs.rand() * 500; v = tt(0.07); b = np.sin(2 * np.pi * np.cumsum(f * (1 + 4 * v)) / SR) * np.exp(-45 * v) * 0.25; i = int(tp * SR); x[i:i + len(b)] += b
    return fade(x * vol, 0.1, 0.3)
def sfx_clink(d, vol):
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-dc * t) for f, a, dc in [(3150, 1, 9), (4800, 0.5, 12), (6300, 0.3, 16)]); return fade(x * vol * 0.6, 0.001, 0.05)
def sfx_chime(d, vol): return bell(84, d, 0.5 * vol)
def sfx_sparkle(d, vol):
    x = np.zeros(int(d * SR))
    for i, m in enumerate([84, 88, 91, 93, 96]):
        b = bell(m, 1.0, 0.3 * vol); j = int((i * 0.11) * SR); seg = b[:max(0, len(x) - j)]; x[j:j + len(seg)] += seg
    return x
def sfx_thud(d, vol): return thud(vol * 0.9, 80, d)
def sfx_hiss(d, vol): return fade(bp(noise(d), 4500, 10000) * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * tt(d))) * vol * 0.4, 0.1, 0.2)
def sfx_engine(d, vol):
    t = tt(d); f = 38 + 42 * np.minimum(1, t / 2.0); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 9)) * (0.75 + 0.25 * np.sin(ph * 0.5)) + bp(noise(d), 100, 900) * 0.25
    return fade(x * vol * 0.22, 0.2, 0.8)
SFX = dict(hiss=sfx_hiss, engine=sfx_engine, bell=sfx_bell, door=sfx_door, wind=sfx_wind, crowd=sfx_crowd, run=sfx_run, pop=sfx_pop, chair=sfx_chair, chalk=sfx_chalk, murmur=sfx_murmur, giggle=sfx_giggle, whisper=sfx_whisper, tap=sfx_tap, page=sfx_page, water=sfx_water, kettle=sfx_kettle, pour=sfx_pour, clink=sfx_clink, chime=sfx_chime, sparkle=sfx_sparkle, thud=sfx_thud)

fx = np.zeros(N)
for sc, lt, typ, d, v in TL['SFX']: mix(fx, SFX[typ](d, v), g(sc, lt))
for wid, (sc, t0, t1, f, v) in TL['WALKS'].items():
    heavy = 'pilot' in wid; boot = ('prince' in wid and wid.startswith(('s1', 's3', 's4'))) or 's4_girl' in wid
    k = 0
    while t0 + k / (2 * f) < t1 - 0.05:
        mix(fx, step(v * (0.9 + 0.2 * rs.rand()), heavy, boot), g(sc, t0 + k / (2 * f))); k += 1
for sc, a, b, per, v in TL['TICKS']:
    k = 0
    while a + k * per < b:
        t = tt(0.05); f = 1900 if k % 2 == 0 else 1450; mix(fx, np.sin(2 * np.pi * f * t) * np.exp(-110 * t) * v + bp(noise(0.05), 1000, 4000) * np.exp(-120 * t) * v * 0.5, g(sc, a + k * per)); k += 1
for sc, v in TL['CITY']:
    d = SC[sc][1] - SC[sc][0]; n = bp(noise(d), 60, 300) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * tt(d))); mix(fx, fade(n * v * 0.6, 1.0, 1.0), SC[sc][0])
    for k in range(int(d / 3)):
        tv = rs.rand() * d; dd = 1.2; z = bp(noise(dd), 200, 900) * np.sin(np.pi * tt(dd) / dd) ** 2 * 0.08 * v; mix(fx, z, SC[sc][0] + tv)

# ---------- music ----------
mu = np.zeros(N)
CH = {'C': [48, 55, 64], 'Am': [45, 52, 60, 64], 'F': [41, 53, 60, 65], 'G': [43, 50, 59, 62]}
PENT = [60, 62, 64, 67, 69, 72, 74, 76, 79]
MOTIF = [(0, 64, 1), (1, 67, 1), (2, 69, 2), (4, 67, 1), (5, 64, 1), (6, 62, 2), (8, 60, 3)]
def scene_music(sc, start_lt, end_lt, bpm, prog, melody='motif', inst='pluck', octv=0, vol=1.0, bassline=True, comp='pad', seed=1, dens=1.0):
    r = np.random.RandomState(seed); beat = 60.0 / bpm; t0 = g(sc, start_lt); d = end_lt - start_lt; nb = int(d / beat)
    bar = 4
    for b in range(0, nb, bar):
        ch = CH[prog[(b // bar) % len(prog)]]; tb = t0 + b * beat
        if comp == 'pad': mix(mu, pad(ch + [ch[0] + 12], bar * beat + 0.5, 0.22 * vol), tb)
        elif comp == 'stab':
            for k in range(4): mix(mu, stab([m + 12 for m in ch[1:]], 0.25, 0.12 * vol), tb + (k + 0.5) * beat)
        if bassline:
            if comp == 'stab':
                for k in range(4): mix(mu, bass(ch[0] + (7 if k % 2 else 0), 0.4, 0.45 * vol), tb + k * beat)
            else: mix(mu, bass(ch[0], bar * beat, 0.4 * vol), tb)
        if melody == 'motif':
            if (b // bar) % 2 == 0:
                for (bt, m, dd) in MOTIF:
                    if r.rand() < dens: mix(mu, (bell if inst == 'bell' else pluck)(m + 12 * octv, dd * beat * 1.2, 0.4 * vol), tb + bt * beat * 0.5)
            elif r.rand() < dens:
                for k in range(4): mix(mu, pluck(PENT[r.randint(len(PENT))] + 12 * octv, 0.6, 0.28 * vol), tb + (k + (r.rand() < 0.3) * 0.5) * beat)
        elif melody == 'arp':
            for k in range(8): mix(mu, pluck(ch[(k % len(ch))] + 24, 0.7, 0.2 * vol), tb + k * beat * 0.5)
        elif melody == 'sparse':
            if r.rand() < dens: mix(mu, bell(PENT[r.randint(2, 7)], 2.0, 0.25 * vol), tb + beat * r.randint(0, 4))
scene_music('p1', 0.2, 10.0, 60, ['Am', 'F'], 'sparse', 'bell', 0, 0.7, True, 'pad', 31, 1.0)
scene_music('p2', 0.0, 16.0, 108, ['C', 'F', 'G', 'C'], 'motif', 'pluck', 0, 0.75, True, 'stab', 33, 1.0)
for i, m in enumerate([72, 76, 79, 81, 76]): mix(mu, bell(m, 1.6, 0.35), g('title', 0.2 + i * 0.28))
SONG = TL['SONG']; SONG_T0 = TL['SONG_T0']; BEAT = TL['BEAT']; LINE_LEN = TL['LINE_LEN']
scene_music('s1', 0.3, 17.5, 76, ['C', 'Am', 'F', 'G'], 'motif', 'pluck', 0, 0.7, True, 'pad', 3, 0.7)
scene_music('s2', 0, 19.5, 116, ['C', 'F', 'Am', 'G'], 'motif', 'pluck', 0, 0.8, True, 'stab', 5, 0.9)
scene_music('s3', 0, 12, 66, ['Am', 'F', 'C', 'G'], 'sparse', 'bell', 0, 0.8, True, 'pad', 9, 0.9)
scene_music('s4', 0, 13, 104, ['C', 'G', 'Am', 'F'], 'motif', 'pluck', 0, 0.85, True, 'stab', 11, 1.0)
scene_music('s5', 0, 16, 62, ['Am', 'F', 'C', 'G'], 'arp', 'pluck', 0, 0.9, True, 'pad', 13)
scene_music('s6', 0, 8.6, 68, ['F', 'G', 'C'], 'motif', 'bell', 0, 0.9, True, 'pad', 15, 1.0)

# ---------- S7: сон + колыбельная розы ----------
scene_music('s7', 0.3, 5.8, 62, ['C', 'Am'], 'sparse', 'bell', 0, 0.8, False, 'pad', 21, 1.0)
PROG = ['C', 'Am', 'F', 'G', 'C', 'F', 'G', 'C']
for i, name in enumerate(PROG):
    ch = CH[name]; tb = g('s7', SONG_T0 + i * LINE_LEN)
    mix(mu, pad(ch + [ch[0] + 12], LINE_LEN + 0.7, 0.2, 0.5, 0.9), tb)
    mix(mu, bass(ch[0], 1.6, 0.32), tb)
    for k in range(8):
        note = ch[[1, 2, 3 % len(ch), 2, 1, 2, 3 % len(ch), 2][k]] + 12
        mix(mu, pluck(note + 12, 0.55, 0.16), tb + k * BEAT / 2)
mix(mu, pad([48, 55, 60, 64, 72], 4.0, 0.22, 0.4, 2.2), g('s7', 33.2))
mix(mu, bell(84, 2.4, 0.3), g('s7', 36.0))

FORM = {'a': [(850, 90, 1.0), (1220, 110, 0.5), (2810, 150, 0.2)], 'o': [(500, 80, 1.0), (900, 100, 0.45), (2830, 150, 0.15)],
        'u': [(370, 70, 1.0), (950, 100, 0.25), (2670, 150, 0.1)], 'e': [(610, 80, 1.0), (1900, 120, 0.5), (2800, 150, 0.2)],
        'i': [(330, 70, 1.0), (2300, 130, 0.45), (3000, 160, 0.2)]}
def voice_note(m, d, vow):
    f0 = mf(m) * 1.0; tail = 0.12; D = d + tail; t = tt(D)
    vib = 0.011 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1, t / 0.35)
    glide = 1 - 0.035 * np.exp(-t / 0.05)
    ph = 2 * np.pi * np.cumsum(f0 * glide * (1 + vib)) / SR
    x = np.zeros_like(t)
    for k in range(1, int(5200 / f0) + 1):
        fk = k * f0
        a = sum(A * np.exp(-0.5 * ((fk - F) / B) ** 2) for F, B, A in FORM[vow]) + 0.07
        x += a * np.sin(k * ph) / k ** 0.75
    br = bp(noise(D), 2800, 7500) * 0.05 * np.exp(-t / 0.12)
    env = np.minimum(1, t / 0.045) * np.where(t < d, 1.0, np.exp(-(t - d) / 0.04))
    env *= 1 + 0.06 * np.sin(2 * np.pi * 5.4 * t + 1)
    return (x * 0.12 + br) * env
vo = np.zeros(N)
for lt, d, m, vow, syl, line in SONG:
    mix(vo, voice_note(m, d, vow), g('s7', lt), 0.9)
# хор-дубль чуть позже и тише, затем гулкое пространство
ch2 = np.zeros(N); sh = int(0.018 * SR); ch2[sh:] = vo[:-sh]; vo2 = vo + 0.35 * ch2
ir_len = int(1.8 * SR); ir = rs.randn(ir_len) * np.exp(-3.2 * np.arange(ir_len) / SR) * 0.012
L = 1 << int(np.ceil(np.log2(N + ir_len)))
rev = np.fft.irfft(np.fft.rfft(vo2, L) * np.fft.rfft(ir, L), L)[:N]
voice = vo2 + 0.55 * rev
gain = np.ones(N)
def ramp_gain(a, b, v0, v1):
    i0, i1 = max(0, int(a * SR)), min(N, int(b * SR))
    if i1 > i0: gain[i0:i1] = np.minimum(gain[i0:i1], np.linspace(v0, v1, i1 - i0))
for sc, a, b in TL['MUSIC_SILENCE']:
    ta, tb = g(sc, a), g(sc, b); gain[int(ta * SR):int(tb * SR)] = 0.04
    ramp_gain(ta - 0.5, ta, 1, 0.04); ramp_gain(tb, tb + 0.8, 0.04, 1)
dk = np.ones(N)
for sc, a, b, who, text in TL['SUBS']:
    dk[int((g(sc, a) - 0.2) * SR):int((g(sc, b) + 0.3) * SR)] = 0.55
dk = np.convolve(dk, np.ones(int(0.25 * SR)) / int(0.25 * SR), 'same')
mu *= gain * dk
mu[int(g('s1', 9.95) * SR):int(g('s1', 11.2) * SR)] *= 0.15
# фоновый гул города во время сна
n = bp(noise(6.0), 60, 300); mix(fx, fade(n * TL['CITY_S7'] * 0.6, 1.0, 1.5), SC['s7'][0])
master = mu * 0.9 + fx * 0.85 + voice * 1.1
fo = int(1.2 * SR); master[int(T_END * SR) - fo:int(T_END * SR)] *= np.linspace(1, 0, fo); master[int(T_END * SR):] = 0
master = np.tanh(master * 1.1) / np.tanh(1.1); master = master / max(1e-6, np.abs(master).max()) * 0.9
pcm = (master * 32767).astype(np.int16)
st = np.stack([pcm, np.roll(pcm, 20)], 1)
with wave.open('audio.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
print('audio ok', len(pcm) / SR, 's peak', float(np.abs(master).max()))
