// Hundreds of grown skyfish. Close to, they are fish; far off, they are lights.
// at(i, t, q) says where fish q.i would like to be; each one gets there in its own time.
import { skyfish } from './engine.js';
import { makeEmber } from './ember.js';
const hash = n => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
export function makeShoal(E, view, n, { scale = .27, near = 60 } = {}) {
  const mesh = skyfish(E, view, n), body = new E.Group(), F = [...Array(n)].map((_, i) => ({ i, a: hash(i), b: hash(i + .31), c: hash(i + .67), d: hash(i + .83), x: 0, y: 0, z: 0, yaw: 0, pitch: 0, k: .55 + .7 * hash(i + .5), size: scale * (.72 + .6 * hash(i + .19)), lit: 1, set: false }));
  const pos = new Float32Array(n * 4), P = new E.Per(pos, 4), g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', P); g.instanceCount = n; const glow = { value: 1 };
  const halo = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, glow }, side: E.bothSides, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 at;varying vec2 q;varying float A,D;void main(){q=position.xy;vec4 v=viewMatrix*vec4(at.xyz,1.);D=-v.z;A=at.w;v.xy+=position.xy*(.55+.026*D)*(.7+.3*at.w);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform float glow;varying vec2 q;varying float A,D;void main(){float l=dot(q,q),far=smoothstep(9.,34.,D),a=(exp(-l*4.5)*.42+far*exp(-l*34.)*1.1)*A*glow*smoothstep(1.,.7,l);if(a<.006)discard;gl_FragColor=vec4(mix(vec3(1.15,.55,.10),vec3(2.0,1.45,.62),far*exp(-l*24.)),a);}' })); halo.frustumCulled = false; halo.layers.set(1); halo.renderOrder = 42; view.scene.add(halo);
  const S = { mesh, halo, fish: F, glow, visible: true, hurry: 1, at: () => [0, -50, 0], light: null,
    update(t, dt) {
      mesh.visible = halo.visible = S.visible; if (!S.visible) return; const e = view.camera.position; F.forEach((f, i) => { const [x, y, z, face] = S.at(f, t), k = f.set ? 1 - Math.exp(-dt * f.k * S.hurry) : 1; f.set = true; const dx = (x - f.x) * k, dy = (y - f.y) * k, dz = (z - f.z) * k; f.x += dx; f.y += dy; f.z += dz; const v = Math.hypot(dx, dz) / Math.max(dt, .001); let to = v > .35 ? Math.atan2(dx, dz) : face ?? f.yaw; if (face !== undefined && v < 1.6) to = face; f.yaw += Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)) * (1 - Math.exp(-dt * 3.4)); f.pitch += (Math.max(-.7, Math.min(.7, dy / Math.max(dt, .001) * .16)) - f.pitch) * (1 - Math.exp(-dt * 3)); f.lit = S.light ? S.light(f, t) : 1;
        const far = Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z) > near; body.position.set(f.x, f.y + .03 * Math.sin(t * 2.1 + f.a * 40), f.z); body.rotation.set(.10 * Math.sin(t * 1.7 + f.b * 30), f.yaw - Math.PI / 2 + .10 * Math.sin(t * 3.4 + f.c * 30), f.pitch, 'YXZ'); body.scale.set(f.size * 1.18, f.size, f.size).multiplyScalar(far ? 0 : 1); body.updateMatrix(); mesh.setMatrixAt(i, body.matrix); pos.set([f.x, f.y, f.z, (.75 + .25 * Math.sin(t * 1.3 + f.d * 30)) * f.lit], i * 4); }); mesh.instanceMatrix.needsUpdate = true; P.needsUpdate = true; } };
  return S;
}
// Somebody in particular: his mother, his father, or himself a year on.
// They are built the way Ember is, only grown, and nobody has tied a bow on them. pale: how much lighter than he is.
export function makeKin(E, view, fx, list) {
  const all = list.map(([size, pale]) => Object.assign(makeEmber(E, view, fx), { size, ail: pale, bow: 0, visible: false, ground: -30, pool: 0, sparkle: .8 }));
  return { all, update(t, dt) { for (const k of all) { k.update(t, dt); if (k.visible) fx.dot(k.pos.x, k.pos.y, k.pos.z, k.size * 4.4, 0xff9a34, .05 * k.light, 0); } } };
}
