// Plants for the realistic look (engine/real.py): every leaf is a real size, hangs off a twig, and is dark until a lamp finds it.
// Where foliage.js builds one big drawn leaf, this builds a small spray of them, so a bush has depth and a ragged edge.
import { makeBrush, BRUSHED } from './brush.js';
const TOUCH = matchMedia('(pointer: coarse)').matches ? .5 : 1;
const hash = n => { const v = Math.sin(n * 127.1 + 11.3) * 43758.5453; return v - Math.floor(v); };
const mix = (a, b, k) => a + (b - a) * k, sq = c => [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(v => v * v);

// A shape is a few leaves on a twig: corners, which way each faces, and how far along its leaf each corner is.
// Built pointing up y, about one unit long.
function shape(list) { const P = [], N = [], T = [], I = []; for (const f of list) { const o = P.length / 3; for (const [x, y, z, nx, ny, nz, t] of f.v) { P.push(x, y, z); N.push(nx, ny, nz); T.push(t, f.q); } for (const i of f.i) I.push(o + i); } return { P, N, T, I }; }
// A flat outline, [x, y] from stalk to tip, folded along its rib and curled down, then set at a point facing a way.
function leaf(rim, { at = [0, 0, 0], out = 0, lift = .5, size = .3, fold = .25, droop = .2, q = .5, twist = 0 }) {
  const ca = Math.cos(out), sa = Math.sin(out), cl = Math.cos(lift), sl = Math.sin(lift), ct = Math.cos(twist), st = Math.sin(twist);
  const put = (x, y, z) => { const a = x * ct - z * st, b = x * st + z * ct, h = y * sl + b * cl, r = y * cl - b * sl; return [at[0] + (r * ca - a * sa) * size, at[1] + h * size, at[2] + (r * sa + a * ca) * size]; };
  const dir = (x, y, z) => { const a = put(x, y, z), b = put(0, 0, 0), d = a.map((v, i) => v - b[i]), l = Math.hypot(...d) || 1; return d.map(v => v / l); };
  const v = rim.map(([x, y]) => [...put(x, y, Math.abs(x) * fold - y * y * droop), ...dir(-Math.sign(x) * fold, droop * y * 1.6, 1), y]), i = [];
  return { v, i, q };
}
const fan = (rim, o) => { const f = leaf([[0, .34], ...rim], o); for (let k = 1; k < rim.length; k++) f.i.push(0, k, k + 1); return f; };
const kite = o => { const f = leaf([[0, 0], [.25, .45], [0, 1], [-.25, .45]], o); f.i.push(0, 1, 2, 0, 2, 3); return f; };
const OVAL = [[0, 0], [.21, .48], [0, 1], [-.21, .48], [0, 0]];
// Acer palmatum: five pointed fingers, cut deep.
const MAPLE = (() => { const r = [[0, 0]], A = [1.95, 1.02, 0, -1.02, -1.95], L = [.52, .84, 1, .84, .52], p = (b, l) => [Math.sin(b) * l, .26 + Math.cos(b) * l * .80]; A.forEach((a, i) => { r.push(p(a, L[i])); if (i < 4) r.push(p((a + A[i + 1]) / 2, .24)); }); r.push([0, 0]); return r; })();
const PETAL = [[0, 0], [.34, .55], [.12, 1], [-.12, 1], [-.34, .55], [0, 0]];
const SHAPES = {
  // Azalea and box: a whorl of small ovals at the end of a twig, a few more below.
  twig: () => shape([...Array(7)].map((_, i) => fan(OVAL, { at: [0, i < 5 ? .50 : .22, 0], out: i * 2.4, lift: i < 5 ? .35 + .5 * hash(i) : .25, size: .44 + .16 * hash(i + 4), q: hash(i + 9), twist: (hash(i + 2) - .5) * .8 }))),
  // Maple: leaves in pairs along a fine twig, held nearly level.
  maple: () => shape([...Array(6)].map((_, i) => fan(MAPLE, { at: [0, .12 + .15 * i, 0], out: (i % 2 ? 1 : -1) * 1.35 + 1.57 + (hash(i) - .5), lift: .25 - .5 * hash(i + 3), size: .33 + .12 * hash(i + 5), fold: .12, droop: .35, q: hash(i + 9), twist: (hash(i + 7) - .5) * .9 }))),
  // A broadleaf twig: nine leaves either side of an arching stem. The same thing in half the corners, for crowns overhead.
  spray: () => shape([...Array(9)].map((_, i) => kite({ at: [0, .08 + .10 * i - .004 * i * i, .012 * i * i], out: (i % 2 ? 1 : -1) * (1.15 - .05 * i) + 1.57 + (hash(i) - .5) * .5, lift: .18 - .55 * hash(i + 3), size: .30 + .12 * hash(i + 5), fold: .18, droop: .3, q: hash(i + 9), twist: (hash(i + 7) - .5) * 1.1 }))),
  // Willow: narrow leaves hanging along a length of whip. Ivy: one leaf flat to its wall.
  willow: () => shape([...Array(5)].map((_, i) => { const f = leaf([[0, 0], [.075, .40], [0, 1], [-.075, .40]], { at: [0, .18 * i, 0], out: i * 2.6, lift: .95 + .3 * hash(i), size: .62 + .2 * hash(i + 4), fold: .2, droop: .25, q: hash(i + 9) }); f.i.push(0, 1, 2, 0, 2, 3); return f; })),
  ivy: () => shape([fan([[0, 0], [.34, .10], [.50, .46], [.20, .52], [0, 1], [-.20, .52], [-.50, .46], [-.34, .10], [0, 0]], { lift: 0, size: 1, fold: .12, droop: .15, q: .5 })]),
  // Cherry: five petals to a flower, in a loose cluster.
  cherry: () => shape([...Array(9)].flatMap((_, k) => { const a = k * 2.4, r = .14 + .30 * hash(k), at = [Math.cos(a) * r, .28 + .62 * hash(k + 3), Math.sin(a) * r]; return [...Array(5)].map((_, i) => fan(PETAL, { at, out: i * 1.2566 + k, lift: .55 + .35 * hash(k + 6), size: .155, fold: .1, droop: -.2, q: hash(k + 9) })); })),
  // Aspidistra: one long arching blade. Fern: one frond.
  blade: () => { const v = [], i = []; for (let k = 0; k <= 9; k++) { const t = k / 9, w = .10 * Math.sin(Math.PI * Math.pow(t, .62)) + .004, y = Math.sin(t * 1.9) * .62, z = t * t * .66; for (const s of [-1, 0, 1]) v.push([s * w, y + Math.abs(s) * w * .32, z, s * -.3, .55, -.55 + t * .5, t]); if (k) for (const c of [0, 1]) { const a = (k - 1) * 3 + c, b = a + 3; i.push(a, a + 1, b, b, a + 1, b + 1); } } return shape([{ v, i, q: .5 }]); },
  fern: () => { const L = []; for (let k = 1; k < 15; k++) { const t = k / 15, y = Math.sin(t * 1.7) * .60, z = t * t * .70, w = .25 * Math.sin(Math.PI * Math.pow(t, .55)) + .02; for (const s of [-1, 1]) L.push({ q: hash(k + s), i: [0, 1, 2, 2, 1, 3], v: [[0, y - .012, z - .018, 0, .9, -.3, .1], [0, y + .016, z + .018, 0, .9, -.3, .1], [s * w * .6, y - .030 * t, z + .030, 0, .9, -.3, .6], [s * w, y - .055, z + .060, 0, .9, -.3, 1]] }); } return shape(L); },
  tuft: () => shape([...Array(6)].map((_, i) => { const a = i * 2.4, b = .25 + .65 * hash(i), w = .011, h = .55 + .45 * hash(i + 3), c = Math.cos(a), s = Math.sin(a), v = []; for (const t of [0, .5, 1]) { const r = b * t * t * h, k = w * (1 - t * .9); v.push([c * r - s * k, h * t * (1 - .2 * b * t), s * r + c * k, -c * .5, .8, -s * .5, t], [c * r + s * k, h * t * (1 - .2 * b * t), s * r - c * k, -c * .5, .8, -s * .5, t]); } return { v, i: [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5], q: hash(i + 9) }; })),
  // Clumps of grass: three or four dozen blades from one crown, arching out and over, with last year's lying dead round the foot.
  ...Object.fromEntries([0, 1, 2, 3].map(w => ['clump' + w, () => { const L = [], h = n => hash(n * 1.37 + w * 71); let k = 1; const blade = (a, r0, len, bend, wide, q, lay = 0) => { const v = [], i = [], c = Math.cos(a), s = Math.sin(a), tw = (h(k++) - .5) * 1.2, S = 4; for (let j = 0; j <= S; j++) { const t = j / S, out = r0 + len * (lay + bend * t) * t, y = len * (lay ? .10 * Math.sin(3.1 * t) : t * (1 - .46 * bend * t)), e = wide * (1 - t ** 1.7) * (.75 + .5 * Math.sin(2.6 * t)), sx = -Math.sin(a + tw * t), sz = Math.cos(a + tw * t); if (j === S) v.push([c * out, y, s * out, -c * .5, .85, -s * .5, t]); else for (const g of [-1, 1]) v.push([c * out + sx * e * g, y, s * out + sz * e * g, -c * (.35 + bend * t) + sx * g * .25, .75, -s * (.35 + bend * t) + sz * g * .25, t]); if (j && j < S) { const o = (j - 1) * 2; i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } i.push((S - 1) * 2, (S - 1) * 2 + 1, S * 2); L.push({ v, i, q }); };
    for (let j = 0; j < 34 + w * 3; j++) { const a = j * 2.39996 + h(k++) * .8, d = Math.sqrt(h(k++)); blade(a, .05 * d, .62 + .55 * h(k++) * (1 - .35 * d), .16 + .95 * d * h(k++) + .08, .0125 + .010 * h(k++), h(k++) < .13 ? 1.5 + h(k) * .4 : h(k++)); } for (let j = 0; j < 15; j++) blade(j * 2.4 + h(k++), .03, .32 + .34 * h(k++), 0, .010 + .006 * h(k++), 1.4 + .5 * h(k++), .85);
    if (w > 1) for (let j = 0; j < 3; j++) { const a = h(k++) * 6.28; blade(a, .02, 1.25 + .35 * h(k++), .22, .0040, 1.55); } return shape(L); }])),
  // A leaf that has come down and stuck to the wet stone.
  fallen: () => shape([fan(MAPLE, { lift: 0, size: 1, fold: .05, droop: .03, q: .5 })]),
};
const VERT = `#ifdef BRUSHED
${BRUSHED.declare}
#endif
attribute vec2 part;attribute vec4 at;attribute vec4 dir;attribute vec4 dye;uniform float clock;uniform highp sampler3D field;uniform vec3 catAt;uniform vec4 fish[2];varying vec3 P,N,L,C;varying vec3 how;
vec3 bulb(vec3 p){vec3 q=(p+vec3(32.,2.,32.))/vec3(112.,24.,72.),z=min(q,1.-q);if(min(z.x,min(z.y,z.z))<0.)return vec3(0.);vec4 f=textureLod(field,q,0.);return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*6.2;}
void main(){
  vec3 y=normalize(dir.xyz),x=normalize(cross(y,abs(y.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),z=cross(x,y);float c=cos(dir.w),s=sin(dir.w);mat3 m=mat3(x*c+z*s,y,z*c-x*s);
  vec3 w=at.xyz+m*position*at.w;N=m*normal;float lim=min(at.w,.5);
  w+=(vec3(.05,-.02,.03)*sin(clock*1.1+at.x*.7+at.z*.5)+vec3(.018,.012,.015)*sin(clock*2.7+dir.w*9.))*SWAY*lim*position.y;
  #ifdef BRUSHED
  ${BRUSHED.move}
  #endif
  #ifdef LOW
    vec2 off=w.xz-catAt.xz;w.xz+=normalize(off+1e-4)*smoothstep(.40,.10,length(off))*.10*position.y*step(abs(at.y-catAt.y),.8);
  #endif
  // Light is read once for each corner. That is plenty for something this small.
  vec3 k=vec3(1.),b=bulb(w);float l0=dot(b,k);vec3 g=vec3(dot(bulb(w+vec3(.45,0.,0.)),k),dot(bulb(w+vec3(0.,.45,0.)),k),dot(bulb(w+vec3(0.,0.,.45)),k))-l0;L=g/max(length(g),1e-4);
  for(int i=0;i<2;i++){vec3 v=fish[i].xyz-w;float d2=dot(v,v),e=fish[i].w/(d2+.10)*exp(-d2*.16);vec3 add=vec3(1.,.50,.15)*e;L=normalize(L*dot(b,k)+v/sqrt(d2)*dot(add,k)+1e-5);b+=add;}
  C=b;P=w;how=vec3(part,dye.a);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);TINT=dye.rgb;}`.replace('varying vec3 how;', 'varying vec3 how,TINT;');
const FRAG = `varying vec3 P,N,L,C;varying vec3 how,TINT;
void main(){
  vec3 eye=normalize(cameraPosition-P),n=normalize(N);if(dot(n,eye)<0.)n=-n;vec3 l=normalize(L+1e-4);float ao=how.z,d=distance(P,cameraPosition);
  vec3 al=TINT*(.72+.56*how.y)*(.78+.34*how.x);
  #ifdef BLADES
  al=how.y>1.2?vec3(.205,.150,.074)*(.45+.6*(how.y-1.))*(.8+.4*how.x):mix(vec3(.100,.088,.040),TINT*(.60+.85*how.y),smoothstep(.02,.34,how.x))*(.85+.45*how.x);ao*=mix(.22,1.,smoothstep(0.,.55,how.x));
  #endif
  float face=dot(n,l);
  // Lit from the front it is its own colour. Lit from behind, a thin leaf glows a little.
  vec3 c=al*C*(LYING+.95*max(0.,face))*ao+al*al.g*vec3(1.5,1.7,.5)*C*max(0.,-face)*THIN*ao;
  if(rain>0.)c+=al*mix(vec3(.062,.072,.088),vec3(.078,.102,.146),blueHour)*(.35+.65*max(0.,n.y))*ao;
  else{float vis=visibility(P,vec3(0.,1.,0.),0.),s=dot(n,sun);c+=al*skylight(n)*1.15*ao+al*sunlight()*vis*max(0.,s)*mix(.45,1.,ao)+al*al.g*sunlight()*vis*max(0.,-s)*THIN*vec3(3.4,3.8,1.3)*ao;}
  c+=al*shown(P,n)*ao*1.3;
  float wet=pow(max(0.,dot(n,normalize(eye+l))),26.);c+=C*wet*GLOSS*ao*(1.-smoothstep(3.,12.,d))*(.2+.8*pow(1.-max(0.,dot(eye,n)),2.));
  gl_FragColor=vec4(air(c,P),1.);}`;
function bound(E, pts, pad) { const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(pts.flat()), 3)); g.computeBoundingSphere(); g.boundingSphere.radius += pad; return g.boundingSphere; }
// list: { p: [x, y, z], d: [which way it grows], r: roll, k: size, c: [r, g, b] in light, ao }
function grow(E, view, kind, list, { sway = 1, thin = .5, gloss = .16, low = false, mirror = false, below = false, lying = .10, blades = false, chunk = 7, brush = null } = {}) {
  const G = (grow.shapes ||= {})[kind] ||= SHAPES[kind](), cells = new Map(), out = [];
  for (const q of list) { const k = Math.floor(q.p[0] / chunk) + ',' + Math.floor(q.p[2] / chunk); (cells.get(k) || cells.set(k, []).get(k)).push(q); }
  const mat = new E.Shader({ uniforms: brush ? { ...view.u, ...brush.uniforms } : view.u, side: E.bothSides, defines: { REAL: 1, ...(brush ? { BRUSHED: 1 } : {}), SWAY: sway.toFixed(2), THIN: thin.toFixed(2), GLOSS: gloss.toFixed(3), LYING: lying.toFixed(2), ...(low ? { LOW: 1 } : {}), ...(blades ? { BLADES: 1 } : {}) }, vertexShader: VERT, fragmentShader: E.common + FRAG });
  for (const L of cells.values()) {
    const g = new E.Many(), A = (n, a, s) => g.setAttribute(n, new E.Per(new Float32Array(a), s)); g.setAttribute('position', new E.Attribute(new Float32Array(G.P), 3)); g.setAttribute('normal', new E.Attribute(new Float32Array(G.N), 3)); g.setAttribute('part', new E.Attribute(new Float32Array(G.T), 2)); g.setIndex(G.I);
    A('at', L.flatMap(q => [...q.p, q.k]), 4); A('dir', L.flatMap(q => [...q.d, q.r]), 4); A('dye', L.flatMap(q => [...q.c, q.ao]), 4); g.instanceCount = L.length;
    g.boundingSphere = bound(E, L.map(q => q.p), Math.max(...L.map(q => q.k)) * 1.5 + .2); const m = new E.Mesh(g, mat); m.layers.set(1); if (mirror) m.layers.enable(3); if (below) m.layers.enable(5); view.scene.add(m);
    let x = 0, z = 0; for (const q of L) { x += q.p[0] / L.length; z += q.p[2] / L.length; } const r = Math.max(...L.map(q => Math.hypot(q.p[0] - x, q.p[2] - z))) + 1; out.push({ m, x, z, r });
  }
  return out;
}
// Inside a bush it is simply dark.
function hearts(E, view, balls, below) {
  const P = [], I = [], U = 9, W = 6; for (const { x, y, z, r, flat } of balls) { const o = P.length / 3; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * 6.2832, b = (j / W - .5) * 3.1416, k = r * (.66 + .10 * Math.sin(a * 3 + b * 4 + x * 7)); P.push(x + Math.cos(a) * Math.cos(b) * k, y + Math.sin(b) * k * flat, z + Math.sin(a) * Math.cos(b) * k); if (i < U && j < W) { const q = o + j * (U + 1) + i; I.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } } }
  if (!P.length) return; const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); g.setIndex(I);
  const m = new E.Mesh(g, new E.Shader({ uniforms: view.u, side: E.bothSides, defines: { REAL: 1 }, vertexShader: 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', fragmentShader: E.common + 'varying vec3 P;void main(){gl_FragColor=vec4(air(vec3(.0016,.0022,.0013)+(rain>0.?vec3(0.):skylight(vec3(0.,1.,0.))*vec3(.030,.040,.018))+bulbs(radiance(P))*vec3(.0035,.0045,.0015),P),1.);}' })); m.frustumCulled = false; m.layers.set(1); m.layers.enable(3); m.layers.enable(7); if (below) m.layers.enable(5); view.scene.add(m); return m;
}
// The drawn pots are thick and bright, and fat as a cat. They fold away to nothing, and slim ones stand in their places.
function clearPots(E, view, pots) {
  const seen = new Set(); view.scene.traverse(o => { const g = o.geometry, a = g?.attributes, p = a?.position, ix = g?.index; if (!p || !ix || !a.tint || !a.surface || seen.has(ix)) return; seen.add(ix); const inside = new Int16Array(p.count); let any = false;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let k = 0; k < pots.length; k++) { const q = pots[k].drawn || pots[k], R = .315 * q.k; if (Math.abs(x - q.x) < R && Math.abs(z - q.z) < R && y > q.y - .012 && y < q.y + .415 * q.k && Math.hypot(x - q.x, z - q.z) < R) { inside[i] = k + 1; any = true; break; } } }
    if (!any) return; const I = ix.array; for (let i = 0; i < I.length; i += 3) { const k = inside[I[i]]; if (k && inside[I[i + 1]] === k && inside[I[i + 2]] === k) I[i + 1] = I[i + 2] = I[i]; } ix.needsUpdate = true; });
}
const GREENS = [[.088, .165, .046], [.070, .140, .052], [.112, .172, .042], [.078, .152, .066]];
// Round crowns and bushes that a map lists for itself: { x, y, z, r, kind }. kind 0 leaves overhead, 1 a bush, 2 hydrangea, 3 blossom.
function crowns_(lobes, { rnd, rr, balls, oaks, cherry, bush, from }) {
  for (const L of lobes) {
    const { x, y, z, r, flat = .85, kind = 0 } = L, d = from(L), far = d > 22 ? 3.4 : d > 13 ? 2.3 : d > 6 ? 1.55 : 1.1;
    if (kind === 1) { bush(x, y, z, r, flat, GREENS[Math.floor(hash(x * 3.1 + z) * 4)], .066 * far, .85); continue; }
    if (kind === 2) { const n = Math.round(13 * TOUCH); for (let i = 0; i < n; i++) { const b = 1 - 1.5 * (i + .5) / n, a = i * 2.4, s = Math.sqrt(1 - b * b); cherry.push({ p: [x + Math.cos(a) * s * r * .9, y + b * r * .7, z + Math.sin(a) * s * r * .9], d: [Math.cos(a) * s, b + .5, Math.sin(a) * s], r: a, k: .062, c: [.15, .165, .30].map(v => v * rr(.7, 1.25)), ao: rr(.6, 1) }); } continue; }
    const pale = kind === 3, k = (pale ? .28 : .30) * far, n = Math.round(TOUCH * r * r * 12.57 * (pale ? .55 : .50) / (k * k)), [lo, hi] = L.crown || [y - r, y + r]; balls.push({ x, y, z, r: r * .92, flat });
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, b = rr(-1, 1), s = Math.sqrt(1 - b * b), lump = 1 + .16 * Math.sin(a * 3 + b * 4 + x * 9) + .10 * Math.sin(a * 5 - b * 8 + z * 7), deep = Math.pow(rnd(), 1.6), q = r * lump * (1.06 - .34 * deep) * (rnd() < .08 ? 1.16 : 1), Y = y + b * q * flat, up = Math.min(1, Math.max(0, (Y - lo) / (hi - lo + .01))), tone = rr(.6, 1.35);
      (pale ? cherry : oaks).push({ p: [x + Math.cos(a) * s * q, Y, z + Math.sin(a) * s * q], d: [Math.cos(a) * (s + .3), b * .5 + rr(-.45, .25), Math.sin(a) * (s + .3)], r: rnd() * 6.28, k: k * rr(.75, 1.25), c: (pale ? [.50, .41, .43] : [.062, .108, .028]).map(v => v * tone), ao: (1 - .7 * deep) * mix(.35, 1, up) }); }
  }
}
// Single leaves on hanging strands: [x, y, z, facing, size, how high in its strand, kind]. kind 5 is willow, the rest are ivy.
function strands(E, view, loose, more) {
  const W = [], I = []; loose.forEach(([x, y, z, a, size, up, kind], i) => {
    const t = mix(.65, 1.3, hash(i)), ao = mix(.45, 1, up);
    if (kind === 5) { if (i % 2 && TOUCH < 1) return; W.push({ p: [x, y, z], d: [.07 * Math.sin(a), -1, .07 * Math.cos(a)], r: a, k: size * 1.15, c: [.050, .082, .026].map(v => v * t), ao }); }
    else I.push({ p: [x + Math.cos(a) * .012, y, z + Math.sin(a) * .012], d: [Math.cos(a) * .36 + (hash(i + .3) - .5) * .5, -1, Math.sin(a) * .36 + (hash(i + .6) - .5) * .5], r: (hash(i + .9) - .5) * .9, k: size * .82, c: [.046, .088, .030].map(v => v * t), ao });
  });
  return [...grow(E, view, 'willow', W, { sway: .9, thin: .45, gloss: .06, ...more, brush: view.hanging ||= makeBrush(E) }), ...grow(E, view, 'ivy', I, { sway: .15, thin: .3, gloss: .20, ...more })];
}
// The same lists on their own, for maps that plant nothing with the building kit.
export function crowns(E, view, lobes, loose = [], more = {}) { return greenery({ ...E, planted: [] }, view, null, { extra: lobes, loose, ...more }); }
// Whole clumps, for where grass is looked at closely. list: [x, y, z, height]
export function sward(E, view, list, { greens = [[.072, .104, .028], [.096, .122, .032], [.058, .090, .026], [.118, .128, .040]] } = {}) {
  const K = [[], [], [], []]; list.forEach(([x, y, z, h], i) => { if (TOUCH < 1 && i % 2) return; const a = hash(i + .11) * 6.283, s = .10 * hash(i + .7); K[i % 4].push({ p: [x, y, z], d: [Math.cos(a) * s, 1, Math.sin(a) * s], r: hash(i + .3) * 6.283, k: h * mix(.95, 1.35, hash(i + .5)), c: greens[Math.floor(hash(i + .9) * 4)].map(v => v * mix(.75, 1.25, hash(i + .2))), ao: mix(.75, 1, hash(i + .6)) }); });
  return K.flatMap((L, w) => grow(E, view, 'clump' + w, L, { sway: .7, thin: .55, gloss: .05, low: true, lying: .42, blades: true }));
}
// Leaves that have come down, wherever a map says: [x, y, z]. They lie all ways round, and some have curled.
export function litter(E, view, list, { dyes = [[.30, .048, .018], [.36, .120, .024], [.15, .050, .022], [.40, .200, .045]], size = [.034, .068], kind = 'fallen' } = {}) {
  return grow(E, view, kind, list.map(([x, y, z], i) => { const a = hash(i * 1.7) * 6.283, curl = hash(i + .4) ** 3; return { p: [x, y + .006 + .012 * curl, z], d: [Math.cos(a), (hash(i + .8) - .4) * .5 * curl, Math.sin(a)], r: (hash(i + .6) - .5) * 1.3 * curl, k: mix(size[0], size[1], hash(i + .2)), c: dyes[Math.floor(hash(i + .9) * dyes.length)].map(v => v * mix(.55, 1.25, hash(i + .1))), ao: 1 }; }), { sway: 0, thin: .5, gloss: .22, low: true, lying: .55 });
}
// Ferns where a map says: [x, y, z, size, how many fronds, turned how far].
export function ferneries(E, view, list) {
  const out = []; list.forEach(([x, y, z, k, n, o], i) => { for (let j = 0; j < n; j++) { const a = o + j / n * 6.283 + (hash(i * 7 + j) - .5) * .5, t = mix(.6, 1.25, hash(i * 3 + j + .5)); out.push({ p: [x, y - .01, z], d: [Math.cos(a) * .12, 1, Math.sin(a) * .12], r: a, k: k * mix(1.05, 1.5, hash(i + j * 3)), c: [.040, .082, .020].map(v => v * t), ao: mix(.55, 1, hash(j + i * 1.7)) }); } });
  return grow(E, view, 'fern', out, { sway: .35, gloss: .08, low: true });
}
// Grass, blade by blade. Each is a few millimetres wide, bends the way its patch bends, and is dark at the foot.
// spots: [x, y, z, height, kind]. kind 0 grass, otherwise a small flower: 1 white, 2 yellow, 3 violet.
export function lawn(E, view, spots, slice = 7) {
  const rows = new Map(); spots.forEach((s, i) => { const k = Math.floor(s[2] / slice); (rows.get(k) || rows.set(k, []).get(k)).push([...s, i]); });
  if (spots.length > 20000) sward(E, view, spots.filter((s, i) => !s[4] && s[3] > .085 && hash(i * 1.31) < (spots.length > 120000 ? .016 : .030)).map(s => [s[0], s[1], s[2], s[3] * 1.15]));
  const defines = { REAL: 1 }, out = []; for (const [k, L] of rows) {
    const at = [], how = [], a2 = [], h2 = []; for (const [x, y, z, h, kind, i] of L) { if (!kind) { if (TOUCH < 1 && i % 2) continue; at.push(x, y, z); how.push(h * mix(.75, 1.25, hash(i + .1)), hash(i) * 6.283, hash(i + .3), hash(i + .7)); } else for (let p = 0; p < 5; p++) { a2.push(x, y + h * .9, z); h2.push(kind, p * 1.2566 + hash(i) * 3, .75 + .5 * hash(i + .4), hash(i + .8)); } }
    const geo = (corners, index, sets) => { const g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array(corners), 3)); g.setIndex(index); for (const [n, a, s] of sets) g.setAttribute(n, new E.Per(new Float32Array(a), s)); g.instanceCount = sets[0][1].length / sets[0][2]; g.boundingSphere = bound(E, L.map(q => [q[0], q[1], q[2]]), .5); return g; }, parts = [];
    if (at.length) { const m = new E.Mesh(geo([-1, 0, 0, 1, 0, 0, -.80, .42, 0, .80, .42, 0, -.46, .76, 0, .46, .76, 0, 0, 1, 0], [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6], [['at', at, 3], ['how', how, 4]]), new E.Shader({ uniforms: view.u, side: E.bothSides, defines, vertexShader: `attribute vec3 at;attribute vec4 how;uniform float clock;uniform vec3 catAt;uniform highp sampler3D field;uniform vec4 fish[2];varying vec3 P,N,C;varying vec2 how_;
      vec3 bulb(vec3 p){vec3 q=(p+vec3(32.,2.,32.))/vec3(112.,24.,72.),z=min(q,1.-q);if(min(z.x,min(z.y,z.z))<0.)return vec3(0.);vec4 f=textureLod(field,q,0.);return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*6.2;}
      void main(){float T=position.y,patch_=1.9*sin(at.x*1.3+sin(at.z*1.1)*2.)+1.3*sin(at.z*2.3+at.x*.7),a=mix(how.y,patch_,.55),bend=.30+1.05*how.z*how.z,gust=sin(clock*1.1+at.x*.55+at.z*.35)+.5*sin(clock*2.3+at.x*1.7+how.w*6.);
      vec2 lean=vec2(cos(a),sin(a))*bend*.85+vec2(.07,.03)*gust,off=at.xz-catAt.xz;float near=smoothstep(.55,.18,length(off))*step(abs(at.y-catAt.y),.9);lean+=normalize(off+1e-4)*near*1.4;
      float h=how.x*(1.-.45*near);vec3 side=vec3(-sin(a),0.,cos(a)),up=vec3(lean.x*h*2.*T,h*(1.-.60*T*bend),lean.y*h*2.*T);
      P=at+side*(.0016+.0115*how.x)*(.7+.6*how.w)*position.x+vec3(lean.x*h*T*T,h*T*(1.-.30*T*bend),lean.y*h*T*T);N=normalize(cross(side,up+vec3(0.,1e-4,0.)));
      C=bulb(at+vec3(0.,h,0.));for(int i=0;i<2;i++){vec3 v=fish[i].xyz-P;float d2=dot(v,v);C+=vec3(1.,.50,.15)*fish[i].w/(d2+.10)*exp(-d2*.16);}how_=vec2(T,how.w);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: `${E.common}varying vec3 P,N,C;varying vec2 how_;void main(){vec3 n=normalize(N),eye=normalize(cameraPosition-P);if(dot(n,eye)<0.)n=-n;float T=how_.x,S=how_.y,ao=.14+.86*T,vis=visibility(P,vec3(0.,1.,0.),0.),s=dot(n,sun);
        vec3 al=mix(vec3(.050,.078,.020),vec3(.098,.120,.032),fract(S*7.3));al=mix(al,vec3(.185,.145,.066),step(.86,S));al=mix(vec3(.040,.034,.018),al,smoothstep(.0,.55,T));al=mix(al,al*vec3(1.5,1.25,.9),smoothstep(.75,1.,T)*.5);
        vec3 c=al*(skylight(normalize(vec3(n.x*.5,.8,n.z*.5)))*1.1+C*(1.25+.55*abs(n.y))+sunlight()*vis*(.20+.80*max(0.,s)))*ao+al*al.g*sunlight()*vis*max(0.,-s)*vec3(4.,4.4,1.6)*ao;
        vec3 h=normalize(eye+sun);c+=sunlight()*vis*pow(max(0.,dot(n,h)),40.)*.010*T;gl_FragColor=vec4(air(c,P),1.);}` })); m.layers.set(1); view.scene.add(m); parts.push(m); }
    if (a2.length) { const m = new E.Mesh(geo([0, 0, 0, -.45, .15, .55, .45, .15, .55, 0, .10, 1], [0, 1, 2, 2, 1, 3], [['at', a2, 3], ['how', h2, 4]]), new E.Shader({ uniforms: view.u, side: E.bothSides, defines, vertexShader: `attribute vec3 at;attribute vec4 how;uniform float clock;varying vec3 P;varying float K,T;void main(){K=how.x;T=position.z;float a=how.y,s=(K>2.5?.0125:.0145)*how.z;vec3 q=position*s;P=at+vec3(cos(a)*q.x+sin(a)*q.z,q.y*(K>2.5?2.2:1.),-sin(a)*q.x+cos(a)*q.z);P.xz+=.014*sin(clock*1.1+at.x*.55+at.z*.35);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: `${E.common}varying vec3 P;varying float K,T;void main(){vec3 al=K<1.5?vec3(.62,.62,.60):K<2.5?vec3(.58,.40,.05):vec3(.22,.16,.40);al=mix(K<1.5?vec3(.50,.34,.05):al*.6,al,smoothstep(.12,.32,T));gl_FragColor=vec4(air(al*(skylight(vec3(0.,1.,0.))+bulbs(radiance(P))*.6+sunlight()*.55*visibility(P,vec3(0.,1.,0.),0.)),P),1.);}` })); m.layers.set(1); view.scene.add(m); parts.push(m); }
    out.push({ z: (k + .5) * slice, parts });
  }
  return { update(eye) { for (const r of out) { const v = Math.abs(r.z - eye.z) < 30; for (const p of r.parts) p.visible = v; } } };
}
// Everything the building kit planted, grown again. from(p): how near anyone gets to it.
export function greenery(E, view, kit, { from = () => 5, seams = [], fallen = [], extra = [], loose = [], willow = () => false, below = false, again = true, broad = !kit } = {}) {
  let n = 1; const rnd = () => hash(n++), rr = (a, b) => mix(a, b, rnd()), twigs = [], maples = [], oaks = [], cherry = [], blades = [], ferns = [], balls = [], groups = [], pots = [];
  const bush = (x, y, z, r, flat, c, leafy, dense = 1) => {
    // Points scattered through the outer part of a lumpy ball; the deeper in, the darker.
    const count = Math.round(TOUCH * dense * 3.6 * r * r * 12.57 * Math.max(.6, flat) / (leafy * leafy) * .30); balls.push({ x, y, z, r, flat });
    for (let i = 0; i < count; i++) { const b = 1 - 1.75 * (i + .5) / count, a = i * 2.39996 + x * 3, s = Math.sqrt(1 - b * b), lump = 1 + .15 * Math.sin(a * 2.3 + b * 4 + x * 9) + .10 * Math.sin(a * 5.1 - b * 7 + z * 7), deep = Math.pow(rnd(), 1.7), q = r * lump * (1.02 - .30 * deep) * (rnd() < .07 ? 1.13 : 1); const d = [Math.cos(a) * s + rr(-.45, .45), b + .45 + rr(-.3, .3), Math.sin(a) * s + rr(-.45, .45)];
      const Y = y + b * q * flat, tone = rr(.70, 1.35); twigs.push({ p: [x + Math.cos(a) * s * q, Y, z + Math.sin(a) * s * q], d, r: rnd() * 6.28, k: leafy * rr(.75, 1.25), c: c.map(v => v * tone), ao: (1 - .78 * deep) * mix(.30, 1, Math.min(1, Math.max(0, (b + .75) / 1.2))) }); } };
  for (const q of E.planted) {
    const d = from(q.p); if (d > 60) continue; const far = d > 30 ? 4.6 : d > 16 ? 2.9 : d > 9 ? 2 : d > 5 ? 1.3 : 1;
    if (q.tree) { if (!q.ends.length) continue; const pale = q.kind === 3 || q.kind === 2, red = q.kind === 4, ys = q.ends.map(e => e[0].y), lo = Math.min(...ys), hi = Math.max(...ys), c = pale ? [.50, .41, .43] : red ? [.33, .050, .022] : [.085, .145, .036];
      for (const [p, r0] of q.ends) { const R = Math.max(.42, r0 * 1.30), m = Math.round(TOUCH * (pale ? 52 : 46) * R * R * 2.3 / (far * far)); for (let i = 0; i < m; i++) { // flat pads of leaves, one above another, with the dark between them
          const a = rnd() * 6.283, s = Math.sqrt(rnd()) * R * (1 + .18 * Math.sin(a * 3 + p.x)), h = rr(-1, 1), y = p.y + h * R * (pale ? .42 : .26) - s * s * .20 / R, up = (y - lo) / (hi - lo + .01), tone = rr(.60, 1.30), e = { p: [p.x + Math.cos(a) * s, y, p.z + Math.sin(a) * s], d: [Math.cos(a), rr(-.28, .34), Math.sin(a)], r: pale ? rnd() * 6.28 : rr(-.45, .45), k: (pale ? .28 : .31) * far * rr(.75, 1.25), c: red && rnd() < .16 ? [.42, .135, .028] : c.map(v => v * tone), ao: mix(.38, 1, Math.min(1, s / R)) * mix(.55, 1, (h + 1) / 2) * mix(.6, 1, up) }; const plain = broad && !pale && !red; if (plain) { e.d[1] = willow(q) ? -.9 : rr(-.45, .30); e.r = rnd() * 6.28; } (pale ? cherry : plain ? oaks : maples).push(e); } }
      if (broad && !pale && !red) balls.push({ x: q.p.x, y: lo + (hi - lo) * .55, z: q.p.z, r: q.s * .17, flat: .7 });
    } else if (q.o) { const k = q.s / .681, pot = p => ({ x: p.x, y: p.y - .33 * k, z: p.z, k, d }); pots.push({ ...pot(q.p), drawn: q.drawn && pot(q.drawn) }); }
    else if (q.s > .5) { const c = GREENS[Math.floor(hash(q.p.x * 3.1 + q.p.z) * 4)], k = q.s * .29, m = 4; for (let j = 0; j < m; j++) { const a = j * 2.4 + q.p.x; bush(q.p.x + Math.cos(a) * k * .74, q.p.y + k * (.62 + .30 * hash(j + q.p.z)), q.p.z + Math.sin(a) * k * .74, k * (.78 + .36 * hash(j + q.p.x)), .88, c, .062 * far); } }
  }
  crowns_(extra, { rnd, rr, balls, oaks, cherry, bush, from });
  // ---- pots: old stoneware and terracotta, thin at the lip, each with something that would really be growing in it
  const near = pots.filter(p => p.d < 16); if (near.length) clearPots(E, view, pots); const pen = near.length && new E.Shapes(), T = E.kit.textures, CLAY = [0x5b3526, 0x34322f, 0x2a3138, 0x4a3a2c, 0x23292a];
  near.forEach((p, i) => {
    const s = p.k * .92, w = .165 * s * rr(.9, 1.08), h = .285 * s * rr(.85, 1.2), c = CLAY[Math.floor(hash(p.x * 7.7 + p.z * 3.1) * 5)], y = p.y, round = hash(p.z * 5.3) < .5;
    pen.lathe(p.x, y, p.z, (round ? [[0, .001], [0, w * .62], [h * .10, w * .74], [h * .45, w * 1.06], [h * .80, w * 1.10], [h * .94, w * 1.02], [h, w * 1.06], [h * 1.01, w * 1.02], [h * .97, w * .94], [h * .84, w * .92], [h * .84, .001]] : [[0, .001], [0, w * .68], [h * .02, w * .71], [h * .80, w * .98], [h * .81, w * 1.06], [h * .985, w * 1.09], [h, w * 1.07], [h * .985, w * .99], [h * .86, w * .95], [h * .86, .001]]), c, T.stone, 30);
    const top = y + h * .84, kind = Math.floor(hash(p.x * 1.9 + p.z * 4.7) * 4), g = GREENS[i % 4];
    if (kind === 0) for (let j = 0; j < 17; j++) { const a = j * 2.4, e = rr(.02, .5) * w; blades.push({ p: [p.x + Math.cos(a) * e, top - .01, p.z + Math.sin(a) * e], d: [Math.cos(a) * .18, 1, Math.sin(a) * .18], r: a + rr(-.4, .4), k: rr(.34, .58) * s, c: [.020, .050, .018].map(v => v * rr(.7, 1.3)), ao: rr(.55, 1) }); }
    else if (kind === 1) for (let j = 0; j < 24; j++) { const a = j * 2.4; ferns.push({ p: [p.x, top - .01, p.z], d: [Math.cos(a) * .1, 1, Math.sin(a) * .1], r: a + rr(-.3, .3), k: rr(.30, .52) * s, c: [.034, .075, .018].map(v => v * rr(.7, 1.25)), ao: rr(.5, 1) }); }
    else if (kind === 2) { bush(p.x, top + .13 * s, p.z, .17 * s, .9, g, .048, .9); bush(p.x + .07 * s, top + .24 * s, p.z - .03 * s, .115 * s, .9, g, .048, .9); }
    else { bush(p.x, top + .12 * s, p.z, .18 * s, .8, g, .066, .7); for (let j = 0; j < 11; j++) { const a = j * 2.4, e = .155 * s * Math.sqrt((j + .5) / 11); cherry.push({ p: [p.x + Math.cos(a) * e, top + (.27 - .5 * e) * s, p.z + Math.sin(a) * e], d: [Math.cos(a) * .4, 1, Math.sin(a) * .4], r: a, k: .105 * s, c: [.20, .21, .33].map(v => v * rr(.8, 1.2)), ao: rr(.7, 1) }); } }
  });
  if (pen) { const o = pen.finish(view.material); o.traverse(c => c.layers.set(1)); view.scene.add(o); } void kit;
  const core = hearts(E, view, balls, below), L = { below };
  groups.push(...grow(E, view, 'spray', oaks, { thin: .8, gloss: .08, ...L }), ...strands(E, view, loose, L), ...grow(E, view, 'twig', twigs, { sway: .5, thin: .4, ...L }), ...grow(E, view, 'maple', maples, { thin: .9, gloss: .10, ...L }), ...grow(E, view, 'cherry', cherry, { sway: .6, thin: .5, gloss: .03, ...L }), ...grow(E, view, 'blade', blades, { sway: .25, gloss: .22 }), ...grow(E, view, 'fern', ferns, { sway: .35, gloss: .10 }));
  // ---- what grows in the joints at the foot of a wall, and what has blown down
  const tufts = seams.map(([x, y, z, h]) => ({ p: [x, y, z], d: [rr(-.25, .25), 1, rr(-.25, .25)], r: rnd() * 6.28, k: h * rr(.55, 1), c: [.032, .058, .016].map(v => v * rr(.55, 1.3)), ao: rr(.45, .9) }));
  groups.push(...grow(E, view, 'tuft', tufts, { sway: .8, gloss: .08, low: true }));
  groups.push(...grow(E, view, 'fallen', fallen.map(([x, y, z]) => ({ p: [x, y + .006, z], d: (a => [Math.cos(a), .04, Math.sin(a)])(rnd() * 6.283), r: 0, k: rr(.035, .060), c: [[.085, .018, .009], [.070, .034, .010], [.040, .016, .010]][Math.floor(rnd() * 3)], ao: 1 })), { sway: 0, gloss: .30, low: true }));
  if (again) view.recast();
  const shown = groups.map(g => g.m), ctl = { get visible() { return this.on !== false; }, set visible(v) { this.on = v; for (const m of shown) m.visible = v; } };
  return { mesh: ctl, core: core || {}, leaves: 0, counts: { twigs: twigs.length, maples: maples.length, cherry: cherry.length, pots: near.length, tufts: tufts.length }, update(eye, aim) { const fx = aim.x - eye.x, fz = aim.z - eye.z, l = Math.hypot(fx, fz) || 1; for (const g of groups) { const dx = g.x - eye.x, dz = g.z - eye.z, on = (dx * fx + dz * fz) / l > -g.r - 5 && Math.hypot(dx, dz) < 64 + g.r; if (g.m.visible !== on) g.m.visible = on; } } };
}
// A drift of fallen leaves, in place of a drawn heap. It comes and goes with the heap, which still belongs to its game.
export function drift(E, view, heap) {
  const L = [], { x, y, z } = heap.position; heap.traverse(o => { if (o.isMesh) o.layers.disableAll(); });
  for (let i = 0; i < 420; i++) { const a = i * 2.39996, r = .50 * Math.pow((i + .5) / 420, .62) * (1 + .22 * Math.sin(a * 3)), h = .15 * Math.pow(Math.max(0, 1 - r / .50), .8), up = hash(i + 5); L.push({ p: [x + r * Math.cos(a), y + .008 + h * (.35 + .65 * up), z + r * Math.sin(a) * .85], d: [Math.cos(a + up) * .9, (hash(i) - .5) * .8, Math.sin(a + up) * .9], r: (hash(i + 2) - .5) * 1.7 + 1.5708, k: mix(.065, .105, hash(i + 3)), c: [[.24, .040, .018], [.30, .095, .022], [.12, .045, .020], [.34, .165, .035]][Math.floor(hash(i + 7) * 4)].map(v => v * mix(.6, 1.15, up)), ao: mix(.35, 1, up) }); }
  for (const g of grow(E, view, 'fallen', L, { sway: 0, thin: .3, gloss: .25, chunk: 99 })) { g.m.frustumCulled = false; /* its leaves are already in the world's own measure, so the heap's place must not be counted twice */ heap.add(g.m); }
}
