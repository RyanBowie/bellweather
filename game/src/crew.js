// A boat with weight, and two cats keeping their feet on it.
// Everything here is a spring: it is pushed, it goes past where it was going, and it settles. Angles are about the boat's own length: below nothing, her right side is down.
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const spring = (s, to, quick, soft, dt) => { for (let i = 0; i < 2; i++) { s.v += (quick * quick * (to - s.x) - 2 * soft * quick * s.v) * dt / 2; s.x += s.v * dt / 2; } return s.x; }, rest = () => ({ x: 0, v: 0 });
// The boat leans into a turn, rolls back past level when it is over, and lifts her bow when she is pulled.
export function makeRocking() {
  const R = { heel: rest(), nod: rest(), v: 0, a: 0, jar: 0 };
  R.step = (t, dt, { steer = 0, speed = 0, jar = 0, side = 1 }) => {
    dt = Math.min(dt, .05); if (dt <= 0) return R; const fast = Math.min(1, speed / 4); R.a += (clamp((speed - R.v) / dt, -9, 9) - R.a) * (1 - Math.exp(-dt * 6)); R.v = speed;
    if (jar > R.jar + .3) { R.heel.v += side * .62; R.nod.v -= .20; R.hit = true; } R.jar = jar;
    spring(R.heel, -.125 * steer * fast + .012 * Math.sin(t * .83) + .008 * Math.sin(t * 1.37 + 1), 2.9, .20, dt); spring(R.nod, clamp(R.a * .009, -.04, .05) + .004 * Math.sin(t * .8) + .006 * fast * Math.sin(t * 2.3), 3.3, .26, dt); R.heel.x = clamp(R.heel.x, -.20, .20); return R;
  }; return R;
}
// One cat. heavy: how slowly the body follows the feet.
export function makeBalance({ heavy = 1, phase = 0 } = {}) {
  const S = { lean: rest(), down: rest(), back: rest(), look: 0, nod: 0, up: [0, 0, 0, 0], foot: 0, since: 9, turn: 0 };
  // boat: what makeRocking worked out. want: which way they mean to lean, -1 to 1. see: how far round something interesting is.
  S.step = (t, dt, boat, { want = 0, see = 0, low = 0, play = true }) => {
    dt = Math.min(dt, .05); const h = boat.heel, k = play ? 1 : .55; if (dt <= 0) return S;
    // The feet go with the deck. The body is late, then goes too far, then finds its balance.
    spring(S.lean, clamp(.30 * h.x - .135 * want * k - .17 * h.v + .018 * Math.sin(t * 1.3 + phase), -.34, .34), 5.6 / heavy, .30, dt); spring(S.back, clamp(-boat.a * .022, -.13, .13), 5.0 / heavy, .34, dt);
    if (boat.hit && S.since > .3) { S.down.v -= 1.5; S.since = 0; } const off = S.lean.x - h.x; spring(S.down, -.30 * Math.abs(off) * (1 - low), 10 / heavy, .30, dt);
    // Too far over to stay put: a quick step to catch it, one foot and then another.
    S.since += dt; if (play && low < .4 && S.since > .34 && Math.abs(off) > .10 && Math.abs(off - S.turn) > .05) { S.foot = [off < 0 ? 0 : 1, off < 0 ? 3 : 2][S.foot < 2 ? 1 : 0]; S.since = 0; S.turn = off; S.down.v -= .25; }
    for (let i = 0; i < 4; i++) S.up[i] = i === S.foot && S.since < .24 && play ? .34 * Math.sin(Math.PI * S.since / .24) : 0;
    S.look += (see - S.look) * (1 - Math.exp(-dt * 4.2)); S.sway = -off; S.head = h.x - .22 * S.lean.x + .05 * Math.sin(t * .9 + phase) * k; S.tail = clamp(4.2 * S.lean.x + 1.5 * h.v, -1.25, 1.25); S.rise = clamp(S.down.x, -.22, .10); return S;
  }; return S;
}
// Put it on a cat: lead is the pose the engine reads.
export function balance(S, lead, actor, boat) { if (!lead) return; lead.roll = -boat.heel.x; lead.rock = -boat.nod.x; lead.sway = S.sway; lead.nod = S.head; actor.bank = S.tail; }
export function steady(lead, actor) { if (lead) { lead.roll = lead.sway = lead.nod = 0; delete lead.rock; delete lead.tilt; lead.rise = 0; lead.paws?.fill(0); lead.reach?.fill(0); } if (actor) actor.bank = 0; }
