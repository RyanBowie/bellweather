// Things that hang, and what walks through them. Every quarter of a metre near the boat there is one strand that stands for all the leaves around it.
// It is pushed by whatever touches it, hangs on for a moment, then swings back. The leaves (greenery.js) read how far from a small texture.
import { half } from './fluid.js';
const WIDE = 6.5, LONG = 12, NX = 26, NZ = 48, D = .25;
export function makeBrush(E) {
  const n = NX * NZ, ox = new Float32Array(n), oz = new Float32Array(n), vx = new Float32Array(n), vz = new Float32Array(n), row = new Int32Array(NZ).fill(1e6), out = new Uint16Array(n * 4);
  const tex = new E.Layers(out, NX, NZ, 1); tex.type = 1016; tex.minFilter = tex.magFilter = 1006; tex.wrapT = 1000; tex.needsUpdate = true;
  const B = { uniforms: { brush: { value: tex }, brushAt: { value: 1e6 } }, stir: 0, was: [] };
  // bodies: [x, z, how wide, how hard it pushes]
  B.update = (dt, z, bodies) => {
    dt = Math.min(dt, .05); if (dt <= 0) return; const first = Math.floor((z - LONG / 2) / D); B.uniforms.brushAt.value = z; B.stir = 0;
    const go = bodies.map((b, i) => { const w = B.was[i] || b, f = Math.hypot(b[0] - w[0], b[1] - w[1]) > 2 ? 0 : 1 / dt; return [(b[0] - w[0]) * f, (b[1] - w[1]) * f]; }); B.was = bodies.map(b => [...b]);
    for (let q = 0; q < NZ; q++) {
      const r = first + q, j = ((r % NZ) + NZ) % NZ, Z = (r + .5) * D; if (row[j] !== r) { row[j] = r; for (let c = j * NX; c < j * NX + NX; c++) ox[c] = oz[c] = vx[c] = vz[c] = 0; }
      for (let i = 0; i < NX; i++) {
        const c = j * NX + i, X = (i + .5) * D - WIDE / 2; for (let s = 0; s < 2; s++) { const e = dt / 2; let ax = -7.2 * ox[c] - .80 * vx[c], az = -7.2 * oz[c] - .80 * vz[c];
          for (let b = 0; b < bodies.length; b++) { const [x, y, r0, hard] = bodies[b], dx = X + ox[c] - x, dz = Z + oz[c] - y, d2 = dx * dx + dz * dz; if (d2 > r0 * r0) continue; const d = Math.sqrt(d2) + 1e-4, in_ = (r0 - d) / r0, side = dx >= 0 ? 1 : -1; ax += (dx / d * .6 + side * .9) * in_ * 95 * hard; az += dz / d * in_ * 40 * hard; ax += (go[b][0] - vx[c]) * 5 * in_ * hard; az += (go[b][1] * .8 - vz[c]) * 9 * in_ * hard; B.stir += in_ * hard * dt; }
          vx[c] += ax * e; vz[c] += az * e; ox[c] += vx[c] * e; oz[c] += vz[c] * e; const l = Math.hypot(ox[c], oz[c]); if (l > 1.15) { ox[c] *= 1.15 / l; oz[c] *= 1.15 / l; vx[c] *= .7; vz[c] *= .7; } }
        out[c * 4] = half(ox[c]); out[c * 4 + 1] = half(oz[c]);
      }
    } tex.needsUpdate = true;
  };
  B.at = (x, z) => { const i = Math.floor((x + WIDE / 2) / D), j = ((Math.floor(z / D) % NZ) + NZ) % NZ; return i < 0 || i >= NX ? [0, 0] : [ox[j * NX + i], oz[j * NX + i]]; };
  return B;
}
// For a leaf's vertex shader. hang: nothing where the strand is tied, 1 at its tip. Pulled aside, a strand also lifts, and its leaves turn to lie along it.
export const BRUSHED = { declare: 'uniform highp sampler2DArray brush;uniform float brushAt;', move: `{float hang=pow(clamp((.78-(dye.a-.45)/.55)/.5,0.,1.),1.15),near=smoothstep(3.25,2.7,abs(at.x))*smoothstep(${(LONG / 2).toFixed(1)},${(LONG / 2 - .6).toFixed(1)},abs(at.z-brushAt));if(near>0.){vec2 o=textureLod(brush,vec3(at.x/${WIDE.toFixed(1)}+.5,at.z/${LONG.toFixed(1)},0.),0.).xy*near;vec3 v=w-at.xyz;w.xz+=o*(hang-v.y*.72);w.y+=dot(o,o)*.34*hang;}}` };
