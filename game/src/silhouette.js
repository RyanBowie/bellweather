// Bramble's shadow, thrown on a wall by the light behind him. arch: how far his back is up. puff: how big his tail is.
export function makeSilhouette(E, view) {
  const g = new E.Geometry(); g.setAttribute('position', new E.Attribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1.4, 0, -1, 1.4, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const u = { arch: { value: 0 }, puff: { value: 0 }, amount: { value: 0 }, beat: { value: 0 } }, m = new E.Mesh(g, new E.Shader({ uniforms: { ...view.u, ...u }, side: E.bothSides, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 q;uniform float arch,puff,amount,beat,clock;
    float cap(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r0,r1,h);}
    float mi(float a,float b,float k){float h=max(k-abs(a-b),0.);return min(a,b)-h*h*.25/k;}
    void main(){vec2 p=q;float ar=arch,br=.004*sin(clock*3.);
      // Legs, straight and close together as his back goes up.
      float lift=.12*ar,s=mix(.34,.24,ar),d=cap(p,vec2(-s,.0),vec2(-s+.03,.42+lift),.045,.075);d=min(d,cap(p,vec2(-s+.12,.0),vec2(-s+.10,.42+lift),.045,.07));d=min(d,cap(p,vec2(s,.0),vec2(s-.02,.44+lift),.045,.085));d=min(d,cap(p,vec2(s-.13,.0),vec2(s-.10,.42+lift),.045,.08));
      float b=1e3;vec2 a=vec2(-s+.02,.50+lift);for(int i=1;i<=7;i++){float k=float(i)/7.;vec2 c=vec2(mix(-s+.02,s-.03,k),.50+lift+(.10+.30*ar)*sin(k*3.1416)*(.35+.65*ar));b=min(b,cap(p,a,c,.135,.135));a=c;}d=mi(d,b,.10);
      vec2 h=vec2(-s-.13,.60+lift*.6-.05*ar+br);d=mi(d,length((p-h)*vec2(1.,1.08))-.155,.06);d=min(d,cap(p,h+vec2(-.095,.10),h+vec2(-.115,.235),.060,.004));d=min(d,cap(p,h+vec2(.075,.11),h+vec2(.10,.235),.060,.004));d=min(d,length(p-h-vec2(-.13,-.04))-.055);
      // The tail does the rest.
      vec2 t0=vec2(s+.02,.56+lift);float sp=0.;for(int i=1;i<=9;i++){float k=float(i)/9.;vec2 c=vec2(s+.02+.20*sin(k*2.2)+.05*sin(k*5.+clock*1.2),.56+lift+.66*k);float r=.045+(.03+.115*puff)*sin(min(1.,k*1.08)*3.0)*(1.+.10*sin(k*60.+clock*2.));d=min(d,cap(p,t0,c,r,r));t0=c;}
      float spike=puff*.022*max(0.,sin(p.x*70.+sin(p.y*30.)*2.))*step(.45,p.y);d-=spike;float e=.012+.02*(1.-amount);float a2=smoothstep(e,-e,d)*amount*.86*smoothstep(0.,.05,p.y+.02);if(a2<.01)discard;gl_FragColor=vec4(.012,.008,.020,a2);}` })); m.layers.set(1); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; view.scene.add(m);
  return { mesh: m, ...u };
}
