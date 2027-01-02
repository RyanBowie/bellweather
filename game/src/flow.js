// Moving water, for the realistic look: a current that goes round things, waves that come back off the walls, and petals and leaves carried along.
// The sums are in fluid.js, on a grid that follows the player. The water's shader (SEA in engine/real.py) reads the answer from one texture.
import { Fluid, unhalf } from './fluid.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// solid(x, z): is something standing in the water here. base(x, z): which way it runs when nothing is in the way, in metres a second.
// pours: [{ x, z, r, flow, power }] where water comes in (flow above nothing) or leaves. drift: the current outside the grid.
// floats: { n, dyes: [[r, g, b, kind]], level } things that ride on it. kind 0 is a petal, 1 a leaf.
export function makeFlow(E, view, { solid, base = () => [0, 0], pours = [], drive = .5, drift = [0, 0], level = -1.19, floats = null, ahead = 4.6 }) {
  const touch = matchMedia('(pointer: coarse)').matches, n = touch ? 96 : 192, wide = 19.2, d = wide / n, J = 8 * d, size = n * n, U = view.u;
  const lie = { x0: NaN, z0: NaN, wet: new Uint8Array(size), bu: new Float32Array(size), bv: new Float32Array(size), src: new Float32Array(size) }, S = { boat: null, deaf: false }; let pokes = [], stirs = [], land = null, due = 0, free = true, got = new Uint16Array(size * 8), at0 = null;
  const tex = new E.Layers(new Uint16Array(size * 8), n, n, 2); tex.type = 1016; tex.minFilter = tex.magFilter = 1006; tex.needsUpdate = true; U.flow.value = tex; U.flowAt.value.set(0, 0, 1 / wide, 0); U.drift.value.set(...drift);
  const make = { n, wide, pours, drive }; let hand = null, here = null; const take = ({ back, x0, z0, wet }) => { free = true; if (wet) { got = tex.image.data; tex.image.data = back; tex.needsUpdate = true; U.flowAt.value.set(x0, z0, 1 / wide, 1); at0 = { x0, z0, q: back }; } else { got = back; U.flowAt.value.w = 0; at0 = null; } };
  const alone = () => { hand = null; here = new Fluid(make); S.again(); free = true; };
  const read = (i0, i1, j0, j1) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const c = i + j * n, x = lie.x0 + (i + .5) * d, z = lie.z0 + (j + .5) * d, w = solid(x, z) ? 0 : 1, [p, q] = w ? base(x, z) : [0, 0]; lie.wet[c] = w; lie.bu[c] = p; lie.bv[c] = q; let s = 0; for (const g of pours) { const e = Math.hypot(x - g.x, z - g.z) / g.r; if (w && e < 1) s += g.flow * (1 - e * e); } lie.src[c] = s; } };
  const send = (a, b, fresh) => { const q = land; land = { a: a + (q?.a || 0), b: b + (q?.b || 0), x0: lie.x0, z0: lie.z0, wet: lie.wet.slice(), bu: lie.bu.slice(), bv: lie.bv.slice(), src: lie.src.slice(), fresh: fresh || !!q?.fresh }; };
  // The grid moves in jumps of eight cells, and only the new strip has to be looked at.
  const look = (x, z) => {
    const X = Math.round((x - wide / 2) / J) * J, Z = Math.round((z - wide / 2) / J) * J; if (X === lie.x0 && Z === lie.z0) return; const a = Math.round((X - lie.x0) / d), b = Math.round((Z - lie.z0) / d); lie.x0 = X; lie.z0 = Z;
    if (!(Math.abs(a) < n && Math.abs(b) < n)) { read(0, n, 0, n); send(0, 0, true); return; }
    for (const k of ['wet', 'bu', 'bv', 'src']) { const q = lie[k], jump = a + b * n; if (jump > 0) q.copyWithin(0, jump); else if (jump < 0) q.copyWithin(-jump, 0, q.length + jump); }
    if (b) read(0, n, b > 0 ? n - b : 0, b > 0 ? n : -b); if (a) read(a > 0 ? n - a : 0, a > 0 ? n : -a, 0, n); send(a, b, false);
  };
  // Something has been put in the water or taken out of it.
  S.again = () => { if (lie.x0 === lie.x0) { read(0, n, 0, n); send(0, 0, !!here && !at0); } };
  S.poke = (x, z, up, r = .4) => { if (pokes.length < 200) pokes.push([x, z, up, r]); };
  S.stir = (x, z, vx, vz, r = .3, k = .5) => { if (stirs.length < 60) stirs.push([x, z, vx, vz, r, k]); };
  // What the water is doing at one place.
  S.at = (x, z) => { if (!at0) return null; const a = (x - at0.x0) / d - .5, b = (z - at0.z0) / d - .5; if (!(a > 2 && b > 2 && a < n - 3 && b < n - 3)) return null; const o = (Math.round(a) + Math.round(b) * n) * 4, f = o + size * 4, q = at0.q; return { wet: q[f + 3] !== 0, h: unhalf(q[o]), sx: unhalf(q[o + 1]), sz: unhalf(q[o + 2]), u: unhalf(q[f]), v: unhalf(q[f + 1]), spin: unhalf(q[f + 3]) * 5 }; };
  const ride = floats && makeFloats(E, view, S, { level, ...floats }, () => at0 && [at0.x0, at0.z0, wide]);
  S.floats = ride; let old = null, mine = null;
  S.update = (t, dt) => {
    const c = view.camera, m = c.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1; look(c.position.x - m[8] / l * ahead, c.position.z - m[10] / l * ahead);
    // Every drop, ring and splash the chapters already make is felt here too.
    const T = view.tide; if (T.disturb !== mine) { const was = T.disturb; mine = function (x, z, k, r) { if (!S.deaf) S.poke(x, z, k * .8, Math.max(.26, (r ?? .56) * .8)); return was.call(this, x, z, k, r); }; T.disturb = mine; }
    let B = null; if (S.boat) { const b = S.boat, k = old && dt > 0 ? 1 / dt : 0; let vx = k && k * (b.x - old.x), vz = k && k * (b.z - old.z); if (Math.hypot(vx, vz) > 14) vx = vz = 0; old = { x: b.x, z: b.z, vx: old ? old.vx + (vx - old.vx) * .3 : 0, vz: old ? old.vz + (vz - old.vz) * .3 : 0 }; B = { ...b, vx: old.vx, vz: old.vz }; } else old = null; S.sailing = B;
    due = Math.min(.05, due + dt);
    if (!hand && !here) { try { if (window.__flowHere) throw 0; hand = new Worker(new URL('./fluid-worker.js', import.meta.url), { type: 'module' }); hand.onerror = alone; hand.onmessage = ({ data }) => take(data); hand.postMessage({ make }); } catch { alone(); } }
    if (free && due > .004) {
      const note = { land, pokes, stirs, boat: B, dt: due }; land = null; pokes = []; stirs = []; due = 0;
      if (hand) { free = false; hand.postMessage({ ...note, back: got }, [got.buffer]); } else { if (note.land) here.land(note.land); for (const p of note.pokes) here.poke(...p); for (const s of note.stirs) here.stir(...s); here.boat = B; if (here.step(note.dt)) here.pack(got); take({ back: got, x0: here.x0, z0: here.z0, wet: here.wetCells }); }
    }
    ride?.update(t, dt);
  };
  S.end = () => { hand?.terminate(); hand = null; }; (makeFlow.last)?.end(); makeFlow.last = S; return S;
}
// Petals and leaves on the water. They go where it goes, turn when it turns, and get out of the boat's way.
function makeFloats(E, view, S, { n, dyes, level, size = [.020, .046] }, box) {
  const R = Math.random, L = Array.from({ length: n }, (_, i) => ({ x: 0, z: 0, u: 0, v: 0, a: R() * 6.28, s: (R() - .5) * .5, k: size[0] + (size[1] - size[0]) * R(), dye: dyes[i % dyes.length], up: -1, tx: 0, tz: 0, age: 0 }));
  const at = new E.Per(new Float32Array(n * 4), 4), lay = new E.Per(new Float32Array(n * 3), 3), g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('lay', lay); g.setAttribute('dye', new E.Per(new Float32Array(L.flatMap(q => { const t = .7 + .6 * R(); return [q.dye[0] * t, q.dye[1] * t, q.dye[2] * t, q.dye[3]]; })), 4)); g.instanceCount = n;
  const m = new E.Mesh(g, new E.Shader({ uniforms: view.u, side: E.bothSides, defines: { REAL: 1 }, vertexShader: `attribute vec4 at,dye;attribute vec3 lay;varying vec2 q;varying vec3 P,N;varying vec4 D;void main(){q=position.xy;D=dye;float c=cos(lay.x),s=sin(lay.x);vec2 e=vec2(q.x*(dye.w>.5?.62:.86),q.y)*at.w;e=mat2(c,s,-s,c)*e;float curl=dot(q,q)*at.w*.22;P=vec3(at.x+e.x,at.y+.004+e.x*lay.y+e.y*lay.z+curl,at.z+e.y);N=normalize(vec3(-lay.y-e.x*9.,1.,-lay.z-e.y*9.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}varying vec2 q;varying vec3 P,N;varying vec4 D;void main(){vec2 z=q;float e=D.w>.5?abs(z.x)-(1.-z.y*z.y)*(.92-.25*z.y):length(z*vec2(1.,.94))-.96+.34*smoothstep(.34,0.,abs(z.x))*smoothstep(.45,1.,z.y);if(e>0.)discard;float vein=D.w>.5?1.-.45*smoothstep(.10,0.,abs(z.x)):1.-.20*smoothstep(-.2,-1.,z.y)-.10*smoothstep(.07,0.,abs(fract(z.x*3.+.5)-.5));vec3 n=normalize(N),eye=normalize(cameraPosition-P);vec3 near=bulbs(radiance(P+vec3(0.,.15,0.)));vec3 c=D.rgb*vein*(skylight(n)*1.1+near*.8+sunlight()*(.25+.75*max(0.,dot(n,sun))));float f=pow(1.-max(0.,dot(n,eye)),4.);c+=(near*.05+skylight(vec3(0.,1.,0.))*.35)*f;gl_FragColor=vec4(air(c,P),1.);}` }));
  m.frustumCulled = false; m.layers.set(1); m.renderOrder = 31; view.scene.add(m);
  const put = (q, b, anywhere) => { for (let i = 0; i < 6; i++) { const x = b[0] + (.04 + .92 * R()) * b[2], z = b[1] + (.04 + .92 * R()) * b[2], f = S.at(x, z), c = view.camera.position; if (!f?.wet || (!anywhere && Math.hypot(x - c.x, z - c.z) < 5)) continue; q.x = x; q.z = z; q.u = f.u; q.v = f.v; q.up = 0; q.age = 0; q.life = 14 + 40 * R(); return; } q.up = -1; };
  let set = false; return { mesh: m, update(t, dt) {
    const b = box(); m.visible = !!b; if (!b) return; L.forEach((q, i) => {
      const f = q.up >= 0 ? S.at(q.x, q.z) : null; if (!f || !f.wet || q.age > q.life) { if (!f || q.age > q.life || R() < .02) put(q, b, !set); else { q.x -= q.u * dt * 1.5; q.z -= q.v * dt * 1.5; q.u *= -.4; q.v *= -.4; } }
      else { const k = 1 - Math.exp(-dt * 4); q.u += (f.u - f.sx * .5 - q.u) * k; q.v += (f.v - f.sz * .5 - q.v) * k; q.x += q.u * dt; q.z += q.v * dt; q.a += (f.spin * .5 + q.s * (.2 + Math.hypot(f.u, f.v))) * dt; q.tx += (f.sx - q.tx) * k; q.tz += (f.sz - q.tz) * k; q.age += dt;
        const B = S.sailing; if (B) { const s = Math.sin(B.yaw), c = Math.cos(B.yaw), X = q.x - B.x, Z = q.z - B.z, l = X * s + Z * c, o = X * c - Z * s, beam = B.wide * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(l) / B.long), 4)), .6) + .07; if (Math.abs(l) < B.long && Math.abs(o) < beam) { const w = (o < 0 ? -1 : 1) * beam - o; q.x += w * c; q.z -= w * s; } } }
      const gone = q.up < 0 ? 0 : clamp(q.age / 1.2) * clamp((q.life - q.age) / 2), o = i * 4, e = i * 3; at.array[o] = q.x; at.array[o + 1] = level + .006 + clamp(f?.h ?? 0, -.05, .05) * .5; at.array[o + 2] = q.z; at.array[o + 3] = q.k * gone; lay.array[e] = q.a; lay.array[e + 1] = clamp(q.tx, -.5, .5); lay.array[e + 2] = clamp(q.tz, -.5, .5); });
    set = true; at.needsUpdate = lay.needsUpdate = true; } };
}
