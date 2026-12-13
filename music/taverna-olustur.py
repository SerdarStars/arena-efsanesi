import numpy as np, subprocess
src = open('/home/claude/music/story.py').read()
exec(src[:src.index('def scene():')])
rng2 = np.random.default_rng(11)

def oud(f, dur, amp=.22):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(1, 14):
        fk = f * k * (1 + .0012 * k)
        if fk > 9000: break
        y += (1 / k ** 1.05) * np.exp(-t * (3.2 + k * 1.6)) * np.sin(2 * np.pi * fk * t + k * .7)
    y *= np.minimum(1, t / .002)
    return amp * y

def doum(a=.55):
    n = int(.5 * SR); t = np.arange(n) / SR; f = 70 + 60 * np.exp(-t * 30)
    return a * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)

def tek(a=.3):
    a *= .7
    n = int(.12 * SR); t = np.arange(n) / SR
    no = rng2.standard_normal(n); no = no - np.convolve(no, np.ones(4) / 4, 'same')
    return a * (no * np.exp(-t * 45) + .5 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60))

def tamb(a=.12):
    n = int(.25 * SR); t = np.arange(n) / SR
    no = rng2.standard_normal(n); hp = no - np.convolve(no, np.ones(3) / 3, 'same')
    return a * hp * np.exp(-t * 14) * (1 + .5 * np.sin(2 * np.pi * 37 * t))

def song():
    beat = .3; bar = 6 * beat          # 6/8, sekizlik = 0.3 sn
    bars = 24; T = Track(bars * bar)
    # D Hicaz: D Eb F# G A Bb C
    prog = [50, 50, 48, 50, 55, 55, 50, 50, 50, 50, 48, 50, 55, 53, 51, 50, 50, 50, 48, 50, 55, 55, 51, 50]
    chord = {50: [50, 54, 57], 48: [48, 52, 55], 55: [55, 58, 62], 53: [53, 57, 60], 51: [51, 55, 58]}
    for i, r in enumerate(prog):
        t0 = i * bar
        # darbuka: DÜM . tek DÜM tek tek
        for st, k, a in ((0, 'd', .6), (2, 't', .3), (3, 'd', .45), (4, 't', .28), (5, 't', .22)):
            T.add(doum(a) if k == 'd' else tek(a), t0 + st * beat, .05)
        if i % 4 == 3: T.add(tek(.25), t0 + 5.5 * beat, .05)
        for k in range(6): T.add(tamb(.05 if k % 3 else .08), t0 + k * beat, .45)
        # saz/ud arpeji
        ch = chord[r]; pat = [ch[0] - 12, ch[1], ch[2], ch[0], ch[2], ch[1]]
        for k, m in enumerate(pat): T.add(oud(hz(m), 1.2, .2 if k in (0, 3) else .13), t0 + k * beat, -.35)
        T.add(pad([r - 24, r - 12], bar + .6, .035), t0, 0)
    # ney melodisi (Hicaz), ikinci 8 ölçüden itibaren
    mel = [(62, 0, 1), (63, 1, 1), (66, 2, 2), (67, 4, 1), (66, 5, 1), (63, 6, 2), (62, 8, 1), (60, 9, 1), (62, 10, 2),
           (69, 12, 2), (70, 14, 1), (69, 15, 1), (67, 16, 2), (66, 18, 1), (63, 19, 1), (62, 20, 4),
           (74, 24, 2), (72, 26, 1), (70, 27, 1), (69, 28, 2), (67, 30, 1), (66, 31, 1), (67, 32, 2), (66, 34, 1), (63, 35, 1),
           (62, 36, 2), (63, 38, 1), (66, 39, 1), (67, 40, 2), (66, 42, 1), (63, 43, 1), (62, 44, 4)]
    for rep in (8, 16):
        for m, st, d in mel:
            if rep == 16 and st > 40: continue
            T.add(flute(m, d * beat + .15, .13), rep * bar + st * beat, .3)
    # saz cevabı (ilk 8 ölçü)
    riff = [(62, 0), (63, 1), (66, 2), (67, 3), (69, 4), (67, 5), (66, 6), (63, 7), (62, 8), (63, 10), (62, 11)]
    for b0 in (0, 4):
        for m, st in riff: T.add(oud(hz(m), .9, .16), b0 * bar + st * beat, .35)
    return T.render(.18, .8)

y = song()
raw = '/tmp/taverna.f32'; y.astype(np.float32).tofile(raw)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '112k', '/home/claude/arena-efsanesi/music/taverna.mp3'], check=True)
print('ok')
