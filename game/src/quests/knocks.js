// Old stone lanterns, long out. Ember knocks, you knock back the same way, and somebody inside wakes up.
// Each lamp has a rhythm of its own: gaps is how long he leaves between one knock and the next, in seconds.
import { away } from './kit.js';
import { result } from './score.js';
import { gameHud, starMark } from './hud.js';
export const SHORT = .44, LONG = .98;
// Was that the same rhythm? At any speed you like, as long as the long gaps are longer than the short ones.
export function sameRhythm(gaps, times) {
  if (times.length !== gaps.length + 1) return false; const mine = gaps.map((_, i) => times[i + 1] - times[i]), long = mine.filter((_, i) => gaps[i] > .7), short = mine.filter((_, i) => gaps[i] <= .7);
  if (!long.length || !short.length) return Math.max(...mine) < Math.min(...mine) * 2.1; return Math.min(...long) > Math.max(...short) * 1.22;
}
// The same thing for the eye: a star for each knock, with room left between them.
function beats(root) {
  const el = document.createElement('div'); el.className = 'g-beats'; el.hidden = true; el.innerHTML = '<b></b><div></div>'; root.append(el); let key = '';
  return (title, gaps, done, you) => { el.hidden = !title; if (!title) { key = ''; return; } el.classList.toggle('you', !!you); if (el.firstChild.textContent !== title) el.firstChild.textContent = title; const k = gaps.join(); if (k !== key) { key = k; el.lastChild.innerHTML = [0, ...gaps].map((d, i) => '<i style="--gap:' + (i ? d > .7 ? 3.1 : .5 : 0) + 'em">' + starMark + '</i>').join(''); } [...el.lastChild.children].forEach((c, i) => c.classList.toggle('on', i < done)); };
}
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function knocks(spots) {
  const Q = { all: spots.map((o, i) => ({ ...o, i, lit: 0, taps: 0, times: [], beat: 0 })), busy: false, rings: [], cur: null, quick: true, slips: 0 };
  const tap = (g, o, who, k = 1) => { g.sound.tap(0, .42 * k); g.sound.tone(520 * 2 ** (o.i * 2 / 12) * (who ? 1 : .75), { d: .5, g: .020, wet: 1.2 }); o.beat = 1; Q.rings.push({ x: o.x, y: o.y, z: o.z, t: g.t, me: !who }); }, light = (g, o) => { if (o.lit) return; o.lit = g.t; [0, 7, 12].forEach((n, i) => g.sound.tone(330 * 2 ** ((n + [0, 4, 7, 12][o.i]) / 12), { t: i * .09, d: 2.8, g: .034, wet: 1.8 })); g.pip.sparkle = 3; };
  Q.goal = () => Q.cur && Q.turn === 'you' ? { x: Q.cur.x, y: Q.cur.y, z: Q.cur.z } : Q.cur && { x: Q.cur.x * .6, y: 0, z: Q.cur.z };
  Q.toys = () => Q.all.map(o => ({ at: () => ({ x: o.x, y: o.y - .20, z: o.z }), r: .42, bat: g => { if (o === Q.cur && Q.turn === 'you') { o.taps++; o.last = g.t; o.times.push(g.t); Q.beats?.('Your turn', o.gaps, o.taps, true); } tap(g, o, null); } }));
  Q.update = (t, dt, fx, g) => {
    // Close to a lamp the lens comes round beside her, so you can see her paw, the lamp and Ember all at once.
    if (Q.busy && g.behind) { const o = Q.cur, near = o && away(g, o.x, o.z) < 1.35 ? 1 : 0, k = Q.near = (Q.near || 0) + (near - (Q.near || 0)) * (1 - Math.exp(-dt * 2.4)), sd = o ? -(Math.sign(o.x) || 1) : 1; Q.sd = (Q.sd ?? sd) + (sd - (Q.sd ?? sd)) * (1 - Math.exp(-dt * 2)); g.follow3({ back: 1.9 - .45 * k, side: .42 + (1.55 * Q.sd - .42) * k, up: .58 - .10 * k, ahead: 1.5 - 1.05 * k, low: .24 + .10 * k, pose: () => ({ tilt: -.16 * k, rise: .04 * k }) }); }
    const c = g.cam.matrixWorld.elements; Q.rings = Q.rings.filter(r => t - r.t < 1.1); for (const r of Q.rings) { const k = (t - r.t) / 1.1, R = .12 + .55 * Math.sqrt(k); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, x = Math.cos(a) * R, y = Math.sin(a) * R; fx.dot(r.x + c[0] * x + c[4] * y, r.y + c[1] * x + c[5] * y, r.z + c[2] * x + c[6] * y, .018 + .012 * (1 - k), r.me ? 0xfff2d8 : 0xffc860, 1.1 * (1 - k) * (1 - k), 0); } }
    for (const o of Q.all) { o.beat *= Math.exp(-dt * 5); if (o.lit) { const f = (.9 + .1 * Math.sin(t * 8 + o.i * 3)) * clamp((t - o.lit) * 1.2), pop = Math.max(0, 1 - (t - o.lit) * .6); fx.dot(o.x, o.y, o.z, .16, 0xfff0c0, 1.3 * f, 0); fx.dot(o.x, o.y, o.z, .55, 0xffb858, .55 * f + .5 * pop, 0); fx.dot(o.x, o.y, o.z, 1.9 + pop, 0xff9838, .20 * f + .4 * pop, 0); for (let i = 0; i < 5; i++) { const k = (t * .22 + i / 5 + o.i * .13) % 1; fx.dot(o.x + .16 * Math.sin(i * 4 + t * .8), o.y + .2 + k * 1.3, o.z + .16 * Math.cos(i * 4 + t * .7), .016, 0xffd890, .9 * Math.sin(Math.PI * k), 0); } } else if (o.beat > .02) fx.dot(o.x, o.y, o.z, .6, 0xffb858, .6 * o.beat, 0); }
  };
  Q.play = async (g, says) => {
    Q.busy = true; g.quest = Q; g.toys.push(...Q.toys()); Q.hud = gameHud(g, { name: 'Somebody’s In', total: Q.all.length, keys: g.touch ? [] : [[[g.padConnected ? 'A' : 'Click'], 'Knock']] }); Q.hud.intro('Listen, then knock back the same way.'); Q.beats = beats(Q.hud.root); g.follow3({ back: 1.9, up: .58, ahead: 1.5, low: .24, fov: 50, side: .42 }); const base = g.pipAt; let slips = 0;
    for (const [i, o] of Q.all.entries()) {
      Q.cur = o; Q.turn = 'him'; const sd = Math.sign(o.x) || 1, q = g.whereabouts(o.x, o.z); let dip = 0; g.pipAt = t => ({ s: q.s - .10, u: q.u - sd * (.52 - .24 * dip), y: o.y + .10 + .03 * Math.sin(t * 2.2), look: 'point', to: { x: o.x, y: o.y, z: o.z }, near: 1 });
      const t0 = g.t; await g.until(() => away(g, o.x, o.z) < 2.3 || g.t - t0 > 24); if (says.go[i]) await g.bark(says.go[i], 2.8);
      for (let round = 0; !o.lit; round++) {
        const n = o.gaps.length + 1; Q.turn = 'him'; Q.beats('Listen', o.gaps, 0); await g.wait(.5);
        for (let k = 0; k < n; k++) { await g.tween(.10, e => { dip = e; }); tap(g, o, 1); Q.beats('Listen', o.gaps, k + 1); g.tween(.16, e => { dip = 1 - e; }); if (k < n - 1) await g.wait(o.gaps[k] - .10); }
        await g.wait(.55); dip = 0; Q.turn = 'you'; o.taps = 0; o.last = 0; o.times = []; Q.beats('Your turn', o.gaps, 0, true); if (!i && !round) g.bark(says.you, 2.6); const t1 = g.t;
        await g.until(() => o.taps >= n || o.last && g.t - o.last > 2.1 || g.t - t1 > 16); const right = sameRhythm(o.gaps, o.times);
        if (right || round >= 2) { if (!right) for (let k = o.taps; k < n; k++) { tap(g, o, 1); await g.wait(.3); } await g.wait(.35); light(g, o); Q.beats(''); const n = Q.all.filter(l => l.lit).length; Q.hud.fly({ x: o.x, y: o.y, z: o.z }, true); g.wait(.5).then(() => Q.hud?.count(n)); }
        else { if (o.taps) Q.slips++; Q.beats(''); Q.hud.say(o.taps === n ? 'Wrong rhythm' : 'Not quite', 'bad'); if (o.taps && slips++ < 1) await g.bark(says.again, 2.0); else await g.wait(.9); }
      }
      await g.wait(.7); if (says.lit[i]) await g.bark(says.lit[i], 2.8);
    }
    // All four of them, knocking back together.
    Q.cur = null; const all = [SHORT, SHORT, LONG, SHORT, SHORT]; for (let k = 0; k <= all.length; k++) { for (const o of Q.all) { tap(g, o, 1, .5); o.lit = Math.min(o.lit, g.t - 1.2); } g.pip.sparkle = 2; if (k < all.length) await g.wait(all[k]); } await g.wait(.5);
    Q.hud.end(); Q.hud = Q.beats = null; g.unfollow(); result(g, 'knocks', Q.slips === 0 ? 3 : Q.slips < 3 ? 2 : 1, [['4 / 4', 'lamps lit'], [Q.slips, Q.slips === 1 ? 'knock astray' : 'knocks astray']]);
    Q.busy = false; g.quest = null; g.pipAt = base; g.joy = 1;
  };
  return Q;
}
