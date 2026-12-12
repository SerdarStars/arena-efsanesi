import numpy as np, subprocess, sys
from scipy.signal import fftconvolve
SR = 44100
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

def env(n, a, r, sr=SR):
    e = np.ones(n)
    na, nr = max(1, int(a * sr)), max(1, int(r * sr))
    na = min(na, n); nr = min(nr, n)
    e[:na] = np.linspace(0, 1, na)
    e[n - nr:] *= np.linspace(1, 0, nr)
    return e

def pluck(f, dur, amp=.3, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(1, 10):
        fk = f * k * (1 + .0007 * k * k)
        if fk > 9000: break
        y += (1 / k ** (1.4 / bright)) * np.exp(-t * (1.6 + k * 1.3)) * np.sin(2 * np.pi * fk * t + k)
    y *= np.minimum(1, t / .003)
    return amp * y

def saw(f, n, harm=14, phase=0.0):
    t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(1, harm + 1):
        if f * k > 10000: break
        y += np.sin(2 * np.pi * f * k * t + phase * k) / k
    return y

def pad(ms, dur, amp=.06):
    n = int(dur * SR); y = np.zeros(n); t = np.arange(n) / SR
    for m in ms:
        for d in (-.12, 0, .11):
            y += saw(hz(m) * 2 ** (d / 12), n, 8, rng.random() * 6)
    lfo = 1 + .15 * np.sin(2 * np.pi * .23 * t)
    return amp * y * env(n, .9, 1.0) * lfo / (3 * len(ms)) * 3

def flute(m, dur, amp=.16):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    vib = 1 + .005 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .35)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph)
    br = np.convolve(np.convolve(rng.standard_normal(n), np.ones(60) / 60, 'same'), np.ones(60) / 60, 'same') * np.sin(ph) * .9
    return amp * (y + br) * env(n, .09, .22)

def brass(ms, dur, amp=.09):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    bright = np.minimum(1, t / .12)
    for m in ms:
        f = hz(m)
        for k in range(1, 16):
            if f * k > 8000: break
            y += np.sin(2 * np.pi * f * k * t) / k * (bright if k > 3 else 1) * np.exp(-(k - 1) * .12)
    return amp * y * env(n, .05, .25) / len(ms)

def stab(m, dur, amp=.07):
    n = int(dur * SR); t = np.arange(n) / SR
    y = saw(hz(m), n, 10) + saw(hz(m) * 1.004, n, 10)
    return amp * y * np.exp(-t * 7) * np.minimum(1, t / .004)

def drum(kind, amp=.5):
    if kind == 'frame':
        dur, f0, f1, dk, nz = .6, 140, 70, 7, .25
    elif kind == 'taiko':
        dur, f0, f1, dk, nz = .9, 95, 48, 4.5, .35
    else:
        dur, f0, f1, dk, nz = .18, 400, 300, 25, .9
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dk)
    no = rng.standard_normal(n) * np.exp(-t * (40 if kind != 'clap' else 22))
    no = np.convolve(no, np.ones(6) / 6, 'same')
    return amp * (y + nz * no)

class Track:
    def __init__(self, length):
        self.L = int(length * SR); self.tail = int(3 * SR)
        self.buf = np.zeros((self.L + self.tail + SR * 2, 2))
    def add(self, y, at, pan=0.0):
        i = int(at * SR); y = y[: max(0, len(self.buf) - i)]
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.buf[i:i + len(y), 0] += y * l * 1.41
        self.buf[i:i + len(y), 1] += y * r * 1.41
    def render(self, wet=.28, decay=1.1):
        n = int(2.6 * SR); t = np.arange(n) / SR
        out = self.buf.copy()
        for c in range(2):
            ir = rng.standard_normal(n) * np.exp(-t / decay * 3)
            ir = np.convolve(ir, np.ones(4) / 4, 'same'); ir /= np.sqrt((ir ** 2).sum())
            out[:, c] += wet * fftconvolve(self.buf[:, c], ir)[: len(out)]
        loop = out[: self.L].copy()
        rest = out[self.L:]
        loop[: len(rest)] += rest[: self.L]
        loop /= np.abs(loop).max() / .89
        return loop

def scene():
    bpm = 72; b = 60 / bpm; bar = 4 * b
    D2, A2 = 38, 45
    chords = [(62, [62, 65, 69]), (62, [62, 65, 69]), (58, [58, 62, 65]), (60, [60, 64, 67]),
              (55, [55, 58, 62]), (57, [57, 61, 64]), (62, [62, 65, 69]), (57, [57, 61, 64])]
    T = Track(16 * bar)
    for ci, (root, tri) in enumerate(chords):
        t0 = ci * 2 * bar
        T.add(pad([root - 12] + tri, 2 * bar + 1.2), t0, 0)
        T.add(pad([root - 24], 2 * bar + 1.2, .05), t0, 0)
        arp = [tri[0] - 12, tri[1] - 12, tri[2] - 12, tri[0], tri[1], tri[2], tri[0], tri[1] - 12]
        for k in range(16):
            m = arp[k % 8]
            T.add(pluck(hz(m), 2.4, .19 if k % 4 == 0 else .13), t0 + k * b / 2, -.35 + .1 * (k % 3))
        for bb in range(2):
            T.add(drum('frame', .30), t0 + bb * bar, .1)
            T.add(drum('frame', .14), t0 + bb * bar + 2.5 * b, .1)
    # drone
    n = 16 * bar
    T.add(saw(hz(D2), int((n + 2) * SR), 6) * .028 * env(int((n + 2) * SR), 1.5, 1.5), 0, 0)
    T.add(saw(hz(A2), int((n + 2) * SR), 6) * .018 * env(int((n + 2) * SR), 1.5, 1.5), 0, 0)
    # melody (D harmonic minor), beats from bar 4
    mel = [(69, 0, 2), (70, 2, 1), (69, 3, 1), (67, 4, 1.5), (65, 5.5, .5), (64, 6, 2),
           (62, 8, 3), (61, 11, 1), (62, 12, 4),
           (69, 20, 1.5), (72, 21.5, .5), (70, 22, 1), (69, 23, 1), (67, 24, 2), (65, 26, 1), (64, 27, 1),
           (65, 28, 1.5), (64, 29.5, .5), (62, 30, 1), (61, 31, 1), (62, 32, 4),
           (74, 40, 2), (73, 42, 1), (70, 43, 1), (69, 44, 3), (67, 47, 1), (65, 48, 2), (64, 50, 1), (65, 51, 1), (61, 52, 4)]
    for m, st, d in mel:
        T.add(flute(m, d * b + .25), 3 * bar + st * b, .25)
    return T.render(.32, 1.3)

def battle():
    bpm = 104; b = 60 / bpm; bar = 4 * b
    prog = [62, 62, 58, 57, 62, 62, 60, 57, 55, 55, 58, 57, 62, 60, 58, 57]
    tri = {62: [62, 65, 69], 58: [58, 62, 65], 57: [57, 61, 64], 60: [60, 64, 67], 55: [55, 58, 62]}
    T = Track(16 * bar)
    ost = [0, 0, 3, 0, 2, 0, -1, 0]
    for i, r in enumerate(prog):
        t0 = i * bar
        for k in range(8):
            T.add(stab(r - 12 + ost[k], b / 2 * .9, .085 if k % 2 == 0 else .06), t0 + k * b / 2, -.3)
            T.add(stab(r - 24 + ost[k], b / 2 * .9, .05), t0 + k * b / 2, .2)
        T.add(brass([m - 12 for m in tri[r]], b * 1.4, .11), t0, .15)
        T.add(pad([r - 12] + tri[r], bar + .8, .045), t0, 0)
        for st, a in ((0, .62), (1.5, .35), (2, .5), (3, .4), (3.5, .45)):
            T.add(drum('taiko', a), t0 + st * b, -.05)
        T.add(drum('clap', .12), t0 + 1 * b, .3); T.add(drum('clap', .12), t0 + 3 * b, .3)
        if i % 4 == 3:
            for k in range(4): T.add(drum('taiko', .3 + .08 * k), t0 + (3 + k * .25) * b, 0)
    horn = [(74, 0, 2), (72, 2, 1), (70, 3, 1), (69, 4, 3), (65, 7, 1), (67, 8, 2), (69, 10, 1), (70, 11, 1), (69, 12, 4),
            (74, 16, 2), (77, 18, 1), (76, 19, 1), (74, 20, 2), (72, 22, 1), (70, 23, 1), (69, 24, 2), (67, 26, 1), (65, 27, 1), (69, 28, 4)]
    for m, st, d in horn:
        T.add(brass([m - 12], d * b * .95, .16), 8 * bar + st * b, -.1)
        T.add(brass([m - 24], d * b * .95, .07), 8 * bar + st * b, .1)
    return T.render(.22, .9)

def save(name, y):
    raw = f'/tmp/{name}.f32'
    y.astype(np.float32).tofile(raw)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw,
                    '-c:a', 'libmp3lame', '-b:a', '112k', f'/home/claude/arena-efsanesi/music/{name}.mp3'], check=True)

import os; os.makedirs('/home/claude/arena-efsanesi/music', exist_ok=True)
which = sys.argv[1:] or ['hikaye', 'hikaye-savas']
if 'hikaye' in which: save('hikaye', scene())
if 'hikaye-savas' in which: save('hikaye-savas', battle())
print('ok')
