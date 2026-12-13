# Arena Efsanesi — ana menü, savaş, zindan ve zindan savaşı müzikleri
import numpy as np, subprocess, sys
src = open('/home/claude/music/story.py').read()
exec(src[:src.index('def scene():')])
R2 = np.random.default_rng(23)

def save(name, y):
    raw = f'/tmp/{name}.f32'; y.astype(np.float32).tofile(raw)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw,
                    '-c:a', 'libmp3lame', '-b:a', '112k', f'/home/claude/arena-efsanesi/music/{name}.mp3'], check=True)
    print(name, round(len(y) / SR, 1), 'sn')

def strings(m, dur, amp=.05):  # yumuşak yaylı (ostinato)
    n = int(dur * SR); t = np.arange(n) / SR
    y = saw(hz(m), n, 9) + .7 * saw(hz(m) * 1.003, n, 9)
    return amp * y * env(n, .03, .12) * (1 - .25 * np.exp(-t * 6))

def drip(a=.12):
    n = int(.35 * SR); t = np.arange(n) / SR; f = 1800 * np.exp(-t * 9) + 500
    return a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18)

def chain(a=.08):
    n = int(.5 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(5):
        i = int(R2.uniform(0, .25) * SR); m = int(.12 * SR)
        f = R2.uniform(1800, 4200); tt = np.arange(m) / SR
        seg = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 40) + .4 * np.sin(2 * np.pi * f * 1.41 * tt) * np.exp(-tt * 50)
        y[i:i + m] += seg[: n - i]
    return a * y

def metal(a=.18):
    n = int(1.2 * SR); t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((420, 3), (1130, 4), (1990, 6), (2870, 8)))
    return a * y / 3

# ---------- ANA MENÜ: Roma teması ----------
def ana():
    b = 60 / 84; bar = 4 * b; N = 16; T = Track(N * bar)
    prog = [(50, [50, 53, 57]), (46, [46, 50, 53]), (41, [53, 57, 60]), (48, [48, 52, 55]),
            (50, [50, 53, 57]), (46, [46, 50, 53]), (48, [48, 52, 55]), (45, [45, 49, 52])] * 2
    for i, (r, tri) in enumerate(prog):
        t0 = i * bar
        T.add(pad([r - 12] + tri, bar + 1.0, .05), t0, 0)
        for k in range(4): T.add(strings(r - 12 if k % 2 == 0 else r - 5, b * .9, .035), t0 + k * b, -.25)
        arp = [tri[0], tri[1], tri[2], tri[1] + 12, tri[2], tri[1], tri[0] + 12, tri[2]]
        for k, m in enumerate(arp): T.add(pluck(hz(m), 1.8, .09 if k % 2 else .12), t0 + k * b / 2, .4)
        T.add(drum('taiko', .32), t0, 0)
        if i % 2 == 1: T.add(drum('frame', .16), t0 + 2.5 * b, .1)
    horn = [(62, 0, 1.5), (65, 1.5, .5), (69, 2, 2), (67, 4, 1), (65, 5, 1), (62, 6, 2), (60, 8, 1.5), (62, 9.5, .5), (65, 10, 2), (64, 12, 4),
            (69, 16, 1.5), (72, 17.5, .5), (74, 18, 2), (72, 20, 1), (70, 21, 1), (69, 22, 2), (67, 24, 1.5), (65, 25.5, .5), (64, 26, 2), (62, 28, 4)]
    for m, st, d in horn:
        T.add(brass([m - 12], d * b * .95, .12), 8 * bar + st * b, -.1)
    return T.render(.3, 1.2)

# ---------- SAVAŞ: arena ----------
def savas():
    b = 60 / 128; bar = 4 * b; N = 20; T = Track(N * bar)
    prog = [52, 52, 48, 50, 52, 52, 55, 50, 48, 48, 52, 52, 45, 47, 52, 52, 48, 50, 47, 47]
    tri = {52: [52, 55, 59], 48: [48, 52, 55], 50: [50, 54, 57], 55: [55, 59, 62], 45: [45, 48, 52], 47: [47, 51, 54]}
    ost = [0, 0, 7, 0, 3, 0, 7, 10]
    for i, r in enumerate(prog):
        t0 = i * bar
        for k in range(8):
            T.add(stab(r - 12 + ost[k], b / 2 * .85, .08 if k % 2 == 0 else .055), t0 + k * b / 2, -.3)
        T.add(brass([m - 12 for m in tri[r]], b * 1.2, .1), t0, .15)
        for st, a in ((0, .65), (.75, .35), (1, .45), (2, .6), (2.5, .35), (3, .45), (3.5, .4)):
            T.add(drum('taiko', a), t0 + st * b, 0)
        T.add(drum('clap', .14), t0 + b, .3); T.add(drum('clap', .14), t0 + 3 * b, .3)
        if i % 4 == 3:
            for k in range(4): T.add(drum('taiko', .3 + .07 * k), t0 + (3 + k * .25) * b, 0)
    horn = [(64, 0, 2), (67, 2, 1), (71, 3, 1), (69, 4, 3), (67, 7, 1), (66, 8, 2), (64, 10, 2), (62, 12, 4),
            (64, 16, 2), (71, 18, 1), (72, 19, 1), (71, 20, 2), (69, 22, 1), (67, 23, 1), (66, 24, 2), (67, 26, 1), (69, 27, 1), (71, 28, 4)]
    for rep in (4, 12):
        for m, st, d in horn:
            if rep == 12 and st >= 24: continue
            T.add(brass([m - 12], d * b * .9, .15), rep * bar + st * b, -.1)
    return T.render(.2, .9)

# ---------- ZİNDAN: karanlık ortam ----------
def zindan():
    L = 48.0; T = Track(L)
    n = int((L + 2) * SR)
    T.add(saw(hz(36), n, 5) * .03 * env(n, 2, 2), 0, 0)
    T.add(saw(hz(42), n, 5) * .016 * env(n, 2, 2), 0, 0)
    chords = [[48, 51, 55], [47, 51, 54], [48, 51, 56], [46, 50, 53]]
    for i, ch in enumerate(chords * 1):
        T.add(pad(ch, 12.8, .045), i * 12, 0)
    for k in range(18): T.add(drip(R2.uniform(.06, .14)), R2.uniform(0, L - 1), R2.uniform(-.8, .8))
    for k in range(5): T.add(chain(.06), R2.uniform(2, L - 2), R2.uniform(-.7, .7))
    for t0 in (0, 12, 24, 36): T.add(drum('taiko', .22), t0, 0)
    for t0 in (6, 30): T.add(metal(.07), t0, .3)
    mel = [(60, 2, 3), (63, 6, 2), (62, 9, 3), (58, 14, 4), (60, 26, 3), (63, 30, 2), (67, 33, 3), (66, 37, 5)]
    for m, st, d in mel: T.add(flute(m - 12, d, .07), st, -.3)
    return T.render(.45, 2.0)

# ---------- ZİNDAN SAVAŞI ----------
def zindan_savas():
    b = 60 / 112; bar = 4 * b; N = 16; T = Track(N * bar)
    prog = [48, 48, 49, 48, 48, 48, 51, 49, 46, 46, 49, 48, 48, 49, 51, 48]
    ost = [0, 1, 0, 3, 0, 1, -2, 0]
    for i, r in enumerate(prog):
        t0 = i * bar
        for k in range(8): T.add(stab(r - 12 + ost[k], b / 2 * .85, .085 if k % 2 == 0 else .06), t0 + k * b / 2, -.25)
        T.add(brass([r - 12, r - 11], b * 1.4, .11), t0, .2)
        for st, a in ((0, .75), (1.5, .5), (2, .65), (3, .45), (3.5, .5)):
            T.add(drum('taiko', a), t0 + st * b, 0)
        if i % 2 == 1: T.add(metal(.12), t0 + 2 * b, .4)
        if i % 4 == 3:
            for k in range(6): T.add(drum('taiko', .28 + .05 * k), t0 + (3 + k / 6) * b, 0)
    horn = [(60, 0, 3), (61, 3, 1), (63, 4, 2), (61, 6, 2), (60, 8, 4), (67, 12, 2), (68, 14, 1), (67, 15, 1), (65, 16, 2), (63, 18, 2), (61, 20, 2), (60, 22, 2)]
    for m, st, d in horn: T.add(brass([m - 12], d * b * .9, .15), 8 * bar + st * b, -.1)
    return T.render(.25, 1.1)

which = sys.argv[1:] or ['ana', 'savas', 'zindan', 'zindan-savas']
F = {'ana': ana, 'savas': savas, 'zindan': zindan, 'zindan-savas': zindan_savas}
for w in which: save(w, F[w]())
