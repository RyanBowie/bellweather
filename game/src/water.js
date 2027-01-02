// Living water: fine ripple rings, koi, lamp-lit mist and falling water. The big waves are the original simulation's.
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.15+vn(p*8.3)*.07;}`;
export function makeWater(view, level = -1.19) {
  const U = view.u, W = { n: 0, koi: [] };
  W.ring = (x, z, amp = 1, push = 0) => { U.drips.value[W.n++ % 24].set(x, z, U.clock.value, amp); if (push) view.tide.disturb(x, z, push, .5); else W.flow?.poke(x, z, -.010 * amp, .24); };
  W.addKoi = list => { W.koi = list.map(([x, z, size], i) => ({ x, z, a: i * 1.3, size, home: [x, z], p: i * 2.1, near: 0 })); };
  W.update = (t, dt, scare) => {
    W.koi.forEach((k, i) => { const hx = k.home[0] - k.x, hz = k.home[1] - k.z, d = scare ? Math.hypot(k.x - scare.x, k.z - scare.z) : 9; let want = Math.atan2(hx + 2.6 * Math.sin(t * .13 + k.p), hz + 3.4 * Math.cos(t * .11 + k.p * 1.7)), v = .20 + .08 * Math.sin(t * .4 + k.p); if (d < 2.3) { want = Math.atan2(k.x - scare.x, k.z - scare.z); v = 1.15; if (!k.near) W.ring(k.x, k.z, .8, .006); } k.near = d < 2.3; k.a += Math.atan2(Math.sin(want - k.a), Math.cos(want - k.a)) * Math.min(1, dt * (d < 2.3 ? 3.4 : .7)); k.x += Math.sin(k.a) * v * dt; k.z += Math.cos(k.a) * v * dt; U.koi.value[i].set(k.x, k.z, k.a, k.size); W.flow?.stir(k.x, k.z, Math.sin(k.a) * v, Math.cos(k.a) * v, .28 * k.size + .08, d < 2.3 ? .5 : .12); if (Math.random() < dt * .012) W.ring(k.x + Math.sin(k.a) * .2, k.z + Math.cos(k.a) * .2, .45); });
  };
  void level; return W;
}
// Sheets of mist that catch the colour of nearby lamps. spots: [x, y, z, width, height, strength].
export function makeMist(E, view, spots, { tint = [.20, .32, .31], drift = .05, glow = .34, veil = { value: 1 }, thick = 1 } = {}) {
  // Real mist has no colour of its own: it is grey, and takes what the lamps and the moon give it.
  const grey = tint[0] * .3 + tint[1] * .5 + tint[2] * .2, REAL = `float soft=smoothstep(.26,.92,n),b=soft*smoothstep(0.,.42,q.x)*smoothstep(1.,.58,q.x)*smoothstep(1.,.12,q.y)*smoothstep(0.,.16,q.y)*smoothstep(1.4,5.2,d)*min(.8,K*${(1.15 * thick).toFixed(2)})*veil;if(b<.004)discard;vec3 near=bulbs(radiance(P));near/=1.+.35*dot(near,vec3(.3,.5,.2));gl_FragColor=vec4(through((vec3(${(grey * .135).toFixed(4)})+mix(vec3(0.),vec3(${tint.map(v => (v * .05).toFixed(4))}),.6)+sunlight()*mix(.085,.15,wild)+near*${(glow * .42).toFixed(3)})*(.72+.5*n),P),b);return;`;
  const n = spots.length, pos = [], uv = [], at = [], sz = [], ix = []; spots.forEach(([x, y, z, w, h, k], i) => { for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { pos.push(a, b, 0); uv.push(a + .5, b); at.push(x, y, z); sz.push(w, h, k + i * 10); } const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new E.Geometry(), A = (k, a, s) => g.setAttribute(k, new E.Attribute(new Float32Array(a), s)); A('position', pos, 3); A('uv', uv, 2); A('at', at, 3); A('size', sz, 3); g.setIndex(ix);
  const m = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, veil }, defines: E.real ? { REAL: 1 } : {}, transparent: true, depthWrite: false, side: E.bothSides, vertexShader: `attribute vec3 at,size;uniform float clock;varying vec2 q;varying vec3 P;varying float K,S;void main(){q=uv;S=floor(size.z/10.);K=size.z-S*10.;vec3 a=at;a.x+=sin(clock*.05+S*1.7)*1.1;vec2 e=normalize(cameraPosition.xz-a.xz);P=a+vec3(e.y,0.,-e.x)*position.x*size.x+vec3(0.,position.y*size.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}${NOISE}uniform float veil;varying vec2 q;varying vec3 P;varying float K,S;void main(){float d=length(P-cameraPosition);vec2 u=vec2(P.x+P.z,P.y*1.7)*.34+S*3.1;float n=fbm(u+vec2(clock*${drift.toFixed(3)},-clock*.021)+fbm(u*.7-clock*.03)*.9);${E.real ? REAL : ''}float a=smoothstep(.34,.80,n)*smoothstep(0.,.30,q.x)*smoothstep(1.,.70,q.x)*smoothstep(1.,.25,q.y)*smoothstep(0.,.10,q.y)*smoothstep(1.4,4.6,d)*K*veil;if(a<.004)discard;vec3 c=vec3(${tint.map(v => v.toFixed(3))})*(.75+.5*n)+lamps(radiance(P))*${glow.toFixed(2)};gl_FragColor=vec4(misted(c,P),a);}` }));
  m.layers.set(1); m.layers.enable(5); m.frustumCulled = false; m.renderOrder = 40; view.scene.add(m); void n; return m;
}
// Falling water. path(u, v) gives a point: u across, v from lip (0) to pool (1). speed in metres a second.
export function makeFall(E, view, path, { width = 1, height = 1, speed = 2.4, nu = 14, nv = 26, glow = .0, alpha = .85 } = {}) {
  const pos = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...path(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const o = j * (nu + 1) + i; ix.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); } }
  const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array(pos), 3)); g.setAttribute('uv', new E.Attribute(new Float32Array(uv), 2)); g.setIndex(ix);
  // Falling water by moonlight: a grey veil in long threads that break up on the way down, never a white sheet.
  const REAL = `{float W=${width.toFixed(2)},H=${height.toFixed(2)},t=clock*${speed.toFixed(2)},v=pow(q.y,.72)*H,x=q.x*W;float sway=fbm(vec2(x*1.3,v*.35-t*.25))-.5,lace=vn(vec2((x+sway*.16)*34.,v*.55-t*1.15)),fine_=vn(vec2((x+sway*.10)*92.,v*1.3-t*1.9)),clump=fbm(vec2(x*4.+sway*2.,v*.50-t*.75)),gush=smoothstep(.25,.68,fbm(vec2(x*2.1+3.,v*.22-t*.42)));
      float body=.50*clump+.30*lace+.20*fine_,thread=smoothstep(.34,.72,body+.10*q.y)*mix(.45,1.15,gush),edge=smoothstep(0.,.16+.16*clump,q.x)*smoothstep(1.,.84-.16*clump,q.x);
      vec3 near=bulbs(radiance(P));near/=1.+.3*dot(near,vec3(.3,.5,.2));vec3 L=skylight(vec3(0.,.6,0.))*1.5+sunlight()*.42+near*.55;vec3 c=mix(vec3(.10,.115,.12),vec3(.80,.84,.86),thread*.9)*L;
      float al=edge*mix(.22,${alpha.toFixed(2)},thread)*smoothstep(1.02,.90,q.y)*smoothstep(0.,.03,q.y);if(al<.01)discard;gl_FragColor=vec4(through(c*1.22,P),al);return;}`;
  const m = new E.Mesh(g, new E.Shader({ uniforms: view.u, defines: E.real ? { REAL: 1 } : {}, transparent: true, depthWrite: false, side: E.bothSides, vertexShader: `uniform float clock;varying vec2 q;varying vec3 P;void main(){q=uv;P=(modelMatrix*vec4(position,1.)).xyz;P.xz+=.025*uv.y*vec2(sin(clock*7.+uv.x*19.+uv.y*8.),cos(clock*6.1+uv.x*23.));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}${NOISE}varying vec2 q;varying vec3 P;void main(){${E.real ? REAL : ''}float W=${width.toFixed(2)},H=${height.toFixed(2)};float v=pow(q.y,.72)*H,t=clock*${speed.toFixed(2)};float a=fbm(vec2(q.x*W*5.5,v*.75-t)),b=fbm(vec2(q.x*W*15.+a*1.5,v*1.7-t*1.7)),s=vn(vec2(q.x*W*38.,v*2.6-t*2.5));float body=a*.55+b*.45,foam=smoothstep(.46,.74,body+.16*q.y+.12*(s-.5));float edge=smoothstep(0.,.10+.06*a,q.x)*smoothstep(1.,.90-.06*a,q.x),gap=smoothstep(.18,.40,body+.25*(1.-q.y));
      vec3 L=lamps(radiance(P))+mix(vec3(.10,.16,.19),vec3(.24,.35,.44),festival);vec3 c=mix(vec3(.05,.13,.145),vec3(.80,.93,.96),foam*.85+.12*s)*L*1.55+vec3(${glow.toFixed(2)})*foam;float al=edge*gap*mix(.42,${alpha.toFixed(2)},foam)*smoothstep(1.02,.93,q.y);if(al<.01)discard;gl_FragColor=vec4(haze(c,P),al);}` }));
  m.layers.set(1); m.layers.enable(3); m.layers.enable(5); m.frustumCulled = false; m.renderOrder = 34; view.scene.add(m); return m;
}
// Spray and foam where water lands: call every frame.
export function makeSpray(fx, water, { x, y, z, w = 1, d = .3, power = 1, tint = 0xb8dce0 }) {
  const L = []; let carry = 0, ring = 0; return (t, dt) => {
    carry += dt * 46 * power * w; while (carry > 1) { carry--; const a = Math.random() * 6.28; L.push({ x: x + (Math.random() - .5) * w, y: y + .03, z: z + (Math.random() - .5) * d, vx: Math.cos(a) * .5 * power, vy: .8 + Math.random() * 1.5 * power, vz: Math.sin(a) * .5 * power, a: 1, r: .02 + Math.random() * .03 }); }
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.vy -= 6.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a -= dt * 1.5; if (p.a <= 0 || p.y < y) { L.splice(i, 1); continue; } fx.dot(p.x, p.y, p.z, p.r, tint, p.a * .5, 0); }
    for (let i = 0; i < 4; i++) fx.dot(x + Math.sin(t * .7 + i * 2) * w * .5, y + .22 + .16 * Math.sin(t * .9 + i), z + Math.cos(t * .6 + i) * d, .9 * power + .4, tint, .030 * power, 0);
    ring += dt; if (ring > .30) { ring = 0; water?.ring(x + (Math.random() - .5) * w, z + (Math.random() - .5) * d, .8 * power, .010 * power); }
  };
}
// Moonlight coming down through leaves. shafts: [x, y, z, width, length, lean, strength].
export function makeShafts(E, view, list) {
  const pos = [], uv = [], at = [], sz = [], ix = []; list.forEach(([x, y, z, w, h, l, k], i) => { for (const [a, b] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { pos.push(a, b, l); uv.push(a + .5, b); at.push(x, y, z); sz.push(w, h, k + i * 10); } const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new E.Geometry(), A = (k, a, s) => g.setAttribute(k, new E.Attribute(new Float32Array(a), s)); A('position', pos, 3); A('uv', uv, 2); A('at', at, 3); A('size', sz, 3); g.setIndex(ix);
  const m = new E.Mesh(g, new E.Shader({ uniforms: view.u, transparent: true, depthWrite: false, side: E.bothSides, vertexShader: `attribute vec3 at,size;varying vec2 q;varying vec3 P;varying float K,S;void main(){q=uv;S=floor(size.z/10.);K=size.z-S*10.;vec2 e=normalize(cameraPosition.xz-at.xz);P=at+vec3(e.y,0.,-e.x)*position.x*size.x*(1.25-.5*position.y)+vec3(position.z*position.y*size.y,position.y*size.y,-.25*position.y*size.y);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `${E.common}${NOISE}varying vec2 q;varying vec3 P;varying float K,S;void main(){float d=length(P-cameraPosition),x=abs(q.x-.5)*2.;float ray=.35+.65*vn(vec2(q.x*7.+S*3.,clock*.06+S)),dust=.72+.5*fbm(vec2(q.x*3.+S,q.y*5.-clock*.05));float a=pow(1.-x,1.4)*ray*dust*smoothstep(0.,.22,q.y)*smoothstep(1.,.62,q.y)*smoothstep(1.2,5.,d)*K*(1.-gloom.w);if(a<.003)discard;gl_FragColor=vec4(${E.real ? 'vec3(.30,.36,.45)' : 'vec3(.42,.66,.98)'},a${E.real ? '*.42' : ''});}` }));
  m.layers.set(1); m.frustumCulled = false; m.renderOrder = 38; view.scene.add(m); return m;
}
// The dark inside a hole: a soft black sheet that can be lifted.
export function makeBlack(E, view, [x, y, z], w, h) {
  const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = { value: 1 };
  const m = new E.Mesh(g, new E.Shader({ uniforms: { a }, transparent: true, depthWrite: true, side: E.bothSides, vertexShader: 'varying vec3 P;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'uniform float a;varying vec3 P;void main(){float d=length(P-cameraPosition);gl_FragColor=vec4(mix(' + (E.real ? 'vec3(.0010,.0013,.0016)' : 'vec3(.0012,.0025,.005)') + ',' + (E.real ? 'vec3(.0045,.0062,.0080)' : 'vec3(.034,.066,.118)') + ',1.-exp(-.052*max(0.,d-3.))),a);}' })); m.position.set(x, y, z); m.scale.set(w, h, 1); m.layers.set(1); m.renderOrder = 30; view.scene.add(m); m.dark = a; return m;
}
