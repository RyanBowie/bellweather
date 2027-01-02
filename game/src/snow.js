// Everything here has a second, realistic version, chosen by the REAL define (engine/real.py has the light both of them stand in).
// Deep snow that keeps pawprints, flakes on the wind, a drift with a light in it, and clouds seen from above.
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
export const NOISE = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.15+vn(p*8.3)*.07;}';
export const LIT = `
  #ifdef REAL
  vec3 snowlit(vec3 P,vec3 N,float hollow){return snowy(P,N,visibility(P,N),1.,hollow);}
  #else
  // Snow in two tones: warm where the sun is, sky-blue where it isn't, and a fold of violet between.
  vec3 snowlit(vec3 P,vec3 N,float hollow){
    float s=dot(N,sun),k=smoothstep(-.02,.16,s)*visibility(P,N);vec3 shade=mix(vec3(.36,.50,.84),vec3(.44,.40,.72),dawn),light=mix(vec3(.90,.93,1.0),vec3(1.10,.84,.74),dawn);
    vec3 c=mix(shade*(.80+.30*N.y),light,k);c=mix(c,vec3(.72,.66,.98),(1.-abs(k*2.-1.))*.35);c*=1.-hollow*mix(.42,.30,k);
    vec2 g=floor(P.xz*42.);float t=h2(g);c+=vec3(1.,.98,.92)*step(.9965,t)*pow(max(0.,sin(t*900.+dot(normalize(cameraPosition-P),vec3(37.,21.,29.)))),8.)*k*.9*smoothstep(9.,2.,length(cameraPosition-P));
    return c+lamps(radiance(P+N*.1))*.5;}
  #endif
`;
export const mesh = (E, view, g, uniforms, vertexShader, fragmentShader, more = {}) => { const m = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, ...uniforms }, side: E.bothSides, defines: E.real ? { REAL: 1 } : {}, vertexShader, fragmentShader: E.common + NOISE + fragmentShader, ...more })); m.frustumCulled = false; m.layers.set(1); view.scene.add(m); return m; };
const geo = (E, sets, ix) => { const g = new E.Geometry(); for (const [k, a, n] of sets) g.setAttribute(k, new E.Attribute(new Float32Array(a), n)); if (ix) g.setIndex(ix); return g; };
// height(x, z) is the top of the snow. The trail runs along the path: to(x, z) gives [u, s].
export function makeSnow(E, view, { height, place, end, z0, z1, wide = 34 }) {
  const TW = 256, TH = 4096, US = 3.4, SS = end + 6, data = new Uint8Array(TW * TH * 4), trail = new E.Layers(data, TW, TH, 1); trail.magFilter = trail.minFilter = 1006; trail.needsUpdate = true;
  const P = [], N = [], U = [], ix = [], xs = []; for (let x = -wide; x <= wide + .01;) { xs.push(x); const a = Math.abs(x); x += a < 3.4 ? .16 : a < 8 ? .42 : a < 16 ? 1 : 2.4; } const zs = []; for (let z = z1; z <= z0 + .01; z += .22) zs.push(z);
  // Where a point lies along the path, for the print map.
  const line = []; for (let i = 0; i <= 700; i++) { const s = -3 + (SS + 3) * i / 700, p = place(s); line.push([p.x, p.z, s, p.a]); }
  let near = 0; const along = (x, z) => { let b = 1e9, j = near; for (let k = Math.max(0, near - 26); k < Math.min(701, near + 27); k++) { const d = (line[k][0] - x) ** 2 + (line[k][1] - z) ** 2; if (d < b) { b = d; j = k; } } const [px, pz, s, a] = line[j]; return [(x - px) * Math.cos(a) - (z - pz) * Math.sin(a), s - ((x - px) * Math.sin(a) + (z - pz) * Math.cos(a)), j]; };
  const n = xs.length; zs.forEach((z, j) => { let k = 0, b = 1e9; for (let i = 0; i <= 700; i++) { const d = Math.abs(line[i][1] - z); if (d < b) { b = d; k = i; } } near = k; xs.forEach((x, i) => { const y = height(x, z), e = .11, a = height(x - e, z) - height(x + e, z), c = height(x, z - e) - height(x, z + e), l = Math.hypot(a, 2 * e, c); P.push(x, y, z); N.push(a / l, 2 * e / l, c / l); const [u, s] = along(x, z); U.push(u, s); if (i && j) { const o = j * n + i; ix.push(o - n - 1, o - 1, o - n, o - n, o - 1, o); } }); });
  const depth = { value: 1 }, m = mesh(E, view, geo(E, [['position', P, 3], ['normal', N, 3], ['lie', U, 2]], ix), { trail: { value: trail }, depth }, 'attribute vec2 lie;varying vec3 P,N;varying vec2 L;void main(){P=position;N=normal;L=lie;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', `precision highp sampler2DArray;uniform sampler2DArray trail;uniform float depth,catAngle;uniform vec3 catAt;varying vec3 P,N;varying vec2 L;${LIT}
    float dent(vec2 l){vec2 t=vec2(l.x/${US.toFixed(2)}+.5,(l.y+3.)/${(SS + 3).toFixed(2)});return t.x<0.||t.x>1.||t.y<0.||t.y>1.?0.:texture(trail,vec3(t,0.)).r;}
    #ifdef REAL
    // Wind-packed snow: long low drifts, finer ripples across them, and a grain you only see at your feet.
    float pack(vec2 v){vec2 a=v*vec2(.50,1.7);return vn(a)*.52+vn(a*2.03+7.1)*.29+vn(a*4.1+3.7)*.15+.17*vn(v*vec2(1.6,5.1)+4.);}
    void main(){vec3 n=normalize(N);float d=length(P-cameraPosition),near=smoothstep(22.,4.,d),mid=smoothstep(48.,6.,d),steep=smoothstep(.80,.60,n.y);vec2 q=P.xz;
      float e=.016,h=dent(L),gx=dent(L+vec2(e,0.))-dent(L-vec2(e,0.)),gy=dent(L+vec2(0.,e*2.))-dent(L-vec2(0.,e*2.));vec2 g=vec2(gx,-gy*.5)*2.2*near;
      vec2 z=vec2(q.x*.85+q.y*.30,q.y-q.x*.34);float e2=.08,c0=pack(z),cx=pack(z+vec2(.85,-.34)*e2)-c0,cz=pack(z+vec2(.30,1.)*e2)-c0,amt=(.30+.95*smoothstep(.36,.66,fbm(q*.19)))*(1.-steep);
      vec2 gr=(vec2(vn(q*52.),vn(q*52.+31.))-.5)*.13*smoothstep(4.,.8,d)+(vec2(vn(q*5.),vn(q*5.+17.))-.5)*.045*near;
      n=normalize(n+vec3(gr.x+g.x-cx*1.7*amt*mid,0.,gr.y+g.y-cz*1.7*amt*mid));float vis=visibility(P,normalize(N));
      vec3 c=snowy(P,n,vis,1.,h*.8*near)*(1.-.06*smoothstep(.55,.35,c0)*mid);
      if(steep>.01){
        // Rock where it is too steep to lie: tilted beds, cracks across them, snow on every ledge.
        float tilt=P.y*.85+.25*q.x+1.9*fbm(q*.17+P.y*.06),band=fract(tilt),b0=floor(tilt),w=vn(vec2(b0*3.1,(q.x-q.y)*.7)),side=q.x*.8+q.y*.6;
        float crack=smoothstep(.07,.0,abs(vn(vec2(side*1.3+b0*5.,P.y*.5))-.5)),grit=fbm(vec2(side*3.1,P.y*3.7));
        float ledge=smoothstep(.46,.72,fbm(vec2(side*.55,P.y*1.3))*.75+.45*smoothstep(.55,.95,band)-.30*steep+.10);
        vec3 al=mix(vec3(.070,.066,.064),vec3(.185,.172,.160),w*.55+grit*.45)*(1.-.55*crack),m=normalize(normalize(N)+vec3(vn(vec2(side*2.3,P.y*2.9))-.5,.5*(vn(vec2(side*3.7,tilt*4.))-.5),vn(vec2(side*2.9+7.,P.y*2.1))-.5)*1.3);
        vec3 rk=al*(skylight(m)*(.45+.55*grit)+sunlight()*max(0.,dot(m,sun))*vis);c=mix(c,mix(rk,snowy(P,normalize(m+vec3(0.,1.4,0.)),vis,.9,0.),ledge),steep);}
      vec2 b=P.xz-catAt.xz,f=vec2(sin(catAngle),cos(catAngle));float a=dot(b,f),s=dot(b,vec2(f.y,-f.x));c*=1.-.46*exp(-(a*a*7.+s*s*26.))*smoothstep(.9,.0,abs(P.y-catAt.y));
      gl_FragColor=vec4(air(c,P),1.);}
    #else
    void main(){vec3 n=normalize(N);float d=length(P-cameraPosition),near=smoothstep(26.,5.,d);
      // Ripples the wind leaves, then the prints pressed through them.
      vec2 q=P.xz;float w=.5+.5*sin(q.x*2.1+q.y*5.2+fbm(q*.6)*7.);vec2 r=vec2(vn(q*9.)-.5,vn(q*9.+31.)-.5)*.10+vec2(.22,.48)*(w-.5)*.20*smoothstep(.35,.7,fbm(q*.23));
      float e=.016,h=dent(L),gx=dent(L+vec2(e,0.))-dent(L-vec2(e,0.)),gy=dent(L+vec2(0.,e*2.))-dent(L-vec2(0.,e*2.));vec2 g=vec2(gx,-gy*.5)*2.4*near;// Wind-carved ridges, deep enough to throw their own shade.
      float mid=smoothstep(40.,6.,d),steep=smoothstep(.80,.60,normalize(N).y);vec2 z=vec2(q.x*.85+q.y*.30,q.y*2.3-q.x*.75);float e2=.05,m=fbm(q*.31),amt=smoothstep(.36,.62,m)*(1.-steep);
      #define RIDGE(v) (pow(1.-abs(2.*vn((v)+.9*vn((v)*.6+3.)) -1.),1.6)+.35*vn((v)*3.1))
      float c0=RIDGE(z),cx=RIDGE(z+vec2(.85,-.75)*e2)-c0,cz=RIDGE(z+vec2(.30,2.3)*e2)-c0;n=normalize(n+vec3(r.x*near+g.x-cx*1.5*amt*mid,0.,r.y*near+g.y-cz*1.5*amt*mid));
      vec3 c=snowlit(P,n,h*.75*near);c*=mix(1.,.90+.13*c0,amt*mid);c=mix(c,c*vec3(.86,.92,1.03),(1.-smoothstep(.25,.55,m))*.55);
      // Where it is too steep for snow to lie, the mountain shows, with snow on its ledges.
      if(steep>.01){float b=P.y*.62+2.4*fbm(q*.21+P.y*.05)+.8*vn(q*.9),band=fract(b),ledge=smoothstep(.50,.80,fbm(vec2(q.x*.55-q.y*.4,P.y*1.1+q.y*.3))+.35*smoothstep(.62,.86,band)+.18*(1.-steep)),crack=smoothstep(.10,.02,abs(vn(vec2(q.x+q.y,P.y*.6)*1.7)-.5));vec3 rk=mix(vec3(.13,.17,.29),vec3(.27,.32,.47),vn(vec2(b*.7,(q.x-q.y)*.8)));rk*=mix(.66,1.25,smoothstep(-.1,.25,dot(n,sun))*visibility(P,n));rk*=mix(vec3(1.),vec3(1.22,.96,1.02),dawn)*(1.-.45*crack);c=mix(c,mix(rk,c,ledge),steep);}
      vec2 b=P.xz-catAt.xz,f=vec2(sin(catAngle),cos(catAngle));float a=dot(b,f),s=dot(b,vec2(f.y,-f.x));c*=1.-.40*exp(-(a*a*7.+s*s*26.))*smoothstep(.9,.0,abs(P.y-catAt.y))*vec3(1.,.86,.55);
      gl_FragColor=vec4(haze(c,P),1.);}
    #endif
`); m.layers.enable(3);
  let dirty = false, last = [[9, 9], [9, 9], [9, 9], [9, 9]]; const press = (x, z, R, k) => { near = Math.max(0, line.findIndex(l => l[1] <= z)); const [u, s] = along(x, z), cx = (u / US + .5) * TW, cy = (s + 3) / (SS + 3) * TH, rx = R / US * TW, ry = R * 1.25 / (SS + 3) * TH, X = Math.ceil(rx * 1.7), Q = Math.ceil(ry * 1.7); for (let j = -Q; j <= Q; j++) for (let i = -X; i <= X; i++) { const px = Math.round(cx + i), py = Math.round(cy + j); if (px < 0 || py < 0 || px >= TW || py >= TH) continue; const d = Math.hypot((px - cx) / rx, (py - cy) / ry), v = d < 1 ? k * (1 - d * d * .35) : k * .65 * Math.max(0, 1 - (d - 1) * 2.4), o = (py * TW + px) * 4; if (v * 255 > data[o]) { data[o] = v * 255; dirty = true; } } };
  return { mesh: m, press, depth,
    // Every paw that comes down leaves its mark; heal lets falling snow fill them in again.
    update(paws, floor, dt, heal = 0) { paws.forEach((p, i) => { const w = (this.was ||= [])[i] || [p.x, p.z], still = Math.hypot(p.x - w[0], p.z - w[1]) < dt * .25; this.was[i] = [p.x, p.z]; if (still && p.y - floor < .035 && Math.hypot(p.x - last[i][0], p.z - last[i][1]) > .10) { last[i] = [p.x, p.z]; press(p.x, p.z, .058, 1); } }); if (heal > 0 && (this.t = (this.t || 0) + dt) > .5) { this.t = 0; const k = Math.max(1, heal * 3 | 0); for (let i = 0; i < data.length; i += 4) if (data[i]) data[i] = Math.max(0, data[i] - k); dirty = true; } if (dirty) { trail.needsUpdate = true; dirty = false; } },
    clear() { data.fill(0); trail.needsUpdate = true; last = [[9, 9], [9, 9], [9, 9], [9, 9]]; } };
}
// Flakes in a box that travels with the camera. amount 0 to 1; wind in metres a second.
export function makeFlakes(E, view, n = 5200) {
  const at = []; for (let i = 0; i < n; i++) at.push(hash(i), hash(i + .31), hash(i + .67), hash(i + .83)); const g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new E.Per(new Float32Array(at), 4)); g.instanceCount = n;
  const amount = { value: .2 }, blown = { value: view.camera.position.clone().set(0, 0, 0) }, wind = { value: view.camera.position.clone().set(0, 0, 0) }; let slow = 0;
  const m = mesh(E, view, g, { amount, blown, wind }, `attribute vec4 at;uniform vec3 blown,wind;uniform float clock,amount;varying vec2 q;varying float A;varying vec3 P;void main(){q=position.xy;vec3 box=vec3(13.,8.,13.),p=at.xyz*box+blown*(.75+.5*at.w)+vec3(.5*sin(clock*1.1+at.w*40.),0.,.5*cos(clock*.9+at.w*31.));P=cameraPosition+mod(p-cameraPosition,box)-box*.5;
    vec4 v=viewMatrix*vec4(P,1.);float d=-v.z,s=(.010+.020*at.w*at.w)*mix(1.,1.35,amount);vec3 w=(viewMatrix*vec4(wind,0.)).xyz;vec2 along=normalize(w.xy+vec2(1e-4));float speed=min(5.5,length(w.xy)*.42);vec2 o=position.xy*s;o+=along*dot(position.xy,along)*s*speed;v.xy+=o*(1.+.05*d);A=step(at.w*.999,amount)*smoothstep(.35,1.1,d)*smoothstep(6.5,4.6,length(P-cameraPosition))/(1.+speed*.16);gl_Position=projectionMatrix*v;}`,
    'varying vec2 q;varying float A;varying vec3 P;void main(){float a=A*smoothstep(1.,.2,length(q));if(a<.01)discard;\n#ifdef REAL\ngl_FragColor=vec4(through(skylight(vec3(0.,.4,0.))*1.25+sunlight()*.22,P),a*.72);return;\n#endif\ngl_FragColor=vec4(mix(vec3(.96,.98,1.06),vec3(1.2,.96,.86),dawn),a*.92);}', { transparent: true, depthWrite: false }); m.renderOrder = 44;
  return { mesh: m, amount, wind: wind.value, update(dt) { slow += dt; blown.value.addScaledVector(wind.value, dt); } };
}
// A drift. grow 0 to 1 is how much has settled; ember is the light inside it.
export function makeDrift(E, view, x, y, z, r, height, yaw = 0) {
  const P = [], N = [], G = [], ix = [], U = 44, W = 18; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * 6.2832, k = j / W, R = 1.5 * k, lump = 1 + (.10 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7)) * k, h = Math.pow(Math.max(0, Math.cos(k * 1.5708)), 1.35), X = Math.cos(a) * R * lump, Z = Math.sin(a) * R * lump; P.push(X, h, Z); G.push(height(x + X * r, z + Z * r) - y); N.push(Math.cos(a) * k, 1.05 - k * .7, Math.sin(a) * k); if (i < U && j < W) { const o = j * (U + 1) + i; ix.push(o, o + 1, o + U + 1, o + 1, o + U + 2, o + U + 1); } }
  const grow = { value: 0 }, ember = { value: 0 }, at = { value: view.camera.position.clone().set(x, y, z) }, hole = { value: 0 }, heart = { value: at.value.clone().add({ x: -.34, y: .46, z: .40 }) }, m = mesh(E, view, geo(E, [['position', P, 3], ['normal', N, 3], ['land', G, 1]], ix), { grow, ember, at, hole, heart }, `attribute float land;uniform vec3 at;uniform float grow,hole;varying vec3 P,N;varying vec3 Q;void main(){Q=position;vec3 p=position*vec3(${r.toFixed(2)},.80*grow,${r.toFixed(2)});p.y-=hole*.16*exp(-dot(position.xz-vec2(${(Math.sin(yaw) * .42).toFixed(3)},${(Math.cos(yaw) * .42).toFixed(3)}),position.xz-vec2(${(Math.sin(yaw) * .42).toFixed(3)},${(Math.cos(yaw) * .42).toFixed(3)}))*9.);P=p+at+vec3(0.,land-.03,0.);N=normalize(normal*vec3(1.,1.4,1.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    `uniform float ember,grow;uniform vec3 heart;varying vec3 P,N,Q;${LIT}void main(){if(grow<.01)discard;vec3 n=normalize(N+vec3(vn(P.xz*7.)-.5,0.,vn(P.xz*7.+9.)-.5)*.25);vec3 c=snowlit(P,n,0.);float d=length(Q.xz),b=length((P-heart)*vec3(1.,1.25,1.));c=mix(c,vec3(.17,.21,.38)*(.55+.45*n.y),min(1.,ember*4.)*smoothstep(1.45,.6,d));
    // Light from inside: strongest where the snow lies thinnest over him, soaking outwards through the rest.
    float thin=(.82+.36*vn(P.xz*3.+4.))*smoothstep(1.30,.45,d);c+=ember*thin*(vec3(.95,.36,.03)*exp(-b*b*2.2)*.85+vec3(.75,.42,.06)*exp(-b*b*8.)*.95+vec3(.30,.09,.03)*exp(-b*1.5)*.35);gl_FragColor=vec4(haze(c,P),1.);}`); return { mesh: m, grow, ember, hole, heart };
}
// The clouds from above, all the way out.
export function makeCloudSea(E, view, y, cz) {
  const P = [], ix = [], U = 150, W = 130; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = i / U * 2 - 1, b = j / W; P.push(Math.sign(a) * Math.pow(Math.abs(a), 1.7) * 150, 0, cz + 30 - 190 * Math.pow(b, 1.6)); if (i < U && j < W) { const o = j * (U + 1) + i; ix.push(o, o + 1, o + U + 1, o + 1, o + U + 2, o + U + 1); } }
  const show = { value: 0 }, m = mesh(E, view, geo(E, [['position', P, 3]], ix), { show, level: { value: y } }, `uniform float level,clock;varying vec3 P;varying float H;${NOISE}float roll(vec2 p){float a=0.,k=1.;p=p*.055+vec2(clock*.006,0.);for(int i=0;i<4;i++){a+=k*abs(2.*vn(p)-1.);k*=.50;p=p*2.1+4.3;}return a*1.45+.28;}void main(){P=position;H=roll(P.xz);P.y=level+(H-1.15)*${E.real ? '2.3' : '2.6'};gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    `uniform float show;varying vec3 P;varying float H;float roll(vec2 p){float a=0.,k=1.;p=p*.055+vec2(clock*.006,0.);for(int i=0;i<6;i++){a+=k*abs(2.*vn(p)-1.);k*=.50;p=p*2.1+4.3;}return a*1.45+.28;}
    #ifdef REAL
    // The tops of low cloud: soft heaps, barely shaded, blue in the hollows, and lost in the light far out.
    float heaps(vec2 p){float a=0.,k=1.;p=p*.042+vec2(clock*.005,0.);for(int i=0;i<5;i++){float v=2.*vn(p)-1.;a+=k*(1.-v*v);k*=.47;p=p*2.07+4.3;}return a;}
    void main(){float d=length(P-cameraPosition),e=.9+d*.02,h=heaps(P.xz),gx=heaps(P.xz+vec2(e,0.))-h,gz=heaps(P.xz+vec2(0.,e))-h;vec3 n=normalize(vec3(-gx*8.5/e,1.,-gz*8.5/e));
      float k=smoothstep(-.10,.85,dot(n,sun)+.34*(h-1.25)),s=max(0.,dot(normalize(P-cameraPosition),sun));
      vec3 lo=mix(vec3(.44,.52,.64),vec3(.245,.265,.385),dawn),hi=mix(vec3(.98,.99,1.),vec3(1.02,.66,.50),dawn),c=mix(lo,hi,k)*(.80+.20*smoothstep(.8,1.7,h));c+=mix(vec3(.10,.09,.07),vec3(.62,.28,.10),dawn)*pow(s,10.);
      float a=show*smoothstep(1.2,9.,d);if(a<.01)discard;gl_FragColor=vec4(through(c,P),a);return;}
    #else
    void main(){float e=.5,h=roll(P.xz),gx=roll(P.xz+vec2(e,0.))-h,gz=roll(P.xz+vec2(0.,e))-h;vec3 n=normalize(vec3(-gx*3.2,1.,-gz*3.2));float k=smoothstep(.12,.40,dot(n,sun)+.10*(h-1.1)),d=length(P-cameraPosition);vec3 lo=mix(vec3(.42,.54,.90),vec3(.40,.31,.66),dawn),hi=mix(vec3(1.05,1.06,1.12),vec3(1.34,.92,.74),dawn);vec3 c=mix(lo,hi,k)*(.86+.16*smoothstep(.6,1.6,h));float a=show*smoothstep(1.2,7.,d);if(a<.01)discard;gl_FragColor=vec4(haze(c,P),a);}
    #endif
`, { transparent: true, depthWrite: true }); m.renderOrder = 20; return { mesh: m, show };
}
// A heap of the same snow, any shape. f(u, v) gives [x, y, z, land]: where the top is, and the ground under it.
// gap is a hole in it: x, z, how wide, and how far gone. side is which way a channel runs across, or nothing for a bowl.
export function heap(E, view, f, nu, nv, side = null) {
  const P = [], N = [], G = [], ix = [], at = (i, j) => f(Math.max(0, Math.min(1, i / nu)), Math.max(0, Math.min(1, j / nv))); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = at(i, j), a = at(i + .6, j), b = at(i - .6, j), c = at(i, j + .6), d = at(i, j - .6), U = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], V = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = Math.hypot(...n); if (l < 1e-9) { n = [0, 1, 0]; l = 1; } if (n[1] < 0) l = -l; P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); G.push(p[3]); if (i < nu && j < nv) { const o = j * (nu + 1) + i; ix.push(o, o + 1, o + nu + 1, o + 1, o + nu + 2, o + nu + 1); } }
  const gap = { value: view.u.vessel.value.clone().set(0, 0, 1, 0) }, m = mesh(E, view, geo(E, [['position', P, 3], ['normal', N, 3], ['land', G, 1]], ix), { gap }, `attribute float land;uniform vec4 gap;varying vec3 P,N;varying float K,H;void main(){P=position;vec2 d=P.xz-gap.xy;float l=${side ? `abs(dot(d,vec2(${side[0].toFixed(4)},${side[1].toFixed(4)})))` : 'length(d)'};l+=.07*sin(P.x*9.+P.y*7.)+.05*sin(P.z*13.);K=gap.w*smoothstep(gap.z,gap.z*.42,l);P.y=mix(P.y,land-.07,K);H=P.y-land;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    `varying vec3 P,N;varying float K,H;${LIT}void main(){if(H<-.03)discard;vec3 f=normalize(cross(dFdx(P),dFdy(P)));f*=sign(f.y+1e-5);vec3 n=normalize(mix(normalize(N),f,smoothstep(.02,.25,K)*.75)+vec3(vn(P.xz*7.)-.5,0.,vn(P.xz*7.+9.)-.5)*.28+vec3(vn(P.xz*31.)-.5,0.,vn(P.xz*31.+5.)-.5)*.16);vec3 c=snowlit(P,n,.30*K);gl_FragColor=vec4(haze(c,P),1.);}`); m.layers.enable(3); return { mesh: m, gap: gap.value };
}
