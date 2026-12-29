"""Repaints the bell in the bathhouse mural at close-up size, with the tiny fish near its rim. python mural_bell.py mural.png out_dir"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
src, out = sys.argv[1:3]; M = Image.open(src).convert('RGB'); K = 1.4; N = int(1000 * K); rng = np.random.default_rng(4)
base = M.crop((370, 400, 570, 600)).resize((N, N), Image.BICUBIC); a = np.asarray(base).astype(float)
def fbm(scale, seed):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((N, N))); k = np.hypot(np.fft.fftfreq(N, 1 / N)[None], np.fft.fftfreq(N, 1 / N)[:, None]); n = np.fft.ifft2(f / (1 + (k / scale) ** 2) ** .9).real; return (n - n.mean()) / n.std()
# Flatten the enlargement into brushwork: each point takes the calmest patch beside it.
r = 9; best = None; out_a = a.copy(); var = np.full((N, N), 1e9)
for dx in (-r, 0, r):
    for dy in (-r, 0, r):
        m = np.stack([nd.uniform_filter(a[..., c], 2 * r - 1) for c in range(3)], -1); v = sum(nd.uniform_filter(a[..., c] ** 2, 2 * r - 1) - m[..., c] ** 2 for c in range(3)); m = np.roll(m, (dy, dx), (0, 1)); v = np.roll(v, (dy, dx), (0, 1)); t = v < var; var[t] = v[t]; out_a[t] = m[t]
a = out_a * (1 + .035 * fbm(90, 1) + .03 * fbm(12, 2))[..., None]
S = 3; P = lambda *q: [(x * K * S, y * K * S) for x, y in q]
def curve(pts, n=40):
    p = np.array(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2 + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3)))
    return o + [tuple(p[-2])]
left = curve([(452, 376), (410, 394), (386, 440), (378, 510), (366, 562), (334, 604)]); right = [(950 - x, y) for x, y in left][::-1]; rim = curve([(334, 604), (380, 630), (475, 640), (570, 630), (616, 604)]); lip = curve([(334, 604), (390, 578), (475, 566), (560, 578), (616, 604)])
layer = lambda: Image.new('L', (N * S, N * S), 0)
def mask(poly): i = layer(); ImageDraw.Draw(i).polygon(P(*poly), fill=255); return np.asarray(i.resize((N, N), Image.LANCZOS)) / 255.
def ink(paths, w): 
    i = layer(); d = ImageDraw.Draw(i)
    for p in paths:
        q = P(*p); n = len(q)
        for j in range(n - 1): t = j / max(1, n - 2); ww = w * K * S * (.45 + .75 * np.sin(np.pi * min(1, max(0, t))) ** .6); d.line([q[j], q[j + 1]], fill=255, width=max(1, int(ww))); d.ellipse([q[j + 1][0] - ww / 2, q[j + 1][1] - ww / 2, q[j + 1][0] + ww / 2, q[j + 1][1] + ww / 2], fill=255)
    return np.asarray(i.resize((N, N), Image.LANCZOS)) / 255.
def lay(col, m): 
    global a; a = a * (1 - m[..., None]) + np.asarray(col, float) * m[..., None]
Yy, Xx = np.mgrid[0:N, 0:N] / K; u = (Xx - 475) / 130
body = mask(left + rim + right); leaf = .5 + .5 * np.tanh(1.6 * fbm(60, 5)); gold = np.stack([.93 - .40 * np.abs(u + .22) ** 1.3, .70 - .40 * np.abs(u + .22) ** 1.3, .27 - .18 * np.abs(u + .22) ** 1.3], -1) * 255; gold = np.clip(gold, 40, 255) * (.86 + .20 * leaf[..., None] + .05 * fbm(6, 8)[..., None]); hi = np.exp(-((u + .34) / .13) ** 2)[..., None]; gold = gold + hi * np.array([48, 44, 26]); lay(gold, body)
lay((70, 40, 20), mask(lip + rim[::-1]) * .86); lay((222, 170, 74), ink([lip], 7) * .9)
k = mask([(475 + 22 * np.cos(t), 628 + 24 * np.sin(t)) for t in np.linspace(0, 6.283, 60)]); lay((206, 150, 56), k)
line = (38, 24, 20); lay(line, ink([left, right[::-1], rim, curve([(388, 452), (430, 464), (475, 467), (520, 464), (562, 452)]), curve([(386, 462), (430, 474), (475, 477), (520, 474), (564, 462)])], 6.2)); lay(line, ink([curve([(372, 548), (425, 562), (475, 566), (525, 562), (578, 548)])], 4.2)); lay(line, ink([[(475 + 22 * np.cos(t), 628 + 24 * np.sin(t)) for t in np.linspace(0, 6.283, 60)]], 3.6))
# The crown it hangs by.
crown = [(475 + 26 * np.cos(t), 352 + 24 * np.sin(t)) for t in np.linspace(0, 6.283, 60)]; lay((196, 146, 58), ink([crown], 17)); lay(line, ink([[(475 + 35 * np.cos(t), 352 + 33 * np.sin(t)) for t in np.linspace(0, 6.283, 60)], [(475 + 17 * np.cos(t), 352 + 15 * np.sin(t)) for t in np.linspace(0, 6.283, 60)]], 3.8))
# One tiny fish, cut into the brass just above the rim.
fx, fy, q = 470, 519, 1.0; F = lambda pts: [(fx + x * q, fy + y * q) for x, y in pts]
up = curve(F([(-38, 2), (-22, -11), (2, -14), (24, -5), (34, 0)])); dn = curve(F([(-38, 2), (-22, 12), (2, 13), (24, 6), (34, 0)])); tail = [curve(F([(34, 0), (46, -10), (58, -15)])), curve(F([(58, -15), (50, 0), (58, 15)])), curve(F([(34, 0), (46, 9), (58, 15)]))]; fin = [curve(F([(-8, -13), (4, -25), (14, -11)])), curve(F([(-4, 13), (4, 22), (11, 11)]))]; gill = [curve(F([(-22, -10), (-17, 1), (-22, 11)]))]; scales = [curve(F([(x - 4, -6 + y), (x + 1, y), (x - 4, 6 + y)]), 10) for x, y in ((-8, 0), (2, -4), (2, 5), (12, 0), (21, 0))]
cut = [up, dn, *tail, *fin, *gill]; lay((250, 214, 126), np.roll(ink(cut, 3.4), (3, 2), (0, 1)) * .75); lay((62, 34, 18), ink(cut, 3.6)); lay((62, 34, 18), ink(scales, 1.9) * .85); lay((62, 34, 18), mask([(fx - 29 + 2.6 * np.cos(t), fy - 1.5 + 2.6 * np.sin(t)) for t in np.linspace(0, 6.283, 20)]))
crack = np.clip(1 - np.abs(fbm(5, 21)) / .012, 0, 1) * (fbm(3, 22) > .3); lay((60, 42, 30), crack * .35); a = np.clip(a, 0, 255).astype(np.uint8)
Image.fromarray(a).save(f'{out}/mural-bell.webp', quality=90); M.save(f'{out}/mural.webp', quality=88); print('ok')
