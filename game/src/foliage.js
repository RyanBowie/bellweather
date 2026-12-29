// Anime greenery: grass blade by blade, and crowns and bushes built from leaves lit as if each clump were a ball.
const PLENTY = matchMedia('(pointer: coarse)').matches ? .45 : .95; const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const LIGHT = `
  // One light for all of it: white sun and blue shade by day, moonlight and teal shade by night, plus any lamp close by.
  vec3 lit(vec3 day,float k,vec3 P){vec3 night=day*vec3(.30,.52,.66)*mix(.34,1.05,k)+vec3(.0,.006,.012);vec3 c=mix(day*mix(vec3(.62,.80,.98),vec3(1.22,1.16,.98),k),night,festival);return c+day*lamps(radiance(P))*.55;}`;
const mesh = (E, view, geo, vertexShader, fragmentShader) => { const m = new E.Mesh(geo, new E.Shader({ uniforms: view.u, side: E.bothSides, vertexShader, fragmentShader: E.common + LIGHT + fragmentShader })); m.frustumCulled = false; m.layers.set(1); view.scene.add(m); return m; };
const many = (E, corners, index, sets) => { const g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array(corners), 3)); g.setIndex(index); for (const [k, a, n] of sets) g.setAttribute(k, new E.Per(new Float32Array(a), n)); g.instanceCount = sets[0][1].length / sets[0][2]; return g; };

// spots: [x, y, z, height, kind]. kind 0 grass, 1 white flower, 2 yellow flower, 3 violet flower.
export function makeGrass(E, view, spots, slice = 7) {
  const rows = new Map(); spots.forEach((s, i) => { const k = Math.floor(s[2] / slice); (rows.get(k) || rows.set(k, []).get(k)).push([...s, i]); });
  const out = []; for (const [k, L] of rows) {
    const at = [], how = [], blades = L.filter(s => !s[4]), heads = L.filter(s => s[4]);
    for (const [x, y, z, h, , i] of blades) { if (PLENTY < .9 && i % 2) continue; at.push(x, y, z); how.push(h, hash(i) * 6.283, .25 + hash(i + .3) * .75, hash(i + .7)); }
    const m = mesh(E, view, many(E, [-1, 0, 0, 1, 0, 0, -.72, .45, 0, .72, .45, 0, 0, 1, 0], [0, 1, 2, 2, 1, 3, 2, 3, 4], [['at', at, 3], ['how', how, 4]]), `attribute vec3 at;attribute vec4 how;uniform float clock;uniform vec3 catAt;varying vec3 P;varying float T,S;
      void main(){T=position.y;S=how.w;float a=how.y,gust=sin(clock*1.3+at.x*.55+at.z*.35)+.5*sin(clock*2.7+at.x*1.7+how.w*6.);vec2 lean=vec2(cos(a),sin(a))*how.z*.55+vec2(.13,.05)*gust;
      // It parts around him.
      vec2 off=at.xz-catAt.xz;float near=smoothstep(.62,.20,length(off))*step(abs(at.y-catAt.y),.9);lean+=normalize(off+1e-4)*near*1.5;float h=how.x*(1.-.45*near);
      vec2 side=vec2(-sin(a),cos(a))*(.0065+.016*how.x)*(.75+.5*how.w);P=at+vec3(side.x*position.x+lean.x*h*T*T,h*T*(1.-.18*T*length(lean)),side.y*position.x+lean.y*h*T*T);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      `varying vec3 P;varying float T,S;void main(){float k=dapple(P);vec3 c=mix(turf(P)*.42,mix(vec3(.17,.50,.035),vec3(.62,.84,.11),smoothstep(.35,1.,T+.35*(S-.5))),smoothstep(.02,.75,T));c=mix(c,c*vec3(1.35,1.02,.55),step(.90,S)*.5);gl_FragColor=vec4(haze(lit(c,k*(.45+.55*T),P),P),1.);}`);
    const parts = [m];
    if (heads.length) { const a2 = [], h2 = []; for (const [x, y, z, h, kind, i] of heads) for (let p = 0; p < 5; p++) { a2.push(x, y + h, z); h2.push(kind, p * 1.2566 + hash(i) * 3, .75 + .5 * hash(i + .4), hash(i + .8)); }
      parts.push(mesh(E, view, many(E, [0, 0, 0, -.45, .15, .55, .45, .15, .55, 0, .10, 1], [0, 1, 2, 2, 1, 3], [['at', a2, 3], ['how', h2, 4]]), `attribute vec3 at;attribute vec4 how;uniform float clock;varying vec3 P;varying float K,T;void main(){K=how.x;T=position.z;float a=how.y,s=(K>2.5?.030:.034)*how.z;vec3 q=position*s;P=at+vec3(cos(a)*q.x+sin(a)*q.z,q.y*(K>2.5?2.2:1.),-sin(a)*q.x+cos(a)*q.z);P.xz+=.02*sin(clock*1.3+at.x*.55+at.z*.35);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
        `varying vec3 P;varying float K,T;void main(){vec3 c=K<1.5?vec3(.95,.95,.98):K<2.5?vec3(1.,.78,.08):vec3(.60,.42,.92);c=mix(K<1.5?vec3(.98,.75,.10):c*.7,c,smoothstep(.12,.3,T));gl_FragColor=vec4(haze(lit(c,.55+.45*dapple(P),P),P),1.);}`)); }
    out.push({ z: (k + .5) * slice, parts });
  }
  return { update(eye) { for (const r of out) { const v = Math.abs(r.z - eye.z) < 26; for (const p of r.parts) p.visible = v; } } };
}
// lobes: { x, y, z, r, flat, crown: [height of crown foot, height of crown top], kind, leaf, n }. kind 0 broadleaf, 1 bush, 2 lilac blossom, 3 pink blossom.
export function makeLeaves(E, view, lobes) {
  const at = [], nor = [], how = [], P = [], N = [], H = [], ix = []; let seed = 1;
  for (const L of lobes) {
    const { x, y, z, r, flat = .78, crown, kind = 0, leaf = .15, n = Math.round(PLENTY * 8.8 * r * r * Math.max(.7, flat) / (leaf * leaf * .52)) } = L, [lo, hi] = crown || [y - r * flat, y + r * flat];
    for (let i = 0; i < n; i++) { const b = 1 - 1.72 * (i + .5) / n, a = i * 2.39996 + seed, c = Math.sqrt(1 - b * b), q = hash(seed++), bump = 1 + .13 * Math.sin(a * 3 + b * 5 + x * 9) + .09 * Math.sin(a * 5 - b * 9 + z * 7), d = r * bump * (.86 + .20 * q), nx = Math.cos(a) * c, nz = Math.sin(a) * c; const Y = y + b * d * flat; at.push(x + nx * d, Y, z + nz * d); nor.push(nx, b, nz); how.push(leaf * (.7 + .65 * hash(seed + .5)), q, Math.max(0, Math.min(1, (Y - lo) / (hi - lo))), kind); }
    const o = P.length / 3, U = 10, W = 7; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * 6.2832, b = (j / W - .5) * 3.1416, nx = Math.cos(a) * Math.cos(b), ny = Math.sin(b), nz = Math.sin(a) * Math.cos(b); P.push(x + nx * r * .80, y + ny * r * .80 * flat, z + nz * r * .80); N.push(nx, ny, nz); H.push(Math.max(0, Math.min(1, (y + ny * r * flat - lo) / (hi - lo))), kind); if (i < U && j < W) { const k = o + j * (U + 1) + i; ix.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2); } }
  }
  const tone = `
    // Three flat greens, chosen by which way the clump faces and how high it sits in the crown.
    vec3 leafy(vec3 n,float up,float q,float kind,vec3 P){vec3 L=normalize(mix(vec3(.35,.85,.40),sun*vec3(1.,1.,1.)+vec3(0.,.9,0.),.35));vec3 w=P*3.1;float puff=sin(w.x+sin(w.y*1.3)*1.2)*sin(w.y*1.1+sin(w.z*1.2)*1.3)*sin(w.z+sin(w.x*.9)*1.1);float k=dot(n,L)*.46+.30*up+.30*(q-.5)+.17*puff+.10;
      vec3 a=vec3(.018,.105,.040),b=vec3(.085,.33,.045),c=vec3(.36,.66,.060),d=vec3(.70,.88,.16);if(kind>.5&&kind<1.5){a=vec3(.030,.16,.035);b=vec3(.15,.45,.040);c=vec3(.50,.76,.07);d=vec3(.80,.92,.20);}if(kind>1.5){a=vec3(.17,.12,.42);b=vec3(.40,.30,.78);c=vec3(.70,.60,.98);d=vec3(.95,.88,1.);}if(kind>2.5){a=vec3(.42,.12,.26);b=vec3(.80,.32,.50);c=vec3(1.,.62,.74);d=vec3(1.,.86,.90);}
      vec3 e=mix(a,b,smoothstep(.10,.16,k));e=mix(e,c,smoothstep(.46,.52,k));e=mix(e,d,smoothstep(.76,.82,k));return lit(e,smoothstep(.05,.75,k),P);}`;
  const m = mesh(E, view, many(E, [0, -1, 0, -.52, 0, .16, .52, 0, .16, 0, 1.05, 0], [0, 2, 1, 1, 2, 3], [['at', at, 3], ['nor', nor, 3], ['how', how, 4]]), `attribute vec3 at,nor;attribute vec4 how;uniform float clock;varying vec3 P,N;varying float Q,U,K;
    void main(){N=nor;Q=how.y;U=how.z;K=how.w;float a=how.y*39.,b=(fract(how.y*17.3)-.5)*1.5;vec3 n=normalize(nor+vec3(sin(a),cos(a*1.7),cos(a))*.55),t=normalize(cross(n,vec3(.01,1.,.02))),u=cross(t,n);float c=cos(a),s=sin(a);vec3 x=t*c+u*s,y=u*c-t*s;
    vec3 w=at;float g=sin(clock*1.1+at.x*.5+at.z*.4+at.y*.3);w.xz+=vec2(.035,.02)*g*(.3+U)+.010*vec2(sin(clock*4.+a),cos(clock*3.3+a));float d=length(cameraPosition-at),z=how.x*(1.+.012*max(0.,d-8.));P=w+(x*position.x+y*position.y+n*position.z)*z;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    `varying vec3 P,N;varying float Q,U,K;${tone}void main(){gl_FragColor=vec4(haze(leafy(normalize(N),U,Q,K,P),P),1.);}`);
  const g = new E.Geometry(), A = (k, a, n) => g.setAttribute(k, new E.Attribute(new Float32Array(a), n)); A('position', P, 3); A('normal', N, 3); A('up', H, 2); g.setIndex(ix);
  const core = mesh(E, view, g, 'attribute vec2 up;varying vec3 P,N;varying vec2 H;void main(){P=position;N=normal;H=up;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', `varying vec3 P,N;varying vec2 H;${tone}void main(){gl_FragColor=vec4(haze(leafy(normalize(N),H.x,.12,H.y,P)*.82,P),1.);}`);
  for (const q of [m, core]) q.layers.enable(3); return { leaves: at.length / 3, mesh: m, core };
}
