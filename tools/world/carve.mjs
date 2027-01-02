// Carves the realistic look's stone cats (three fine ones, then two lighter for rows of them) and saves the finished shapes: node tools/world/carve.mjs
// and, for the shadow game in the woods, a frog and a snail (on their own: node tools/world/carve.mjs creatures).
// Slow work (about ten seconds each), so it is done here once and the game only reads game/public/carved.bin and creatures.bin.
import fs from 'node:fs'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
// A shape described by how far any point is from its surface, turned into one smooth skin.
// Things cut from a single block have no seams where one ball meets another, and they can be worn, chipped and cracked as stone is.
const PI = Math.PI, hash = n => { const v = Math.sin(n * 127.1 + 9.7) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lump = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 1.3 + z) * 1.1) * Math.sin(y * 1.9 + Math.sin(z * 1.1 + x) * 1.2) * Math.sin(z * 1.6 + Math.sin(x * 1.5 + y) * 1.3);
const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, cut = (a, b, k) => -join(-a, b, k);
const egg = (x, y, z, rx, ry, rz) => { const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return b < 1e-6 ? -Math.min(rx, ry, rz) : a * (a - 1) / b; };
// A limb: thick at one end, thinner at the other.
const limb = (x, y, z, a, b, ra, rb) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], t = clamp(((x - a[0]) * u + (y - a[1]) * v + (z - a[2]) * w) / (u * u + v * v + w * w)); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t, z - a[2] - w * t) - mix(ra, rb, t); };
const chain = (x, y, z, P) => { let d = 9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, limb(x, y, z, P[i], P[i + 1], P[i][3], P[i + 1][3])); return d; };
const slab = (x, y, z, a, b, c, r) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r; };
// The skin: one corner in every cell the surface passes through, then eased onto the surface itself.
function skinOf(f, pale, [x0, y0, z0], [x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, F = new Float32Array(nx * ny * nz).fill(1), S = 4, at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const d = f(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), far = Math.abs(d) > h * S * 1.5; for (let c = k; c < Math.min(nz, k + S); c++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) F[at(a, b, c)] = far ? d : f(x0 + a * h, y0 + b * h, z0 + c * h); }
  const id = new Int32Array(F.length).fill(-1), P = [], N = [], I = [], grad = (x, y, z, e) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, X = 0, Y = 0, Z = 0; const V = (a, b, c) => F[at(i + a, j + b, k + c)], edge = (a, b, c, d, e, g) => { const p = V(a, b, c), q = V(d, e, g); if (p < 0 === q < 0) return; const t = p / (p - q); X += a + (d - a) * t; Y += b + (e - b) * t; Z += c + (g - c) * t; n++; };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); } if (!n) continue;
    let p = [x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h]; for (let t = 0; t < 2; t++) { const g = grad(...p, h * .5), d = f(...p) / Math.max(.5, g[3]); p = p.map((v, q) => v - g[q] * clamp(d, -h * .6, h * .6)); }
    id[at(i, j, k)] = P.length / 3; P.push(...p); N.push(...grad(...p, .0037).slice(0, 3));
  }
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v = F[at(i, j, k)] < 0; if (v !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !v); if (v !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], v); if (v !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !v); }
  // How shut in each corner is: cut lines and folds hold the dark, and the dirt. And how far the broad shape there faces the sky, for snow to lie on.
  const A = [], U = []; for (let i = 0; i < P.length; i += 3) { let a = 0; const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; for (const e of [.014, .034, .070]) a += clamp(f(x + N[i] * e, y + N[i + 1] * e, z + N[i + 2] * e) / e) / 3; A.push(mix(.34, 1.06, a * a) * pale(x, y, z)); U.push(clamp(grad(x, y, z, .040)[1] * (.35 + .65 * clamp(f(x, y + .09, z) / .075)))); }
  return { P, N, I, A, U };
}
// ---- a cat sitting up, eyes shut, with a fish asleep across its shoulders. way: 0 looks ahead, 1 lifts its chin and has lost the tip of an ear, 2 looks aside.
const TAIL = [[-.030, .150, -.285, .062], [.050, .085, -.335, .058], [.170, .058, -.318, .054], [.288, .052, -.215, .052], [.332, .050, -.040, .050], [.298, .048, .130, .047], [.200, .047, .262, .044], [.075, .046, .320, .040], [-.020, .052, .326, .030]];
const torso = (x, y, z) => { const X = Math.abs(x); let d = limb(x, y, z, [0, .205, -.085], [0, .520, .050], .240, .158); d = join(d, limb(x, y, z, [0, .520, .050], [0, .735, .085], .156, .112), .07); d = join(d, egg(X - .100, y - .560, z + .030, .058, .115, .070), .045); d = join(d, egg(X - .105, y - .470, z - .090, .078, .125, .100), .05); return join(d, egg(x, y - .455, z - .150, .100, .150, .070), .05); };
const haunch = (X, y, z) => join(egg(X - .176, y - .168, z + .005, .112, .172, .205), egg(X - .150, y - .090, z + .120, .110, .090, .130), .06);
// ---- the fish. It is drawn along a line that lies on the cat's back: s along it from the nose, w across it, and how far it stands out.
const LIE = (() => {
  const ease = (P, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n * (P.length - 1), k = Math.min(P.length - 2, Math.floor(u)), t = u - k, g = q => P[clamp(q, 0, P.length - 1)]; return [0, 1, 2].map(c => { const [a, b, e, f] = [g(k - 1)[c], g(k)[c], g(k + 1)[c], g(k + 2)[c]]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t); }); });
  const slope = ([x, y, z]) => { const e = .004, g = [torso(x + e, y, z) - torso(x - e, y, z), torso(x, y + e, z) - torso(x, y - e, z), torso(x, y, z + e) - torso(x, y, z - e)], l = Math.hypot(...g); return g.map(v => v / l); };
  const P = ease([[.150, .505, -.3], [.070, .590, -.3], [-.035, .582, -.3], [-.108, .495, -.3], [-.116, .375, -.3], [-.060, .280, -.33], [.030, .238, -.35]], 26).map(p => { for (let i = 0; i < 12; i++) { const n = slope(p), d = torso(...p); p = p.map((v, c) => v - n[c] * d); } return p; });
  let s = 0; const S = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], t = P[i + 1].map((v, c) => v - a[c]), l = Math.hypot(...t), T = t.map(v => v / l), n = slope(a), B = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]]; S.push({ a, T, l, s, B }); s += l; } const m = S[10].B, way = m[1] - m[0] < 0 ? -1 : 1; for (const q of S) q.B = q.B.map(v => v * way); return { S, L: s };
})();
const WIDE = [0, .034, .050, .060, .065, .066, .062, .055, .046, .036, .027, .020, .018, .018], step = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// The fish is of a paler stone, worn smooth by passing hands.
const paler = (x, y, z) => { const h = torso(x, y, z); return h < .15 && h > -.02 && z < .12 && y > .08 && y < .76 ? 1 + .45 * step(h - fishAt(x, y, z, h) / .72, .001, .010) : 1; };
const BIG = 1.46;
function fishStands(s, w) { // how far the fish stands out of the cat's back; below nothing, how far off it is
  s /= BIG; w /= BIG; const L = LIE.L / BIG, u = s / L, i = clamp(u / .80 * 13, 0, 12.999), A = mix(WIDE[i | 0], WIDE[(i | 0) + 1], i % 1), e = w / A, aw = Math.abs(w); let H = s < 0 ? s - aw * .3 : u < .86 ? Math.abs(e) < 1 ? .050 * Math.min(1, A / .052) * Math.sqrt(1 - e * e) : A - aw : -1;
  const on = H > 0;
  if (u > .74) { const v = (u - .74) / .30, T = mix(.016, .104, Math.pow(clamp(v), .85)), q = aw / T, end = .60 + .40 * Math.pow(clamp(q), .8); const tail = q > 1 ? T - aw : v > end ? (end - v) * .1 : .020 - .008 * v + .0042 * Math.cos(w / T * 17) * step(v, .1, .4); H = Math.max(H, tail); }
  if (u > .17 && u < .66 && w > 0) { const v = (u - .17) / .49, h = .046 * Math.sin(PI * Math.pow(v, .62)), o = w - A * .86; if (o > 0) H = Math.max(H, o < h ? .017 - .10 * o + .0036 * Math.cos((s + o * .5) * 2 * PI / .026) : h - o); }
  if (u > .46 && u < .68 && w < 0) { const v = (u - .46) / .22, h = .034 * Math.sin(PI * Math.pow(v, .7)), o = -w - A * .84; if (o > 0) H = Math.max(H, o < h ? .015 - .10 * o + .0030 * Math.cos((s + o * .5) * 2 * PI / .024) : h - o); }
  if (on) {
    const scale = step(u, .25, .32) * (1 - step(u, .70, .78)); if (scale > 0) { const r = s / .030, k = Math.floor(r), a = r - k, b = w / .032 + (k & 1) * .5, c = b - Math.floor(b) - .5, q = Math.hypot(a * .9, c) - .5; H += scale * (.0026 * clamp(-q * 2.2) - .0036 * Math.exp(-((q / .15) ** 2))); }
    const gill = s - L * .215 + A * .40 * e * e; H += .005 * step(-gill, 0, .03) * step(u, .05, .15) - .0085 * Math.exp(-((gill / .0075) ** 2)) * clamp(1.15 - Math.abs(e));
    const ex = (s - L * .105) / .017, ey = (w - .014) / .012, lid = Math.hypot(ex, ey); H += .004 * clamp(1.5 - lid) - .0090 * Math.exp(-(((ey + .55 - .9 * ex * ex * .8) / .42) ** 2)) * clamp(1.25 - Math.abs(ex));
    const fs = s - L * .285, fw = w + .012, a = fs * .93 - fw * .36, b = fs * .36 + fw * .93, fin = 1 - Math.hypot((a - .030) / .046, b / .026); if (fin > 0) H += .011 * step(fin, 0, .18) + .0030 * Math.cos(Math.atan2(b, a + .03) * 26) * step(fin, .05, .3);
  }
  return H * BIG;
}
function fishAt(x, y, z, h) { let best = 9, s = 0, w = 0; const S = LIE.S; for (let i = 0; i < S.length; i++) { const q = S[i], X = x - q.a[0], Y = y - q.a[1], Z = z - q.a[2], t = X * q.T[0] + Y * q.T[1] + Z * q.T[2], c = clamp(t, i ? 0 : -1, i < S.length - 1 ? q.l : 1), d = (X - q.T[0] * c) ** 2 + (Y - q.T[1] * c) ** 2 + (Z - q.T[2] * c) ** 2; if (d < best) { best = d; s = q.s + c; w = X * q.B[0] + Y * q.B[1] + Z * q.B[2]; } } return (h - fishStands(s, w)) * .72; }
// A line cut into the face, q away from its middle, so wide and so deep, with soft ends.
const line = (q, w, deep, keep = 1) => deep * Math.exp(-((q / w) ** 2)) * clamp(keep);
function face(X, y) { // how deep the chisel went, both sides at once
  const a = (X - .064) / .040, lid = y - .006 + .022 * (1 - a * a) - .010 * a; let c = line(lid, .0078, .0165, (1.12 - Math.abs(a)) * 6);
  c = Math.max(c, line(y - .046 - .010 * a + .012 * a * a, .011, .0050, (1.2 - Math.abs(a)) * 3)); // the crease above the eye
  c = Math.max(c, line(X, .0060, .0130, Math.min((y + .060) * 90, (-.020 - y) * 90)), line(y + .060 + .014 * Math.sin(PI * clamp(X / .050)), .0066, .0140, (.056 - X) * 90));
  for (let i = 0; i < 3; i++) { c = Math.max(c, .0070 * Math.exp(-(((X - .034 - .012 * i) ** 2 + (y + .034 + .011 * (i % 2)) ** 2) / .0052 ** 2)), line(y + .026 + .019 * i + (X - .080) * (.10 + .22 * (i - 1)), .0052, .0062, Math.min((X - .078) * 60, (.134 - X) * 60))); } return c;
}
function catSkin(way) {
  const yaw = [.04, -.10, .42][way], nod = [.02, -.24, .05][way], tilt = [.02, -.05, .09][way], cy = Math.cos(yaw), sy = Math.sin(yaw), cn = Math.cos(nod), sn = Math.sin(nod), ct = Math.cos(tilt), st = Math.sin(tilt), seed = way * 7.1;
  const head = (x, y, z) => { // in the head's own place, both sides at once
    const X = Math.abs(x); let d = egg(x, y, z, .150, .132, .138); d = join(d, egg(X - .078, y + .040, z - .055, .072, .058, .064), .05); d = join(d, egg(x, y + .038, z - .112, .062, .042, .050), .04); d = join(d, egg(X - .025, y + .042, z - .138, .032, .027, .030), .016); d = join(d, egg(x, y + .078, z - .098, .038, .026, .034), .03);
    d = join(d, limb(x, y, z, [0, .070, .104], [0, -.004, .152], .026, .016), .03); d = join(d, egg(X - .064, y - .004, z - .098, .042, .032, .036), .018);
    let e = limb(X, y, z, [.086, .086, -.004], [.116, way === 1 && x > 0 ? .158 : .212, -.018], .056, way === 1 && x > 0 ? .030 : .009); e = cut(e, limb(X, y, z, [.090, .094, .040], [.114, .186, .010], .036, .005), .012); d = join(d, e, .022);
    { let n = egg(x, y + .010, z - .168, .024, .014, .016); n = join(n, egg(x, y + .020, z - .164, .012, .014, .014), .008); d = join(d, n, .004); } if (z > .02) d += face(X, y) * clamp(z * 20 - .4); return d; };
  return (x, y, z) => {
    const X = Math.abs(x); // trunk, shoulders and haunches
    const back = torso(x, y, z); let d = back; d = join(d, haunch(X, y, z), .016);
    // arms, straight down between the knees, then paws with four toes
    d = join(d, limb(X, y, z, [.092, .430, .150], [.078, .080, .232], .066, .045), .030); let paw = egg(X - .079, y - .036, z - .268, .056, .040, .076); paw = join(paw, egg(X - .174, y - .034, z - .180, .057, .038, .115), .008); for (const q of [-.026, 0, .026]) { paw = cut(paw, limb(X, y, z, [.079 + q, .070, .318], [.079 + q, .006, .352], .0052, .0052), .006); paw = cut(paw, limb(X, y, z, [.174 + q, .064, .272], [.174 + q, .006, .300], .0052, .0052), .006); } d = join(d, paw, .020);
    d = cut(d, limb(X, y, z, [.098, .330, .118], [.118, .050, .160], .010, .016), .020); // the line between arm and knee
    d = join(d, chain(x, y, z, TAIL) + .0030 * Math.sin(Math.atan2(z, x) * 26), y > .09 ? .05 : .012);
    // collar and bell
    { const u = y - .716 + .30 * (z - .085), q = Math.hypot(x, (z - .085) * 1.02) - .124; d = join(d, Math.hypot(q, u) - .0165, .006); d = join(d, egg(x, y - .664, z - .218, .032, .031, .031), .006); d = cut(d, slab(x, y - .650, z - .250, .024, .0032, .03, .002), .003); d = cut(d, egg(x, y - .640, z - .250, .0065, .0065, .02), .003); }
    { const a = x, b = y - .842, c = z - .118, x1 = a * cy - c * sy, z1 = a * sy + c * cy, y2 = b * cn + z1 * sn, z2 = -b * sn + z1 * cn; d = join(d, head(x1 * ct + y2 * st, -x1 * st + y2 * ct, z2), .034); }
    if (back < .13 && back > -.06 && z < .12 && y > .08 && y < .76) d = join(d, fishAt(x, y, z, back), .006);
    // the block it sits on: two worn steps, their corners knocked about
    { const wob = .005 * lump(x * 8 + seed, y * 8, z * 8) + .003 * lump(x * 21, y * 21 + seed, z * 21); let b = slab(x, y + .050, z + .005, .400, .052, .420, .024); b = Math.min(b, slab(x, y + .160, z + .005, .470, .064, .490, .026)) + wob;
      for (let i = 0; i < 16; i++) { const low = i % 2, a = hash(i + seed) * 6.28, s = Math.sin(a), c = Math.cos(a), m = (low ? .478 : .408) / Math.max(Math.abs(s), Math.abs(c)); b = cut(b, egg(x - s * m, y + (low ? .094 : -.004), z - .005 - c * m, .024 + .050 * hash(i + seed + 3), .014 + .022 * hash(i + 5), .024 + .050 * hash(i + 8)), .012); } d = join(d, b, .008); }
    // weather: everything a little rounded and uneven, and two hairline cracks
    d += .0034 * lump(x * 17 + seed, y * 17, z * 17) + .0015 * lump(x * 47, y * 47 + seed, z * 47); if (Math.abs(d) < .02) for (const [a, b, c, o, lo, hi] of [[.8, .35, -.48, .06 + way * .05, .1, .52], [-.55, .62, .56, .32, .28, .62]]) if (y > lo && y < hi) { const q = Math.abs(x * a + y * b + z * c - o + .018 * lump(x * 14, y * 14, z * 14 + seed)); if (q < .006) d += .007 * (1 - q / .006); }
    return d;
  };
}
// ---- two small creatures for the shadow game in the woods. Each is about one unit long, facing +x. dye(x, y, z) is its colour, 0 to 1.
const tint = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp(k))), spots = (x, y, z, k) => lump(x * k, y * k + 3, z * k) * .6 + lump(x * k * 2.3 + 1, y * k * 2.3, z * k * 2.3) * .4;
const frog = (x, y, z) => { const Z = Math.abs(z);
  let d = limb(x, y, z, [-.34, .215, 0], [.16, .375, 0], .185, .205); d = join(d, egg(x + .05, y - .27, z, .34, .19, .235), .08); d = join(d, egg(x - .35, y - .475, z, .205, .135, .205), .07); d = join(d, egg(x - .47, y - .455, z, .135, .085, .150), .05); d = join(d, egg(x - .36, y - .375, z, .150, .095, .145), .06); // body, head, snout, throat
  d = join(d, egg(x - .315, y - .590, Z - .118, .082, .078, .072), .022); d = cut(d, Math.abs(y - .452 + .05 * (x - .35) + .35 * Z * Z) - .004 + Math.max(0, .30 - x) * .6 + Math.max(0, x - .62), .010); d = cut(d, egg(x - .575, y - .500, Z - .035, .012, .010, .010), .008); // eyes, mouth, nostrils
  d = join(d, limb(x, y, Z, [-.33, .300, .085], [.22, .470, .115], .020, .016), .030); d = join(d, egg(x - .19, y - .455, Z - .168, .034, .040, .014), .008); // the ridge down each side, and the ear
  d = join(d, limb(x, y, Z, [.17, .315, .165], [.085, .165, .235], .062, .045), .035); d = join(d, limb(x, y, Z, [.085, .165, .235], [.205, .030, .225], .044, .030), .014); for (const a of [-.55, -.1, .35, .8]) d = join(d, limb(x, y, Z, [.205, .024, .225], [.205 + .115 * Math.cos(a), .012, .225 + .115 * Math.sin(a)], .019, .011), .012);
  d = join(d, limb(x, y, Z, [-.290, .205, .150], [.055, .235, .285], .108, .072), .030); d = join(d, limb(x, y, Z, [.055, .225, .295], [-.305, .070, .290], .066, .042), .010); d = join(d, limb(x, y, Z, [-.305, .050, .290], [-.020, .026, .330], .040, .026), .012); for (const a of [-.42, -.08, .26, .62]) d = join(d, limb(x, y, Z, [-.045, .020, .325], [-.045 + .235 * Math.cos(a), .011, .325 + .235 * Math.sin(a)], .020, .010), .018); // arms, then legs folded up in threes
  const back = clamp((y - .22) * 5); return d + back * .0060 * Math.min(0, -Math.abs(spots(x, y, z, 15)) + .12) - .0022 * lump(x * 34, y * 34, z * 34); };
const frogDye = (x, y, z) => { const Z = Math.abs(z), e = egg(x - .315, y - .590, Z - .118, .082, .078, .072); if (e < .006 && Z > .125 + .25 * Math.max(0, .58 - y)) { const a = (x - .318) / .046, b = (y - .595) / .021, q = a * a + b * b; return q < 1 ? [.012, .010, .008] : tint([.62, .36, .05], [.24, .12, .02], (Math.hypot(x - .318, y - .595) - .030) / .036); }
  const belly = clamp((.245 + .30 * clamp(x - .1) - y) * 9 + .5) * clamp(1.4 - Z * 3.6), blot = clamp((spots(x + .3, y, z, 10) - .16) * 9), bars = clamp(Math.sin(x * 30 + y * 9) * 3 - 1.2) * clamp((Z - .19) * 14); let c = tint([.115, .150, .030], [.190, .215, .050], clamp(y * 1.6)); c = tint(c, [.040, .050, .016], Math.max(blot * .85, bars * .8)); c = tint(c, [.30, .30, .10], clamp(1 - Math.abs(limb(x, y, Z, [-.33, .300, .085], [.22, .470, .115], .020, .016)) * 40) * .7); return tint(c, [.50, .47, .33], belly); };
// The shell is a ball rolled along a spiral, each turn a little smaller. s: how far round it, from the mouth.
const COIL = Array.from({ length: 62 }, (_, i) => { const s = i / 61, a = -1.15 + s * 4.55 * PI, k = Math.exp(-s * 2.45), R = .262 * k; return [-.105 + Math.cos(a) * R, .405 + Math.sin(a) * R, .015 + .135 * (1 - k) * .72, .188 * k + .006, s]; });
const coil = (x, y, z) => { let d = 9, s = 0; for (const c of COIL) for (const g of [1, -1]) { const q = Math.hypot(x - c[0], y - c[1], (z * g - (g > 0 ? c[2] : c[2] * .55)) * 1.06) - c[3]; if (q < d) { d = q; s = c[4]; } } return [d, s]; };
const snail = (x, y, z) => { const Z = Math.abs(z), wave = .010 * Math.sin(x * 26); let d = Math.max(egg(x + .02, y - .020, z, .66, .085, .125 + wave), .004 - y); d = join(d, limb(x, y, z, [.16, .110, 0], [.50, .215, 0], .098, .078), .06); d = join(d, egg(x - .565, y - .275, z, .092, .088, .076), .045); d = join(d, limb(x, y, z, [-.18, .07, 0], [-.66, .022, 0], .080, .014), .04); // foot, neck, head, tail
  d = join(d, limb(x, y, Z, [.590, .320, .034], [.690, .560, .088], .023, .0135), .020); d = join(d, Math.hypot(x - .693, y - .572, Z - .090) - .0255, .008); d = join(d, limb(x, y, Z, [.630, .240, .030], [.715, .205, .052], .016, .010), .012); d += .0030 * Math.sin(x * 62 + 9 * Math.sin(y * 30 + z * 20)) * clamp(1 - y * 3.4) + .0026 * lump(x * 40, y * 40, z * 40);
  const [q, s] = coil(x, y, z); return Math.min(d, q + .0028 * Math.sin(s * 210)); };
const snailDye = (x, y, z) => { const [q, s] = coil(x, y, z); if (q < .007) { const a = Math.atan2(y - .405, x + .105), band = clamp((Math.sin(s * 95) * .5 + .5) * 1.5 - .55), c = tint([.36, .205, .075], [.60, .43, .20], .5 + .5 * Math.sin(s * 210)); void a; return tint(tint(c, [.115, .050, .020], band * .85), [.16, .08, .03], clamp(1 - s * 9) * .5); } if (Math.hypot(x - .693, y - .572, Math.abs(z) - .090) < .030) return [.03, .025, .02]; return tint([.235, .205, .145], [.115, .100, .070], clamp(.5 + spots(x, y, z, 18) * 1.3 + (y - .1) * 1.4)); };
function packDyed({ P, N, I, A }, dye) {
  const n = P.length / 3; if (n > 65535) throw new Error('Too many corners'); const b = Buffer.alloc(8 + n * 13 + I.length * 2); b.writeUInt32LE(n, 0); b.writeUInt32LE(I.length, 4); let o = 8; for (const v of P) o = b.writeInt16LE(Math.round(v * 28000), o); for (const v of N) o = b.writeInt8(Math.round(v * 127), o); for (const v of A) o = b.writeUInt8(Math.round(clamp(v / 1.1) * 255), o);
  for (let i = 0; i < n; i++) for (const v of dye(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])) o = b.writeUInt8(Math.round(Math.sqrt(clamp(v)) * 255), o); for (const q of I) o = b.writeUInt16LE(q, o); return b;
}
const SMALL = [[frog, frogDye, [-.62, -.02, -.56], [.68, .72, .56], .0105], [snail, snailDye, [-.72, -.02, -.30], [.78, .82, .30], .0102]];
// Kept small: places to the nearest thirtieth of a millimetre, and each corner's number stored in two bytes.
function pack({ P, N, I, A, U }) {
  const n = P.length / 3; if (n > 65535) throw new Error('Too many corners'); const b = Buffer.alloc(8 + n * 11 + I.length * 2); b.writeUInt32LE(n, 0); b.writeUInt32LE(I.length, 4); let o = 8;
  for (const v of P) o = b.writeInt16LE(Math.round(v * 28000), o); for (const v of N) o = b.writeInt8(Math.round(v * 127), o); for (const v of A) o = b.writeUInt8(Math.round(clamp(v / 1.6) * 255), o); for (const v of U) o = b.writeUInt8(Math.round(v * 255), o); for (const q of I) o = b.writeUInt16LE(q, o); return b;
}
const carveAll = jobs => Promise.all(jobs.map(job => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: job }); w.on('message', m => ok(Buffer.from(m))); w.on('error', no); }))), tell = (name, list) => { const out = new URL('../../game/public/' + name, import.meta.url); fs.writeFileSync(out, Buffer.concat(list)); console.log(name, list.map(c => c.readUInt32LE(0) + ' corners').join(' | '), (fs.statSync(out).size / 1e6).toFixed(2) + ' MB'); };
if (isMainThread && process.argv[2] === 'creatures') tell('creatures.bin', await carveAll([['small', 0], ['small', 1]]));
else if (isMainThread) {
  tell('carved.bin', await carveAll([[0, .0106], [1, .0106], [2, .0106], [0, .021], [1, .021]])); tell('creatures.bin', await carveAll([['small', 0], ['small', 1]]));
} else if (workerData[0] === 'small') { const [f, dye, lo, hi, h] = SMALL[workerData[1]]; parentPort.postMessage(packDyed(skinOf(f, () => 1, lo, hi, h), dye)); }
else parentPort.postMessage(pack(skinOf(catSkin(workerData[0]), paler, [-.52, -.245, -.53], [.52, 1.10, .53], workerData[1])));
