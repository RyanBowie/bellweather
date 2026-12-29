// How Ember shows what he feels, by swimming it. Each move gives an offset from where he would have been:
// r to your right, h up, f towards you, plus how he tips and which way he turns. k runs 0 to 1.
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, swell = k => smooth(k, 0, .16) * smooth(1 - k, 0, .16);
export const MOVES = {
  // delighted
  eight: { sec: 3.4, bright: 1, at: k => { const w = k * TAU * 1.5, e = swell(k); return { r: .62 * S(w) * e, h: .21 * S(w * 2) * e + .06 * e, f: .18 * C(w) * e, roll: -.55 * C(w) * e, along: 1 }; } },
  loop: { sec: 1.9, bright: 1, at: k => { const w = smooth(k, .04, .96) * TAU, e = swell(k); return { r: .34 * S(w), h: .30 * (1 - C(w)), f: .10 * S(w * .5), roll: 0, flip: w, along: 1, e }; } },
  spiral: { sec: 2.8, bright: 1, at: k => { const w = k * TAU * 2.25, R = .34 * S(Math.PI * k), up = smooth(k, 0, .72) * (1 - smooth(k, .78, 1)); return { r: R * C(w), h: .52 * up, f: R * S(w), roll: .30 * S(w), along: 1 }; } },
  darts: { sec: 2.6, bright: 1, at: k => { const s = [0, .58, -.50, .30, 0], n = Math.min(3.999, k * 4), i = n | 0, e = smooth(n - i, 0, .42); return { r: s[i] + (s[i + 1] - s[i]) * e, h: .10 * S(n * Math.PI) ** 2, f: .10 * (i % 2 ? 1 : -1) * e * (1 - e) * 4, roll: 0, along: 1 }; } },
  hops: { sec: 1.9, bright: 1, at: k => ({ r: .14 * S(k * TAU), h: .20 * Math.abs(S(k * Math.PI * 4)) * (1 - .45 * k), f: 0, roll: .22 * S(k * Math.PI * 8) * (1 - k) }) },
  // easy in himself
  drift: { sec: 5.6, at: k => { const e = swell(k); return { r: .42 * S(k * TAU) * e, h: .07 * S(k * TAU * 2 + .6) * e, f: .14 * (1 - C(k * TAU)) * .5, roll: -.16 * C(k * TAU) * e, side: .95 * C(k * TAU) * e }; } },
  round: { sec: 5.2, at: k => { const w = k * TAU, e = swell(k); return { r: .48 * S(w) * e, h: .10 * S(w * 2) * e, f: -.42 * (1 - C(w)) * .5 * e, roll: -.24 * C(w) * e, along: .85 }; } },
  // wondering
  tilt: { sec: 2.8, at: k => { const e = swell(k); return { r: .10 * e, h: .06 * e, f: .20 * e, roll: .42 * e * (k < .55 ? 1 : -.7), side: .25 * e }; } },
  peer: { sec: 3.4, at: k => { const e = swell(k), s = k < .5 ? smooth(k, .1, .35) : 1 - 2 * smooth(k, .5, .72); return { r: .30 * s * e, h: -.05 * e, f: .22 * e, roll: .26 * s * e, side: -.5 * s * e }; } },
  // not so sure
  shrink: { sec: 4.2, dim: 1, at: (k, t) => { const e = smooth(k, 0, .22) * smooth(1 - k, 0, .22); return { r: -.24 * e + .008 * S(t * 31) * e, h: -.13 * e, f: -.26 * e, roll: -.10 * e, side: .75 * e }; } },
  droop: { sec: 4.6, dim: 1, at: k => { const e = smooth(k, 0, .3) * smooth(1 - k, 0, .25); return { r: .16 * S(k * TAU * .5) * e, h: -.15 * e, f: 0, roll: .13 * e, side: -1.05 * e, nose: -.40 * e }; } },
  close: { sec: 4.4, dim: 1, at: k => { const e = smooth(k, 0, .3) * smooth(1 - k, 0, .25); return { r: .30 * e, h: -.04 * e, f: .30 * e, roll: -.12 * e, side: .6 * e }; } } };
const GLAD = ['eight', 'loop', 'spiral', 'darts', 'hops'], EASY = ['drift', 'round', 'drift', 'eight'], ASK = ['tilt', 'peer', 'round'], LOW = ['shrink', 'droop', 'close'];
export function feelings(g) {
  const F = { move: null, t0: 0, next: 4, last: '', line: null, r: 0, h: 0, f: 0, roll: 0, side: 0, along: 0, nose: 0, flip: 0, size: 1 }, pick = L => { const M = L.filter(m => m !== F.last); return M[Math.floor(Math.random() * M.length)]; };
  F.start = (name, size = 1) => { F.move = MOVES[name]; F.last = name; F.t0 = g.t; F.size = size; if (F.move.bright) { g.pip.sparkle = Math.max(g.pip.sparkle, 2.4); } };
  // What he says tells you which it should be.
  F.hear = (text, face = '') => { const glad = face === 'pip-happy' || /!/.test(text), low = face === 'pip-lost' || /sorry|scared|lost|can’t see/i.test(text); F.start(pick(low ? LOW : glad ? GLAD : /\?/.test(text) ? ASK : EASY)); };
  F.update = (t, dt, free, still) => {
    const s = g.ui.speaking; if (s && s !== F.line) { F.line = s; if (free) s.who === 'Ember' ? F.hear(s.text, s.face) : F.start(pick(ASK), .8); } if (!s) F.line = null;
    let o = null; if (F.move && free) { const k = (t - F.t0) / F.move.sec; if (k >= 1) { F.next = t + (s ? 1.6 : 4.5) + Math.random() * (s ? 2.4 : 6); F.move = null; } else o = F.move.at(k, t); } else if (!free) { F.move = null; F.next = Math.max(F.next, t + 1.5); }
    if (!F.move && free && t > F.next && !still) F.start(pick(s?.face === 'pip-lost' ? LOW : s?.face === 'pip-happy' ? GLAD : EASY), s ? .85 : 1);
    const q = 1 - Math.exp(-dt * 14); for (const c of ['r', 'h', 'f', 'roll', 'side', 'along', 'nose']) F[c] += (((o?.[c] || 0) * (c === 'along' ? 1 : F.size)) - F[c]) * q; F.flip = o?.flip || 0; F.dim = o && F.move?.dim ? 1 : 0; return F;
  };
  return F;
}
