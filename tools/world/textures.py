"""The world's surfaces: relief, tone and roughness, all seamless. python textures.py out_dir [layers]

Layer numbers and scale match the engine's own set, so every existing map can wear them. Noise is made in frequency
space, which is what makes it tile. Each layer returns a height (metres-ish), a tone (1 = the paint's own colour)
and a roughness; the relief is measured from the height.
"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from concurrent.futures import ThreadPoolExecutor
N = 1024; Y, X = np.mgrid[0:N, 0:N] / N
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(seed, scale=8, rough=1.6, sx=1., sy=1., cap=1e9):
    """Seamless noise, 0 mean 1 deviation. scale = features across the tile; sx, sy stretch it."""
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((N, N))); k = np.hypot(np.fft.fftfreq(N, 1 / N)[None] * sx, np.fft.fftfreq(N, 1 / N)[:, None] * sy); a = 1 / (1 + (k / scale) ** 2) ** rough * (k > .5) * np.exp(-(k / cap) ** 2); n = np.fft.ifft2(f * a).real; return (n - n.mean()) / n.std()
def blur(a, s): return nd.gaussian_filter(a, s, mode='wrap')
def cells(seed, n, sx=1., sy=1., jitter=.9):
    """Seamless cells: distance to nearest and second nearest centre, and the nearest one's number."""
    from scipy.spatial import cKDTree
    r = np.random.default_rng(seed); nx, ny = int(n * sx), int(n * sy); gx, gy = np.meshgrid(np.arange(nx), np.arange(ny)); P = np.stack([(gx + .5 + (r.random(gx.shape) - .5) * jitter) / nx, (gy + .5 + (r.random(gx.shape) - .5) * jitter) / ny], -1).reshape(-1, 2)
    Q = np.concatenate([P + (i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]); w = np.array([nx, ny]); d, i = cKDTree(Q * w).query(np.stack([X, Y], -1).reshape(-1, 2) * w, k=2); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % len(P)).reshape(N, N), r.random((len(P), 4))
def scatter(seed, n, r0, r1):
    """Seamless pits or pebbles: a field of soft dots, 0..1."""
    r = np.random.default_rng(seed); out = np.zeros((N, N))
    for x, y, s, a in zip(r.random(n), r.random(n), r.uniform(r0, r1, n) * N, r.uniform(.4, 1, n)):
        k = int(s * 2.2) + 2; ix = (np.arange(-k, k + 1) + int(x * N)); iy = (np.arange(-k, k + 1) + int(y * N)); d = np.hypot(*np.meshgrid(np.arange(-k, k + 1), np.arange(-k, k + 1))) / s; sub = np.ix_(iy % N, ix % N); out[sub] = np.maximum(out[sub], a * np.clip(1 - d ** 2, 0, 1))
    return out

def grain(seed, y, rings, warp, figure):
    """A board sawn from a log: growth rings cut lengthways, bowed round knots, with pores and fibres."""
    r = np.random.default_rng(seed); w = noise(seed, 1.6, 2.2, 1, .28) * warp + noise(seed + 1, 5, 2.4, 1, .22) * warp * .30; knot = np.zeros((N, N)); core = np.zeros((N, N))
    for _ in range(figure):
        kx, ky, s = r.random(), r.random(), r.uniform(.006, .013); dx = (X - kx + .5) % 1 - .5; dy = (Y - ky + .5) % 1 - .5; d = np.hypot(dx / 2.6, dy); w = w + np.sign(dy) * 2.6 * s * 14 * np.exp(-(d / (s * 3.2)) ** 2) * ss(0, s * 1.2, np.abs(dy)) ; e = np.hypot(dx / 1.35, dy) / s; knot = np.maximum(knot, np.exp(-(e / 1.05) ** 4)); core = np.maximum(core, np.exp(-(e / 2.1) ** 2))
    phase = y * rings + w; f = phase % 1; ring = ss(0, .78, f) * (1 - ss(.86, 1, f)); year = np.random.default_rng(seed + 9).random(max(1, int(rings)))[np.floor(phase).astype(int) % max(1, int(rings))]
    fibre = noise(seed + 2, 60, 1.0, 1, .045); pores = ss(1.5, 2.5, noise(seed + 3, 150, 1.0, 1, .07)); return ring, year, fibre, pores, knot, core
def crack(seed, amount): n = noise(seed, 14, 1.8, 1, .05); return ss(.030, 0, np.abs(n - 1.35)) * ss(amount, amount + .8, noise(seed + 1, 3, 2, 1, .4))
def planks(seed, rows, rings, gap, wear):
    y = Y * rows; row = np.floor(y).astype(int); v = y - row; r = np.random.default_rng(seed); H = np.zeros((N, N)); T = H.copy(); R = H.copy()
    for i in range(rows):
        m = row == i; ring, year, fibre, pores, knot, core = grain(seed * 31 + i * 17, Y, rings * (r.uniform(.6, 1.35)), r.uniform(.9, 2.4), r.integers(0, 3)); c = crack(seed * 7 + i, .4)
        cup = -.10 * (2 * v - 1) ** 2; t = 1.08 - .30 * ring * (.6 + .5 * year) + .060 * fibre - .16 * pores - .42 * knot - .16 * core - .5 * c; h = cup - .16 * ring + .055 * fibre - .15 * pores - .9 * c + .18 * core
        T[m] = (t * r.uniform(.80, 1.16))[m]; H[m] = h[m]; R[m] = (.60 + .14 * ring - .10 * core + .10 * pores)[m]
    if gap:
        e = np.minimum(v, 1 - v) / rows * N + noise(seed + 77, 40, 1.4, 1, .2) * .7; edge = ss(gap, gap * 2.6, e); H = H * edge - 1.6 * (1 - edge) - .25 * (1 - ss(gap, gap * 5, e)); T *= .20 + .80 * edge; T *= .86 + .14 * ss(gap * 2, gap * 8, e); R = R * edge + (1 - edge) * .95
        for i in range(rows):                                                                 # nail heads, and the rust they bleed
            for nx in (.12, .62):
                for dv in (.24, .76):
                    dx = ((X - nx - .03 * r.random() + .5) % 1 - .5) * N; dy = (Y - (i + dv) / rows) * N; d = np.hypot(dx, dy); H -= .5 * (d < 5.5); T *= 1 - .62 * ss(6.5, 4.5, d); T *= 1 - .25 * np.exp(-(dx / 9) ** 2 - (np.maximum(dy, 0) / 26) ** 2) * (dy > -5)
    s = noise(seed + 50, 3, 1.5); T *= 1 + .07 * s; H += wear * noise(seed + 51, 90, 1.0) * .02; return H, T, R
def masonry(seed, rows, per, gap, hew):
    """Hand-set stone: each block its own size, tilt and tooling, edges knocked round, joints packed with grit."""
    r = np.random.default_rng(seed); wob = noise(seed, 5, 2) * .0030 + noise(seed + 1, 30, 1.6) * .0011; wob2 = noise(seed + 2, 5, 2) * .0030 + noise(seed + 3, 30, 1.6) * .0011; x, y = (X + wob) % 1, (Y + wob2) % 1; row = np.floor(y * rows).astype(int) % rows; v = (y * rows) % 1; D = np.zeros((N, N)); idn = np.zeros((N, N), int); u = np.zeros((N, N)); k = 0
    for i in range(rows):
        cut = np.cumsum(r.uniform(.72, 1.5, per)); cut = (np.concatenate([[0], cut]) / cut[-1]); off = r.random(); m = row == i; xx = (x[m] + off) % 1; j = np.clip(np.searchsorted(cut, xx, 'right') - 1, 0, per - 1); a, b = cut[j], cut[j + 1]; D[m] = np.minimum(np.minimum(xx - a, b - xx), np.minimum(v[m], 1 - v[m]) / rows) * N; u[m] = (xx - a) / (b - a); idn[m] = k + j; k += per
    q = r.random((k, 6)); s = q[idn]; chip = noise(seed + 4, 26, 1.5); D = D + chip * 1.5 * ss(16, 3, D); body = ss(gap * .5, gap + 9, D) ** .7
    tool = noise(seed + 5, 11, 1.25); fine = noise(seed + 6, 120, .9); pits = scatter(seed + 7, 2600, .0012, .0042); chipd = ss(1.35, 2.1, noise(seed + 8, 16, 1.7)) * ss(26, 6, D)
    face = (s[..., 0] - .5) * .55 + (u - .5) * (s[..., 1] - .5) * .8 + (v - .5) * (s[..., 2] - .5) * .8; H = body * (1.35 + face + hew * tool * .22 + .045 * fine - .35 * pits - .55 * chipd) + (1 - body) * (.12 * noise(seed + 9, 90, 1) - .1)
    stain = noise(seed + 10, 4, 1.4); T = body * (.80 + .42 * s[..., 3] + .075 * tool + .070 * fine - .22 * pits + .14 * chipd - .06 * stain) + (1 - body) * (.44 + .07 * noise(seed + 11, 90, 1)); T *= .72 + .28 * ss(gap, gap + 12, D); return H, T, np.clip(body * (.66 + .07 * fine - .13 * ss(0, 1.5, stain) * s[..., 4]) + (1 - body) * .95, 0, 1)

def lime():
    trowel = noise(1, 6, 1.9, .5, 1.4); sand = noise(2, 220, .7); c = np.abs(noise(3, 4.5, 2.1)); cr = ss(.014, 0, c) * ss(.3, 1.3, noise(4, 3, 2)); flake = ss(1.45, 1.75, noise(5, 7, 1.35)); pit = scatter(6, 900, .001, .003); drip = ss(.4, 2.4, noise(7, 9, 1.7, .16, 1))
    H = .24 * trowel + .05 * sand - .7 * cr - .55 * blur(flake, 1) - .25 * pit; T = 1.02 + .035 * trowel + .035 * sand - .40 * cr - .17 * flake - .10 * pit - .13 * drip + .05 * noise(8, 3, 1.4); return H, T, .86 + .05 * flake - .10 * drip
def wood():
    r = [grain(71 + i, Y, k, w, f) for i, (k, w, f) in enumerate([(19, 2.3, 4)])][0]; ring, year, fibre, pores, knot, core = r; c = crack(77, .1); H = -.17 * ring + .07 * fibre - .17 * pores - 1.0 * c + .2 * core - .1 * knot; T = 1.10 - .28 * ring * (.6 + .5 * year) + .07 * fibre - .16 * pores - .42 * knot - .17 * core - .55 * c + .06 * noise(78, 3, 1.4); return H, T, .58 + .15 * ring + .12 * pores - .1 * core
def tile():
    rows, cols = 9, 10; y = Y * rows; row = np.floor(y); v = y - row; rn = np.random.default_rng(6).random((rows, cols + 1, 3)); x = X * cols; col = np.floor(x).astype(int); u = x - col; s = rn[row.astype(int), col]
    barrel = np.where(u < .34, np.sqrt(np.clip(1 - ((u - .17) / .17) ** 2, 0, 1)) * .95, -.30 * np.sin(np.pi * (u - .34) / .66)); lap = v * .55; lip = ss(.93, .985, v + .006 * noise(60, 40, 1.4)); H = barrel * 1.9 + lap - lip * 1.5 + (s[..., 0] - .5) * .24 + .035 * noise(61, 150, .8) + .05 * noise(62, 14, 1.6)
    seam = ss(.022, .0, np.minimum(np.abs(u - .34), np.minimum(u, 1 - u))); T = .82 + .34 * s[..., 1] + .06 * noise(63, 60, 1) + .05 * noise(64, 9, 1.4) - .42 * seam - .55 * lip * ss(1, .985, v) - .17 * ss(.18, 0, v); lich = ss(1.2, 1.8, noise(65, 22, 1.2)); return H - .3 * seam, T + .20 * lich, .42 + .42 * lich + .1 * s[..., 2] + .06 * noise(66, 30, 1)
def stone():
    a = noise(90, 5, 1.35); b = noise(91, 34, 1.15); f = noise(92, 170, .75); pits = scatter(93, 1500, .0010, .0042); lich = ss(.95, 1.25, noise(94, 9, 1.15)); ringed = ss(.10, 0, np.abs(noise(94, 9, 1.15) - 1.02)); vein = ss(.03, 0, np.abs(noise(95, 3.4, 2))) * ss(0, 1, a); spark = ss(2.0, 2.7, noise(96, 240, .6))
    H = .55 * a + .20 * b + .022 * f - .36 * pits - .5 * vein + .10 * lich; return H, 1.0 + .070 * a + .070 * b + .050 * f - .26 * pits - .20 * vein + .19 * lich - .13 * ringed + .16 * spark, .76 - .20 * spark + .06 * b + .08 * lich
def metal():
    brush = noise(101, 200, .8, 1, .02); dent = noise(102, 7, 2); rust = ss(.95, 1.5, noise(103, 9, 1.05) + .25 * noise(104, 90, .9)); pit = scatter(105, 1500, .0008, .0030) * ss(.3, 1.1, noise(103, 9, 1.05)); scr = ss(.012, 0, np.abs(noise(106, 9, 2.2, 1, .3))) * ss(.6, 1.2, noise(107, 6, 1.6))
    H = .025 * brush + .09 * dent + .16 * rust + .09 * rust * noise(108, 130, .8) - .35 * pit - .15 * scr; return H, 1.05 + .035 * brush - .33 * rust + .07 * rust * noise(109, 70, .8) - .18 * pit + .16 * scr, .30 + .55 * rust + .05 * brush + .1 * pit
def silk():
    n = 128; u, v = X * n, Y * n; over = (np.floor(u) + np.floor(v)) % 2; a = np.abs(np.sin(np.pi * u)) ** .7; b = np.abs(np.sin(np.pi * v)) ** .7; thread = np.where(over > .5, a * (1 - .45 * (1 - b)), b * (1 - .45 * (1 - a))); slub = noise(110, 60, 1.2, 1, .03) * .5 + noise(111, 60, 1.2, .03, 1) * .5; fold = noise(112, 2.4, 2.4, 1, .6)
    H = .16 * thread + .06 * slub + .60 * fold * .35; return H, .84 + .22 * thread + .045 * slub + .035 * noise(113, 4, 1.4), np.full((N, N), .78) - .05 * thread
def bark():
    # Cedar: long fibrous strips that split, overlap and lift away.
    bend = noise(120, 3, 2.6) * .011 + noise(127, 9, 2.2, 1, 1) * .0010; at = lambda n: nd.map_coordinates(n, [Y * N, ((X + bend) % 1) * N], order=1, mode='wrap')
    A, B, C, D = (at(noise(i, k, r, sx, 1)) for i, k, r, sx in ((121, 5, 1.7, .16), (122, 9, 1.5, .13), (123, 16, 1.2, .09), (124, 40, 1.0, .12))); furrow = np.minimum(ss(0, .42, np.abs(A)), .25 + .75 * ss(0, .5, np.abs(B))); strip = np.round((A + .5 * B) * 2.2) / 2.2; f = noise(125, 170, .8, .4, 1); lich = ss(1.35, 1.8, noise(126, 9, 1.2)) * furrow
    H = 1.5 * furrow + .30 * strip + .24 * C + .11 * D + .04 * f; return H, .40 + .62 * furrow + .070 * strip + .085 * C + .060 * D + .035 * f + .15 * lich, .94 - .05 * furrow
def moss():
    big = noise(130, 7, 1.5); tuft = noise(131, 42, 1.25); d1, _, i, s = cells(132, 96); star = np.clip(1 - d1 * 1.45, 0, 1); f = noise(133, 210, .7); soil = ss(.35, 1.05, -big + .35 * tuft); peb = scatter(134, 420, .003, .010) * soil
    m = 1 - soil; H = .55 * big + m * (.34 * tuft + .45 * star * (.6 + .6 * s[i, 0])) + soil * (.16 * f + .9 * peb) + .05 * f; T = m * (.80 + .16 * tuft + .38 * star * (.5 + s[i, 1]) + .05 * f) + soil * (.60 + .11 * f + .40 * peb); return H, T, .95 - .22 * peb
def paving(): return masonry(150, 12, 6, 3.2, .8)
def wall(): return masonry(140, 8, 4, 4.0, 1.5)
LAYERS = {1: (lime, 5, 1.0), 2: (wood, 9, 1.), 3: (lambda: planks(5, 8, 26, 2.2, 1), 8, 1.), 4: (wall, 8, 1.), 5: (paving, 8, 1.), 6: (tile, 9, 1.), 7: (stone, 7, 1.), 8: (metal, 6, 1.), 9: (moss, 8, 1.), 10: (silk, 9, 1.), 11: (bark, 8, 1.)}
MEAN = {1: 167, 2: 170, 3: 161, 4: 153, 5: 146, 6: 178, 7: 165, 8: 165, 9: 165, 10: 169, 11: 165}
def make(k):
    fn, bump, _ = LAYERS[k]; H, T, R = fn(); dx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * bump * .5; dy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * bump * .5; n = 1 / np.sqrt(1 + dx * dx + dy * dy)
    # Hollows see less sky.
    cav = np.clip((blur(H, 9) - H) * .20 + (blur(H, 3) - H) * .22, -.12, .5); T = np.clip(T * (1 - cav), .04, 2); T = T * (MEAN[k] / 255) / T.mean(); u8 = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8); return k, np.stack([u8(.5 - .5 * dx * n), u8(.5 - .5 * dy * n), u8(T), u8(R)], -1)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); only = [int(a) for a in sys.argv[2:]] or list(LAYERS); atlas = [Image.new('L', (4 * N, 3 * N), v) for v in (128, 128, 165, 200)]
    with ThreadPoolExecutor(4) as pool:
        for k, im in pool.map(make, only):
            Image.fromarray(im[..., 2]).save(f'{out}/tone-{k}.png'); L = np.array([-.45, -.5, .74]); nx, ny = im[..., 0] / 127.5 - 1, im[..., 1] / 127.5 - 1; lit = np.clip(nx * L[0] + ny * L[1] + np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1)) * L[2], 0, 1); Image.fromarray(np.clip(im[..., 2] * (.25 + 1.0 * lit), 0, 255).astype(np.uint8)).save(f'{out}/lit-{k}.png')
            for c in range(4): atlas[c].paste(Image.fromarray(im[..., c]), ((k % 4) * N, (k // 4) * N))
    if len(only) == len(LAYERS):
        for c, n in enumerate(('nx', 'ny', 'tone', 'rough')): (atlas[c] if n != 'rough' else atlas[c].resize((2 * N, 3 * N // 2), Image.LANCZOS)).save(f'{out}/{n}.webp', quality=68 if n != 'tone' else 80, method=4)
