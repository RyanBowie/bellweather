import { readCarved, readDyed } from './carve.js';
// Loads the original Bellweather engine and gives the story a few simple handles on it.
export async function loadEngine(meter) {
  const file = name => meter ? meter.download(name) : fetch(name).then(r => {
    if (!r.ok) throw new Error('Could not load ' + name);
    return r.blob();
  });
  const [E, cat, carved, small] = await Promise.all([script(meter), file('cat.bin'), file('carved.bin'), file('creatures.bin')]);
  E.sculpt = readSculpt(await cat.arrayBuffer());
  E.carved = readCarved(await carved.arrayBuffer()); E.creatures = readDyed(await small.arrayBuffer());
  E.surfaces = surfaces;
  return E;
}
// The world's surfaces (tools/world/textures.py): relief in two channels, tone, roughness. The leaves and the noise are still the original's.
export async function surfaces(old, size, onTexture = () => {}) {
  const photographed = skins(size);
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { onTexture(); ok(i); }; i.onerror = () => no(new Error('The surfaces could not be loaded')); i.src = 'surfaces/' + n + '.webp'; });
  const sets = await Promise.all(['nx', 'ny', 'tone', 'rough'].map(load)), c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), out = new Uint8Array(size * size * 4 * 16); c.canvas.width = c.canvas.height = size;
  for (let k = 0; k < 16; k++) {
    const o = k * size * size * 4, fresh = k > 0 && k < 12;
    if (!fresh) { const q = old.width / 4; c.clearRect(0, 0, size, size); c.drawImage(old, q * (k % 4), q * Math.floor(k / 4), q, q, 0, 0, size, size); out.set(c.getImageData(0, 0, size, size).data, o); continue; }
    sets.forEach((im, ch) => { const q = im.width / 4; c.drawImage(im, q * (k % 4), q * Math.floor(k / 4), q, q, 0, 0, size, size); const d = c.getImageData(0, 0, size, size).data; for (let i = 0; i < d.length; i += 4) out[o + i + ch] = d[i]; });
  } await photographed; return out;
}
// Photographed surfaces for the realistic look (tools/world/skins.py): a = colour and cavities, b = lean, roughness.
// They are read once. Every chapter has a canvas of its own, so each makes its own textures from them.
const KINDS = 24; let cut = null;
// Cutting the sheets up and joining their channels is slow, so three helpers share it while the map is being built.
const HELPER = `onmessage=async({data:{base,size,from,to}})=>{try{
  const sheets=await Promise.all(['colour','nx','ny','ao','rough'].map(async n=>createImageBitmap(await (await fetch(base+n+'.webp')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'})));
  const n=to-from,a=new Uint8Array(size*size*4*n),b=new Uint8Array(size*size*4*n).fill(255),c=new OffscreenCanvas(size,size).getContext('2d',{willReadFrequently:true}),tile=(im,k)=>{const q=im.width/4;c.drawImage(im,q*(k%4),q*(k>>2),q,q,0,0,size,size);return c.getImageData(0,0,size,size).data};
  for(let k=from;k<to;k++){const o=(k-from)*size*size*4;a.set(tile(sheets[0],k),o);[[1,b,0],[2,b,1],[4,b,2],[3,a,3]].forEach(([s,out,ch])=>{const d=tile(sheets[s],k);for(let i=0;i<d.length;i+=4)out[o+i+ch]=d[i]})}
  postMessage({a,b},[a.buffer,b.buffer])}catch(e){postMessage({error:String(e)})}}`;
async function skins(size) {
  const E = window.Bellweather; E.skin = null; if (!E.real) return;
  if (!cut || cut.size !== size) {
    const url = URL.createObjectURL(new Blob([HELPER], { type: 'text/javascript' })), base = new URL('skins/', document.baseURI).href, N = size * size * 4, a = new Uint8Array(N * KINDS), b = new Uint8Array(N * KINDS);
    await Promise.all([0, 8, 16].map(from => new Promise((ok, no) => { const w = new Worker(url), fail = () => { w.terminate(); no(new Error('The photographed surfaces could not be loaded')); }; w.onerror = fail; w.onmessage = ({ data }) => { if (data.error) return fail(); a.set(data.a, from * N); b.set(data.b, from * N); w.terminate(); ok(); }; w.postMessage({ base, size, from, to: from + 8 }); })));
    URL.revokeObjectURL(url); cut = { size, a, b };
  }
  E.skin = Object.fromEntries(['a', 'b'].map(k => { const t = new E.Layers(cut[k], size, size, KINDS); t.minFilter = 1008; t.magFilter = 1006; t.wrapS = t.wrapT = 1000; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true; return [k, t]; }));
}
// How deep still water is, for its shader: height(x, z) is the bed. box: [x, z, metres across].
export function bedOf(E, view, height, level, [x0, z0, wide]) {
  const n = 320, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[(j * n + i) * 4] = Math.max(0, Math.min(255, (level - height(x0 + (i + .5) / n * wide, z0 + (j + .5) / n * wide)) * 255));
  const t = new E.Layers(d, n, n, 1); t.minFilter = t.magFilter = 1006; t.needsUpdate = true; view.u.bed.value = t; view.u.bedAt.value.set(x0, z0, 1 / wide, 1);
}
// The Blender cat (tools/cat/sculpt.py): each part's shape, and how its fur lies.
function readSculpt(bin) {
  const v = new DataView(bin), hl = v.getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hl))), S = {}; let o = 4 + hl;
  for (const { name, verts: n, tris } of list) {
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), q = new Int16Array(bin, o, n * 3); o += n * 6; for (let i = 0; i < n * 3; i++) P[i] = q[i] / 9000;
    const m = new Int8Array(bin, o, n * 3); o += n * 3; for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1; for (let c = 0; c < 3; c++) N[i + c] = m[i + c] / l; }
    const flow = new Int8Array(bin, o, n * 3); o += n * 3; const map = new Uint8Array(bin, o, n * 4); o += n * 4; o += o % 2; const index = tris ? new Uint16Array(bin, o, tris * 3) : null; o += tris * 6; S[name] = { n, P, N, flow, map, index };
  } return S;
}
async function script(meter) {
  const url = meter ? URL.createObjectURL(await meter.download('engine.js')) : 'engine.js';
  const s = document.createElement('script');
  try {
    return await new Promise((ok, no) => {
      s.src = url;
      s.onload = () => window.Bellweather ? ok(window.Bellweather) : no(new Error('The game file is incomplete'));
      s.onerror = () => no(new Error('The game file could not be loaded'));
      document.head.append(s);
    });
  } finally {
    s.remove();
    if (meter) URL.revokeObjectURL(url);
  }
}
// Small props built with the original drawing tools, away from the baked street.
export function props(E, view) {
  const loose = () => new E.Shapes({ space: { add: () => ({}), perch() {}, floor: () => ({ y: 0, support: null }), nearby: () => [] }, lights: [], glows: [], petals: [], steam: [], piles: [], parts: {} });
  const add = pen => { const o = pen.finish(view.material); o.traverse(c => c.layers.set(1)); view.scene.add(o); return o; };
  return { pen: () => new E.Shapes(), loose, add, group: () => { const g = new E.Group(); view.scene.add(g); return g; } };
}
// The original skyfish, made young: orange back, cream belly, big eyes and no whiskers yet.
export function skyfish(E, view, count, paper = false) {
  const swap = (text, a, b) => { if (!text.includes(a)) throw new Error('The skyfish has changed'); return text.replace(a, b); };
  const shape = swap(E.fishVertex, 'vec3 q=position;', 'vec3 q=position;rest=position;if(surface.x>2.5&&surface.x<3.5){vec3 e=vec3(.67,.10,.262*sign(position.z));if(length(position-e)<.15)q=e+(position-e)*vec3(1.42,1.42,1.15);}if(snug>0.){vec3 h=q;h.x=h.x<0.?h.x*.30:h.x;float l=length(h.yz);h.yz*=min(1.,mix(.58,.72,smoothstep(-.1,.4,h.x))/max(l,.001));h.yz*=mix(.62,1.,smoothstep(-.3,.25,h.x));q=mix(q,h,snug);}').replace('varying float part;', 'varying float part;varying vec3 rest;uniform float snug;');
  const colour = swap(swap(E.fishFragment, 'varying float part;', 'varying float part;varying vec3 rest;uniform float ail,shut;'), 'gl_FragColor=vec4(haze(c*1.063,p),1.);', `if(part>3.5&&part<4.5)discard;
  float shade=dot(c,vec3(.3,.5,.2)),edge=pow(1.-abs(dot(normalize(N),eye)),2.);vec2 look=(rest.xy-vec2(.675,.102))/.115;
  if(part>2.5&&part<3.5&&rest.x<.86){
    float r=length(look);c=mix(vec3(.030,.014,.018),vec3(.22,.075,.02),smoothstep(.25,.72,r)*step(look.y,.1));c=mix(c,vec3(1.,.60,.24),smoothstep(.80,.88,r));
    c=mix(c,vec3(1.9,1.75,1.45),smoothstep(.27,.20,length(look-vec2(.24,.32)))+.7*smoothstep(.15,.09,length(look+vec2(.26,.34))));
  }else if(part>2.5){c=vec3(.62,.13,.03);}
  else{
    float back=smoothstep(-.27,.17,rest.y+.05*sin(rest.x*9.));vec3 warm=mix(vec3(1.,.50,.17),vec3(1.,.135,.006),back);
    if(part>1.5)warm=mix(vec3(1.,.15,.01),vec3(1.,.47,.15),smoothstep(.1,1.,st.y));
    c=warm*(.72+.52*shade)+vec3(1.,.40,.08)*edge*.5;c+=vec3(1.,.25,.10)*.18*smoothstep(.13,.03,length(rest.xy-vec2(.52,-.07)))*step(part,1.5);
  }
  if(part<=2.5){
    // Ember in gouache: a few flat oranges with brushed borders, light on top.
    vec2 b=rest.xy*vec2(13.,17.)+rest.z*7.;float rag=sin(b.x+sin(b.y*1.3)*2.)*sin(b.y*.9+sin(b.x*.7)*1.7),h=rest.y+.055*rag+.10*sin(rest.x*5.),up=dot(normalize(N),vec3(0.,1.,0.))+.25*rag;
    vec3 k=mix(vec3(1.,.46,.13),mix(vec3(1.,.20,.012),vec3(.80,.10,.008),step(.13,h)),step(-.12,h));k=mix(k,vec3(1.,.62,.20),step(.75,up)*step(part,1.5));if(part>1.5)k=mix(vec3(.92,.15,.01),vec3(1.,.42,.08),step(.45+.12*rag,st.y));
    c=k*(.98+.16*step(0.,rag))+k*step(.72,edge)*.35;
  }
  // As his light goes: gold, then pale, then grey.
  if(ail>0.){float l=dot(c,vec3(.3,.5,.2));c=mix(c,vec3(1.02,.86,.50)*(l*.75+.22),min(1.,ail*2.));c=mix(c,vec3(.50,.55,.66)*(l*.62+.10),max(0.,ail*2.-1.));}
  // Eyes shut: a lid the colour of his cheek, and one soft curved line.
  if(shut>0.&&part>2.5&&part<3.5){vec3 lid=vec3(.50,.55,.66)*.78;float line=smoothstep(.17,.07,abs(look.y+.30-.42*look.x*look.x))*step(abs(look.x),.86);c=mix(c,mix(lid,vec3(.10,.11,.16),line),shut);}
  gl_FragColor=vec4(haze(c,p),1.);`);
  const mesh = new E.Fish(E.fishShape(false), new E.Shader({ uniforms: { ...view.u, ...(paper ? { clock: { value: 0 } } : {}), ail: { value: 0 }, snug: { value: 0 }, shut: { value: 0 } }, vertexShader: shape, fragmentShader: paper ? swap(colour, 'gl_FragColor=', 'c=(part>2.5?vec3(.05,.025,.02):mix(vec3(1.,.25,.018),vec3(1.,.50,.10),smoothstep(-.3,.2,rest.y))*(.55+.95*abs(dot(normalize(N),normalize(vec3(.4,.7,.3)))))*(.86+.2*step(.5,fract(rest.x*3.1+rest.y*2.))));gl_FragColor=') : colour, side: E.bothSides }), count); mesh.layers.set(1); mesh.frustumCulled = false; view.scene.add(mesh); return mesh;
}
export function makePip(E, view, fx) {
  const mesh = skyfish(E, view, 1), body = new E.Group(), P = { mesh, pos: body.position, yaw: Math.PI, pitch: 0, roll: 0, light: 1, ail: 0, snug: 0, shut: 0, sparkle: 1, visible: true, last: null, carry: 0, dust: [] };
  P.update = (t, dt) => {
    mesh.visible = P.visible; mesh.material.uniforms.ail.value = P.ail; mesh.material.uniforms.snug.value = P.snug; mesh.material.uniforms.shut.value = P.shut; const p = body.position, v = P.last ? Math.hypot(p.x - P.last.x, p.y - P.last.y, p.z - P.last.z) / Math.max(dt, .001) : 0; P.last = p.clone();
    // The skyfish model faces +x; baby Ember is shorter and rounder than his family.
    body.rotation.set(0, P.yaw - Math.PI / 2, P.pitch + .06 * Math.sin(t * 2.4), 'YXZ'); body.rotation.x = P.roll + .05 * Math.sin(t * 1.9); body.scale.set(.150, .176, .182); const y = p.y; p.y += .014 * Math.sin(t * 2.7); body.updateMatrix(); p.y = y; mesh.setMatrixAt(0, body.matrix); mesh.instanceMatrix.needsUpdate = true;
    if (!P.visible) return; const { x, z } = p; fx.dot(x, p.y, z, 1.0, 0xff8a24, .045 * P.light, 0); fx.dot(x, P.ground ?? .03, z, 1.0, 0xff8f2e, (P.pool ?? .12) * P.light * Math.max(0, 1 - p.y * .5), 0);
    P.carry += dt * P.sparkle * (9 + Math.min(70, v * 30)); while (P.carry > 1) { P.carry--; P.dust.push({ x: x + (Math.random() - .5) * .10, y: p.y + (Math.random() - .5) * .1, z: z + (Math.random() - .5) * .1, a: 1, d: .5 + Math.random() * .7 }); }
    P.dust = P.dust.filter(d => { d.a -= dt * d.d; d.y -= dt * .07; if (d.a > 0) fx.dot(d.x, d.y, d.z, .03 + .022 * d.a, 0xffd27a, d.a * .9, 1); return d.a > 0; });
  }; return P;
}

// A length of ribbon between two points. slack is how much longer it is than the gap.
export function makeRibbon(E, view) {
  const n = 44, g = new E.Geometry(), pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new E.Attribute(pos, 3)); g.setAttribute('normal', new E.Attribute(nor, 3)); g.setIndex(ix);
  const m = new E.Mesh(g, new E.Shader({ side: E.bothSides, vertexShader: 'varying vec3 N,P;void main(){N=normal;P=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 N,P;void main(){vec3 v=normalize(cameraPosition-P),n=normalize(N);float d=abs(dot(n,v)),s=pow(abs(dot(n,normalize(v+vec3(.2,.9,.1)))),14.);gl_FragColor=vec4(vec3(.80,.27,.022)*(.22+.78*d)+vec3(1.,.62,.22)*s*.7,1.);}' })); m.layers.set(1); m.frustumCulled = false; m.visible = false; view.scene.add(m);
  const R = { mesh: m, a: null, b: null, length: 3.4, sway: 0 };
  R.update = t => {
    m.visible = !!(R.a && R.b); if (!m.visible) return; const a = R.a, b = R.b, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, gap = Math.hypot(dx, dy, dz), slack = Math.max(0, Math.min(R.length, gap * 1.13 + .22) - gap), sag = Math.min(.62 * Math.sqrt(slack * Math.max(gap, .4)), 1.2), h = Math.hypot(dx, dz) || 1, sx = -dz / h, sz = dx / h; let px, py, pz;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), f = Math.sin(Math.PI * k), w = .075 * Math.sin(t * 1.7 + k * 9) * f * Math.min(1, slack); let x = a.x + dx * k + sx * w, y = a.y + dy * k - sag * f * (1 - .25 * Math.cos(k * 6.28)), z = a.z + dz * k + sz * w; y = Math.max((R.low ?? .02) + .008 * Math.sin(i), y); if (R.lay) { // let go: down off his neck, and away across the snow in loose bends
        const v = R.lay * f, m = (.30 * Math.sin(k * 11 + 1) + .14 * Math.sin(k * 23)) * v * Math.min(1, gap / 2), e = Math.max(0, 1 - k / .10), q = Math.max(0, 1 - (1 - k) / .05); x += sx * m; z += sz * m; const land = R.ground(x, z) + .014 + .010 * Math.sin(k * 40); y = land + Math.max(0, a.y - land) * e * e + Math.max(0, b.y - land) * q * q; } if (!i) { px = x - dx * .01; py = y; pz = z - dz * .01; } const tw = k * 7 + Math.sin(t * .9) * .4, cw = Math.cos(tw), c = (.45 + .55 * cw * cw) * .016, u = Math.sin(tw) * .016; /* never quite edge on, or it looks snapped */ pos.set([x - sx * c, y - u, z - sz * c, x + sx * c, y + u, z + sz * c], i * 6); const ax = sx * c, ay = u, az = sz * c, bx = x - px, by = y - py, bz = z - pz; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; nor.set([nx, ny, nz, nx, ny, nz], i * 6); px = x; py = y; pz = z; }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }; return R;
}
