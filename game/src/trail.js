// The gold the skyfish leave behind: small bright scales lying along the way, thickest where the path is.
// They stir when somebody walks through them. show(s) says how much is there, from 0 to 1.
const hash = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
// For the realistic look: a thin flake of gold that shines when it tilts, with a little of its own warmth.
const REAL = `{float e=smoothstep(.80,.62,d),edge=smoothstep(.35,.75,d)*e,warm=exp(-l*l*1.1)*.20;vec3 gold=mix(vec3(.62,.34,.075),vec3(1.5,1.02,.42),edge*.55+G*.8);float k=max(e*.92,warm)*A;if(k<.012)discard;gl_FragColor=vec4(mix(vec3(.95,.50,.13),gold,e),k);return;}`;
export function makeTrail(E, view, { place, from, to, ground = () => 0, per = 40, wide = .50, wander = .34, show = () => 1, side = () => 0, layers = [] }) {
  // Keep clear stone between flakes. Chapter scripts still control when the trail appears.
  const at = [], way = [], n = Math.round((to - from) * per * .23); for (let i = 0; i < n; i++) {
    const s = from + (to - from) * (i + hash(i)) / n; if (hash(i + .13) > show(s)) continue; const g = Math.sqrt(-2 * Math.log(1 - hash(i + .37) * .999)) * Math.cos(6.2832 * hash(i + .71)), stray = hash(i + .5) < .12 ? 2.3 : 1, u = side(s) + wander * Math.sin(s * .62 + 1) * Math.sin(s * .23) + g * wide * .5 * stray, p = place(s, u);
    at.push(p.x, ground(p.x, p.z, s, u) + .012, p.z, hash(i + .91)); way.push(s, .55 + .9 * Math.pow(hash(i + .27), 3)); }
  const g = new E.Many(); g.setAttribute('position', new E.Attribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', new E.Per(new Float32Array(at), 4)); g.setAttribute('way', new E.Per(new Float32Array(way), 2)); g.instanceCount = at.length / 4;
  const u = { pawFocus: view.pawFocus ||= { value: 0 }, amount: { value: 1 }, lit: { value: 1 }, reach: { value: 1e3 } }, m = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, ...u }, side: E.bothSides, transparent: true, depthWrite: false, vertexShader: `attribute vec4 at;attribute vec2 way;uniform float clock,amount,reach,pawFocus;uniform vec3 catAt;varying vec2 q;varying float A,G;varying vec3 P;
    void main(){q=position.xy*5.;float r=at.w*6.2832,d=length(at.xz-catAt.xz),stir=smoothstep(.62,.12,d)*step(abs(at.y-catAt.y),.9);
      vec3 p=at.xyz;p.y+=stir*(.05+.10*fract(at.w*7.))*(.7+.3*sin(clock*5.+r*3.));p.xz+=stir*.05*vec2(sin(r*3.),cos(r*5.));float t=.5*sin(r*9.)+stir*1.1*sin(clock*4.+r);
      vec2 c=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy;float k=.025*way.y;vec3 o=vec3(c.x*cos(t*.5),c.x*sin(t*.5)*.6,c.y)*k*5.;P=p+vec3(o.x,abs(o.y)*.4,o.z);
      A=amount*.72*smoothstep(.38,1.4,d)*smoothstep(reach,reach-2.5,way.x)*mix(1.,smoothstep(.34,.93,d),pawFocus);G=pow(.5+.5*sin(clock*(.8+at.w)+r*7.),6.)+stir*.6;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`, fragmentShader: `${E.common}uniform float lit;varying vec2 q;varying float A,G;varying vec3 P;void main(){float d=length(q*vec2(1.,1.45)),l=length(q);float core=smoothstep(1.06,.86,d),halo=(exp(-l*l*.85)*.23+exp(-l*l*.30)*.07)*(.75+.5*G)*lit;float a=max(core,halo)*A*smoothstep(5.,3.6,l);if(a<.012)discard;${E.real ? REAL : ''}vec3 rim=vec3(1.05,.46,.04),mid=vec3(1.25,.78,.22);vec3 c=mix(mix(rim,mid,smoothstep(.75,.35,d)),vec3(2.1,1.75,.95),core*G*.75);c=mix(vec3(1.35,.70,.12),c,core);gl_FragColor=vec4(mix(c,haze(c,P),.75),a);}` }));
  m.frustumCulled = false; m.layers.set(1); for (const l of layers) m.layers.enable(l); m.renderOrder = 6; view.scene.add(m); return { mesh: m, ...u };
}
