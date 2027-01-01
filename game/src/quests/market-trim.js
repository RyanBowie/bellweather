import { WIDTH } from './market-run.js';

// Keep the street lighting and ink shader. Only props on this approach
// receive the sharper timber grain and the overlapping waves on dyed cloth.
export function marketFinish(g) {
  const { uniforms, defines, side, vertexShader, fragmentShader } = g.view.material;
  const detail = `
  if (dist < 26. && (id==2. || id==3. || id==10.)) {
    float amount = 1. - smoothstep(9.,26.,dist);
    if (id==10.) {
      vec2 uv = vec2(abs(n.z) > .65 ? p.x : p.z, abs(n.y) > .7 ? p.x : p.y) * 4.;
      float row = floor(uv.y * 2.);
      vec2 q = vec2(fract(uv.x + .5*row)-.5,fract(uv.y*2.)*.5);
      float d = min(length(q),length(vec2(.5-abs(q.x),q.y+.5)));
      float waves = 1.-smoothstep(.04,.12+min(.33,fwidth(d)*2.),abs(fract(5.*d)-.5));
      float threads = texture(maps,vec3(st*2.7,10.)).b;
      base *= 1. + amount * ((threads-.6)*.23-.075);
      base += vec3(.12,.105,.078)*waves*amount;
    } else {
      vec2 grainUV = st * vec2(1.2,3.4);
      grainUV.y += .019*sin(15.*grainUV.x+2.*sin(31.*st.y)) + .006*sin(40.*st.x);
      float rings = texture(maps,vec3(grainUV,2.)).b;
      base *= 1. + amount * (.74*(rings-.6)+.065*sin(69.*grainUV.y));
    }
  }
  `;
  const shader = new g.E.Shader({
    uniforms, defines, side, vertexShader,
    fragmentShader: fragmentShader.replace('vec3 al=base*base;', detail + 'vec3 al=base*base;')
  });
  return pen => {
    const group = pen.finish(shader);
    group.traverse(node => node.layers.set(1));
    g.view.scene.add(group);
    return group;
  };
}

const timber = [0xb06b45,0xc57b45,0xa95b36,0xcc8253,0xb66a3a,0xc47747];
const iron = 0x392632, brass = 0xeaab52, mint = 0x8df9df, ink = 0x175664;
export function chevron(p, x, y, z, up, color, size = 1) {
  for (const sign of [-1,1]) {
    p.rod([x+sign*.235*size,y-up*.068*size,z],[x,y+up*.075*size,z],.041*size,color,0,undefined,7);
  }
}

export function handcart(p, T, d) {
  const h = d.height, length = d.end - d.start, w = WIDTH - .045;
  // The origin is the front lip. Long carts run away from us along -Z.
  const half = w/2, mid = -length/2;
  p.box(0,h-.24,mid,w-.07,.29,length-.08,0x492833,T.wood);
  const boards = Math.ceil(length/.36), pitch = length/boards;
  for (let i=0; i<boards; i++) {
    const z = -(i+.5)*pitch;
    p.box(0,h-.05,z,w,.10,pitch-.009,timber[(i*5+Math.floor(i/3))%6],T.wood);
    if (i%2===0) for (const sign of [-1,1]) {
      p.post(sign*(half-.145),h+.003,z,.017,.009,iron,T.metal,.017,6);
    }
  }
  const bays = Math.ceil(length/2.6), span = length/bays;
  for (const side of [-1,1]) {
    const x = side*(half-.046);
    p.box(x,h-.025,mid,.094,.074,length,ink,T.wood);
    p.box(x,h+.014,mid,.032,.008,length,mint,0,.36);
    p.box(x,h-.325,mid,.09,.095,length,iron,T.wood);
    for (let j=0;j<bays;j++) {
      const z = -(j+.5)*span;
      p.box(x,h/2,z,.063,h-.23,span-.045,j%2 ? 0x226878 : 0x217573,T.boards);
      for (const y of [.19,h-.146]) p.box(x+side*.039,y,z,.04,.052,span-.055,brass,T.wood);
      for (const k of [-1,1]) {
        const end = z+k*(span/2-.085);
        p.box(x+side*.041,h/2,end,.05,h-.08,.095,0x793c2b,T.wood);
        p.box(x,h+.02,end,.107,.024,.12,brass,T.metal);
        const hub = p.at(x,.166,z+k*span*.29,0,0,Math.PI/2);
        hub.post(0,0,0,.162,.10,iron,T.wood,.162,12);
        hub.post(0,0,0,.093,.126,0xa2683e,T.wood,.093,10);
        hub.post(0,0,0,.041,.14,brass,T.metal,.041,8);
      }
      if (h>1) for (const k of [-1,1]) {
        p.rod([x+side*.05,.25,z+k*(span/2-.16)],[x+side*.05,h-.24,z-k*(span/2-.16)],.043,0xb47241,T.wood);
      }
    }
  }

  // Broad turquoise front, brass corners and a pair of hand-painted arrows.
  const face = p.at(0,h,0);
  face.box(0,-h/2,0,w-.01,h-.055,.049,iron,T.wood);
  for (let i=0; i<7; i++) face.box((i-3)*.165,-h/2,.026,.16,h-.12,.044,i%2 ? 0x198080 : 0x147471,T.boards);
  for (const side of [-1,1]) {
    face.box(.544*side,-h/2,.06,.083,h-.05,.067,brass,T.metal);
    for (const y of [-.14,.14-h]) face.ball(.544*side,y,.096,.021,.021,.014,iron,T.metal,8,5);
    face.box(.405*side,-.33,.058,.028,.31,.018,mint,0,.26);
  }
  for (const y of [-.038,.055-h]) face.box(0,y,.055,w,.07,.11,mint,0,.35);
  for (const y of [-.23,-.436]) chevron(face,0,y,.107,1,0xe1ffef,1.19);
  if (h>1) {
    face.box(0,-.69,.065,w,.078,.06,brass,T.wood);
    for (const sign of [-1,1]) face.rod([sign*.47,-1.27,.056],[0,-.81,.056],.06,ink,T.wood);
  }
  // Lines lie flat on the actual running surface, including the takeoff end.
  for (const z of [-.54,-length+1.03]) for (const sign of [-1,1]) {
    p.rod([sign*.25,h+.009,z],[0,h+.009,z-.2],.022,0xffedb8,0);
  }
}

export function deliveryCart(p, T) {
  p.box(0,.22,0,1.17,.18,1.02,iron,T.wood);
  for (const x of [-.46,.46]) for (const z of [-.33,.33]) {
    const wheel = p.at(x,.16,z,0,0,Math.PI/2);
    wheel.post(0,0,0,.16,.128,iron,T.wood,.16,16);
    wheel.post(0,0,0,.088,.158,brass,T.metal,.088,12);
  }
  p.box(0,1.03,0,1.08,1.52,.88,0x532535,T.wood);
  for (let i=0;i<7;i++) p.box(0,.39+i*.21,0,1.115,.201,.922,i%2 ? 0xad4836 : 0x9a382d,T.wood);
  for (const x of [-.505,.505]) for (const z of [-.455,.455]) {
    p.box(x,1.03,z,.115,1.54,.116,0x66352b,T.wood);
    for (const y of [.35,1.64]) p.box(x,y,z,.143,.16,.15,0x51353a,T.metal);
  }
  for (const y of [.35,1.64]) {
    p.box(0,y,.503,1.16,.093,.066,brass,T.wood);
    for (const x of [-.51,.51]) p.ball(x,y,.544,.031,.031,.016,0xffd584,T.metal,8,5);
  }
  for (const sign of [-1,1]) {
    const slat = p.at(0,1,.506+sign*.016,0,0,sign*.71);
    slat.box(0,0,0,.134,1.34,.048,0xffd798,T.wood);
    for (const y of [-.59,.59]) slat.ball(0,y,.035,.023,.023,.012,iron,T.metal,8,5);
  }
  const cover = p.at(0,1.82,0);
  cover.box(0,0,0,1.21,.25,1.06,0xc43c2b,T.silk);
  cover.box(0,-.093,0,1.23,.025,1.076,0xffc775,T.silk);
  for (const x of [-.355,.355]) {
    cover.box(x,0,0,.095,.269,1.088,0x583332,T.wood);
    cover.box(x,0,.553,.109,.087,.018,brass,T.metal);
  }
}

export function produce(p, T) {
  p.box(0,.23,0,1.225,.43,.58,0x123849,T.wood);
  for (let i=0; i<4; i++) p.box(0,.093+.10*i,0,1.23,.091,.608,i%2 ? 0x14777a : 0x17656c,T.wood);
  for (const y of [.05,.46]) p.box(0,y,0,1.25,.048,.63,mint,T.wood);
  for (const x of [-.49,.49]) {
    p.box(x,.25,0,.059,.493,.645,0xddaf71,T.wood);
    for (const y of [.136,.375]) p.ball(x,y,.332,.017,.017,.012,iron,T.metal,7,5);
  }
  for (const y of [.17,.315]) chevron(p,0,y,.327,1,0xf1ffee);
  for (let i=-2;i<=2;i++) for (const row of [-1,1]) {
    const x=i*.213, y=.49+.012*Math.sin(i*23+row), z=.132*row;
    p.ball(x,y,z,.108,.102,.108,(i+row)%3 ? 0xff952e : 0xe65526,T.citrus,10,7);
    p.ball(x+.045,y+.099,z,.058,.013,.025,0x61943d,T.wood,6,4);
  }
}

export function curtain(p, T) {
  for (const sign of [-1,1]) p.rod([sign*.52,1.84,0],[sign*.52,4.48,0],.016,brass,T.wood);
  p.rod([-.646,1.84,0],[.646,1.84,0],.04,0x844231,T.wood);
  for (const x of [-.5,-.17,.17,.5]) p.box(x,1.81,0,.08,.195,.09,0xb45c57,T.silk);
  // Ridged indigo silk, with a stitched hem and two ivory chevrons.
  const cloth = (u,v) => [(u-.5)*1.24,1.78-1.11*v+.026*v*Math.cos(u*6.28),.028*Math.sin(u*18.85)+.024*v];
  p.grid(24,6,cloth,0x713457,T.silk);
  for (const k of [.04,.92,.97]) p.grid(24,1,(u,v)=>cloth(u,k+v*.019).map((x,i)=>i===2 ? x+.008 : x),0xffc584,0);
  for (const y of [1.14,1.385]) chevron(p,0,y,.094,-1,0xffedbd,1.26);
  for (const x of [-.55,.55]) {
    p.box(x,1.22,.055,.036,1.06,.02,0xf6b470,0);
    for (let i=0;i<4;i++) p.rod([x, .738, .053],[x+(i-1.5)*.036,.60,.054],.014,0xf5a751,T.silk);
  }
}
