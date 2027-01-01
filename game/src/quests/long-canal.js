// The rest of the canal. The old map is a short stretch by the landing; this is where it goes: a drowned lantern town,
// a quiet place under the blossom, an avenue of red gates and the lotus water. It is only there while you are sailing.
import { GATES, HAZARDS, DUCKS, POST, QUIET } from './course.js';
import { regrow, makeGrass } from '../foliage.js';
import { stoneCat } from '../stone-cat.js';
const PI = Math.PI, W = -1.19, FROM = -34, CELL = 24, TURN = -130, EAST = [34, 62], TIDE = 48;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// The engine keeps lamplight for a box seventy metres long, and waves for another. Past the end of them the light comes
// from a stretch of lamps set out far to the east, and repeats every CELL metres. Lamps in the new canal stand to match.
const LAMPS = [
  [[-5.9, 1.05, -8, 1.7, 4.6, 1], [5.9, 1.05, -5, 1.7, 4.6, 1], [-5.9, 1.05, 6.5, 1.7, 4.6, 1], [5.9, 1.05, 9, 1.7, 4.6, 1], [-1.6, 2.5, -9.5, 1.1, 4, 0], [1.6, 2.5, 7, 1.1, 4, 1]],
  [[-3.4, .9, -4, 1.5, 4.4, 0], [3.4, .9, -4, 1.5, 4.4, 0], [-3.4, .9, 8, 1.5, 4.4, 1], [3.4, .9, 8, 1.5, 4.4, 1], [-4.4, -.7, -9, 1.2, 4, 2], [4.4, -.7, 2.5, 1.2, 4, 2], [-4.4, -.7, 4, 1.0, 4, 2]]
];
export function farLamps(pen) { LAMPS.forEach((list, i) => { for (const [x, y, z, s, r, c] of list) for (const k of [-1, 0, 1]) if (z + k * CELL > -31 && z + k * CELL < 39) pen.light(x + EAST[i], y, z + k * CELL, s, r, c); }); }
const LIGHT = ['vec4 radiance(vec3 p){', `vec4 radiance(vec3 p){if(p.z<${FROM}.)p=vec3(p.x+(p.z<${TURN}.?${EAST[1]}.:${EAST[0]}.),p.y,mod(p.z,${CELL}.)-${CELL / 2}.);`];
const WAVE = ['vec4 local(vec2 at){', `vec4 local(vec2 at){if(at.y<${FROM}.)at=vec2(at.x+${EAST[0]}.,mod(at.y,${TIDE}.)-${TIDE / 2}.);`];
const near = (x, z) => z < FROM ? [x + EAST[0], ((z % TIDE) + TIDE) % TIDE - TIDE / 2] : [x, z];
export function stretch(E, view) {
  const done = new Set(), fix = m => { if (!m?.fragmentShader || done.has(m)) return; done.add(m); let f = m.fragmentShader, v = m.vertexShader; for (const [a, b] of [LIGHT, WAVE]) { f = f.replace(a, b); v = v.replace(a, b); } if (f !== m.fragmentShader || v !== m.vertexShader) { m.fragmentShader = f; m.vertexShader = v; m.needsUpdate = true; } };
  const all = () => { fix(view.material); view.scene.traverse(o => { for (const m of [o.material].flat()) fix(m); }); }, T = view.tide;
  if (!T.far) { const { disturb, hull } = T; T.far = true; T.disturb = function (x, z, ...a) { [x, z] = near(x, z); return disturb.call(this, x, z, ...a); }; T.hull = function (x, z, ...a) { [x, z] = near(x, z); return hull.call(this, x, z, ...a); }; }
  // The hills and the sheet of water are drawn where they stand, so they have to be told to come along.
  const hills = { value: 0 }, sea = { value: 0 }, move = (o, slide) => { const m = o.material.clone(); m.uniforms = { ...o.material.uniforms, slide }; m.vertexShader = 'uniform float slide;\n#define placed (position+vec3(0.,0.,slide))\n' + m.vertexShader.replace(/\bposition\b/g, 'placed'); o.material = m; o.frustumCulled = false; };
  view.scene.getObjectByName('Outer islands')?.traverse(o => { if (o.material?.vertexShader) move(o, hills); }); view.scene.traverse(o => { if (o.material?.fragmentShader?.includes('sea(normalize(')) move(o, sea); });
  all(); return z => { hills.value = Math.min(0, z - 4); sea.value = z < -270 ? -240 : z < -150 ? -120 : 0; };
}

export function longCanal(E, view, kit, see) {
  const K = E.kit, T = K.textures, D = K.prints, r = (a, b) => K.rand(a, b), all = [], lamps = [], planted = E.planted.length; K.seed(7717);
  const WOOD = 0x6b4b3a, DARK = 0x41322e, STONE = 0x7f8a8a, RED = 0xb8402f, GOLD = 0xd9ae62, CREAM = 0xf0dfc0;
  const part = f => { const p = kit.loose(); f(p); const g = kit.group(); g.add(see(kit.add(p))); g.visible = false; return g; };
  const put = (g, x, y, z, yaw = 0, k = 1, reach = 8) => { const m = g.used ? g.clone() : g; if (g.used) view.scene.add(m); g.used = true; m.position.set(x, y, z); m.rotation.set(0, yaw, 0); m.scale.setScalar(k); all.push({ m, z, reach, x }); return m; };
  const glow = (x, y, z, k = 1, c = 0xffa848) => lamps.push({ x, y, z, k, c, w: r(0, 9) });

  // ---- Walls along both sides, with steps, rings and weed at the waterline.
  const wall = n => part(p => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const w = 1.0, off = j % 2 ? .5 : 0; p.box(0, W + .12 + j * .30, -2.5 + i + off - .25, .5 + r(-.03, .03), .29, w - .02, K.shade(STONE, r(.72, 1.08)), T.stone); } p.box(.05, .02, 0, .72, .14, 6, 0x98a09c, T.stone); p.box(2.6, -.60, 0, 5, 1.1, 6, 0x6d6558, T.paving);
    for (let i = 0; i < 26; i++) p.ball(-.24, W + r(-.02, .14), r(-3, 3), .07, r(.05, .12), r(.08, .2), K.shade(0x4d6b4a, r(.8, 1.3)), T.moss, 8, 5); if (n === 1) for (let i = 0; i < 4; i++) p.box(-.45, -.15 - i * .27, -.6 - i * .28, .8, .27, .9, K.shade(STONE, 1.1), T.stone); if (n === 2) { p.at(-.30, -.35, .4, PI / 2).ring(0, 0, 0, .12, .02, 0x4a4440, T.metal, 18); p.path(10, u => [-.30 - .5 * u, -.42 - .6 * Math.sin(u * 1.5), .4 + .8 * u], .018, 0xc9ab78, 0, 5); } });
  const walls = [wall(0), wall(1), wall(2)];
  for (let i = 0; i < 72; i++) { const z = -23 - i * 6; for (const s of [-1, 1]) put(walls[(i * 2 + (s > 0 ? 1 : 0)) % 3], s * 6.55, 0, z, s > 0 ? 0 : PI, 1, 10); }

  // ---- The town.
  const house = n => part(p => K.house(p, 4.6, 4.2, 60 + n * 5, false)), houses = [0, 1, 2, 3].map(house);
  for (let i = 0; i < 12; i++) { const z = -39.5 - i * 5.4; for (const s of [-1, 1]) put(houses[(i * 3 + (s > 0 ? 2 : 0)) % 4], s * (9.6 + (i % 3) * .35), 0, z + (s > 0 ? 1.7 : 0), s > 0 ? -PI / 2 : PI / 2, 1, 12); }
  // Lamp posts at the edge, standing where the light is.
  const post = part(p => { p.post(0, .75, 0, .05, 1.5, DARK, T.wood, .06, 8); p.rod([0, 1.45, 0], [-.42, 1.55, 0], .032, DARK, T.wood); K.lantern(p, -.38, 1.05, 0, .78, true, .2, D.fish); p.box(0, .06, 0, .34, .12, .34, STONE, T.stone); });
  // Lanterns on a line from one side to the other.
  const string = k => part(p => { const f = K.rope(p, [-6.5, 3.4, 0], [6.5, 3.4, 0], .55, .014, 0x3a2b26, 24); for (let i = 1; i < 8; i++) { const q = f(i / 8); K.lantern(p, q[0], q[1] - .42, q[2], i % 2 ? .62 : .78, i % 3 === k, .2, [D.fish, D.moon, D.carp][i % 3]); } }), strings = [string(0), string(1)];
  const flags = part(p => { const f = K.rope(p, [-6.5, 3.7, 0], [6.5, 3.1, 0], .5, .012, 0x3a2b26, 24); for (let i = 1; i < 18; i++) { const q = f(i / 18), c = [0x2f7f86, 0xc8493c, 0xe0a24a, 0xe8d9b4, 0x3b5596][i % 5]; for (const s of [1, -1]) p.grid(2, 3, (u, v) => [q[0] + (u - .5) * s * .40 * (1 - v), q[1] - .48 * v, q[2] + .05 * Math.sin(v * 3 + i)], c, T.silk); } });
  for (let c = 0; c < 4; c++) { const at = z => FROM - 12 - c * CELL + z; for (const [x, , z] of LAMPS[0].slice(0, 4)) { put(post, Math.sign(x) * 6.3, .05, at(z), x > 0 ? 0 : PI, 1, 9); glow(x, 1.3, at(z), .9); } for (const [i, [x, y, z]] of LAMPS[0].slice(4).entries()) { put(strings[(c + i) % 2], 0, 0, at(z), 0, 1, 4); for (const q of [-3.2, 0, 3.2]) glow(q, y + .1, at(z), .55); void x; } put(flags, 0, .1, at(-1.5), .06 * (c % 2 ? 1 : -1), 1, 4); }
  // Boats tied up along the walls, with awnings, and things left on the quay.
  const moored = n => part(p => { const B = [0x3f6f78, 0xa8452f, 0x5a4b7a][n], H = t => .58 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3)), .6), up = t => .30 * Math.pow(Math.abs(t), 4); for (const s of [-1, 1]) { p.grid(20, 4, (u, v) => { const t = u * 2 - 1; return [s * H(t) * (.7 + .35 * v), -.22 + v * (.52 + up(t)), t * 2.0]; }, WOOD, T.boards); p.grid(20, 2, (u, v) => { const t = 1 - u * 2; return [s * (H(t) - .04), .02 + v * (.28 + up(t)), t * 2.0]; }, DARK, T.boards); p.path(24, u => { const t = u * 2 - 1; return [s * H(t) * 1.06, .31 + up(t), t * 2.04]; }, .035, n % 2 ? RED : 0x94694a, T.wood, 7); } p.box(0, .03, 0, .9, .05, 3.0, 0x8a6a4c, T.boards);
    p.grid(14, 6, (u, v) => { const a = (u - .5) * 2.5; return [Math.sin(a) * .58, .36 + Math.cos(a) * .62, -.9 + v * 1.8]; }, B, T.silk); for (const z of [-.9, .9]) p.path(14, u => { const a = (u - .5) * 2.5; return [Math.sin(a) * .59, .36 + Math.cos(a) * .63, z]; }, .022, GOLD, T.wood, 6); p.rod([0, .1, 1.4], [0, 1.5, 1.5], .025, DARK, T.wood); K.lantern(p, 0, 1.02, 1.58, .55, n === 1, .2, D.wind); K.barrel(p, .1, .05, -1.35, .42); }), boats = [0, 1, 2].map(moored);
  const quay = [part(p => { K.crate(p, 0, 0, 0, .6, .5, .6); K.crate(p, .1, .5, .05, .45, .4, .45); K.barrel(p, .8, 0, .2, .7); K.pot(p, .5, 0, -.6, .6); }), part(p => { for (let i = 0; i < 4; i++) { K.plant(p.at(r(-.2, .3), 0, -1 + i * .6), r(.6, 1)); } }), part(p => { for (const [x, z] of [[-.5, 0], [.5, 0]]) p.post(x, .6, z, .035, 1.2, WOOD, T.wood); p.rod([-.6, 1.15, 0], [.6, 1.15, 0], .025, WOOD, T.wood); for (let i = 0; i < 6; i++) p.at(-.45 + i * .18, 1.0, 0, .2 * i).ball(0, 0, 0, .03, .11, .05, K.pick([0x8fb0c4, 0xd88a6a]), T.metal, 10, 7); })];
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = -38 - i * 7.3; put(boats[i % 3], s * 5.25, W + .22, z, s * .06 + (i % 3 ? 0 : PI), 1, 5); glow(s * 5.25, W + 1.45, z + (i % 3 ? 1.58 : -1.58), .7); put(quay[i % 3], s * 6.95, .05, z - 3.4, s > 0 ? PI / 2 : -PI / 2, 1, 4); put(quay[(i + 1) % 3], -s * 6.95, .05, z - .6, s, 1, 4); }
  // Two high bridges to go under.

  // ---- What you get down for.
  const washing = part(p => { const f = K.rope(p, [-6.5, 1.5, 0], [6.5, 1.5, 0], .42, .016, 0xc9ab78, 26); const L = [[.10, 1.0, CREAM], [.21, .8, 0x3b5596], [.31, 1.1, 0xd8cfe0], [.41, .9, 0xc8493c], [.50, 1.2, CREAM], [.60, .8, 0x2f7f86], [.70, 1.1, 0xe7b04e], [.80, .9, CREAM], [.90, 1.0, 0x8a4a78]]; for (const [k, w, c] of L) { const q = f(k); for (const s of [1, -1]) p.grid(9, 7, (u, v) => [q[0] + (u - .5) * w * s, f(clamp(k + (u - .5) * w * s / 13))[1] - .01 - .86 * v, .10 * v * Math.sin(u * 9 + k * 20) + .004 * s], c, T.silk); for (const e of [-.4, .4]) p.box(q[0] + e * w, q[1] + .01, 0, .03, .10, .04, 0xa87a46, T.wood); } for (const s of [-1, 1]) p.post(s * 6.5, .8, 0, .06, 1.7, DARK, T.wood, .07, 8); });
  const span = (base, rise) => part(p => { const y = x => base + rise * Math.cos(x / 6.6 * 1.57); for (let i = 0; i < 40; i++) { const x = -6.4 + i * .33; p.box(x, y(x), 0, .30, .07, 1.5, K.shade(0x8a5f44, r(.85, 1.15)), T.wood); } for (const s of [-1, 1]) { p.path(24, u => { const x = -6.6 + 13.2 * u; return [x, y(x) - .10, s * .66]; }, .09, RED, T.wood, 8); p.path(24, u => { const x = -6.6 + 13.2 * u; return [x, y(x) + .62, s * .70]; }, .045, RED, T.wood, 7); for (let i = 0; i < 13; i++) { const x = -6.3 + i * 1.05; p.post(x, y(x) + .30, s * .70, .04, .66, RED, T.wood, .045, 7); if (i % 3 === 0) p.ball(x, y(x) + .70, s * .70, .07, .08, .07, GOLD, T.metal, 10, 7); } } for (const x of [-4.1, 4.1]) for (const s of [-.5, .5]) p.post(x, (y(x) - 1.9) / 2, s, .11, y(x) + 1.9, K.shade(RED, .7), T.wood, .12, 8); if (rise > 1) for (const x of [-4.2, 0, 4.2]) { p.rod([x, y(x) - .1, .62], [x, y(x) - .34, .62], .010, DARK, 0); K.lantern(p, x, y(x) - .86, .62, .8, x === 0, .2, D.carp); } }), foot = span(-.02, .22), high = span(.35, 2.0); for (const z of [-60.5, -101.5]) put(high, 0, 0, z, 0, 1, 5);
  const shime = part(p => { const f = K.rope(p, [-6, 1.9, 0], [6, 1.9, 0], 1.15, .075, 0xc4a468, 30); for (let i = 2; i < 13; i++) { const q = f(i / 14), d = i % 2 ? .05 : -.05; for (let k = 0; k < 4; k++) p.at(q[0] + (k % 2 ? .05 : -.05), q[1] - .12 - k * .12, q[2] + .02, 0, 0, k % 2 ? .32 : -.32).box(d * 0, 0, 0, .15, .12, .008, 0xf6f0e0, T.silk); } for (const s of [-1, 1]) { p.post(s * 6, .4, 0, .15, 3.6, RED, T.wood, .15, 10); p.box(s * 6, 2.25, 0, .5, .12, .5, DARK, T.wood); } });
  for (const d of DUCKS) if (d.kind !== 'willow') d.mesh = put({ washing, bridge: foot, rope: shime }[d.kind], 0, 0, d.z, 0, 1, 5);

  // ---- Things in the water.
  const barrels = part(p => { for (const [x, z, a, k] of [[0, 0, .3, 1], [.5, .25, 1.4, .9], [-.3, .5, 2.2, .95], [.15, -.5, .9, .85]]) { const q = p.at(x, .02 + .1 * k, z, a, PI / 2 * .92); K.barrel(q, 0, -.35 * k, 0, .72 * k); } p.box(-.42, .10, -.25, .5, .06, .34, 0x9a7253, T.wood); p.path(20, u => [-.5 + u * 1.1, .14 + .05 * Math.sin(u * 9), .1 + .3 * Math.sin(u * 5)], .02, 0xc9ab78, 0, 5); });
  const petal = (p, a, L, tilt, w, c, glowing) => { for (const s of [1, -1]) p.grid(7, 10, (u, v) => { const q = (u - .5) * 2 * s, half = L * w * Math.sin(PI * Math.pow(v, .74)) * q, up = L * v, cup = .24 * L * q * q * Math.sin(v * 3), th = tilt * (.4 + .8 * v), R = Math.sin(th) * up - cup * Math.cos(th) + .05, y = Math.cos(th) * up + cup * Math.sin(th) * .4; return [Math.sin(a) * R + Math.cos(a) * half, y, Math.cos(a) * R - Math.sin(a) * half]; }, c, 0, 0, 1, 1); void glowing; };
  const pad = (p, x, z, k, c) => { p.ball(x, .030, z, .17 * k + .02, .012, .17 * k + .02, K.shade(c, 1.25), T.sprig, 12, 6); p.at(x, .02, z, r(0, 6)).grid(30, 6, (u, v) => { const a = .22 + u * (2 * PI - .44), R = k * v * (1 + .03 * Math.sin(a * 5)); return [Math.sin(a) * R, .015 + .10 * k * Math.pow(v, 6) * (1 + .3 * Math.sin(a * 7)), Math.cos(a) * R]; }, c, T.sprig, 0, 1, 1); };
  const lotus = part(p => { pad(p, .55, .2, .55, 0x3f8450); pad(p, -.5, .35, .48, 0x4c9455); pad(p, 0, -.6, .50, 0x3f8450); for (let ring = 0; ring < 4; ring++) { const n = [10, 9, 8, 6][ring]; for (let i = 0; i < n; i++) petal(p.at(0, .05, 0), i / n * 2 * PI + ring * .33, [.62, .60, .52, .40][ring], [1.15, .82, .50, .22][ring], .27, [0xf08bb4, 0xf7a9c8, 0xfcc6da, 0xffe2ec][ring]); } p.ball(0, .22, 0, .10, .09, .10, 0xffd860, 0, 14, 9, 1.2); });
  const big = part(p => { pad(p, 0, 0, .95, 0x3f8450); pad(p, 1.1, .7, .6, 0x4c9455); pad(p, -.9, .8, .7, 0x3b7a4a); });
  for (const h of HAZARDS) { if (h.kind === 'barrels') h.mesh = put(barrels, h.x, W + .02, h.z, h.z, 1, 4); if (h.kind === 'lotus') { h.mesh = put(lotus, h.x, W, h.z, h.z, 1.25, 4); glow(h.x, W + .55, h.z, 1.5, 0xff9ac0); } }

  // ---- The quiet place: one enormous blossom tree either side, leaning together over the water.
  const plant = kit.loose(); for (const [x, z, s] of [[-7.6, -110, 7.4], [7.8, -115.5, 7.8], [-7.9, -122, 7.0], [7.7, -128, 6.6]]) K.tree(plant, x, .05, z, s, K.blossom); for (const [x, z, s] of [[-9.5, -24, 5.6], [9.6, -28, 6], [-9.4, -139 - QUIET, 6.6], [9.8, -147 - QUIET, 6.2], [-9.9, -157 - QUIET, 6], [9.5, -166 - QUIET, 6.6], [-9.6, -176 - QUIET, 6.4], [9.8, -186 - QUIET, 6], [-9.6, -198 - QUIET, 6.6]]) K.tree(plant, x, .05, z, s, [0x5f8a6a, 0x4b7560, 0x7a9c74]); for (const [x, z, s] of [[-9, -209 - QUIET, 6.5], [9.4, -218 - QUIET, 7], [-9.6, -230 - QUIET, 6.6], [9.2, -241 - QUIET, 6.6], [-9, -252 - QUIET, 6.8], [9.3, -264 - QUIET, 7], [-9.2, -276 - QUIET, 7.2]]) K.tree(plant, x, .05, z, s, K.blossom);
  for (let i = 0; i < 85; i++) { const s = i % 2 ? 1 : -1, z = i < 6 ? -22 - i * 2 : -106 - (i - 6) * 3.7; K.bush(plant, s * r(7.0, 7.8), .02, z + r(-1, 1), r(.8, 1.15)); }
  // All along the quiet water: blossom on one side and then the other, with a green tree between.
  for (let i = 0; i < 16; i++) K.tree(plant, (i % 2 ? 1 : -1) * r(7.7, 9.4), .05, -137 - i * 9.2, r(6.2, 7.4), i % 3 === 1 ? [0x5f8a6a, 0x4b7560, 0x7a9c74] : K.blossom);
  const trunks = see(kit.add(plant)); trunks.visible = false;

  // ---- The avenue. Each gate has two lanterns and they are out until the boat goes through.
  const gate = part(p => { K.shrineGate(p); for (const x of [-POST, POST]) p.box(x, .42, 0, .62, .26, .62, STONE, T.stone); }); const cold = part(p => { for (const s of [-1, 1]) p.rod([s * 1.55, 2.95, 0], [s * 1.55, 2.58, 0], .008, DARK, 0), K.lantern(p, s * 1.55, 2.02, 0, .72, false, 0, D.fish); });
  const gates = GATES.map(g => { put(gate, g.x, -1.55, g.z, 0, 1, 5); put(cold, g.x, -1.15, g.z, 0, 1, 5); return { ...g, lit: 0 }; });
  // Stone cats, sitting along the edge to watch you go by.
  const cats = [0, 1].map(i => part(p => stoneCat(E, p, { x: 0, y: 0, z: 0, yaw: 0, k: 1.5, i, r }))); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; put(cats[i % 2], s * 6.75, .08, -138 - QUIET - i * 5.4, -s * PI / 2, 1, 4); if (i < 8) put(cats[i % 2], -s * 6.75, .08, -143 - i * 16, s * PI / 2, 1, 4); }
  for (const z of [-172, -220, -262]) { put(high, 0, 0, z, 0, 1, 5); for (const x of [-4.2, 0, 4.2]) glow(x, x ? .85 : 1.75, z + .62, .9); }
  const lampStone = part(p => { p.box(0, .02, 0, .8, .3, .7, 0x59666a, T.stone); p.post(0, .5, 0, .11, .9, STONE, T.stone, .13, 8); p.post(0, .98, 0, .24, .1, STONE, T.stone, .18, 6); for (let i = 0; i < 6; i++) { const a = i * PI / 3; p.box(Math.cos(a) * .17, 1.18, Math.sin(a) * .17, .05, .3, .05, STONE, T.stone); } p.ball(0, 1.17, 0, .09, .12, .09, 0xffc56a, 0, 10, 8, 2.6); p.lathe(0, 1.33, 0, [[0, .4], [.05, .39], [.16, .2], [.24, .08], [.3, .09], [.36, .05], [.42, .001]], STONE, T.stone, 6); });
  for (let c = 4; c < 17; c++) for (const [x, y, z, , , k] of LAMPS[1]) { const at = FROM - 12 - c * CELL + z; if (at > TURN - 3 || at < -288 - QUIET) continue; if (k === 2) { put(lotus, x * 1.02, W, at, c + z, .9, 4); put(big, x + Math.sign(x) * .9, W, at - 1.2, z, 1, 4); glow(x, W + .4, at, 1.1, 0x62e0ff); } else { put(lampStone, Math.sign(x) * 4.5, W + .05, at, z, 1, 4); glow(Math.sign(x) * 4.5, W + 1.2, at, 1.1); } void y; }
  for (let i = 0; i < 28; i++) { const s = i % 2 ? 1 : -1; put(big, s * r(3.6, 5.4), W, -206 - QUIET - i * 2.9, r(0, 6), r(.7, 1.1), 4); if (i % 3 === 0) put(lotus, s * r(4.0, 5.5), W, -207 - QUIET - i * 2.9, r(0, 6), r(.5, .8), 4); }

  // Grass on the banks, and leaves for everything that was planted.
  const mine = E.planted.splice(planted), blades = []; for (let i = 0; i < 26000; i++) { const s = i % 2 ? 1 : -1, z = i % 9 === 0 ? -20 - r(0, 16) : -106 - r(0, 186 + QUIET); blades.push([s * (6.95 + Math.pow(r(0, 1), 1.5) * 4.2), .03, z, r(.14, .34), r(0, 1) < .03 ? 1 + Math.floor(r(0, 3)) : 0]); }
  const grass = makeGrass(E, view, blades), leaves = [[20, -60], [-60, -134], [-134, -196], [-196, -258], [-258, -326], [-326, -394], [-394, -470]].map(([a, b]) => { const some = mine.filter(q => q.p.z <= a && q.p.z > b); if (!some.length) return null; const m = regrow({ ...E, planted: some }, view, { from: p => Math.abs(p.x) + 3, willow: q => q.kind === 0 && q.p.z < -135 }); return { a, b, m }; }).filter(Boolean);

  const C = { on: null, gates, lamps, petals: [] };
  C.show = on => { if (C.on === on) return; C.on = on; if (on) return; for (const o of all) o.m.visible = false; trunks.visible = false; for (const l of leaves) l.m.mesh.visible = l.m.core.visible = false; grass.update({ z: 999 }); };
  C.pass = (g, t) => { g.lit = t; };
  C.update = (z, t, dt, fx, eye) => {
    if (!C.on) return; const far = z - 38, back = Math.max(z, eye.z) + 4;
    for (const o of all) o.m.visible = o.z > far - o.reach && o.z < back + o.reach * .4; trunks.visible = z < 24; for (const l of leaves) l.m.mesh.visible = l.m.core.visible = l.b < back && l.a > far; grass.update(eye);
    for (const l of lamps) if (l.z > far && l.z < back) { const f = l.k * (.86 + .14 * Math.sin(t * 6 + l.w)); fx.dot(l.x, l.y, l.z, .95 * f, l.c, .30, 0); fx.dot(l.x, l.y, l.z, .30 * f, 0xffe6b8, .5, 0); }
    for (const g of gates) if (g.lit) { const k = clamp((t - g.lit) * 3), pop = Math.max(0, 1 - (t - g.lit) * .8); for (const s of [-1, 1]) { fx.dot(g.x + s * 1.55, 1.05, g.z, (.5 + pop) * k, 0xffe0a0, .9, 0); fx.dot(g.x + s * 1.55, 1.05, g.z, (1.9 + 2 * pop) * k, 0xff9a38, .42, 0); } if (pop > 0) for (let i = 0; i < 22; i++) { const a = i / 22 * PI, R = 2.3 * (1 + .25 * (1 - pop)); fx.dot(g.x + Math.cos(a) * R, -.6 + Math.sin(a) * 3.0, g.z, .09, 0xffe2a0, pop, 0); } }
    // Blossom coming down, all through the quiet part.
    const near_ = smooth(-z, 92, 106) * (1 - smooth(-z, 136 + QUIET, 146 + QUIET)); if (near_ > 0 && C.petals.length < 90 && Math.random() < dt * 34 * near_) C.petals.push({ x: eye.x + r(-5, 5), y: 2.6 + Math.random(), z: eye.z + 1 - Math.random() * 11, w: Math.random() * 9, s: .25 + Math.random() * .25 });
    for (const q of C.petals) { q.y -= q.s * dt; q.x += .35 * Math.sin(t * 1.3 + q.w) * dt; q.z += .2 * Math.cos(t * .9 + q.w) * dt; fx.dot(q.x, q.y, q.z, .035, 0xffc4d8, .9, 0); } C.petals = C.petals.filter(q => q.y > W);
  };
  C.warm = on => { trunks.visible = on; for (const l of leaves) l.m.mesh.visible = l.m.core.visible = on; for (const o of all) { o.m.visible = on; o.m.traverse(c => { if (on) { c.was = c.frustumCulled; c.frustumCulled = false; } else if (c.was !== undefined) c.frustumCulled = c.was; }); } };
  C.show(true); C.show(false); return C;
}
