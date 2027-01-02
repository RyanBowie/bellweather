// The one that isn't a rock, for the realistic look: a real animal's shape, and a coat of some forty thousand coarse hairs.
// The same shape, cut in stone, is what the rocks beside her look like. She faces +z.
const PI = Math.PI, hash = n => { const v = Math.sin(n * 127.1 + 5.1) * 43758.5453; return v - Math.floor(v); }, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// Cross-sections from back to front: [z, half width, up, down, how square]. Head measured from its joint, body from the floor.
const HEAD = [[-.235, .012, .012, .020, 2], [-.215, .078, .082, .100, 2], [-.160, .130, .128, .152, 2.1], [-.080, .154, .147, .172, 2.2], [.000, .151, .142, .176, 2.3], [.070, .134, .121, .176, 2.4], [.140, .116, .098, .172, 2.7], [.205, .109, .082, .160, 3.1], [.262, .107, .073, .144, 3.5], [.305, .100, .064, .124, 3.6], [.334, .080, .048, .098, 3.2], [.350, .046, .026, .060, 2.6], [.354, .004, .004, .010, 2]];
const BODY = [[-.590, .010, .010, .010, 2], [-.572, .090, .080, .090, 2], [-.520, .175, .165, .185, 2.1], [-.420, .250, .245, .245, 2.2], [-.260, .292, .296, .275, 2.3], [-.060, .302, .312, .285, 2.3], [.120, .292, .318, .280, 2.3], [.260, .258, .318, .262, 2.2], [.370, .212, .305, .225, 2.1], [.450, .178, .262, .180, 2], [.495, .135, .205, .135, 2], [.514, .070, .115, .070, 2], [.518, .004, .006, .004, 2]], MID = .285;
function skin(part) {
  const S = part === 'head' ? HEAD : BODY, y0 = part === 'head' ? 0 : MID, n = S.length - 1;
  // v runs back to front, u once round, from the top.
  return (u, v) => {
    const f = clamp(v) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, at = j => { const a = S[Math.max(0, i - 1)][j], b = S[i][j], c = S[i + 1][j], d = S[Math.min(n, i + 2)][j]; return b + .5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); };
    const z = at(0), w = Math.max(.002, at(1)), up = Math.max(.002, at(2)), dn = Math.max(.002, at(3)), e = 2 / at(4), a = u * 2 * PI, s = Math.sin(a), c = Math.cos(a), r = (q, p) => Math.sign(q) * Math.pow(Math.abs(q), p); let x = r(s, e) * w, y = r(c, e) * (c > 0 ? up : dn);
    if (part === 'head') {
      // Brow over each eye, the hollow in front of it, a heavy cheek, and the cleft of the lip.
      const g = (X, Y, Z, R) => Math.exp(-(((Math.abs(x) - X) / R) ** 2 + ((y - Y) / R) ** 2 + ((z - Z) / R) ** 2)), m = 1 + .085 * g(.125, .100, .020, .045) - .075 * g(.120, .060, .085, .040) + .070 * g(.135, -.070, .010, .075) + .060 * g(.085, -.050, .285, .050); x *= m; y *= 1 + (m - 1) * .5; if (z > .24) { const q = Math.exp(-((x / .012) ** 2)) * smooth(z, .25, .33) * smooth(y, .02, -.02); return [x, y + .004 * q, z - .012 * q]; }
    } else { x *= 1 + .020 * Math.sin(z * 17 + y * 9); y *= 1 + .012 * Math.sin(z * 11 + 1); }
    return [x, y0 + y, z];
  };
}
function normalOf(f, u, v) { const e = .004, a = f(u + e, v), b = f(u - e, v), c = f(u, clamp(v + e)), d = f(u, clamp(v - e)), U = a.map((q, i) => q - b[i]), V = c.map((q, i) => q - d[i]), n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = Math.hypot(...n) || 1, s = n[0] * a[0] + n[1] * 0 + 0 >= 0 || Math.abs(a[0]) < .01 ? 1 : -1; return n.map(q => q / l * s); }
// How the coat is coloured: sandy on the cheeks and flanks, darker down the nose and along the back, nearly black at the nose pad.
const COAT = `float nose(vec3 r){vec2 q=vec2(abs(r.x)/(.064+.16*max(0.,r.y)),(r.y-.016)/.046);return smoothstep(1.10,.80,length(q))*smoothstep(.270,.315,r.z);}
  vec3 coat(vec3 r,float head){
  vec3 c=mix(vec3(.250,.140,.066),vec3(.370,.240,.125),.5+.5*sin(r.z*9.+r.x*7.)*sin(r.y*11.+r.z*5.));
  if(head>.5){float bridge=exp(-pow(r.x/.050,2.))*smoothstep(.02,.20,r.z)*smoothstep(-.02,.05,r.y),pad=nose(r);
    c=mix(c,vec3(.36,.245,.135),smoothstep(.06,-.09,r.y)*.8);c=mix(c,vec3(.085,.046,.026),bridge*.75);c=mix(c,vec3(.34,.225,.120),exp(-dot(vec2(abs(r.x)-.135,r.y-.072)*vec2(13.,17.),vec2(abs(r.x)-.135,r.y-.072)*vec2(13.,17.)))*.5*smoothstep(-.02,.05,r.z));c=mix(c,vec3(.020,.013,.011),pad);}
  else c=mix(c,vec3(.165,.090,.044),smoothstep(.40,.60,r.y)*.55);
  return c;}`;
const LIGHTS = `uniform highp sampler3D field;uniform vec4 fish[2];vec3 bulb(vec3 p){vec3 q=(p+vec3(32.,2.,32.))/vec3(112.,24.,72.);vec4 f=textureLod(field,q,0.);return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*6.2;}
  void lit(vec3 w,out vec3 C,out vec3 L){vec3 k=vec3(1.);C=bulb(w);float l0=dot(C,k);vec3 g=vec3(dot(bulb(w+vec3(.45,0.,0.)),k),dot(bulb(w+vec3(0.,.45,0.)),k),dot(bulb(w+vec3(0.,0.,.45)),k))-l0;L=g/max(length(g),1e-4);for(int i=0;i<2;i++){vec3 v=fish[i].xyz-w;float d2=dot(v,v),e=fish[i].w/(d2+.10)*exp(-d2*.16);vec3 add=vec3(1.,.50,.15)*e;L=normalize(L*dot(C,k)+v/sqrt(d2)*dot(add,k)+1e-5);C+=add;}C/=1.+.20*dot(C,vec3(.3,.5,.2));}`;
const DRY = 'uniform float mirrorPass,mirrorY;'; const CUT = 'if(mirrorPass>.5&&P.y<mirrorY+.010)discard;';
export function fur(E, view, group, part, level) {
  const f = skin(part), head = part === 'head' ? 1 : 0, nu = 72, nv = 84, P = [], N = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; P.push(...f(u, v)); N.push(...normalOf(f, u, v)); if (i < nu && j < nv) { const o = j * (nu + 1) + i; I.push(o, o + nu + 1, o + 1, o + 1, o + nu + 1, o + nu + 2); } }
  const defines = { REAL: 1 }, u = { ...view.u, level: { value: level } }, add = (g, m, more = []) => { const o = new E.Mesh(g, m); o.layers.set(1); o.layers.enable(3); for (const l of more) o.layers.enable(l); o.frustumCulled = false; group.add(o); return o; };
  const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); g.setAttribute('normal', new E.Attribute(new Float32Array(N), 3)); g.setIndex(I);
  // The hide underneath: dark, and bare at the nose, where it is wet.
  add(g, new E.Shader({ uniforms: u, side: E.bothSides, defines, vertexShader: `varying vec3 P,N,R,C,L;${LIGHTS}void main(){R=position;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;N=mat3(modelMatrix)*normal;lit(P,C,L);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${E.common}${DRY}uniform float level;varying vec3 P,N,R,C,L;${COAT}void main(){${CUT}vec3 n=normalize(N),eye=normalize(cameraPosition-P);if(dot(n,eye)<0.)n=-n;float pad=${head}.*nose(R),soak=smoothstep(.10,.0,P.y-level);vec3 bent;Skin s=around(R*1.,n,3.,.16,bent);n=normalize(n+bent*.6*pad);
      float nostril=pad*smoothstep(.0125,.0075,length((vec2(abs(R.x),R.y)-vec2(.036,.018))*mat2(.80,-.60,.60,.80)*vec2(1.,.50)));vec3 al=coat(R,${head}.)*mix(.72,1.5,pad)*(1.-.5*soak)*mix(vec3(1.),s.c,pad*.7)*(1.-.93*nostril);float hairs=soft(vec2(atan(R.x,R.y)*150.,R.z*55.))*.6+soft(vec2(atan(R.x,R.y)*330.,R.z*120.))*.4;al*=mix(.42+.75*hairs,1.,pad);n=normalize(n+vec3(hairs-.5,0.,.5-hairs)*.5*(1.-pad));float vis=visibility(P,n);
      vec3 c=al*(skylight(n)*1.1+sunlight()*max(0.,dot(n,sun))*vis+C*(.18+.9*max(0.,dot(n,normalize(L+1e-4)))));vec3 h=normalize(eye+normalize(L+1e-4));c+=C*pow(max(0.,dot(n,h)),48.)*(.05+.35*pad+.25*soak)*(1.-nostril)+sunlight()*vis*pow(max(0.,dot(n,normalize(eye+sun))),60.)*(.10*pad+.12*soak);gl_FragColor=vec4(air(c,P),1.);}` }), [7]);
  // The hair: each one tapers, lies back along the animal, and is drawn into points where it is wet.
  const at = [], lie = [], how = [], count = Math.round((head ? 30000 : 32000) * (matchMedia('(pointer: coarse)').matches ? .4 : 1)); let k = head ? 1 : 90001;
  for (let tries = 0; at.length < count * 3 && tries < count * 6; tries++) {
    const a = hash(k++), v = head ? mix(.03, .985, hash(k++)) : mix(.03, .97, hash(k++)), p = f(a, v), e1 = f(a + .006, v), e2 = f(a, v + .006), A1 = e1.map((x, j) => x - p[j]), A2 = e2.map((x, j) => x - p[j]), area = Math.hypot(A1[1] * A2[2] - A1[2] * A2[1], A1[2] * A2[0] - A1[0] * A2[2], A1[0] * A2[1] - A1[1] * A2[0]); if (hash(k++) * (head ? 2.2e-5 : 9e-5) > area) continue; const n = normalOf(f, a, v), q = f(a, clamp(v - .01)), b = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], low = smooth(p[1], head ? .02 : .42, head ? -.14 : .10); if (!head && p[1] < .10) continue;
    if (head && p[2] > .285 && Math.hypot(p[0] / (.064 + .16 * Math.max(0, p[1])), (p[1] - .016) / .046) < 1.02) continue; if (head && Math.hypot(Math.abs(p[0]) - .138, p[1] - .076, p[2] - .050) < .019) continue;
    const l0 = Math.hypot(...b) || 1, t = b.map(x => x / l0); t[1] -= .55 * low + .10; t[0] += (hash(k++) - .5) * .34; t[1] += (hash(k++) - .5) * .30; const len = (head ? mix(.0095, .028, smooth(p[2], .25, .0)) * (1 + .9 * low * smooth(p[2], .20, -.05)) : mix(.034, .050, hash(k++))) * mix(.7, 1.25, hash(k++)), lift = head ? mix(.22, .30, smooth(p[2], .22, -.05)) : .26;
    at.push(...p); lie.push(...t.map((x, j) => x + n[j] * lift * 1.6)); how.push(len, hash(k++), n[0], n[1], n[2]);
  }
  const m = new E.Many(); m.setAttribute('position', new E.Attribute(new Float32Array([-1, 0, 0, 1, 0, 0, -.72, .5, 0, .72, .5, 0, 0, 1, 0]), 3)); m.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); m.setAttribute('at', new E.Per(new Float32Array(at), 3)); m.setAttribute('lie', new E.Per(new Float32Array(lie), 3)); const A = [], B = []; for (let i = 0; i < how.length; i += 5) { A.push(how[i], how[i + 1]); B.push(how[i + 2], how[i + 3], how[i + 4]); } m.setAttribute('how', new E.Per(new Float32Array(A), 2)); m.setAttribute('out_', new E.Per(new Float32Array(B), 3)); m.instanceCount = at.length / 3;
  add(m, new E.Shader({ uniforms: u, side: E.bothSides, defines, vertexShader: `attribute vec3 at,lie,out_;attribute vec2 how;uniform float level;varying vec3 P,N,T,R,C,L;varying vec3 K;${LIGHTS}void main(){R=at;vec3 root=(modelMatrix*vec4(at,1.)).xyz;mat3 M=mat3(modelMatrix);vec3 t=normalize(M*lie),n=normalize(M*out_);float soak=smoothstep(.13,.01,root.y-level),s=position.y,len=how.x*(1.-.25*soak);
      // Wet hair gathers: neighbours lean to the same point.
      vec3 cell=floor(at*46.)+.5;vec3 to=(modelMatrix*vec4(cell/46.,1.)).xyz-root;t=normalize(t+to*soak*26.-n*soak*.25);vec3 w=root+t*len*s-n*len*s*s*.30+vec3(0.,-len*.18*s*s,0.);T=normalize(t-n*.6*s);
      vec3 eye=cameraPosition-root;float d=length(eye);vec3 side=normalize(cross(T,eye));w+=side*position.x*max(.00078,.00052*d)*(1.-.35*s);P=w;N=n;K=vec3(s,how.y,soak);lit(root,C,L);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${E.common}${DRY}varying vec3 P,N,T,R,C,L;varying vec3 K;${COAT}void main(){${CUT}vec3 eye=normalize(cameraPosition-P),t=normalize(T),n=normalize(N),l=normalize(L+1e-4);float s=K.x,ao=mix(.30,1.,smoothstep(0.,.65,s));
      vec3 al=coat(R,${head}.)*(.62+.80*K.y)*mix(.72,1.38,s*s);al*=mix(1.,.34,K.z);float vis=visibility(P,n,0.),wrap=.30+.70*max(0.,dot(n,l)),tl=dot(t,l),dif=sqrt(max(0.,1.-tl*tl));
      vec3 c=al*(skylight(n)*1.25+sunlight()*vis*(.15+.85*max(0.,dot(n,sun)))+C*dif*wrap)*ao;vec3 h=normalize(l+eye);float th=dot(t,h),shine=pow(sqrt(max(0.,1.-th*th)),mix(26.,70.,K.z));c+=C*shine*mix(vec3(.035,.026,.017),vec3(.16),K.z)*wrap*ao;vec3 hs=normalize(sun+eye);float ts=dot(t,hs);c+=sunlight()*vis*pow(sqrt(max(0.,1.-ts*ts)),mix(26.,70.,K.z))*mix(.05,.20,K.z)*max(0.,dot(n,sun)+.2)*ao;
      // Seen against a light the coat has a bright edge.
      c+=al*C*pow(1.-max(0.,dot(n,eye)),3.)*1.4*ao;gl_FragColor=vec4(air(c,P),1.);}` }));
}
// Ears, eyes, whiskers, lids and mouth. For the living one and, plainer, for the stones.
export function features(p, K, stone = 0) {
  const T = K.textures, dark = stone ? K.shade(stone, .55) : 0x2e1c14, tex = stone ? T.stone : 0;
  for (const s of [-1, 1]) {
    // a small round ear, set high and far back, its rim folded in
    p.at(s * .112, .094, -.100, s * .62, -.20, -s * .42).grid(16, 9, (u, v) => { const a = (u - .5) * 2.7, h = .062 * Math.sin(PI * .5 * Math.min(1, v * 1.15)), w = .026 * Math.pow(Math.sin(PI * (.20 + .74 * v)), .7); return [Math.sin(a) * w, h, (1 - Math.cos(a)) * .019 + .010 * v * v]; }, stone ? K.shade(stone, .8) : 0x4a2d1e, tex); p.at(s * .112, .094, -.100, s * .62, -.20, -s * .42).grid(16, 9, (u, v) => { const a = (.5 - u) * 2.5, h = .058 * Math.sin(PI * .5 * Math.min(1, v * 1.15)), w = .022 * Math.pow(Math.sin(PI * (.20 + .74 * v)), .7); return [Math.sin(a) * w, h, (1 - Math.cos(a)) * .017 + .010 * v * v + .003]; }, dark, tex);
    // the eye: small, set where the cheek turns, and half shut with contentment
    let best = null; const f = skin('head'); for (let a = 0; a < 90; a++) for (let b = 0; b < 60; b++) { const u = s > 0 ? .10 + .20 * a / 90 : .90 - .20 * a / 90, v = .36 + .20 * b / 60, q = f(u, v), d = (q[1] - .070) ** 2 + (q[2] - .052) ** 2; if (!best || d < best.d) best = { d, q }; }
    const [ex, ey, ez] = best.q, q = p.at(ex - s * .0062, ey, ez, s * .98, -.10); if (!stone) {
      q.ball(0, 0, 0, .0158, .0158, .0158, 0x0d0807, T.metal, 28, 20); q.ball(s * -.0045, .0056, .0144, .0021, .0019, .0012, 0xfff4e2, 0, 8, 6, .8);
      // lids: two hoods over the ball, the upper one heavy
      for (const [b0, b1, c, R] of [[1.57, .30, 0x4a2e1d, .0172], [-1.57, -.52, 0x5a3a25, .0169]]) q.grid(22, 8, (u, v) => { const a = (u - .5) * 3.5, b = mix(b0, b1 + (b0 > 0 ? .10 : -.10) * Math.cos(a * .9), v), w = b0 > 0 ? 1 - u : u, a2 = (w - .5) * 3.5; void a; return [Math.sin(a2) * Math.cos(b) * R, Math.sin(b) * R, Math.cos(a2) * Math.cos(b) * R]; }, c, 0);
    }
  }
  // mouth
  p.path(26, u => { const a = (u - .5) * 2.1; return [Math.sin(a) * .084, -.086 - .010 * Math.cos(a * 2), .232 + Math.cos(a) * .100]; }, stone ? .0034 : .0026, dark, tex, 6); p.path(8, u => [0, -.018 - .062 * u, .3475 - .012 * u * u], .0024, dark, tex, 5);
  if (!stone) for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, y = -.010 - .055 * hash(i), z = .235 + .065 * hash(i + 9), L = mix(.045, .105, hash(i + 20)), a = mix(.2, 1.1, hash(i + 30)); p.path(7, u => [s * (.101 + L * u * Math.cos(a * .6)), y - L * .35 * u * u + .01 * u, z + L * u * .30 * Math.sin(a)], .00055, i % 3 ? 0x2a1a12 : 0xcdb694, 0, 3); }
}
// A folded wash-cloth, soft at the edges, and the fruit that belongs on top of it.
export function towel(p, K, x, y, z) {
  const T = K.textures, at = (W, D, H, h0) => (u, v) => { const a = u * 2 * PI, r = (q, k) => Math.sign(q) * Math.pow(Math.abs(q), k), b = (v - .5) * PI, c = Math.pow(Math.max(0, Math.cos(b)), .30), X = r(Math.sin(a), .36) * W * c, Z = r(Math.cos(a), .36) * D * c; return [x + X, y + h0 + H * Math.sin(b) + .0022 * Math.sin(X * 60 + h0 * 400) - 1.05 * X * X - .55 * Z * Z, z + Z]; };
  for (let i = 0; i < 3; i++) p.grid(52, 12, at(.086 - .003 * i, .070 - .002 * i, .0080, .012 + i * .0148), K.shade(0xf2eee4, 1 - .05 * i), T.silk, 0, 3, 2);
  p.grid(5, 16, (u, v) => { const X = .030 + .016 * u, Z = (v - .5) * .140; return [x + X, y + .0505 + .0022 * Math.sin(X * 60 + 16.6) - 1.05 * X * X - .55 * Z * Z - .010 * Math.pow(Math.abs(Z) / .070, 8), z + Z]; }, 0x3f7f64, T.silk, 0, 1, 1);
  p.grid(30, 18, (u, v) => { const a = u * 2 * PI, b = (v - .5) * PI, n = 1 + .016 * Math.sin(a * 5 + b * 3) + .009 * Math.sin(a * 9); return [x - .018 + Math.sin(a) * Math.cos(b) * .047 * n, y + .0905 + Math.sin(b) * .041 - .004 * Math.exp(-((b - 1.57) ** 2) * 20), z + Math.cos(a) * Math.cos(b) * .047 * n]; }, 0xe8a024, T.citrus, 0, .6, .6); p.rod([x - .018, y + .126, z], [x - .016, y + .134, z + .002], .0036, 0x5f7a38, 0, .0025, 6); for (let k = 0; k < 5; k++) p.at(x - .018, y + .1285, z, k * 1.257).box(0, 0, .006, .006, .0015, .010, 0x5f7a38, 0);
}
// The same animal, worn out of a boulder.
export function stoneCapybara(p, K, c, k, seed) {
  const T = K.textures, rough = (x, y, z) => 1 + .030 * Math.sin(x * 21 + seed) * Math.sin(z * 17 + y * 13) + .016 * Math.sin(x * 47 + y * 39 + seed) * Math.sin(z * 43); const q = p.at(0, 0, 0, 0, 0, 0), put = (f, dy, dz, nu, nv) => q.grid(nu, nv, (u, v) => { const [x, y, z] = f(1 - u, v), n = rough(x, y, z); return [x * n * k, (y * n + dy) * k, (z * n + dz) * k]; }, c, T.granite, 0, 2, 2); put(skin('body'), 0, 0, 46, 34); put(skin('head'), .52, .44, 42, 32); void features;
  for (const s of [-1, 1]) { q.at(s * .092 * k, .640 * k, .345 * k, s * .4, 0, -s * .25).grid(14, 8, (u, v) => { const a = u * 2 * PI, b = (v - .5) * PI; return [Math.sin(a) * Math.cos(b) * .030 * k, (.022 + Math.sin(b) * .036) * k, Math.cos(a) * Math.cos(b) * .016 * k]; }, K.shade(c, .85), T.granite); q.at(s * .135 * k, .595 * k, .492 * k, s * 1.06).path(16, u => [Math.cos(PI * u) * .021 * k, -.004 * k + .010 * k * Math.sin(PI * u), .010 * k * Math.sin(PI * u)], .0050 * k, K.shade(c, .45), T.granite, 6); } q.path(24, u => { const a = (u - .5) * 2.1; return [Math.sin(a) * .088 * k, (.434 - .010 * Math.cos(a * 2)) * k, (.672 + Math.cos(a) * .104) * k]; }, .0042 * k, K.shade(c, .42), T.granite, 6); for (const s of [-1, 1]) q.ball(s * .034 * k, .542 * k, .786 * k, .011 * k, .016 * k, .006 * k, K.shade(c, .35), T.granite, 10, 8);
}
