// The crossing, as numbers: where everything is, how the boat answers the helm, and what a run is worth.
// Nothing here draws anything, so the whole course can be sailed in a test. North is -z. z is always the middle of the boat.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// QUIET: the long calm stretch they talk on. The talk takes about two and a half minutes, and the boat never stops for it.
export const QUIET = 144, SET_OFF = 21, LAMPS = [-104, -122], REST = -125, AGAIN = -130 - QUIET, FINISH = -256 - QUIET, GLIDE = .9;
export const LONG = 4.6, CRUISE = 4.3, QUICK = 5.0, DASH = 7.6, GENTLE = 2.1;

// Things to steer round. r is how wide they are at the waterline.
export const HAZARDS = [
  { z: 5.5, x: 1.25, r: .58, kind: 'rock', call: 'Rock! Lean with me!' },
  { z: -8.5, x: -1.45, r: .52, kind: 'lantern', call: 'Island. Other way!' },
  { z: -21, x: 1.30, r: .62, kind: 'reeds' },
  { z: -43, x: -1.5, r: .55, kind: 'barrels' },
  { z: -60, x: 1.55, r: .60, kind: 'lantern' },
  { z: -68, x: -2.1, r: .55, kind: 'barrels' },
  { z: -86, x: .75, r: .60, kind: 'rock' },
  { z: -214 - QUIET, x: 1.6, r: .72, kind: 'lotus' },
  { z: -224 - QUIET, x: -1.6, r: .72, kind: 'lotus' },
  { z: -235 - QUIET, x: 1.5, r: .72, kind: 'lotus', call: 'Last one. Lean!' },
  { z: -246 - QUIET, x: -1.7, r: .72, kind: 'lotus' }
];
// The avenue of gates: each one a little further over than the last. Go through cleanly and its lanterns light.
export const GATES = [[-143, 0], [-152, .9], [-161, 1.5], [-170, .3], [-179, -1.2], [-188, -1.5], [-197, -.1]].map(([z, x]) => ({ z: z - QUIET, x }));
export const POST = 2.32;
// Things to get down for.
export const DUCKS = [{ z: -1.2, kind: 'willow' }, { z: -32, kind: 'willow' }, { z: -52, kind: 'washing' }, { z: -77, kind: 'bridge' }, { z: -96, kind: 'washing' }, { z: -165.5 - QUIET, kind: 'rope' }, { z: -205 - QUIET, kind: 'rope' }];

// How far over she can go. The old canal is narrow; the new one opens out.
export const room = z => 1.45 + 1.0 * smooth(-z, 12, 24);

// Where a good captain would take the bow.
const MARKS = [[SET_OFF, 0], [13, 0], ...HAZARDS.map(h => { const side = h.x > 0 ? -1 : 1, R = room(h.z); return [h.z, clamp(h.x + side * (h.r + 1.62), -R, R), h]; }), ...GATES.map(g => [g.z, g.x]), [-99, 0], [AGAIN - 6, 0], [-205 - QUIET, .1], [FINISH, 0]].sort((a, b) => b[0] - a[0]);
export function line(z) { for (let i = 1; i < MARKS.length; i++) if (z >= MARKS[i][0]) { const [z0, x0] = MARKS[i - 1], [z1, x1] = MARKS[i]; return x0 + (x1 - x0) * smooth(z0 - z, 0, z0 - z1); } return 0; }

// Lights, strung along that line in runs of five or six, with a breath between. The bright ones are right beside something hard.
export const LIGHTS = (() => {
  const out = [], near = z => MARKS.find(m => m[2] && Math.abs(m[0] - z) < .9); let n = 0;
  for (let z = 14.5; z > FINISH + 3; z -= 2.6) {
    if (z < LAMPS[0] + 4 && z > AGAIN - 7) continue; n++; if (n % 7 === 0 || DUCKS.some(d => Math.abs(d.z - z) < 1.2)) continue;
    out.push({ z, x: line(z), brave: !!near(z) });
  } return out;
})();
export const REACH = .62;

// How fast she drifts while they talk. said: how much of it there has been, 0 to 1. Skip ahead and she picks up a little.
export const drifting = (z, said) => z < AGAIN - 8 ? .6 : GLIDE + clamp((z - (REST + (AGAIN - REST) * said) - 8) * .12, 0, 1.7);
// The boat. Her bow answers the helm, and her stern follows it round.
export const boat = (z = SET_OFF) => ({ z, bow: 0, stern: 0, steer: 0, v: 0, knock: 0, dash: 0 });
export const middle = b => (b.bow + b.stern) / 2, swing = b => -(b.bow - b.stern) / (2 * LONG);
export function helm(b, want, speed, dt) {
  b.knock = Math.max(0, b.knock - dt); b.dash = Math.max(0, b.dash - dt);
  const to = (b.dash > 0 ? DASH : speed) * (b.knock > 0 ? .45 : 1); b.v += (to - b.v) * (1 - Math.exp(-dt * (b.knock > 0 ? 6 : b.dash > 0 ? 4 : 1.5)));
  b.steer += (clamp(want, -1, 1) - b.steer) * (1 - Math.exp(-dt * 6));
  const R = room(b.z - LONG), far = b.bow * Math.sign(b.steer) / R, give = far > .7 ? Math.max(0, 1 - (far - .7) / .3) : 1;
  b.bow += b.steer * give * Math.min(3.1, .25 + b.v * .62) * dt; b.bow = clamp(b.bow, -R, R);
  b.stern += (b.bow - b.stern) * (1 - Math.exp(-dt * b.v / LONG * 1.5)); b.z -= b.v * dt; return b;
}
const hull = t => .98 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 5)), .55);
const HARD = [...HAZARDS, ...GATES.flatMap(g => [-1, 1].map(s => ({ z: g.z, x: g.x + s * POST, r: .20, kind: 'post', gate: g })))];
// Rocks are harder than boats. She slides along them, and a knock with the front half counts.
export function collide(b, dt, hit = () => {}) {
  for (const o of HARD) {
    const t = (b.z - o.z) / LONG; if (Math.abs(t) > 1.03) continue; const x = (b.bow + b.stern) / 2 + (b.bow - b.stern) / 2 * t, s = Math.sign(x - o.x) || (o.x > 0 ? -1 : 1), over = hull(Math.min(1, Math.abs(t))) + o.r * .8 - (x - o.x) * s; if (over <= 0) continue;
    const k = Math.min(1, dt * 9) * over * s; b.bow += k * (1 + t) / 2 * 1.4; b.stern += k * (1 - t) / 2 * 1.4;
    if (t > -.2 && over > .05 && b.knock <= 0 && !o.hit) { o.hit = true; b.knock = .8; b.dash = 0; b.steer = s * .6; hit(o, s); }
  }
}
export const clearHits = () => { for (const o of HARD) o.hit = false; };

// What it is worth: a light is one, and so is anything you get down for.
export const TOTAL = LIGHTS.length;
export const crossing = (lights, bumps, total = TOTAL) => lights >= total * .85 && bumps <= 1 ? 3 : lights >= total * .55 ? 2 : 1;
