// Sleeping Canal: a drowned old waterway in the mist. The boat drifts north along -z from a stone landing at z = 26.
const PI = Math.PI;
export const WATER = -1.19, DECK = -.86;
export const boats = [[-5.1, 15.2, .35, 0, .95, .12], [9.4, -30, .4, 1, 1.2, .3], [-14, -38, -.5, 1, 1.3, .3], [5.0, 2.6, -.5, 0, .9, .1]];
export function buildCanal(E) {
  return (pen, world) => {
    const K = E.kit, T = K.textures, D = K.prints, r = (a, b) => K.rand(a, b), WOOD = 0x6b4b3a, DARK = 0x41322e, STONE = 0x7f8a8a, RED = 0xb04a38, GOLD = 0xc9a060, MOSS = 0x4d6b4a; K.seed(30617);
    // The landing: worn steps down to the water.
    K.ground(pen, -4.2, 4.2, 26, 40, 0, 7); K.ground(pen, -15, -4.2, 21, 40, .05, 9); K.ground(pen, 4.2, 15, 19, 40, .05, 9); for (let x = -3.9; x < 4.2; x += 1.12) pen.box(x + .1, .03, 26.12, 1.06, .16, .42, 0x98a09c, T.stone); for (let i = 0; i < 3; i++) pen.box(-3.1, -.2 - i * .3, 25.7 - i * .34, 1.7, .3, .4, STONE, T.stone);
    for (const x of [-2.1, 2.1]) { pen.post(x, .42, 26.2, .11, .9, DARK, T.bark, .13, 10); for (let i = 0; i < 3; i++) pen.post(x, .56 + i * .05, 26.2, .145, .045, GOLD, T.silk, .145, 10); }
    // Broken banks either side, closing in and falling away.
    const bank = (x0, x1, z0, z1, y = 0) => { K.ground(pen, x0, x1, z0, z1, y, 9); const inner = Math.abs(x0) < Math.abs(x1) ? x0 : x1, s = Math.sign(inner); for (let z = z0 + .5; z < z1; z += 1.05) pen.box(inner - s * .02 + r(-.05, .05), y - .06 + r(-.03, .03), z, .46, .22, 1, K.shade(STONE, r(.8, 1.1)), T.stone); };
    bank(-16, -6.8, 6, 21); bank(-16, -7.6, -14, 4.6, -.1); bank(6.6, 16, 5, 19); bank(7.4, 16, -11, 3.6, -.05);
    // Old houses asleep behind the banks: one window lit between them all.
    let n = 40; for (const z of [28.5, 23.2, 16.6, 10.6]) K.house(pen.at(11.6, 0, z, -PI / 2), 4.6, 4.2, n += 7, false); for (const z of [29.5, 24.2]) K.house(pen.at(-11.2, 0, z, PI / 2), 4.6, 4.2, n += 5, false); K.house(pen.at(-12.6, 0, 1, PI / 2), 4.6, 4.2, n += 5, false);
    // Willows, trailing into the water.
    const willow = (x, z, s) => { K.tree(pen, x, 0, z, s, [0x5f8a6a, 0x4b7560, 0x7a9c74, 0x3f6656, 0x86a884]); const side = -Math.sign(x); for (let i = 0; i < 58; i++) { const a = r(0, 6.28), d = s * r(.14, .47), px = x + Math.cos(a) * d + side * s * .10, pz = z + Math.sin(a) * d, top = s * r(.62, .86) - d * .25, len = r(.35, .74) * s; const c = K.pick([0x6d9674, 0x557f64, 0x86a67c]); for (let k = 0; k < Math.floor(len / .30); k++) pen.at(px + .05 * Math.sin(k * 1.3 + i), top - k * .30, pz + .05 * Math.cos(k + i), a + k * .7, .12, r(-.3, .3)).front(0, 0, 0, .22, .42, K.shade(c, 1 - k * .02), T.leaf); } };
    willow(-7.6, 18.3, 5.6); willow(7.6, 13.4, 6); willow(-8.4, 3.0, 6.4); willow(8.2, 1.2, 5.4); willow(-8.6, -9.4, 5.2);
    for (const [x, z] of [[-6.9, 20], [-7, 12], [6.8, 17.2], [6.9, 9.4], [-7.8, -2], [7.6, -4.6], [7.7, -9.4], [-7.7, -12.4]]) for (let i = 0; i < 3; i++) K.bush(pen, x + r(-.3, .6) * Math.sign(x), -.05, z + r(-1.2, 1.2), r(.5, .9));
    // Reeds and lily pads, with a few closed lotus flowers.
    for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, z = r(-26, 23), x = s * r(4.6, 6.6); for (let k = 0; k < 5; k++) { const h = r(.6, 1.35), dx = r(-.2, .2), dz = r(-.2, .2); pen.rod([x + dx, WATER - .1, z + dz], [x + dx + r(-.12, .12), WATER + h, z + dz + r(-.1, .1)], .012, K.pick([0x6f8a5a, 0x8a9a62, 0x567350]), T.sprig, .005, 4); if (k === 0 && i % 3 === 0) pen.post(x + dx, WATER + h * .92, z + dz, .028, .2, 0x6a4530, T.bark, .028, 7); } }
    for (let i = 0; i < 120; i++) { const z = r(-30, 22), x = (i % 2 ? 1 : -1) * (1.9 + Math.pow(r(0, 1), .8) * 4.2), q = r(.16, .34), a = r(0, 6.28); if (x > 0 && z < -9.5 && z > -16) continue; // clear water where Bramble looks in
      pen.at(x, WATER + .018, z, a).grid(12, 2, (u, v) => { const t = -.18 - u * (PI * 2 - .36); const k = q * (.05 + .95 * v); return [Math.cos(t) * k, .012 * v * Math.sin(t * 3) + .012 * v * v, Math.sin(t) * k]; }, K.pick([0x5f9a78, 0x72a981, 0x528a6c]), T.flat, .16); if (i % 6 === 0) for (let k = 0; k < 8; k++) { const b = k * PI / 4; pen.at(x, WATER + .05, z, b, .5).grid(3, 3, (u, v) => [(u - .5) * .075 * Math.sin(v * PI * .93 + .2), v * .15, .05 * v * v], k % 2 ? 0xf0b9c4 : 0xf8dcdc, T.silk); } }
    // The half-sunken shrine gate the boat passes through, and a second one leaning further on.
    K.shrineGate(pen.at(0, -1.55, 12.5)); K.shrineGate(pen.at(-4.9, -2.7, -13.5, .5, 0, .10));
    for (const x of [-2.32, 2.32]) for (let i = 0; i < 9; i++) pen.at(x, WATER + r(-.02, .28), 12.5, r(0, 6.28)).box(.17, 0, 0, .05, r(.08, .2), .1, MOSS, T.moss);
    // Stone lanterns on their own small rocks, still burning.
    const stone = (x, z, h = 1.5, lit = true) => { const p = pen.at(x, WATER, z, r(0, 3)); p.box(0, .02, 0, .9, .3, .8, 0x59666a, T.stone); p.post(0, .24, 0, .27, .16, STONE, T.stone, .24, 8); p.post(0, .24 + h * .28, 0, .10, h * .5, STONE, T.stone, .12, 8); p.post(0, h * .62, 0, .25, .1, STONE, T.stone, .19, 6); for (let i = 0; i < 6; i++) { const a = i * PI / 3; p.box(Math.cos(a) * .17, h * .62 + .2, Math.sin(a) * .17, .055, .3, .055, STONE, T.stone); } if (lit) { p.ball(0, h * .62 + .19, 0, .09, .12, .09, 0xffc56a, 0, 10, 8, 2.6); p.light(0, h * .62 + .2, 0, 1.25, 3.6, 1); p.glow(0, h * .62 + .2, 0, 1.3, 0xffb45a, .34); } p.lathe(0, h * .62 + .33, 0, [[0, .4], [.05, .39], [.16, .2], [.24, .08], [.3, .09], [.36, .05], [.42, .001]], STONE, T.stone, 6); p.box(.08, h * .62 + .4, .1, .22, .05, .2, MOSS, T.moss); };
    for (const [x, z, h, on] of [[-2.9, 20.4, 1.5, 1], [3.1, 17.2, 1.7, 1], [-3.2, 8.6, 1.6, 1], [3.3, 5.2, 1.4, 0], [-3.0, 0.4, 1.7, 1], [3.4, -4.4, 1.5, 1], [-3.7, -8.8, 1.4, 0], [5.7, -16.2, 1.7, 1]]) stone(x, z, h, !!on);
    // A water wheel that has forgotten how to turn.
    { const p = pen.at(6.25, .55, 7.2, PI / 2); for (const x of [-.34, .34]) { p.at(x, 0, 0, PI / 2).ring(0, 0, 0, 1.75, .07, WOOD, T.wood, 28); p.at(x, 0, 0, PI / 2).ring(0, 0, 0, 1.15, .05, WOOD, T.wood, 24); } for (let i = 0; i < 12; i++) { const a = i * PI / 6; p.rod([-.34, 0, 0], [-.34, Math.cos(a) * 1.75, Math.sin(a) * 1.75], .035, WOOD, T.wood); p.rod([.34, 0, 0], [.34, Math.cos(a) * 1.75, Math.sin(a) * 1.75], .035, WOOD, T.wood); p.at(0, Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0, a).box(0, 0, 0, .8, .04, .34, K.shade(WOOD, r(.8, 1.1)), T.boards); } p.rod([-.9, 0, 0], [1.6, 0, 0], .1, DARK, T.wood); }
    // The red bridge, high enough for the boat, a lantern and one small cat.
    { const z = -2.2, W = 1.05, X = 7.6, Y = t => -.15 + 3.05 * Math.sin(PI * t), at = t => -X + 2 * X * t, N = 24, b = pen.at(0, 0, z); b.grid(N, 1, (u, v) => [at(u), Y(u), (.5 - v) * 2 * W], 0x7a5240, T.boards); b.grid(N, 1, (u, v) => [at(u), Y(u) - .16, (v - .5) * 2 * W], DARK, T.boards); for (const k of [-W, W]) for (let i = 0; i < N; i++) { const a = i / N, c = (i + 1) / N; b.rod([at(a), Y(a) - .07, k], [at(c), Y(c) - .07, k], .11, RED, T.wood, .11, 8); b.rod([at(a), Y(a) + .78, k], [at(c), Y(c) + .78, k], .05, RED, T.wood, .05, 7); b.rod([at(a), Y(a) + .42, k], [at(c), Y(c) + .42, k], .03, RED, T.wood, .03, 6); if (i % 2 === 0) { b.post(at(a), Y(a) + .4, k, .055, .86, RED, T.wood, .055, 8); if (i % 6 === 0) b.ball(at(a), Y(a) + .9, k, .085, .1, .085, GOLD, T.metal, 10, 8); } } for (const x of [-5.1, 5.1]) for (const k of [-W, W]) b.post(x, .0, k, .13, 4.2, K.shade(RED, .7), T.wood, .15, 9); for (const x of [-3.4, 3.4]) K.lantern(b, x, 1.75, 1.12, .7, x < 0, .3, D.moon); }
    for (let i = 0; i < 9; i++) { const x = r(3.9, 5.6) * (i % 2 ? 1 : -1), z = r(-22, 21); if (x > 0 && z < -5 && z > -19) continue; for (let k = 0; k < 3; k++) pen.at(x + r(-.3, .3), WATER, z + r(-.3, .3), 0, r(-.1, .1), r(-.1, .1)).post(0, r(.1, .4), 0, .07, r(.9, 1.5), DARK, T.bark, .08, 7); }
    // Beyond the last bank: open water, and the shapes of trees.
    for (const [x, z, s] of [[-17, -20, 8], [17.5, -17, 9], [-19, -27, 9.5], [15, -29, 8.4]]) { K.ground(pen, x - 4, x + 4, z - 3, z + 3, -.35, 9); K.tree(pen, x, -.35, z, s, [0x3c5f54, 0x4a6f5e, 0x34564e]); }
  };
}
// The boat, built around its own middle. Bow at -z. Returns the pen for finishing.
export function buildBoat(E, pen) {
  const K = E.kit, T = K.textures, WOOD = 0x7d5a42, DARK = 0x4c362d, RAIL = 0x94694a, RED = 0xa8392f, L = 4.6, half = t => .98 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 5)), .55) * (1 - .12 * t * t), y0 = -.30;
  // t runs bow (-1) to stern (1). Heights are measured from the deck.
  const lift = t => (t < 0 ? .34 : .05) * Math.pow(Math.abs(t), 6);
  for (const s of [-1, 1]) { pen.grid(36, 5, (u, v) => { const t = u * 2 - 1, w = half(t); return [s * w * (.80 + .24 * v) * 1, -.78 + v * (.95 + lift(t)), t * L * (1 + .035 * v) * (s > 0 ? 1 : 1)]; }, WOOD, T.boards); pen.grid(36, 3, (u, v) => { const t = 1 - u * 2, w = half(t); return [s * (w * 1.0 - .035), -.05 + v * (.21 + lift(t)), t * L]; }, DARK, T.boards); pen.path(40, u => { const t = u * 2 - 1; return [s * half(t) * 1.03, .17 + lift(t), t * L * 1.03]; }, .045, RAIL, T.wood, 8); pen.path(40, u => { const t = u * 2 - 1; return [s * half(t) * 1.01, .02 + lift(t) * .7, t * L * 1.02]; }, .022, RED, T.wood, 6); }
  for (let i = 0; i < 46; i++) { const t = -.955 + 1.91 * (i + .5) / 46, w = half(t); pen.box(0, -.035, t * L, w * 1.96, .05, 1.91 * L / 46 - .012, K.shade(0x9a7253, .86 + .22 * ((i * 7) % 5) / 5), T.wood); }
  void y0; for (const t of [-1]) { pen.box(0, .16 + lift(t) * .8, t * L * .995, .34, .5, .12, DARK, T.wood); pen.post(0, .52 + lift(t) * .6, t * L * .995, .06, .3, RAIL, T.wood, .05, 8); }
  // Bow lantern on a bent pole, rope, a crate and a folded blanket at the stern.
  pen.path(10, u => [-.62, 1.75 * Math.sin(u * 1.45), -3.95 - .42 * (1 - Math.cos(u * 1.5))], .024, DARK, T.wood, 7); K.lantern(pen, -.62, 1.28, -4.36, .62, false, .16, K.prints.fish);
  for (let i = 0; i < 4; i++) pen.at(.55, .02 + i * .045, 3.5, 0, PI / 2).ring(0, 0, 0, .19 - i * .012, .024, 0xc9ab78, T.silk, 20); K.crate(pen, -.56, 0, 3.4, .38, .3, .5); pen.box(-.56, .33, 3.4, .38, .07, .46, 0x3f6f78, T.silk); pen.box(-.56, .38, 3.42, .33, .05, .4, 0xe3cfa2, T.silk);
  pen.rod([.72, .1, 4.4], [1.35, 1.9, 5.6], .028, RAIL, T.wood, .03, 8); pen.at(1.02, -.55, 3.75, 0, .5).box(0, 0, 0, .2, .9, .035, RAIL, T.wood); pen.rod([.72, .1, 4.4], [1.0, -.3, 3.86], .028, RAIL, T.wood, .03, 8);
  return { half: x => half(x / L), length: L };
}
