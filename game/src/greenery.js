// Plants for the realistic look (engine/real.py): every leaf is a real size, hangs off a twig, and is dark until a lamp finds it.
// Where foliage.js builds one big drawn leaf, this builds a small spray of them, so a bush has depth and a ragged edge.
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
const OVAL = [[0, 0], [.21, .48], [0, 1], [-.21, .48], [0, 0]];
// Acer palmatum: five pointed fingers, cut deep.
const MAPLE = (() => { const r = [[0, 0]], A = [1.95, 1.02, 0, -1.02, -1.95], L = [.52, .84, 1, .84, .52], p = (b, l) => [Math.sin(b) * l, .26 + Math.cos(b) * l * .80]; A.forEach((a, i) => { r.push(p(a, L[i])); if (i < 4) r.push(p((a + A[i + 1]) / 2, .24)); }); r.push([0, 0]); return r; })();
const PETAL = [[0, 0], [.34, .55], [.12, 1], [-.12, 1], [-.34, .55], [0, 0]];
const SHAPES = {
  // Azalea and box: a whorl of small ovals at the end of a twig, a few more below.
  twig: () => shape([...Array(7)].map((_, i) => fan(OVAL, { at: [0, i < 5 ? .50 : .22, 0], out: i * 2.4, lift: i < 5 ? .35 + .5 * hash(i) : .25, size: .44 + .16 * hash(i + 4), q: hash(i + 9), twist: (hash(i + 2) - .5) * .8 }))),
  // Maple: leaves in pairs along a fine twig, held nearly level.
  maple: () => shape([...Array(6)].map((_, i) => fan(MAPLE, { at: [0, .12 + .15 * i, 0], out: (i % 2 ? 1 : -1) * 1.35 + 1.57 + (hash(i) - .5), lift: .25 - .5 * hash(i + 3), size: .33 + .12 * hash(i + 5), fold: .12, droop: .35, q: hash(i + 9), twist: (hash(i + 7) - .5) * .9 }))),
  // Cherry: five petals to a flower, in a loose cluster.
  cherry: () => shape([...Array(9)].flatMap((_, k) => { const a = k * 2.4, r = .14 + .30 * hash(k), at = [Math.cos(a) * r, .28 + .62 * hash(k + 3), Math.sin(a) * r]; return [...Array(5)].map((_, i) => fan(PETAL, { at, out: i * 1.2566 + k, lift: .55 + .35 * hash(k + 6), size: .155, fold: .1, droop: -.2, q: hash(k + 9) })); })),
  // Aspidistra: one long arching blade. Fern: one frond.
  blade: () => { const v = [], i = []; for (let k = 0; k <= 9; k++) { const t = k / 9, w = .10 * Math.sin(Math.PI * Math.pow(t, .62)) + .004, y = Math.sin(t * 1.9) * .62, z = t * t * .66; for (const s of [-1, 0, 1]) v.push([s * w, y + Math.abs(s) * w * .32, z, s * -.3, .55, -.55 + t * .5, t]); if (k) for (const c of [0, 1]) { const a = (k - 1) * 3 + c, b = a + 3; i.push(a, a + 1, b, b, a + 1, b + 1); } } return shape([{ v, i, q: .5 }]); },
  fern: () => { const L = []; for (let k = 1; k < 15; k++) { const t = k / 15, y = Math.sin(t * 1.7) * .60, z = t * t * .70, w = .25 * Math.sin(Math.PI * Math.pow(t, .55)) + .02; for (const s of [-1, 1]) L.push({ q: hash(k + s), i: [0, 1, 2, 2, 1, 3], v: [[0, y - .012, z - .018, 0, .9, -.3, .1], [0, y + .016, z + .018, 0, .9, -.3, .1], [s * w * .6, y - .030 * t, z + .030, 0, .9, -.3, .6], [s * w, y - .055, z + .060, 0, .9, -.3, 1]] }); } return shape(L); },
  tuft: () => shape([...Array(6)].map((_, i) => { const a = i * 2.4, b = .25 + .65 * hash(i), w = .011, h = .55 + .45 * hash(i + 3), c = Math.cos(a), s = Math.sin(a), v = []; for (const t of [0, .5, 1]) { const r = b * t * t * h, k = w * (1 - t * .9); v.push([c * r - s * k, h * t * (1 - .2 * b * t), s * r + c * k, -c * .5, .8, -s * .5, t], [c * r + s * k, h * t * (1 - .2 * b * t), s * r - c * k, -c * .5, .8, -s * .5, t]); } return { v, i: [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5], q: hash(i + 9) }; })),
  // A leaf that has come down and stuck to the wet stone.
  fallen: () => shape([fan(MAPLE, { lift: 0, size: 1, fold: .05, droop: .03, q: .5 })]),
};
const VERT = `attribute vec2 part;attribute vec4 at;attribute vec4 dir;attribute vec4 dye;uniform float clock;uniform highp sampler3D field;uniform vec3 catAt;uniform vec4 fish[2];varying vec3 P,N,L,C;varying vec3 how;
vec3 bulb(vec3 p){vec3 q=(p+vec3(32.,2.,32.))/vec3(112.,24.,72.);vec4 f=textureLod(field,q,0.);return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*6.2;}
void main(){
  vec3 y=normalize(dir.xyz),x=normalize(cross(y,abs(y.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.))),z=cross(x,y);float c=cos(dir.w),s=sin(dir.w);mat3 m=mat3(x*c+z*s,y,z*c-x*s);
  vec3 w=at.xyz+m*position*at.w;N=m*normal;float lim=min(at.w,.5);
  w+=(vec3(.05,-.02,.03)*sin(clock*1.1+at.x*.7+at.z*.5)+vec3(.018,.012,.015)*sin(clock*2.7+dir.w*9.))*SWAY*lim*position.y;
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
  vec3 al=TINT*(.72+.56*how.y)*(.78+.34*how.x);float face=dot(n,l);
  // Lit from the front it is its own colour. Lit from behind, a thin leaf glows a little.
  vec3 c=al*C*(.10+.95*max(0.,face))*ao+al*al.g*vec3(1.5,1.7,.5)*C*max(0.,-face)*THIN*ao;
  c+=al*mix(vec3(.062,.072,.088),vec3(.078,.102,.146),blueHour)*(.35+.65*max(0.,n.y))*ao;
  float wet=pow(max(0.,dot(n,normalize(eye+l))),26.);c+=C*wet*GLOSS*ao*(1.-smoothstep(3.,12.,d))*(.2+.8*pow(1.-max(0.,dot(eye,n)),2.));
  gl_FragColor=vec4(air(c,P),1.);}`;
// list: { p: [x, y, z], d: [which way it grows], r: roll, k: size, c: [r, g, b] in light, ao }
function grow(E, view, kind, list, { sway = 1, thin = .5, gloss = .16, low = false, mirror = false, chunk = 7 } = {}) {
  const G = (grow.shapes ||= {})[kind] ||= SHAPES[kind](), cells = new Map(), out = [];
  for (const q of list) { const k = Math.floor(q.p[0] / chunk) + ',' + Math.floor(q.p[2] / chunk); (cells.get(k) || cells.set(k, []).get(k)).push(q); }
  const mat = new E.Shader({ uniforms: view.u, side: E.bothSides, defines: { REAL: 1, SWAY: sway.toFixed(2), THIN: thin.toFixed(2), GLOSS: gloss.toFixed(3), ...(low ? { LOW: 1 } : {}) }, vertexShader: VERT, fragmentShader: E.common + FRAG });
  for (const L of cells.values()) {
    const g = new E.Many(), A = (n, a, s) => g.setAttribute(n, new E.Per(new Float32Array(a), s)); g.setAttribute('position', new E.Attribute(new Float32Array(G.P), 3)); g.setAttribute('normal', new E.Attribute(new Float32Array(G.N), 3)); g.setAttribute('part', new E.Attribute(new Float32Array(G.T), 2)); g.setIndex(G.I);
    A('at', L.flatMap(q => [...q.p, q.k]), 4); A('dir', L.flatMap(q => [...q.d, q.r]), 4); A('dye', L.flatMap(q => [...q.c, q.ao]), 4); g.instanceCount = L.length;
    const m = new E.Mesh(g, mat); m.frustumCulled = false; m.layers.set(1); if (mirror) m.layers.enable(3); view.scene.add(m);
    let x = 0, z = 0; for (const q of L) { x += q.p[0] / L.length; z += q.p[2] / L.length; } const r = Math.max(...L.map(q => Math.hypot(q.p[0] - x, q.p[2] - z))) + 1; out.push({ m, x, z, r });
  }
  return out;
}
// Inside a bush it is simply dark.
function hearts(E, view, balls) {
  const P = [], I = [], U = 9, W = 6; for (const { x, y, z, r, flat } of balls) { const o = P.length / 3; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * 6.2832, b = (j / W - .5) * 3.1416, k = r * (.66 + .10 * Math.sin(a * 3 + b * 4 + x * 7)); P.push(x + Math.cos(a) * Math.cos(b) * k, y + Math.sin(b) * k * flat, z + Math.sin(a) * Math.cos(b) * k); if (i < U && j < W) { const q = o + j * (U + 1) + i; I.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } } }
  if (!P.length) return; const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); g.setIndex(I);
  const m = new E.Mesh(g, new E.Shader({ uniforms: view.u, side: E.bothSides, defines: { REAL: 1 }, vertexShader: 'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', fragmentShader: E.common + 'varying vec3 P;void main(){gl_FragColor=vec4(air(vec3(.0016,.0022,.0013)+bulbs(radiance(P))*vec3(.0035,.0045,.0015),P),1.);}' })); m.frustumCulled = false; m.layers.set(1); m.layers.enable(3); m.layers.enable(7); view.scene.add(m);
}
// The drawn pots are thick and bright, and fat as a cat. They fold away to nothing, and slim ones stand in their places.
function clearPots(E, view, pots) {
  const seen = new Set(); view.scene.traverse(o => { const g = o.geometry, a = g?.attributes, p = a?.position, ix = g?.index; if (!p || !ix || !a.tint || !a.surface || seen.has(ix)) return; seen.add(ix); const inside = new Int16Array(p.count); let any = false;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let k = 0; k < pots.length; k++) { const q = pots[k], R = .315 * q.k; if (Math.abs(x - q.x) < R && Math.abs(z - q.z) < R && y > q.y - .012 && y < q.y + .415 * q.k && Math.hypot(x - q.x, z - q.z) < R) { inside[i] = k + 1; any = true; break; } } }
    if (!any) return; const I = ix.array; for (let i = 0; i < I.length; i += 3) { const k = inside[I[i]]; if (k && inside[I[i + 1]] === k && inside[I[i + 2]] === k) I[i + 1] = I[i + 2] = I[i]; } ix.needsUpdate = true; });
}
const GREENS = [[.088, .165, .046], [.070, .140, .052], [.112, .172, .042], [.078, .152, .066]];
// Everything the building kit planted, grown again. from(p): how near anyone gets to it.
export function greenery(E, view, kit, { from = () => 5, seams = [], fallen = [] } = {}) {
  let n = 1; const rnd = () => hash(n++), rr = (a, b) => mix(a, b, rnd()), twigs = [], maples = [], cherry = [], blades = [], ferns = [], balls = [], groups = [], pots = [];
  const bush = (x, y, z, r, flat, c, leafy, dense = 1) => {
    // Points scattered through the outer part of a lumpy ball; the deeper in, the darker.
    const count = Math.round(TOUCH * dense * 3.6 * r * r * 12.57 * Math.max(.6, flat) / (leafy * leafy) * .30); balls.push({ x, y, z, r, flat });
    for (let i = 0; i < count; i++) { const b = 1 - 1.75 * (i + .5) / count, a = i * 2.39996 + x * 3, s = Math.sqrt(1 - b * b), lump = 1 + .15 * Math.sin(a * 2.3 + b * 4 + x * 9) + .10 * Math.sin(a * 5.1 - b * 7 + z * 7), deep = Math.pow(rnd(), 1.7), q = r * lump * (1.02 - .30 * deep) * (rnd() < .07 ? 1.13 : 1); const d = [Math.cos(a) * s + rr(-.45, .45), b + .45 + rr(-.3, .3), Math.sin(a) * s + rr(-.45, .45)];
      const Y = y + b * q * flat, tone = rr(.70, 1.35); twigs.push({ p: [x + Math.cos(a) * s * q, Y, z + Math.sin(a) * s * q], d, r: rnd() * 6.28, k: leafy * rr(.75, 1.25), c: c.map(v => v * tone), ao: (1 - .78 * deep) * mix(.30, 1, Math.min(1, Math.max(0, (b + .75) / 1.2))) }); } };
  for (const q of E.planted) {
    const d = from(q.p); if (d > 60) continue; const far = d > 30 ? 4.6 : d > 16 ? 2.9 : d > 9 ? 2 : d > 5 ? 1.3 : 1;
    if (q.tree) { if (!q.ends.length) continue; const pale = q.kind === 3 || q.kind === 2, red = q.kind === 4, ys = q.ends.map(e => e[0].y), lo = Math.min(...ys), hi = Math.max(...ys), c = pale ? [.50, .41, .43] : red ? [.33, .050, .022] : [.085, .145, .036];
      for (const [p, r0] of q.ends) { const R = Math.max(.42, r0 * 1.30), m = Math.round(TOUCH * (pale ? 52 : 46) * R * R * 2.3 / (far * far)); for (let i = 0; i < m; i++) { // flat pads of leaves, one above another, with the dark between them
          const a = rnd() * 6.283, s = Math.sqrt(rnd()) * R * (1 + .18 * Math.sin(a * 3 + p.x)), h = rr(-1, 1), y = p.y + h * R * (pale ? .42 : .26) - s * s * .20 / R, up = (y - lo) / (hi - lo + .01), tone = rr(.60, 1.30), e = { p: [p.x + Math.cos(a) * s, y, p.z + Math.sin(a) * s], d: [Math.cos(a), rr(-.28, .34), Math.sin(a)], r: pale ? rnd() * 6.28 : rr(-.45, .45), k: (pale ? .28 : .31) * far * rr(.75, 1.25), c: red && rnd() < .16 ? [.42, .135, .028] : c.map(v => v * tone), ao: mix(.38, 1, Math.min(1, s / R)) * mix(.55, 1, (h + 1) / 2) * mix(.6, 1, up) }; (pale ? cherry : maples).push(e); } }
    } else if (q.o) pots.push({ x: q.p.x, y: q.p.y - .33 * q.s / .681, z: q.p.z, k: q.s / .681, d });
    else if (q.s > .5) { const c = GREENS[Math.floor(hash(q.p.x * 3.1 + q.p.z) * 4)], k = q.s * .29, m = 4; for (let j = 0; j < m; j++) { const a = j * 2.4 + q.p.x; bush(q.p.x + Math.cos(a) * k * .74, q.p.y + k * (.62 + .30 * hash(j + q.p.z)), q.p.z + Math.sin(a) * k * .74, k * (.78 + .36 * hash(j + q.p.x)), .88, c, .062 * far); } }
  }
  // ---- pots: old stoneware and terracotta, thin at the lip, each with something that would really be growing in it
  const near = pots.filter(p => p.d < 16); clearPots(E, view, pots); const pen = near.length && kit.pen(), T = E.kit.textures, CLAY = [0x5b3526, 0x34322f, 0x2a3138, 0x4a3a2c, 0x23292a];
  near.forEach((p, i) => {
    const s = p.k * .92, w = .165 * s * rr(.9, 1.08), h = .285 * s * rr(.85, 1.2), c = CLAY[Math.floor(hash(p.x * 7.7 + p.z * 3.1) * 5)], y = p.y, round = hash(p.z * 5.3) < .5;
    pen.lathe(p.x, y, p.z, (round ? [[0, .001], [0, w * .62], [h * .10, w * .74], [h * .45, w * 1.06], [h * .80, w * 1.10], [h * .94, w * 1.02], [h, w * 1.06], [h * 1.01, w * 1.02], [h * .97, w * .94], [h * .84, w * .92], [h * .84, .001]] : [[0, .001], [0, w * .68], [h * .02, w * .71], [h * .80, w * .98], [h * .81, w * 1.06], [h * .985, w * 1.09], [h, w * 1.07], [h * .985, w * .99], [h * .86, w * .95], [h * .86, .001]]), c, T.stone, 30);
    const top = y + h * .84, kind = Math.floor(hash(p.x * 1.9 + p.z * 4.7) * 4), g = GREENS[i % 4];
    if (kind === 0) for (let j = 0; j < 17; j++) { const a = j * 2.4, e = rr(.02, .5) * w; blades.push({ p: [p.x + Math.cos(a) * e, top - .01, p.z + Math.sin(a) * e], d: [Math.cos(a) * .18, 1, Math.sin(a) * .18], r: a + rr(-.4, .4), k: rr(.34, .58) * s, c: [.020, .050, .018].map(v => v * rr(.7, 1.3)), ao: rr(.55, 1) }); }
    else if (kind === 1) for (let j = 0; j < 24; j++) { const a = j * 2.4; ferns.push({ p: [p.x, top - .01, p.z], d: [Math.cos(a) * .1, 1, Math.sin(a) * .1], r: a + rr(-.3, .3), k: rr(.30, .52) * s, c: [.034, .075, .018].map(v => v * rr(.7, 1.25)), ao: rr(.5, 1) }); }
    else if (kind === 2) { bush(p.x, top + .13 * s, p.z, .17 * s, .9, g, .048, .9); bush(p.x + .07 * s, top + .24 * s, p.z - .03 * s, .115 * s, .9, g, .048, .9); }
    else { bush(p.x, top + .12 * s, p.z, .18 * s, .8, g, .066, .7); for (let j = 0; j < 11; j++) { const a = j * 2.4, e = .155 * s * Math.sqrt((j + .5) / 11); cherry.push({ p: [p.x + Math.cos(a) * e, top + (.27 - .5 * e) * s, p.z + Math.sin(a) * e], d: [Math.cos(a) * .4, 1, Math.sin(a) * .4], r: a, k: .105 * s, c: [.20, .21, .33].map(v => v * rr(.8, 1.2)), ao: rr(.7, 1) }); } }
  });
  if (pen) kit.add(pen);
  hearts(E, view, balls);
  groups.push(...grow(E, view, 'twig', twigs, { sway: .5, thin: .4 }), ...grow(E, view, 'maple', maples, { thin: .9, gloss: .10 }), ...grow(E, view, 'cherry', cherry, { sway: .6, thin: .5, gloss: .03 }), ...grow(E, view, 'blade', blades, { sway: .25, gloss: .22 }), ...grow(E, view, 'fern', ferns, { sway: .35, gloss: .10 }));
  // ---- what grows in the joints at the foot of a wall, and what has blown down
  const tufts = seams.map(([x, y, z, h]) => ({ p: [x, y, z], d: [rr(-.25, .25), 1, rr(-.25, .25)], r: rnd() * 6.28, k: h * rr(.55, 1), c: [.032, .058, .016].map(v => v * rr(.55, 1.3)), ao: rr(.45, .9) }));
  groups.push(...grow(E, view, 'tuft', tufts, { sway: .8, gloss: .08, low: true }));
  groups.push(...grow(E, view, 'fallen', fallen.map(([x, y, z]) => ({ p: [x, y + .006, z], d: [rr(-.10, .10), .05, 1].map((v, i) => i ? v : v), r: 0, k: rr(.035, .060), c: [[.085, .018, .009], [.070, .034, .010], [.040, .016, .010]][Math.floor(rnd() * 3)], ao: 1 })), { sway: 0, gloss: .30, low: true }));
  view.recast();
  return { counts: { twigs: twigs.length, maples: maples.length, cherry: cherry.length, pots: near.length, tufts: tufts.length }, update(eye, aim) { const fx = aim.x - eye.x, fz = aim.z - eye.z, l = Math.hypot(fx, fz) || 1; for (const g of groups) { const dx = g.x - eye.x, dz = g.z - eye.z, on = (dx * fx + dz * fz) / l > -g.r - 5 && Math.hypot(dx, dz) < 64 + g.r; if (g.m.visible !== on) g.m.visible = on; } } };
}
// A drift of fallen leaves, in place of a drawn heap. It comes and goes with the heap, which still belongs to its game.
export function drift(E, view, heap) {
  const L = [], { x, y, z } = heap.position; heap.traverse(o => { if (o.isMesh) o.layers.disableAll(); });
  for (let i = 0; i < 420; i++) { const a = i * 2.39996, r = .50 * Math.pow((i + .5) / 420, .62) * (1 + .22 * Math.sin(a * 3)), h = .15 * Math.pow(Math.max(0, 1 - r / .50), .8), up = hash(i + 5); L.push({ p: [x + r * Math.cos(a), y + .008 + h * (.35 + .65 * up), z + r * Math.sin(a) * .85], d: [Math.cos(a + up) * .9, (hash(i) - .5) * .8, Math.sin(a + up) * .9], r: (hash(i + 2) - .5) * 1.7 + 1.5708, k: mix(.065, .105, hash(i + 3)), c: [[.24, .040, .018], [.30, .095, .022], [.12, .045, .020], [.34, .165, .035]][Math.floor(hash(i + 7) * 4)].map(v => v * mix(.6, 1.15, up)), ao: mix(.35, 1, up) }); }
  for (const g of grow(E, view, 'fallen', L, { sway: 0, thin: .3, gloss: .25, chunk: 99 })) heap.add(g.m);
}
