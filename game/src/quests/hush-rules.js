// Don't Wake the Dark, as rules. There are eyes in the cave. Go while they are shut, get down over Ember's light when they
// open, and keep out of the lights that wander. c is metres into the cave, u is metres to the side. Nothing here draws.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const DOORS = [23, 45], HUSH = 60, HEART = 63.2, OUT = 70.5, STARTS = [0, 24, 46, 60.2];
// How far to either side there is room. Tight under the two arches, wide in the last chamber.
export const room = c => 2.9 - 1.0 * Math.max(...DOORS.map(d => Math.exp(-(((c - d) / 1.7) ** 2)))) + 1.7 * smooth(c, 57.5, 62) * (1 - smooth(c, 66.5, 70)) - .9 * smooth(c, 67, 70.5);

// Roots and boulders. Close behind one, nothing can see you, moving or not.
export const COVER = [[7, -1.3], [12.5, 1.25], [18, -.7], [28, 1.5], [32, -1.4], [36.5, .8], [41, -1.6], [48.2, 1.5], [52, -1.6], [56.4, .5]].map(([c, u]) => ({ c, u, r: .58 }));
export const hidden = (c, u) => COVER.some(o => o.c - c > .2 && o.c - c < 1.65 && Math.abs(u - o.u) < .85);

// Gold. Some is on the way, some is behind a root, and some is a good way from either.
export const GOLD = [[3, .2], [5.8, -1.3], [9.2, .6], [11.3, 1.25], [14.6, -1.9], [16.8, -.7], [20.4, .9], [26, -.6], [27, 2.1], [30.4, .1], [31, -2.2], [33.6, -.4], [35.3, .8], [38.2, 2.2], [39.8, -1.6], [43, 0], [47, -1.9], [50, .2], [51.2, 2.1], [53.6, -.3], [55.2, .5], [58, -1.8], [58.6, 1.7]].map(([c, u]) => ({ c, u }));
export const TOTAL = GOLD.length, REACH = .62;

// What the big eyes do, over and over: shut for so long, a stir, then open. Or a stir and nothing: they do that too.
export const EYES = [
  { warn: .95, beats: [[3.4, 1.6], [3.0, 1.9], [3.2, 1.7], [2.7, 2.1]] },
  { warn: .68, beats: [[2.9, 1.9], [1.8, 1.5], [2.0, 0], [2.6, 2.2], [1.5, 1.3], [1.6, 0], [2.9, 2.0]] }
];
// The wandering lights in the third part.
export const LAMPS = [{ c: 48.9, T: 5.4, p: 0 }, { c: 53, T: 4.7, p: 2.1 }, { c: 57.1, T: 4.2, p: 4.2 }].map(o => ({ ...o, r: 1.0 }));
export const lampAt = (o, t) => 2.25 * Math.sin(6.2832 * t / o.T + o.p);

export const WALK = 2.6;
export function newRun() {
  return { c: 0, u: 0, vc: 0, vu: 0, t: 0, part: 0, best: 0, gold: GOLD.map(() => false), count: 0, woke: 0, slips: [0, 0, 0, 0], seen: 0, low: 0, phase: 'shut', beat: 0, left: 4.6, open: 0, mode: 'go', hush: 0 };
}
// One step. want: { x, y, low, shine }. tell(what, more) hears about everything that happens.
export function step(r, dt, want, tell = () => {}) {
  r.t += dt; const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
  if (r.mode === 'caught') { r.hush -= dt; r.vc = ease(r.vc, 0, 9); r.vu = ease(r.vu, 0, 9); r.open = ease(r.open, 1, 9); if (r.hush <= 0) { Object.assign(r, { mode: 'go', c: r.slips[r.part] > 1 ? Math.max(STARTS[r.part], r.best - 2.4) : STARTS[r.part], u: 0, vc: 0, vu: 0, seen: 0, phase: 'shut', beat: 0, left: 2.6, open: 0 }); tell('back'); } return r; }
  const held = r.mode === 'eyes', low = !held && !!want.low; r.low = ease(r.low, low ? 1 : 0, 14);
  const n = Math.max(1, Math.hypot(want.x, want.y)), still = low || held, slow = r.mode === 'hush' ? .55 : r.mode === 'light' ? r.hush < 3.4 ? .22 : .66 : 1; r.vc = ease(r.vc, still ? 0 : Math.max(0, want.y) / n * WALK * slow, still ? 16 : 9); r.vu = ease(r.vu, still ? 0 : want.x / n * WALK * .92 * slow, still ? 16 : 10);
  r.c += r.vc * dt; r.u += r.vu * dt; for (const o of COVER) { const a = r.c - o.c, b = r.u - o.u, d = Math.hypot(a, b) || 1e-4, R = o.r + .2; if (d >= R) continue; r.c = o.c + a / d * R; r.u = o.u + b / d * R; if (a < 0 && r.vc > .4) { /* walking into it: round whichever way she is leaning, or else the nearer way to the middle */ const way = Math.abs(r.vu) > .3 ? Math.sign(r.vu) : Math.abs(b) > .12 ? Math.sign(b) : o.u > 0 ? -1 : 1; r.u += way * 1.5 * dt; } }
  const R = room(r.c); r.u = clamp(r.u, -R, R); r.c = clamp(r.c, STARTS[r.part] - .6, r.mode === 'light' ? OUT + .5 : HEART); r.best = Math.max(r.best, r.c); const moving = Math.hypot(r.vc, r.vu) > .5;
  GOLD.forEach((o, i) => { if (!r.gold[i] && Math.hypot(r.c - o.c, r.u - o.u) < REACH) { r.gold[i] = true; r.count++; tell('gold', i); } });
  while (r.part < 3 && r.c > STARTS[r.part + 1]) { r.part++; r.seen = 0; Object.assign(r, { phase: 'shut', beat: 0, left: 2.2, open: 0 }); tell('part', r.part); }
  // The big eyes have the first two parts to themselves.
  const E = EYES[r.part]; let watched = 0;
  if (E) {
    // Right up against the arch they are shut for good: that is the way past.
    if (r.phase === 'shut' && r.c > DOORS[r.part] - 3.4) r.left = Math.max(r.left, .6); r.left -= dt; if (r.left <= 0) { const [, open] = E.beats[r.beat]; if (r.phase === 'shut') { r.phase = 'stir'; r.left = E.warn; tell('stir', !open); } else if (r.phase === 'stir' && open) { r.phase = 'open'; r.left = open; tell('open'); } else { const was = r.phase; r.phase = 'shut'; r.beat = (r.beat + 1) % E.beats.length; r.left = E.beats[r.beat][0] * (1 + .25 * Math.min(3, Math.max(0, r.slips[r.part] - 1))); tell(was === 'stir' ? 'nothing' : 'shut'); } }
    r.open = ease(r.open, r.phase === 'open' ? 1 : r.phase === 'stir' ? .16 : 0, r.phase === 'open' ? 11 : 9); watched = r.phase === 'open' && r.open > .6 ? 1 : 0;
  } else r.open = ease(r.open, 0, 9);
  r.lamp = -1; if (r.part === 2) LAMPS.forEach((o, i) => { if (Math.hypot(r.c - o.c, (r.u - lampAt(o, r.t)) * .9) < o.r) { watched = 1; r.lamp = i; } });
  r.cover = hidden(r.c, r.u); const safe = r.cover || low && r.low > .4; r.watched = watched; r.seen = clamp(r.seen + dt * (watched && !safe ? moving ? 1.9 : r.part ? .78 : .42 : -.9));
  if (r.seen >= 1 && r.mode === 'go') { r.mode = 'caught'; r.hush = 1.5; r.woke++; r.slips[r.part]++; tell('caught'); return r; }
  // The last chamber: nothing moves, and then everything looks.
  if (r.mode === 'go' && r.part === 3) { r.mode = 'hush'; tell('hush'); } if (r.mode === 'hush' && r.c > HEART - .9) { r.mode = 'eyes'; r.hush = 0; tell('eyes'); }
  if (r.mode === 'eyes') { r.hush += dt; if (r.hush > 1.7 && (want.shine || r.hush > 9)) { r.mode = 'light'; r.hush = 0; tell('light', !!want.shine); } } else if (r.mode === 'light') { r.hush += dt; if (r.c > OUT && !r.done) { r.done = true; tell('out'); } }
  return r;
}
export const quiet = (gold, woke, total = TOTAL) => gold >= total * .85 && woke <= 1 ? 3 : gold >= total * .5 ? 2 : 1;
