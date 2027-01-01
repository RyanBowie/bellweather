// Ember as he is in the films: a round little goldfish lit from inside, with fins like wet silk and a bow on his tail.
// He faces +x. Lengths are in body-lengths; the group is scaled to size.
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
const bez = (p, t) => { const q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, d = t * t * t; return [0, 1, 2].map(i => a * p[0][i] + b * p[1][i] + c * p[2][i] + d * p[3][i]); };
// Half-heights above and below his middle, and half-width, from nose to tail; read against the square root of the distance from the nose, so the face is round.
const NOSE = .515, FORM = [[0, 0, 0, 0], [.12, .098, .108, .094], [.25, .205, .212, .188], [.39, .306, .300, .256], [.54, .366, .345, .286], [.67, .368, .350, .272], [.80, .305, .292, .214], [.89, .205, .196, .134], [.955, .128, .118, .074], [1.0075, .104, .094, .052]];
const form = x => { const s = Math.sqrt(Math.max(0, NOSE - x)); let i = 0; while (i < FORM.length - 2 && s > FORM[i + 1][0]) i++; const A = FORM[Math.max(0, i - 1)], B = FORM[i], C = FORM[i + 1], D = FORM[Math.min(FORM.length - 1, i + 2)], t = clamp((s - B[0]) / (C[0] - B[0])); return [1, 2, 3].map(k => { const m0 = (C[k] - A[k]) / (C[0] - A[0] || 1) * (C[0] - B[0]), m1 = (D[k] - B[k]) / (D[0] - B[0] || 1) * (C[0] - B[0]), t2 = t * t, t3 = t2 * t; return Math.max(0, (2 * t3 - 3 * t2 + 1) * B[k] + (t3 - 2 * t2 + t) * (i ? m0 : (C[k] - B[k])) + (-2 * t3 + 3 * t2) * C[k] + (t3 - t2) * m1); }); };
const MID = x => .012 - .05 * smooth(x, -.1, .5);

function mesher() {
  const P = [], N = [], S = [], K = [], I = [];
  return { P, N, S, K, I, grid(nu, nv, f, kind, extra = [0, 0, 0]) { const o = P.length / 3, e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.min(1, u + e), v), b = f(Math.max(0, u - e), v), c = f(u, Math.min(1, v + e)), d = f(u, Math.max(0, v - e)), du = a.map((x, k) => x - b[k]), dv = c.map((x, k) => x - d[k]); let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]; const l = Math.hypot(...n); n = l > 1e-12 ? n.map(x => x / l) : [1, 0, 0]; P.push(...p); N.push(...n); S.push(u, v); K.push(kind, ...extra); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } },
    build(E) { const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); g.setAttribute('normal', new E.Attribute(new Float32Array(N), 3)); g.setAttribute('st', new E.Attribute(new Float32Array(S), 2)); g.setAttribute('kind', new E.Attribute(new Float32Array(K), 4)); g.setIndex(I); return g; } };
}

const SWIM = `uniform float phase,beat,turn,flap,snug,lag,bow;
  // The whole fish bends along one wave, so fins, bow and body never come apart.
  float sway(float x){float k=clamp((.34-x)/1.5,0.,1.);return beat*k*k*2.6*sin(phase+x*2.6)+turn*k*k*1.1+.012*sin(phase*.5);}`;
const NOISE = `float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.29+ns(p*4.3+9.)*.16;}`;

export function makeEmber(E, view, fx) {
  const solid = mesher(), veil = mesher();
  // ---- body
  solid.grid(72, 84, (u, v) => { const x = NOSE - 1.015 * Math.pow(1 - Math.cos(v * Math.PI / 2), .92), a = u * TAU, [up, dn, w] = form(x), c = Math.cos(a), s = Math.sin(a), h = c > 0 ? up : dn; return [x, MID(x) + c * h, s * w * (1 - .10 * Math.max(0, c) * Math.max(0, c))]; }, 0);
  // ---- eyes: two domes, set wide, turned a little forward
  const EYE = [.338, .058, .232], R = .114;
  for (const s of [-1, 1]) { const d = [.66, .08, .75 * s], l = Math.hypot(...d), n = d.map(x => x / l), r = [n[2] * s, 0, -n[0] * s], rl = Math.hypot(r[0], r[2]), X = [r[0] / rl, 0, r[2] / rl], Y = [n[1] * X[2] - 0, n[2] * X[0] - n[0] * X[2], -n[1] * X[0]].map(q => q * s), up = Y[1] < 0 ? Y.map(q => -q) : Y; solid.grid(40, 16, (u, v) => { const a = u * TAU, q = v * 1.0, ex = Math.cos(a) * q, ey = Math.sin(a) * q, k = Math.sqrt(Math.max(0, 1 - q * q * .93)); return [0, 1, 2].map(i => EYE[i] * (i === 2 ? s : 1) + (X[i] * ex + up[i] * ey) * R + n[i] * (k * .080 - .028)); }, 1, [s, 0, 0]); }
  // ---- the bow, tied round the narrowest part of him
  const TX = -.462, strip = (f, w, n = 26) => solid.grid(3, n, (u, v) => { const p = f(v); return [p[0] + (u - .5) * w * (p[3] ?? 1), p[1], p[2]]; }, 2);
  solid.grid(26, 3, (u, v) => { const a = u * TAU, [up, dn, w] = form(TX); return [TX + (v - .5) * .072, MID(TX) + Math.cos(a) * (up + .017), Math.sin(a) * (w + .017)]; }, 2);
  const KN = [TX, MID(TX) + .135, 0]; solid.grid(14, 10, (u, v) => { const a = u * TAU, b = v * Math.PI; return [KN[0] + Math.sin(b) * Math.cos(a) * .042, KN[1] + Math.cos(b) * .036, KN[2] + Math.sin(b) * Math.sin(a) * .042]; }, 2);
  for (const s of [-1, 1]) { strip(v => { const a = v * TAU, r = .165 * Math.sin(v * Math.PI); return [KN[0] - .10 * Math.sin(v * Math.PI) ** 2, KN[1] + r * (.62 + .30 * Math.cos(a)) * .95 + .02 * Math.sin(a), s * r * (1.0 - .16 * Math.cos(a)) + s * .034 * Math.sin(a), .55 + .60 * Math.sin(v * Math.PI)]; }, .066, 34); strip(v => [KN[0] - .05 - .20 * v, KN[1] - .02 - .17 * v * v + .05 * Math.sin(v * 5), s * (.02 + .15 * v + .02 * Math.sin(v * 7)), .6 + .55 * v], .060, 18); }
  // ---- fins. u runs across the rays, v from root to tip.
  const lobe = (s, L) => { const A = [[-.445, s * .100, 0], [-.60, s * .28, 0], [-.80, s * .60, 0], [-1.20 * L, s * .70, 0]], B = [[-.470, s * -.02, 0], [-.66, s * -.015, 0], [-.84, s * .03, 0], [-1.06 * L, s * .10, 0]]; return (u, v) => { const a = bez(A, v), b = bez(B, v), k = u, r = .10 * Math.sin(k * Math.PI) * v * v; return [mix(a[0], b[0], k) - r * 1.2, mix(a[1], b[1], k) + s * r * .2, s * .05 * Math.sin(k * Math.PI) * v + .012 * s]; }; };
  veil.grid(40, 30, lobe(1, 1), 3, [1, 0, 0]); veil.grid(40, 30, lobe(-1, 1.03), 3, [-1, 0, 0]);
  veil.grid(38, 16, (u, v) => { const x = mix(.175, -.375, u), [up] = form(x), h = .285 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + .80 * Math.pow(u, .72))), .9) * (1 - .25 * u); return [x - .17 * v * (.35 + u), MID(x) + up - .022 + h * v, .010 * Math.sin(u * 9) * v]; }, 4, [0, 0, 0]);
  const fan = (root, dir, out, len, spread, kind, side) => veil.grid(24, 16, (u, v) => { const a = (u - .42) * spread, ca = Math.cos(a), sa = Math.sin(a), L = len * (1 - .34 * Math.pow(Math.abs(u - .40) * 1.9, 2)), d = [dir[0] * ca - dir[1] * sa, dir[0] * sa + dir[1] * ca]; const r = .038 * (u - .5); return [root[0] + r + d[0] * L * v, root[1] + d[1] * L * v, root[2] + side * (out * L * v * (1 - .35 * v) + .03 * Math.sin(u * Math.PI) * v)]; }, kind, [side, 0, 0]);
  for (const s of [-1, 1]) { fan([.075, -.150, s * .262], [-.80, -.42], .62, .315, 1.05, 5, s); fan([.045, -.318, s * .095], [-.55, -.83], .30, .265, .95, 6, s); }
  fan([-.285, -.205, 0], [-.70, -.71], 0, .215, .95, 7, 1);

  const own = { phase: { value: 0 }, beat: { value: .05 }, turn: { value: 0 }, flap: { value: 0 }, lag: { value: 0 }, snug: { value: 0 }, ail: { value: 0 }, shut: { value: 0 }, bow: { value: 1 }, joy: { value: 0 }, talk: { value: 0 }, glow: { value: 1 }, gazeL: { value: E.vec(0, 0, 0) }, gazeR: { value: E.vec(0, 0, 0) } }, U = { ...view.u, ...own };
  const skin = new E.Shader({ uniforms: U, side: E.bothSides, vertexShader: `attribute vec4 kind;attribute vec2 st;varying vec3 P,N,rest;varying vec2 uv_;varying vec4 K;${SWIM}
    void main(){vec3 q=position;rest=q;uv_=st;K=kind;float w=sway(q.x),d=(sway(q.x+.01)-sway(q.x-.01))/.02;if(kind.x>1.5)q=mix(q,vec3(-.42,0.,0.),max(snug,1.-bow));q.z+=w;vec3 n=normalize(vec3(normal.x-d*normal.z,normal.y,normal.z+d*normal.x));P=(modelMatrix*vec4(q,1.)).xyz;N=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}varying vec3 P,N,rest;varying vec2 uv_;varying vec4 K;uniform float ail,shut,joy,talk,glow;uniform vec3 gazeL,gazeR;${NOISE}
    vec3 ailing(vec3 c){float l=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(1.02,.86,.50)*(l*.75+.18),min(1.,ail*2.));return mix(c,vec3(.50,.55,.66)*(l*.55+.10),max(0.,ail*2.-1.));}
    void main(){
      vec3 eye=normalize(cameraPosition-P),n=normalize(N);if(dot(n,eye)<0.)n=-n;float nv=sat(dot(n,eye)),rim=pow(1.-nv,2.4);vec3 c;float lum=1.;
      vec3 CREAM=vec3(1.30,1.02,.52),GOLD=vec3(1.12,.56,.085),ORANGE=vec3(.94,.190,.010),DEEP=vec3(.62,.050,.002);
      if(K.x<.5){
        float x=rest.x,y=rest.y,brush=fb(vec2(x*7.+y*2.,y*16.+rest.z*9.)),fine=fb(vec2(x*26.,y*40.+rest.z*22.)),h=y*2.9+(brush-.5)*.52+.06*sin(x*9.);
        c=mix(CREAM,GOLD,smoothstep(-.92,-.38,h));c=mix(c,ORANGE,smoothstep(-.36,.26,h));c=mix(c,DEEP,smoothstep(.36,1.0,h)*.92);
        // A deeper cap over the brow, and a face that keeps its warmth lower down than his sides do.
        float face=smoothstep(.06,.20,x);c=mix(c,mix(ORANGE,GOLD,.30),face*smoothstep(-.50,-.05,h)*(1.-smoothstep(.2,.6,h))*.65);c=mix(c,DEEP,face*smoothstep(.10,.30,y+.10*(brush-.5))*.45);
        // Scales: rows of little cups, each with light caught along its lip. Loose and uneven, like paint.
        float a=atan(rest.z,y+.02),fl=smoothstep(.10,-.02,x+.30*y*y)*smoothstep(-.46,-.34,x)*smoothstep(-1.02,-.62,h)*smoothstep(1.15,.55,h);vec2 g=vec2(x*11.0+.25*brush,abs(a)*4.3);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=fract(g)-vec2(.5,.5);float r=length(f*vec2(1.,.92)+vec2(.12,0.)),pick=h21(id+3.),lip=smoothstep(.13,.02,abs(r-.46))*smoothstep(.25,-.25,f.x),cup=smoothstep(.55,.1,r);
        c=mix(c,c*vec3(.86,.55,.36),fl*lip*.60);c=mix(c,vec3(1.15,.66,.13),fl*cup*smoothstep(.35,.95,pick)*.70);c=mix(c,vec3(1.35,1.12,.62),fl*smoothstep(.11,.0,abs(r-.37))*smoothstep(.1,-.3,f.x)*smoothstep(.30,.85,pick)*.80);
        // The edge of his gill.
        float gx=x-(.105-1.05*(y+.02)*(y+.02)),gl=smoothstep(.27,.20,abs(y+.03));c*=1.-.46*gl*smoothstep(.016,.002,abs(gx));c=mix(c,vec3(1.,.50,.12),gl*smoothstep(.045,.0,abs(gx+.030))*.45);
        c=mix(c,vec3(1.,.30,.16),.42*exp(-dot(vec2(x-.345,y+.095)*vec2(11.,13.),vec2(x-.345,y+.095)*vec2(11.,13.))));
        // Mouth.
        if(x>.36){vec2 m=vec2(rest.z,y+.088);float o=talk,w=.092-.018*o,open=.034+.042*o+.024*joy;float bend=.55*m.x*m.x*8.*(.35+joy*.5);vec2 q=vec2(m.x/w,(m.y-bend*.34+open*.45)/open);q.y=q.y>0.?q.y*1.7:q.y*.80;float d=1.-length(q),inn=smoothstep(.0,.14,d);c=mix(c,vec3(.62,.070,.008),smoothstep(-.34,-.02,d)*.70*(1.-inn));c=mix(c,vec3(.20,.016,.010),inn);c=mix(c,vec3(.92,.20,.13),inn*smoothstep(.02,.42,-q.y));}
        float key=.5+.5*n.y;c*=mix(vec3(.80,.62,.60),vec3(1.08,1.03,.98),smoothstep(.08,.80,key+(brush-.5)*.25));c*=.94+.12*fine;
        // Lit from inside, most of all where he is thin and pale.
        lum=.90+.16*glow*smoothstep(.4,-.9,h);c=mix(c,vec3(1.30,.86,.30),rim*(.55+.30*glow));c+=vec3(1.,.62,.22)*pow(sat(dot(n,normalize(vec3(.1,.95,.25)))),16.)*.16;
      }else if(K.x<1.5){
        vec2 e=vec2(cos(uv_.x*6.28318),sin(uv_.x*6.28318))*uv_.y;vec3 gz=K.y>0.?gazeR:gazeL;float r=length(e);
        vec2 q=e-gz.xy*.20;float pr=length(q);vec3 white=mix(vec3(1.,.90,.72),vec3(1.,.66,.32),smoothstep(.3,-.9,e.y));
        c=mix(vec3(.030,.013,.009),vec3(.20,.070,.020),smoothstep(.28,.70,pr)*smoothstep(.35,-.7,q.y));c=mix(c,vec3(.45,.17,.035),smoothstep(.60,.70,pr)*.8);c=mix(c,white,smoothstep(.705,.745,pr));
        c=mix(c,vec3(1.35,1.28,1.12),smoothstep(.205,.170,length((q-vec2(.20,.27))*vec2(1.,.92))));c=mix(c,vec3(1.1,.95,.75),.75*smoothstep(.095,.070,length(q-vec2(-.20,-.27))));
        vec3 lid=mix(ORANGE,GOLD,.25);c=mix(c,vec3(.55,.085,.008),smoothstep(.93,.985,r));
        // Lids: down to blink or sleep; up from below when he laughs.
        float top=mix(1.15,-.30,shut)-.10*e.x*e.x,low=mix(-1.2,.16,joy)+mix(0.,.62,joy)*(.35-e.x*e.x)*1.2;float cov=max(smoothstep(-.03,.03,e.y-top),smoothstep(.03,-.03,e.y-low)*step(.02,joy));c=mix(c,lid*.98,cov);
        float ln=max(smoothstep(.085,.045,abs(e.y-top))*step(.02,shut),smoothstep(.085,.045,abs(e.y-low))*step(.02,joy))*step(r,.92);c=mix(c,vec3(.17,.035,.012),ln);
        lum=1.;
      }else{
        // Satin: a broad sheen, and darker into the folds.
        float s=pow(abs(dot(n,normalize(eye+vec3(.1,.9,.2)))),9.);c=vec3(.66,.040,.006)*(.50+.66*nv)+vec3(1.,.34,.08)*s*.50;c*=.93+.14*fb(uv_*vec2(5.,16.));float ed=min(uv_.x,1.-uv_.x);c=mix(c*1.5+vec3(.22,.07,.01),c,smoothstep(.0,.16,ed));
      }
      c=ailing(c*lum);gl_FragColor=vec4(haze(c,P),1.);}` });
  const silk = new E.Shader({ uniforms: U, side: E.bothSides, transparent: true, depthWrite: false, vertexShader: `attribute vec4 kind;attribute vec2 st;varying vec3 P,rest;varying vec2 uv_;varying vec4 K;${SWIM}
    void main(){vec3 q=position;rest=q;uv_=st;K=kind;float v=st.y,u=st.x,s=kind.y;
      if(kind.x<3.5){float k=v*v;q.z+=sin(phase-1.1-v*2.3+u*1.5*s)*k*(.055+beat*.85)+turn*k*.30;q.y+=s*sin(phase*.5-v*1.8+u*2.)*k*.040-lag*k*.10;q.x+=.03*k*sin(phase*.7+u*4.);}
      else if(kind.x<4.5){q.z+=sin(phase*.8-u*4.-v)*v*v*.035+turn*v*.10;}
      else if(kind.x<5.5){float a=flap*v*(.6+.4*v);q.z+=s*a*.15;q.y+=-a*.13+.02*sin(phase*1.3+u*5.)*v*v;q.x+=-abs(a)*.04;}
      else if(kind.x<6.5){q.z+=s*(.35*flap*v*.09)+.018*sin(phase*.9+u*4.)*v*v;q.x-=.02*v*sin(phase*.6);}
      else q.z+=.03*sin(phase-u*3.)*v*v;
      if(snug>0.)q=mix(q,vec3(clamp(q.x,-.35,.1),q.y*.4,q.z*.4),snug);
      q.z+=sway(max(q.x,-.62))+(q.x<-.62?(-.62-q.x)*-(sway(-.61)-sway(-.63))/.02*.55:0.);P=(modelMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}varying vec3 P,rest;varying vec2 uv_;varying vec4 K;uniform float ail,glow,snug,phase;${NOISE}
    void main(){
      float u=uv_.x,v=uv_.y,big=K.x<3.5?1.:0.;vec3 n=normalize(cross(dFdx(P),dFdy(P))),eye=normalize(cameraPosition-P);float nv=abs(dot(n,eye));
      // A soft, slightly ragged hem.
      float rays=K.x<3.5?13.:K.x<4.5?11.:7.,hem=1.-.030*(1.-pow(abs(sin(u*rays*3.1416)),.6))-.050*fb(vec2(u*5.+K.x*7.+K.y*3.,2.))*(.5+big);if(v>hem)discard;float toHem=(hem-v),side=min(u,1.-u);
      float streak=fb(vec2(u*rays*2.4+K.y*5.,v*1.8+K.x)),fine=fb(vec2(u*rays*7.,v*3.5)),ray=pow(.5+.5*cos(u*rays*6.28318),5.);
      float t=v+(streak-.5)*.55*smoothstep(0.,.3,v)-.12*ray;
      vec3 c=mix(vec3(.86,.130,.008),vec3(.96,.260,.022),smoothstep(-.02,.34,t));c=mix(c,vec3(1.,.50,.12),smoothstep(.28,.64,t));c=mix(c,vec3(1.12,.98,.74),smoothstep(.50,.98,t));
      c=mix(c,c*vec3(.96,.55,.30),ray*.50*(1.-smoothstep(.75,1.,v)));c+=vec3(1.,.60,.20)*smoothstep(.62,.9,fine)*.10;
      // Flecks of gold leaf in the tail.
      vec2 g=vec2(u*34.,v*30.);float sp=step(.955,h21(floor(g)+K.y*7.))*smoothstep(.5,.15,length(fract(g)-.5));sp*=.45+.55*sin(phase*.9+h21(floor(g))*40.);c+=vec3(1.3,.95,.38)*max(0.,sp)*smoothstep(.15,.4,v)*(.4+big);
      float al=mix(.97,.50,smoothstep(.10,.85,t));al*=mix(1.18,.86,nv);al+=.35*smoothstep(.040,.006,toHem)+.22*smoothstep(.030,.004,side);c=mix(c,vec3(1.35,1.10,.62),smoothstep(.045,.004,toHem)*.70+smoothstep(.030,.002,side)*.45);
      c*=mix(.84,1.08,nv);c*=.88+.12*glow;al*=smoothstep(hem,hem-.012,v);
      float l=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(1.02,.86,.50)*(l*.75+.18),min(1.,ail*2.));c=mix(c,vec3(.50,.55,.66)*(l*.55+.10),max(0.,ail*2.-1.));
      gl_FragColor=vec4(haze(c,P),clamp(al,0.,1.)*(1.-.4*snug));}` });
  const root = new E.Group(), A = new E.Mesh(solid.build(E), skin), B = new E.Mesh(veil.build(E), silk), all = [A, B];
  for (const m of all) {
    m.frustumCulled = false;
    m.layers.set(1);
    // The paving camera sees the reflected harbour on layer 3, including both
    // of Ember's animated meshes. Leave the shadow camera on its own layer.
    m.layers.enable(3);
    root.add(m);
  }
  B.renderOrder = 8; root.rotation.order = 'YXZ'; view.scene.add(root);
  const P = { film: true, root, mesh: { layers: { enable: n => all.forEach(m => m.layers.enable(n)) }, material: skin }, pos: E.vec(0, 0, 0), size: .225, yaw: Math.PI, pitch: 0, roll: 0, bank: 0, light: 1, ail: 0, snug: 0, shut: 0, joy: 0, talk: 0, sparkle: 1, visible: true, look: null, last: null, carry: 0, dust: [], speed: 0, tail: E.vec(0, 0, 0), blink: 2 };
  const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), inv = E.vec(0, 0, 0); let phase = 0, turn = 0, flapT = 0, yaw0 = P.yaw, joy = 0, talk = 0, shut = 0;
  P.update = (t, dt) => {
    const p = P.pos, d = P.last ? p.clone().sub(P.last) : null, v = d ? d.length() / Math.max(dt, .001) : 0; P.last = p.clone(); P.speed = ease(P.speed, Math.min(v, 6), 7, dt); const s = P.speed, rate = clamp(wrap(P.yaw - yaw0) / Math.max(dt, .001), -7, 7); yaw0 = P.yaw; turn = ease(turn, rate * .060, 6, dt); P.bank = ease(P.bank, clamp(rate * .10, -.55, .55), 5, dt);
    // He beats his tail for speed and otherwise treads water with his front fins.
    phase += dt * (3.4 + Math.min(s, 3) * 5.2) * (1 - .6 * P.ail); flapT += dt * (5.2 + 4 * Math.min(1, s)) * (1 - .6 * P.ail); own.phase.value = phase; own.beat.value = (.030 + .050 * Math.min(1, s / 1.6)) * (1 - .5 * P.ail); own.turn.value = turn; own.flap.value = Math.sin(flapT) * mix(1, .45, Math.min(1, s / 2)) + .12; own.lag.value = ease(own.lag.value, clamp(d ? d.y / Math.max(dt, .001) : 0, -1, 1), 5, dt);
    // Eyes: a blink now and then, sometimes two; and he looks at you, or at whatever has caught his eye.
    P.blink -= dt; const bl = P.blink < .13 ? Math.sin(Math.max(0, P.blink) / .13 * Math.PI) : 0; if (P.blink < 0) P.blink = Math.random() < .2 ? .30 : 1.6 + Math.random() * 3.4; joy = ease(joy, Math.max(P.joy, P.glad || 0), 10, dt); talk = ease(talk, P.talk, 26, dt); shut = ease(shut, P.shut, 6, dt); own.shut.value = Math.max(shut, bl * (1 - joy)); own.joy.value = joy; own.talk.value = talk; own.ail.value = P.ail; own.snug.value = P.snug; P.dull = ease(P.dull || 0, P.dim || 0, 2.5, dt); own.glow.value = (P.light) * (1 - .30 * P.dull); own.bow.value = ease(own.bow.value, P.bow ?? 1, 6, dt);
    for (const m of all) m.visible = P.visible; root.position.set(p.x, p.y + .013 * Math.sin(t * 2.3) + .006 * Math.sin(t * 3.7), p.z); root.rotation.set(P.roll - P.bank + (P.sway || 0) + .035 * Math.sin(t * 1.7), P.yaw - Math.PI / 2, P.pitch + (P.flip || 0) + .045 * Math.sin(t * 2.1)); { const q = 1 + .010 * Math.sin(t * 2.6); root.scale.set(P.size, P.size * q, P.size * q); } root.updateMatrixWorld(true);
    const at = P.look || view.camera.position; inv.set(at.x, at.y, at.z); root.worldToLocal(inv); for (const [k, sd] of [['gazeL', -1], ['gazeR', 1]]) { const dx = inv.x - EYE[0], dy = inv.y - EYE[1], dz = inv.z * sd - EYE[2], l = Math.hypot(dx, dy, dz) || 1, f = clamp((dx * .75 - dz * .66) / l * .85, -.62, .62), g = own[k].value; g.x = ease(g.x, f, 9, dt); g.y = ease(g.y, clamp(dy / l * .95, -.7, .7), 9, dt); }
    P.tail.set(-.47, .11, 0); root.localToWorld(P.tail);
    if (!P.visible) return; const { x, z } = p, L = P.light, wet = view.u.rain.value || view.u.soak.value;
    // His light: a tight warm heart, a wide soft halo, and a pool on the ground beneath him.
    fx.dot(x, p.y, z, E.real ? .9 : 1.5, 0xff7a18, .030 * L, 0); if (!E.real) fx.dot(x, P.ground ?? .03, z, 1.25, 0xff8f2e, (P.pool ?? (wet ? .035 : .12)) * 1.25 * L * Math.max(0, 1 - Math.max(0, p.y - (P.ground ?? 0)) * .55), 0);
    P.carry += dt * P.sparkle * (3.5 + Math.min(46, s * 22)); while (P.carry > 1) { P.carry--; const a = Math.random() * TAU, r = .05 + Math.random() * .07; P.dust.push({ x: P.tail.x + Math.cos(a) * r, y: P.tail.y + (Math.random() - .6) * .12, z: P.tail.z + Math.sin(a) * r, a: 1, d: .35 + Math.random() * .6, w: Math.random() * 6, k: .55 + Math.random() * .9 }); }
    P.dust = P.dust.filter(q => { q.a -= dt * q.d; q.y -= dt * (.05 + .05 * q.k); q.x += dt * .05 * Math.sin(t * 2 + q.w); if (q.a > 0) fx.dot(q.x, q.y, q.z, (.014 + .018 * q.a) * q.k, q.w > 3 ? 0xffd27a : 0xffb545, q.a * (.7 + .5 * Math.sin(t * 9 + q.w * 3)), 1); return q.a > 0; });
  }; return P;
}
