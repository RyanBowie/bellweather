import { buildBath, capybara, boats, pathX, height, WATER, Y, Z0, END, DOOR, BACK, MURAL, POOLS, LOBES, TUFTS, STEAM, YUZU, CAPY } from './mountain-bathhouse-map.js';
import { regrow, makeGrass } from '../foliage.js';
import { makeRibbon } from '../engine.js';
import { makeWater, makeMist, makeFall, makeSpray } from '../water.js';
// Chapter 5. Dialogue follows docs/SCRIPT.md word for word. s is metres walked north, from the first pool to the open spring.
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, SCENE = 12, L90 = Math.PI / 2, PORCH = 23.0, WALL = 30.9, MABEL = [[PORCH + .05, 2.62, -L90], [29.35, 2.35, -L90]];
export function place(s, u = 0, y = 0) { const a = Math.atan2(-(pathX(s + .2) - pathX(s - .2)), .4); return { x: pathX(s) + Math.cos(a) * u, y, z: Z0 - s - Math.sin(a) * u, a }; }
export const bathhouse = {
  title: 'Mountain Bathhouse', first: SCENE, end: END, place, spawn: [0, PORCH - 1.4, 25.2, END - .6], weather: 'night', boats, song: 'bath', reflect: true, quiet: 'dark', pace: .92, map: E => buildBath(E),
  floor: () => Y, gaze: () => Y + .10, lift: s => .06 - .10 * smooth(s, 23, 25) * (1 - smooth(s, 37, 39)),
  // Mabel, who keeps the towels, and two cats who have been in since lunch.
  people({ cast }, E) {
    const R = E.residents, S = R.Stanley, grey = (i, t, e, n, s) => { S.paint(i, t, e, n, s); const c = i.color, l = .3 * c.r + .55 * c.g + .15 * c.b, m = e === 'HEAD' ? .24 * smooth(.02 - t.y, 0, .3) * smooth(t.z, .1, .45) : .05; c.setRGB(...[c.r, c.g, c.b].map((v, k) => Math.min(.97, (l + (v - l) * .58) * [1.02, 1.03, 1.10][k] + m))); }, P = this.cast = {}, at = ([s, u, yaw]) => { const p = place(s, u); return { x: p.x, y: Y, z: p.z, yaw }; };
    P.mabel = cast({ ...S, name: 'Mabel', lounge: undefined, pads: undefined, position: undefined, paint: grey, size: .286, build: 1.06, head: 1.03, density: .4, scarf: 0x34508f }, at(MABEL[0]));
    P.one = cast({ ...R.Mochi, scarf: null, size: .28 }, { x: -4.9, y: WATER - .50, z: -.9, yaw: 1.25 }); P.two = cast({ ...R.Nori, scarf: null, size: .29 }, { x: -5.4, y: WATER - .50, z: -3.4, yaw: .5 });
  },
  build(E, view, kit, fx) {
    this.fx = fx; this.view = view; view.scene.traverse(o => { if (['Outer islands', 'The north ravine', 'Floating market', 'Outer shore'].includes(o.name)) o.visible = false; }); const U = view.u, K = E.kit, T = K.textures; U.mist.value = .014; U.calm.value = 1; U.warm.value = 1; view.settings.shafts.value = .55; for (const k of U.koi.value) k.set(99, 99, 0, 1);
    this.ribbon = makeRibbon(E, view); this.ribbon.mesh.layers.enable(5); this.water = makeWater(view); regrow(E, view, { from: p => Math.abs(p.x) - 1 + Math.max(0, p.z - 30), extra: LOBES }); this.grass = makeGrass(E, view, TUFTS);
    // Steam everywhere the water is, and a curtain of it in front of the painted wall.
    makeMist(E, view, STEAM, { tint: [.19, .18, .20], drift: .10, glow: .62 }); this.veil = { value: 1 }; const v = []; for (let i = 0; i < 14; i++) v.push([2.95 - (i % 3) * .28, Y - .15, 1.7 - i * .47, 2.9, 3.6 + (i % 3) * .7, .62]); makeMist(E, view, v, { tint: [.30, .27, .27], drift: .13, glow: .50, veil: this.veil });
    // Hot water falling.
    const P1 = POOLS[1]; makeFall(E, view, (u, v) => [7.15 - 1.2 * Math.sqrt(v) + .05 * Math.sin(u * 9), Y + .95 - (Y + .95 - WATER) * (.25 * v + .75 * v * v), P1[1] + (u - .5) * (1.0 + .3 * v)], { width: 1, height: 2, speed: 2.3, nu: 12, nv: 22, glow: .10 }); for (const [x, z, y, l] of [[-5.55, 1.6, -.42, .10], [5.0, 17.7, -.02, .14], [-5.5, -13.6, -.30, .12]]) makeFall(E, view, (u, v) => [x + (u - .5) * l, y - (y - WATER) * v, z + .10 * Math.sqrt(v)], { width: .12, height: .8, speed: 2.0, nu: 4, nv: 14, glow: .08 });
    this.sprays = [makeSpray(fx, this.water, { x: 5.9, y: WATER, z: P1[1], w: 1.1, d: .4, power: .8, tint: 0xf0dcc4 }), makeSpray(fx, null, { x: -5.5, y: WATER, z: 1.65, w: .14, d: .14, power: .3, tint: 0xf0dcc4 })]; this.fallAt = [5.9, P1[1]];
    // Fruit that bobs.
    { const p = kit.loose(); for (const f of YUZU) { p.ball(f.x, WATER + .028, f.z, .062, .055, .062, 0xffb52e, 0, 14, 10, .28); p.ball(f.x, WATER + .083, f.z, .010, .008, .010, 0x5f7a38, 0, 7, 5); } this.fruit = kit.add(p); this.fruit.layers.enable(5); this.fruit.traverse(o => o.layers.enable(3)); }
    // The one that isn't a rock.
    { const fur = 0x9a6a42, g = this.capy = kit.group(), b = kit.loose(); capybara(b, K, fur, 0, 'body'); g.add(kit.add(b)); const h = kit.loose(); capybara(h, K, fur, 0, 'head'); h.box(0, .165, -.02, .26, .045, .20, 0xf4f1e8, T.silk); h.box(.05, .167, -.02, .03, .048, .204, 0x3f7f64, 0); h.ball(-.02, .235, -.02, .062, .055, .062, 0xffb52e, 0, 16, 11); this.capyHead = kit.group(); this.capyHead.add(kit.add(h)); g.add(this.capyHead); this.capyHead.position.set(0, .52, .44); g.position.set(CAPY.x, WATER - .17, CAPY.z); g.rotation.y = CAPY.yaw; g.traverse(o => o.layers.enable(3)); this.look = 0; }
    // Folded towels, worn on the head, as is correct.
    const hat = (c, col, band, y = .60) => { const p = kit.loose(); for (let i = 0; i < 2; i++) p.box(0, i * .07, 0, .56 - i * .03, .068, .40 - i * .02, i ? col : K.shade(col, .93), T.silk); p.box(.14, .036, 0, .05, .145, .405, band, 0); const o = kit.add(p); o.position.set(0, y - .02, -.02); o.rotation.set(-.06, .1, .03); c.rig.root.children[1].add(o); }; hat(this.cast.mabel, 0xf6f2e6, 0x34508f); hat(this.cast.one, 0xf4ead8, 0xb8382f); hat(this.cast.two, 0xe6eef2, 0x3f7f64);
    // The painted wall. The bell and what is cut into it are hung over the big picture, at the size a nose would see it.
    const pics = new E.Pictures(), hang = (file, z0, z1, y0, y1, x) => { const pic = { value: null }, g = new E.Geometry(), n = 24, p = [], uv = [], ix = []; for (let j = 0; j <= 1; j++) for (let i = 0; i <= n; i++) { p.push(x, y0 + (y1 - y0) * j, z0 + (z1 - z0) * i / n); uv.push(i / n, j); if (i < n && !j) ix.push(i, i + 1, i + n + 2, i, i + n + 2, i + n + 1); } g.setAttribute('position', new E.Attribute(new Float32Array(p), 3)); g.setAttribute('uv', new E.Attribute(new Float32Array(uv), 2)); g.setIndex(ix);
      const m = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, pic, edge: { value: x < 3.499 ? 1 : 0 } }, side: E.bothSides, transparent: x < 3.499, vertexShader: 'varying vec2 q;varying vec3 P;void main(){q=uv;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `${E.common}uniform sampler2D pic;uniform float edge;varying vec2 q;varying vec3 P;void main(){vec3 c=texture2D(pic,q).rgb;c*=c;vec3 L=lamps(radiance(P-vec3(.35,0.,0.)));float gold=smoothstep(.10,.30,c.r-c.b)*smoothstep(.16,.40,c.g);vec3 o=c*(vec3(.16,.17,.22)+L*.62)+c*gold*L*.35;vec2 e=min(q,1.-q);float a=mix(1.,smoothstep(0.,.09,min(e.x,e.y)),edge);gl_FragColor=vec4(haze(o,P),a);}` })); m.layers.set(1); m.layers.enable(3); m.visible = false; m.renderOrder = x < 3.499 ? 2 : 0; view.scene.add(m); pics.loadAsync('bathhouse/' + file).then(t => { t.anisotropy = 8; pic.value = t; m.visible = true; }); };
    { const [z0, z1, y0, y1] = MURAL, zz = p => z0 + (z1 - z0) * p / 2720, yy = p => y1 - (y1 - y0) * p / 1536; hang('mural.webp', z0, z1, y0, y1, 3.50); hang('mural-bell.webp', zz(370), zz(570), yy(600), yy(400), 3.496); this.bell = { s: Z0 - zz(465), y: yy(503), fish: Z0 - zz(464), fy: yy(504) }; }
    this.flakes = [...Array(90)].map((_, i) => ({ x: (i * 2.37 % 12) - 6, y: i * .61 % 5, z: i * 3.1 % 15, v: .28 + (i % 5) * .05, p: i * 1.7 }));
  },
  update(t, dt, s, g) {
    if (!this.seen) { this.seen = true; g.pip.mesh.layers.enable(5); for (const n in this.cast) this.cast[n].rig.root.traverse(o => o.layers.enable(5)); } this.grass.update(g.eye); const fx = this.fx, P = g.pip.pos, h = g.hero;
    for (const f of this.sprays) f(t, dt); this.water.update(t, dt, null); this.fruit.position.y = .006 * Math.sin(t * 1.3); g.pip.ground = Y + .03; g.pip.pool = .10;
    this.veil.value += ((this.parted ? .05 : 1) - this.veil.value) * (1 - Math.exp(-dt * .75));
    // The capybara breathes. That is most of what it does.
    { const H = this.capyHead, G = this.capy; this.look += ((this.greet || 0) - this.look) * (1 - Math.exp(-dt * 1.1)); H.rotation.set(.05 + .02 * Math.sin(t * .9) - .10 * this.look, .55 * this.look, 0); G.scale.set(1 + .008 * Math.sin(t * .9), 1 + .012 * Math.sin(t * .9), 1); this.ripple = (this.ripple || 0) - dt; if (this.ripple < 0) { this.ripple = 2.4 + Math.random() * 2.5; this.water.ring(CAPY.x + .2, CAPY.z + .2, .45); const b = Math.random() < .5 ? [-4.9, -.9] : [-5.4, -3.4]; this.water.ring(...b, .5); } }
    // Snow comes down from the peaks, and is gone before it reaches the water.
    const out = z => z > DOOR + 3.2 || z < BACK - 1.9; for (const q of this.flakes) { const z = g.eye.z - ((q.z - t * .05 + 900) % 15) - .4, x = g.eye.x + q.x + .5 * Math.sin(t * .35 + q.p), y = Y + 4.8 - ((q.y + t * q.v) % 5); if (out(z)) fx.dot(x, y, z, .013, 0xe8f0ff, .75 * smooth(y, Y + .15, Y + 1.6), 0); }
    const R = this.ribbon, sn = Math.sin(h.yaw), cs = Math.cos(h.yaw), f = g.pip.yaw, low = .56 - .30 * (g.lead?.curl || 0); R.a = { x: h.pos.x + sn * .26, y: h.pos.y + low, z: h.pos.z + cs * .26 }; R.b = { x: P.x - Math.sin(f) * .2, y: P.y + .01, z: P.z - Math.cos(f) * .2 }; R.low = Y + .02; R.update(t);
    const near = 1 / (1 + Math.pow(Math.hypot(h.pos.x - this.fallAt[0], h.pos.z - this.fallAt[1]) / 4.5, 2)), inside = smooth(s, 24, 25.5) * (1 - smooth(s, 38, 40)); g.sound.level.rain = .55 * near + .16; g.sound.level.wind = .22 * (1 - inside);
  },
  // On Bramble's head, wherever that is.
  crown(g) { const H = g.B.cat.root.children[1], v = g.hero.pos.clone().set(0, .66, -.10); H.updateWorldMatrix(true, false); v.applyMatrix4(H.matrixWorld); return { s: Z0 - v.z, u: v.x, y: v.y + .035, look: 'ahead', near: 1 }; },
  async story(g, from) {
    const { ui, sound, pip, act } = g, C = this.cast, M = C.mabel, say = (t, face, who = 'Pip') => ui.say(t, { who, face }), mab = t => say(t, 'mabel', 'Mabel'), near = (ds, y, u = 0, look = 'cat') => () => ({ s: g.s + ds, u: g.u + u, y: Y + y, look, near: 1 });
    sound.song = 'bath'; sound.thin = false; sound.nextNote = 0; sound.musicOn = true; pip.visible = true; pip.light = .85; g.lying = false; act(null); g.goal = null; this.parted = false; this.greet = 0; sound.purr(0); this.ribbon.length = 3.2; if (from >= 14) { const p = place(...MABEL[1]); M.actor.pos.set(p.x, Y, p.z); M.actor.yaw = MABEL[1][2]; M.actor.support = null; }
    const lift = f => t => { const q = f(t); q.y += Y; return q; };
    if (from < 13) {
      g.shot = null; g.control = true; g.cap = PORCH; g.follow(); const base = g.pipAt; const path = g.pipAt = t => { const q = base(t); q.y += Y; q.s = Math.min(q.s, PORCH + .6); return q; };
      g.until(() => g.s > 2.2).then(async () => { await g.bark('Bramble. The water’s hot. Who did that?', 4.2); });
      // One of them is not a rock. Pip is very polite about it.
      await g.until(() => g.s > 7.0); g.control = false; const c = Z0 - CAPY.z, off = CAPY.x - pathX(c); g.shot = () => ({ eye: [c + 1.25, off + 1.70, Y + .60], look: [c - .22, off + .02, Y + .10], fov: 40, blur: 2.2, focus: 1.9 }); g.pipAt = lift(t => ({ s: c - .95, u: off + .62, y: .36 + .03 * Math.sin(t * 1.8), look: 'side', side: -1, near: 1 })); act({ yaw: .7, pitch: .08 }); await g.wait(2.6); this.greet = 1; await g.wait(1.7); await g.bark('Good evening.', 2.6); await g.wait(.5); act(null); g.goal = null; g.shot = null; g.pipAt = path; g.control = true; g.until(() => g.s > 12).then(() => { this.greet = 0; });
      g.lead_(M, { pitch: .16, yaw: .1 }); await g.until(() => g.s >= PORCH - .04); g.save(13);
    }
    if (from < 14) {
      g.s = PORCH; g.control = false; g.free = false; g.lead_(M, { pitch: .30, yaw: .25 }); g.pipAt = lift(t => ({ s: PORCH - .30, u: -.62, y: .74 + .02 * Math.sin(t * 1.8), look: 'side', side: 1, near: 1 }));
      // Across the foot bath, so there are four of them, and four more.
      g.shot = () => ({ eye: [21.35, -3.45, Y + .42], look: [22.80, -.55, Y + .02], fov: 48, blur: 1.0 }); g.cut = from === 13; await g.moveCat(PORCH, -.62, -L90, 1.6); act({ pitch: .05 }); await g.wait(1.6); g.lead_(M, { pitch: .34, yaw: -.25 }); await g.wait(1.1); g.lead_(M, { pitch: 0, yaw: 0 }); await g.wait(.6); await mab('One cat. One fish. And one of each in the water. That’s four.');
      g.shot = () => ({ eye: [22.15, .62, Y + 1.02], look: [23.05, 2.45, Y + .60], fov: 40, blur: 2.6, focus: 2.1 }); g.cut = true; g.moveCat(PORCH, .45, -L90, .5); g.pipAt = lift(() => ({ s: PORCH - .45, u: 1.05, y: .80, look: 'side', side: 1, near: 1 })); await say('Why do you count the reflections?', 'pip'); g.lead_(M, { pitch: .05, yaw: .22 }); await g.wait(.4); await mab('No little light should be left out.');
      // She sees who tied the scarf.
      g.shot = () => ({ eye: [23.95, 1.72, Y + .82], look: [22.98, .55, Y + .52], fov: 38, blur: 2.4 }); g.pipAt = lift(() => ({ s: PORCH - .75, u: .60, y: 1.0, look: 'cat', near: 1 })); g.lead_(M, { pitch: .22, yaw: 0 }); act({ pitch: -.12 }); await g.wait(1.7); await mab('That’s my brother’s knot. Is he keeping well?');
      // The same headbutt he gave Stanley.
      g.shot = () => ({ eye: [21.55, 1.05, Y + .98], look: [23.35, 1.75, Y + .52], fov: 42, blur: 1.6 }); g.lead_(M, { pitch: .12, yaw: 0, dip: .1 }); await g.stroll(M, [[PORCH + .05, 2.62], [PORCH + .62, 2.45], [PORCH + .66, 1.55]], .8, -L90); g.lead_(M, { pitch: .14 }); act({ pitch: 0 }); await g.moveCat(PORCH + .65, .42, -L90, 1.2); act({ pitch: .5, dip: .1 }); await g.moveCat(PORCH + .66, .60, -L90, .45); sound.hiss({ d: .3, f: 260, g: .09, q: 3 }); await g.wait(1.0); act({ pitch: .15, dip: 0 }); await g.moveCat(PORCH + .65, .40, -L90, .8); await mab('Ah. Still soft, then.');
      // She goes in ahead, to see to the lamps.
      act(null); g.goal = null; g.pipAt = lift(() => ({ s: PORCH + .9, u: -.35, y: .95, look: 'cat', near: 1 })); g.shot = () => ({ eye: [20.9, -.35, Y + 1.25], look: [25.4, .35, Y + .75], fov: 46 }); await g.moveCat(PORCH + .20, -.72, -.75, 1.5); g.stroll(M, [[PORCH + .66, 1.55], [PORCH + .72, 1.05], [PORCH + 1.20, .42], [PORCH + 2.2, .30], [25.9, .55], [27.6, 1.3], [29.35, 2.35]], 1.05, -L90); await g.wait(3.4); await g.moveCat(PORCH + 1.1, 0, 0, 1.4); g.save(14);
    }
    if (from < 15) {
      g.shot = null; g.control = true; g.low = PORCH + 1; g.cap = WALL; g.follow(); const base = g.pipAt; g.pipAt = t => { const q = base(t); q.y += Y - .05; q.u *= .7; q.s = Math.min(q.s, WALL + 1); return q; }; if (from === 14) g.cut = true;
      await g.until(() => g.s >= WALL - .04); g.control = false; g.free = false; const m = Z0 - (MURAL[0] + MURAL[1]) / 2, B = this.bell;
      g.pipAt = lift(t => ({ s: WALL + .35, u: 1.55, y: 1.12 + .03 * Math.sin(t * 1.7), look: 'side', side: 1, near: 1 })); g.shot = () => ({ eye: [m - .25, -1.72, Y + 1.72], look: [m, 3.5, 1.72], fov: 47 }); g.lead_(M, { pitch: -.25, yaw: .35 }); await g.moveCat(WALL, .95, -L90, 1.8); act({ pitch: -.30 }); await g.wait(.8); this.parted = true; sound.hiss({ d: 2.6, f: 700, q: .5, g: .05, wet: .6 }); sound.tone(392, { a: .6, d: 4, g: .025, wet: 2 }); await g.wait(4.6);
      // Down the river of fish, and back up it to where it starts.
      let k = 0; const from_ = [28.9, .20, 1.15, 28.9, 1.05], to = [32.2, .30, 2.10, 32.5, 2.20]; g.shot = () => { const e = k * k * (3 - 2 * k), v = from_.map((a, i) => a + (to[i] - a) * e); return { eye: [v[0], v[1], v[2]], look: [v[3], 3.5, v[4]], fov: 40 }; }; g.cut = true; g.tween(17, q => { k = q; }); await g.wait(1.2); await mab('The highest bell wakes the wind. The wind wakes the other bells, and the fish come down. When the night’s over, the cats see the little ones home.');
      g.shot = () => ({ eye: [B.s - .10, 1.35, B.y - .22], look: [B.s, 3.5, B.y - .02], fov: 32 }); await g.wait(1.0); await mab('Then a storm took the bell. The wind’s been getting weaker ever since.');
      // The painted bell, and the tiny fish cut into it. Nobody says anything.
      sound.musicOn = false; g.shot = () => ({ eye: [B.fish - .03, 2.62, B.fy - .03], look: [B.fish, 3.5, B.fy + .015], fov: 24 }); await g.wait(3.6); sound.chime?.(2, 0, .03); await g.wait(2.6);
      act({ pitch: -.10, yaw: 0 }); g.pipAt = lift(() => ({ s: WALL + .30, u: 1.35, y: .98, look: 'cat', near: 1 })); g.shot = () => ({ eye: [WALL + .55, 2.70, Y + .92], look: [WALL, .95, Y + .84], fov: 23, blur: 3 }); g.cut = true; await g.wait(3.4); g.lead_(M, { pitch: .05, yaw: .1 });
      act(null); g.goal = null; g.shot = null; sound.musicOn = true; sound.nextNote = 0; g.control = true; g.low = WALL - 1; g.cap = END - .5; g.follow(); { const base = g.pipAt; g.pipAt = t => { const q = base(t); q.y += Y - .05; q.u *= .7; q.s = Math.min(q.s, END + .2); return q; }; } await g.until(() => g.s >= END - .55); g.save(15);
    }
    {
      // Later. The bath has gone quiet, and so has he.
      g.control = false; g.free = false; if (from < 15) await g.fade(true); g.s = END; g.u = 0; g.yaw = -1.12; act({ curl: 1, sleep: 1, pitch: .16, yaw: .15 }); Object.assign(g.lead, { curl: 1, sleep: 1, pitch: .16 }); pip.light = .55; pip.sparkle = .25; this.ribbon.length = 1.1; sound.thin = true;
      const side = t => ({ s: END - .335, u: .10, y: Y + .175 + .006 * Math.sin(t * 1.5), look: 'ahead', near: 1 }); g.pipAt = side; Object.assign(pip.pos, place(END - .335, .10, Y + .175)); const wide = () => ({ eye: [END - 2.55, -1.15, Y + .98], look: [END + 1.4, .22, Y + .74], fov: 44, blur: .9, focus: 2.6 }), close = () => ({ eye: [END - 1.55, -.42, Y + .56], look: [END - .15, .06, Y + .26], fov: 38, blur: 2.6, focus: 1.35 });
      g.shot = wide; g.cut = true; await g.wait(.4); g.fade(false); await g.wait(5.2); await say('Bramble? Mum told me to wait.', 'pip-lost'); act({ yaw: .40, pitch: .28 }); g.shot = close; await g.wait(.9);
      await say('When we were flying. She said wait for everyone, and I didn’t, because I wanted to be first.', 'pip-lost'); await g.wait(1.0); await say('So I don’t think I got lost. I think I did it.', 'pip-lost');
      // His tail comes round. Then the purr.
      await g.wait(1.2); this.ribbon.length = .8; act({ yaw: .50, pitch: .40, dip: .10 }); await g.wait(1.6); sound.purr(1); await g.wait(2.6); pip.light = .7; await say('You’re buzzing.', 'pip'); await g.wait(1.0); await say('Don’t stop.', 'pip'); act({ yaw: .42, pitch: .36, blink: 1 }); await g.tween(3.2, k => { pip.light = .7 - .34 * k; pip.sparkle = .25 * (1 - k); });
      // Stay as long as you like. He won't move until you ask him to.
      g.shot = () => ({ eye: [END - 3.7, -1.35, Y + 1.38], look: [END + 2.6, .12, Y + 1.18], fov: 44 }); await g.wait(3.2); g.s = END; g.low = g.cap = END; g.control = true; await g.until(() => g.axis() <= .1 || g.t > 1e9); await g.until(() => g.axis() > .1); g.control = false; sound.purr(.35);
      // Up, very carefully. One leg has gone to sleep too.
      const at0 = { ...side(g.t) }; g.shot = () => ({ eye: [END - 2.2, -1.30, Y + .88], look: [END + .25, .10, Y + .58], fov: 42, blur: 1.6 }); act({ yaw: .30, pitch: .30, blink: 0 }); await g.tween(1.7, k => { const c = this.crown(g), e = k * k * (3 - 2 * k), o = {}; for (const q of ['s', 'u', 'y']) o[q] = at0[q] + (c[q] - at0[q]) * e; o.y += .10 * Math.sin(Math.PI * k); g.pipAt = () => ({ ...o, look: 'ahead', near: 1 }); }); g.pipAt = () => this.crown(g); await g.wait(1.0); act({ curl: .85, sleep: 0, pitch: 0, yaw: 0, dip: 0 }); await g.wait(1.7); act({ curl: .34, up: [0, .10] }); await g.wait(.9); act({ up: [0, 0] }); await g.wait(.7); act({ up: [0, .13] }); await g.wait(.5); act({ up: [0, 0] }); await g.wait(1.1); act({ curl: 0 }); await g.wait(1.6);
      sound.purr(0); this.ribbon.length = 1.4; g.shot = () => ({ eye: [END - 3.4, -.75, Y + 1.12], look: [END + 4, .15, Y + 1.32], fov: 46 }); await g.moveCat(END, 0, 0, 1.8); await g.wait(4.4); await g.fade(true); g.save(16);
    }
    act(null); g.finish();
  }
};
void height;
