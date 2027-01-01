// The painted wall, under a hundred years of steam. Ember goes wherever you look, and where he has been the steam thins,
// for a while. Five things in the picture are worth finding.
import { result } from './score.js';
import { gameHud } from './hud.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const N = 44, FADE = 15;

// Where they are, in the painting's own pixels (2720 by 1536), and how much of it to clear.
export const HIDDEN = [
  { at: [556, 645], r: .34, name: 'The red gate', clue: 'A red gate' },
  { at: [1640, 950], r: .36, name: 'The gold, coming down', clue: 'Falling gold' },
  { at: [1790, 1285], r: .30, name: 'A cat with a red patch', clue: 'A cat with a red patch' },
  { at: [1530, 1290], r: .30, name: 'A cat in blue', clue: 'A cat in blue' },
  { at: [2380, 490], r: .30, name: 'A falling star', clue: 'A falling star' }
];
// How clear the wall is at a spot, given where he has been. The picture is drawn by the same rule.
export function clearAt(blobs, z, y) { let q = 1; for (const b of blobs) if (b.a > 0) { const d = Math.hypot(z - b.z, y - b.y) / b.r; q *= 1 - b.a * (1 - smooth(d, .45, 1)); } return 1 - q; }
export const patience = helps => helps === 0 ? 3 : helps < 3 ? 2 : 1;

export function steamWall(E, view, { Z0, z0, z1, y0, y1, x, find }) {
  const blobs = Array.from({ length: N }, () => ({ z: 0, y: 0, r: .5, a: 0 })), rub = { value: blobs.map(() => new view.u.gloom.value.constructor(0, 0, 1, 0)) }, thick = { value: 0 };
  const geo = new E.Geometry(), P = [x, y0 - .06, z0 - .06, x, y0 - .06, z1 + .06, x, y1 + .06, z1 + .06, x, y1 + .06, z0 - .06]; geo.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new E.Mesh(geo, new E.Shader({ uniforms: { ...view.u, rub, thick }, side: E.bothSides, transparent: true, depthWrite: false, vertexShader: 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `${E.common}uniform vec4 rub[${N}];uniform float thick;varying vec3 P;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=P.zy;float w=n(p*1.1+vec2(clock*.07,-clock*.05))*.6+n(p*2.7+vec2(-clock*.09,-clock*.11))*.4,q=1.;for(int i=0;i<${N};i++){vec4 b=rub[i];if(b.w>0.){float d=length(p-b.xy)/b.z+(w-.5)*.42;q*=1.-b.w*(1.-smoothstep(.45,1.,d));}}
      vec3 L=lamps(radiance(P-vec3(.5,0.,0.)));vec3 c=vec3(.31,.275,.28)*(.30+1.0*w)+L*vec3(.17,.15,.13);float edge=smoothstep(.02,.35,q)*(1.-smoothstep(.55,1.,q));c+=edge*vec3(.16,.13,.09);gl_FragColor=vec4(haze(c,P),thick*q*(.90+.10*w));}` }));
  mesh.frustumCulled = false; mesh.layers.set(1); mesh.renderOrder = 4; mesh.visible = false; view.scene.add(mesh);
  const Q = { on: false, busy: true, found: 0, helps: 0, mesh, thick, blobs, all: HIDDEN.map(o => { const q = find(...o.at); return { ...o, z: Z0 - q.s, y: q.y, got: 0, hold: 0 }; }) }; let next = 0, lastz = 9e9, lasty = 0, idle = 0, puff = 0; const aim = { z: (z0 + z1) / 2, y: 1, on: false };
  const wipe = (z, y, r = .52) => { const b = blobs[next]; next = (next + 1) % N; Object.assign(b, { z, y, r, a: .96, life: FADE }); };
  // Where the middle of the picture falls on the wall.
  const look = g => { const c = g.cam, e = c.position, m = c.matrixWorld.elements, a = { x: e.x - m[8] * 4, y: e.y - m[9] * 4, z: e.z - m[10] * 4 }, dx = a.x - e.x; aim.on = dx > .3; if (!aim.on) return; const k = (x - .2 - e.x) / dx, z = e.z + (a.z - e.z) * k, y = e.y + (a.y - e.y) * k; aim.on = k > 0 && z > z0 - .8 && z < z1 + .8 && y > y0 - .9 && y < y1 + .9; aim.z = clamp(z, z0 + .15, z1 - .15); aim.y = clamp(y, y0 + .1, y1 - .15); };
  Q.pip = t => { const g = Q.g; if (Q.show_ && g.t < Q.show_.till) { const o = Q.show_; return { s: Z0 - o.z + .12 * Math.cos(t * 3), u: x - .34, y: o.y + .12 * Math.sin(t * 3), look: 'ahead', near: 2, soft: 0 }; } return { s: Z0 - aim.z + .05 * Math.sin(t * 2.3), u: x - .30, y: aim.y + .05 * Math.cos(t * 1.9), look: 'side', side: 1, near: 2, soft: 0 }; };
  Q.update = (t, dt, fx, g) => {
    blobs.forEach((b, i) => { if (b.a > 0 && !b.keep) { b.life -= dt; if (b.life < 4) b.a = .96 * clamp(b.life / 4); } rub.value[i].set(b.z, b.y, b.r, b.a); });
    if (!Q.on) return; if (Q.hush && t > Q.hush) { Q.hush = 0; Q.hud.task(list()); } look(g); const p = g.pip.pos, close = p.x > x - .95;
    if (close && Math.hypot(p.z - lastz, p.y - lasty) > .17) { const quick = lastz < 9e8; lastz = p.z; lasty = p.y; wipe(p.z, p.y); if (quick) g.sound.hiss({ d: .24, f: 1500 + Math.random() * 900, q: .5, g: .014, wet: .5 }); }
    if (close && (puff -= dt) < 0) { puff = .07; fx.dot(x - .25, p.y + (Math.random() - .5) * .5, p.z + (Math.random() - .5) * .5, .32, 0xf4e6d8, .10, 0); }
    idle += dt;
    for (const o of Q.all) {
      if (o.got) { const a = t - o.got, k = clamp(1 - a / 1.6); if (k > 0) for (let i = 0; i < 26; i++) { const w = i / 26 * 6.2832, r = o.r * (.9 + .8 * (1 - k)); fx.dot(x - .1, o.y + Math.sin(w) * r, o.z + Math.cos(w) * r, .05, 0xffe2a0, k, 0); } fx.dot(x - .08, o.y, o.z, o.r * 2.6, 0xffb850, .10 + .25 * k, 0); continue; }
      const c = Math.min(clearAt(blobs, o.z, o.y), clearAt(blobs, o.z + o.r * .6, o.y), clearAt(blobs, o.z - o.r * .6, o.y)), here = Math.hypot(aim.z - o.z, aim.y - o.y) < o.r + .28;
      o.hold = c > .55 && here && aim.on ? o.hold + dt : 0; if (o.hold > .55) { o.got = t; Q.found++; idle = 0; Q.show_ = null; const keep = blobs[next]; next = (next + 1) % N; Object.assign(keep, { z: o.z, y: o.y, r: o.r * 2.1, a: 1, keep: true }); const hz = 440 * 2 ** ([0, 4, 7, 11, 14][Q.found - 1] / 12); g.sound.tone(hz, { d: 2.2, g: .04, wet: 1.6 }); g.sound.tone(hz * 2, { t: .08, d: 1.5, g: .016, wet: 1.8 }); g.pip.sparkle = 3; g.joy = 1; Q.hud.fly({ x: x - .1, y: o.y, z: o.z }, true); const n = Q.found; Q.g.wait(.5).then(() => Q.hud.count(n)); Q.hud.say(o.name + '!', 'good'); Q.hud.task(''); Q.hush = t + 1.4; }
    }
    while (blobs[next].keep) next = (next + 1) % N;
    // Stuck for a while: he goes off and has a look by himself.
    if (idle > 16) { const o = Q.all.find(o => !o.got); if (o) { idle = 2; Q.helps++; Q.show_ = { z: o.z, y: o.y, till: t + 3.4 }; Q.hud.say('Ember’s found something!'); g.sound.tone(980, { d: .11, g: .03, to: 1250, wet: .5 }); } }
  };
  const list = () => { const o = Q.all.find(o => !o.got); return o ? 'Find: ' + o.clue.toLowerCase() : ''; };
  Q.play = async g => {
    Q.g = g; mesh.visible = true; g.quest = Q; await g.tween(.9, k => { thick.value = k; }); Q.hud = gameHud(g, { name: 'The Painted Wall', total: Q.all.length, keys: g.touch ? [] : [[['Mouse'], 'Ember goes where you look']] }); Q.hud.intro('Five things are hiding under the steam.'); Q.hush = g.t + 4.6; g.follow3({ back: 2.1, up: .75, ahead: 2.0, low: .45, fov: 56 }); g.pipAt = Q.pip; Q.on = true; idle = 0;
    await g.until(() => Q.found === Q.all.length); await g.wait(1.8); Q.on = false; Q.hud.end(); g.unfollow(); Q.busy = false; g.quest = null;
    result(g, 'steam', patience(Q.helps), [['5 / 5', 'found'], [Q.helps, Q.helps === 1 ? 'nudge from Ember' : 'nudges from Ember']]);
  };
  Q.clear = g => g.tween(2.4, k => { thick.value = 1 - k; }).then(() => { mesh.visible = false; });
  return Q;
}
