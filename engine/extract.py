"""Turn the released Bellweather game into an engine the story can drive.

Reads engine/bellweather.html (the last roaming release, unchanged) and writes
game/public/engine.js. The renderer, world, lighting, cats and sounds are the
originals. Only the old game's own start-up, menus and quests are replaced.
"""
from pathlib import Path
import re, sys
sys.dont_write_bytecode = True

root = Path(__file__).resolve().parent.parent
page = (root / 'engine/bellweather.html').read_text(encoding='utf8')
start = page.index('<script>(()=>{var ') + len('<script>')
code = page[start:page.rindex('</script>')]


def patch(old, new, count=1):
    global code
    if code.count(old) != count:
        raise SystemExit(f'Expected {count} of {old[:80]!r}, found {code.count(old)}')
    code = code.replace(old, new)


# The old start-up, from its opening line to the call that runs it.
a = code.index('async function I6(){')
b = code.index('requestAnimationFrame(()=>I6().catch(mu));')
code = code[:a] + r'''
window.Bellweather = {
  Shapes: Ye, Group: wn, Fish: Po, fishShape: t6, Shader: ge, fishVertex: e6, fishFragment: n6, bothSides: sn, sparks: p6, vec: nt, Hero: Bo, Cat: Bh,
  Geometry: gn, Attribute: an, Mesh: Be, Many: to, Per: us, Pictures: Pa, Layers: Gs, Target: En,
  // The original building kit, for new maps. Each takes a pen first; positions are metres.
  kit: { textures: Gt, prints: dt, seed: Zo, rand: pt, pick: tn, shade: Kt, lantern: ln, pot: fi, tree: hi, crate: hn, barrel: lo, house: cb, bush: Gn, bicycle: U0, bridge: Dp, ground: bi, steps: Ka,
    table: ec, bowl: Rh, parasol: L0, fruitCart: $0, basket: D8, fruit: xp, fishCrates: X8, cloth: Ho, flag: jr, window: ei, cushion: pp, rope: Un, steam: mp, shrineGate: w0, archBridge: U1, teddyFish: u6, stake: Nr, vending: G0, plant: I0, blossom: is, ember: ho, maple: Wi, reeds: Gn,
    // Stanley's own seat, and where he lies on it.
    divan(pen, x, y, z, yaw) { const m = new we().makeRotationY(Ri.yaw).setPosition(Ri.x, Ri.y, Ri.z).invert(); const p = pen.at(x, y, z, yaw); zp(new Ye(p.world, p.matrix.clone().multiply(m), p.batches, p.batch)); const s = nt(.121, .398, -.064).applyMatrix4(p.matrix); return { x: s.x, y: s.y, z: s.z, yaw: yaw - 1.02 }; } },
  common: io,
  // The cats' own rest shapes, before the Blender sculpt is laid over them.
  shapes: { head: _p, ear: wp, body: Sb, tail: Ob, leg: Fb },
  residents: Object.fromEntries([Oh, ...Vr, ...Xh].map(c => [c.name, c])),
  // map: a function that builds a world with the original drawing tools. Leave it out for the harbour.
  async open({ say = () => {}, emit = () => {}, map, more, canvas, weather = 'rain', boats, birds, quiet = false } = {}) {
    if (canvas) Wm = canvas; this.boats = map ? boats || [] : null; this.birds = map ? birds || [] : null; this.quiet = quiet;
    const parts = { condenser: Zm, oni: jm, toro: Hm };
    let world; this.planted = [];
    if (map) { world = { parts, space: new vh, lights: [], glows: [], petals: [], steam: [], piles: [], items: [], bake: null }; world.pen = new Ye(world); map(world.pen, world); Wp(world.pen); }
    else { world = Ip(Om, parts); world.bake = j1(world.pen, await W6(Dm)); }
    this.stage = world;
    say('Lighting the lanterns');
    const view = await tp(Wm, world); view.weather = weather; if (map) view.scene.traverse(o => { if (o.name === 'Opaque panels') o.visible = false; });
    const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);
    const follow = new xh(view.camera, hero), cat = Bh(view, hero), journey = map ? { hero, items: [], bells: [], errands: [], caught: new Set(), rung: new Set(), found: new Set() } : new Wh(world.items, hero, (...z) => event(...z), {}), people = map ? { all: [] } : hm(world.space, journey), poseCats = fm(view, people), audio = new Nh(true, false, z => console.warn(z)), life = _m(view, world, journey);
    let ready = false; function event(...z) { if (!ready) return; audio.event(...z); life.event(...z); emit(...z); }
    // A resident at a spot. look: one of residents, or a copy with changes.
    const cast = (look, at, more = {}) => { const actor = new Bo(world.space, () => {}); actor.reset({ x: at.x, y: at.y || 0, z: at.z, yaw: at.yaw || 0 }); const rig = Bh(view, actor, look), shade = shadow.clone(); view.scene.add(shade); const c = { actor, rig, shade, look, phase: people.all.length * 1.7, lead: null, visible: true, ...more }; people.all.push(c); return c; }, shadow = ru();
    cat.equip({}); await more?.({ cast, view, world }); await view.prepare(); ready = true;
    return { world, view, hero, follow, cat, journey, people, poseCats, audio, life, actors: [{ actor: hero }, ...people.all] };
  }
};

''' + code[b + len('requestAnimationFrame(()=>I6().catch(mu));'):]
# Chapter changes deliberately release the previous canvas.
patch('Wm.addEventListener("webglcontextlost",()=>{Nm=!0,', 'Wm.addEventListener("webglcontextlost",event=>{if(event.target!==Wm)return;Nm=!0,')
patch('l=pm(i,e,o)', 'l=()=>{}')            # collectible fish
patch('s=[[-8.31,-2.131,1.52,0,.768,1.071]', 's=(window.Bellweather.boats||[[-8.31,-2.131,1.52,0,.768,1.071]')
patch('[-28.694,-16.388,-.261,0,1.314,4.54]].map(', '[-28.694,-16.388,-.261,0,1.314,4.54]]).map(')
patch('f=[[-2.021,0,6.613],[-2.447,0,6.092]', 'f=(window.Bellweather.birds||[[-2.021,0,6.613],[-2.447,0,6.092]')
patch('[.843,5.28,-23.161]].map(', '[.843,5.28,-23.161]]).map(')
patch('Mm(Bm)', '0', code.count('Mm(Bm)')) if 'Mm(Bm)' in code else None
# Mist and still water, for maps that ask for them. Both default to nothing, so the old town is unchanged.
patch('chase:ae(1)},D={uniforms:O', 'chase:ae(1),mist:ae(0),calm:ae(0),wild:ae(0),drench:ae(0),puff:ae(0),gloom:ae(new dn(0,0,0,0)),pond:ae(new dn(0,0,1,2)),vessel:ae(new dn(0,0,999,0)),drips:ae(Array.from({length:24},()=>new dn(0,0,-99,0))),koi:ae(Array.from({length:7},()=>new dn(0,999,0,0)))},D={uniforms:O')
patch('vec3 haze(vec3 c, vec3 p){', '''uniform float mist,calm,wild;uniform vec4 gloom,pond;
vec3 misted(vec3 c,vec3 p){
  if(mist<=0.)return c;
  vec3 path=p-cameraPosition;float d=length(path),low=exp(-max(0.,p.y+1.)*.20);
  float m=1.-exp(-mist*max(0.,d-2.6)*(.30+.70*low));
  float glow=pow(max(0.,dot(path/d,normalize(vec3(-.25,.30,-1.)))),5.);
  vec3 air=mix(vec3(.082,.180,.186),vec3(.36,.45,.41),glow*.8+.16*low);
  if(wild>0.)air=mix(vec3(.020,.052,.105),vec3(.20,.33,.50),glow*.75+.14*low);if(wild>0.)m*=1.-.78*smoothstep(38.,70.,d);
  c=mix(c,air,m*(1.-.5*smoothstep(.55,2.4,max(c.r,c.g))));
  // Nothing but Pip's own light.
  if(gloom.w>0.){float e=length(p-gloom.xyz),k=smoothstep(2.7,.35,e);c*=mix(vec3(1.),vec3(.0016,.0022,.004)+k*mix(vec3(.9),vec3(2.5,1.45,.72),smoothstep(1.9,.2,e)),gloom.w);}
  return c;
}
vec3 haze(vec3 c, vec3 p){''')
patch('return mix(c,air,x);', 'return misted(mix(c,air,x*(1.-step(.0001,mist)*.6)),p);')
patch('gl_FragColor=vec4(mix(col,evening,festival),1.);', 'gl_FragColor=vec4(misted(mix(col,evening,festival),p),1.);')
patch('(1.-festival+.27*blueHour);\n  gl_FragColor=vec4(c,1.);', '(1.-festival+.27*blueHour);\n  gl_FragColor=vec4(misted(c,p),1.);')
patch('length:152},', 'length:window.Bellweather.quiet=="dark"?0:window.Bellweather.quiet?34:152},')
patch('d(w,O*(1-.71*b.rain.value)', 'd(w,(window.Bellweather.quiet?0:1)*O*(1-.71*b.rain.value)')
patch('return mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival),', 'return mix(mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival),vec3(.12,.22,.22),step(.0001,mist)),')
patch('float k=smoothstep(-.04,.03,min(margin.x,margin.y));', 'float k=max(step(.0001,mist),smoothstep(-.04,.03,min(margin.x,margin.y)));')
patch('vec3 N=normalize(vec3(wind.x,1.,wind.y));', '''// Still water keeps its real waves and gains fine ripples the simulation is too coarse for.
  wind=mix(wind,(wind+slope)*.07-slope*1.25,calm);float ringGlow=0.;
  if(calm>0.)for(int i=0;i<24;i++){
    vec4 e=drips[i];float age=clock-e.z;if(age<0.||age>7.)continue;
    vec2 v=q-e.xy;float d=length(v)+.0001,r=.40*age,w=.045+.034*age,x=(d-r)/w;if(abs(x)>3.2)continue;
    float env=exp(-x*x*.8)*e.w*exp(-age*.62)*min(1.,age*7.)/(1.+r*.8),ph=sin(x*4.6);wind+=v/d*ph*env*.42;ringGlow+=env*max(0.,ph);
  }
  vec3 N=normalize(vec3(wind.x,1.,wind.y));''')
patch('vec2 spread=vec2(.0018,.008+abs(chop.b)*.052)*(1.-pool);', 'vec2 spread=vec2(.0018,.008+abs(chop.b)*.052)*(1.-pool)*(1.-.88*calm);')
patch('float f=mix(.152+.795*pow(1.-sat(dot(eye,N)),3.35),.707,pool);', 'float f=mix(mix(.152,.60,calm)+mix(.795,.37,calm)*pow(1.-sat(dot(eye,N)),mix(3.35,2.2,calm)),.707,pool);')
patch('vec3 c=mix(deep,sky,f);', '''deep=mix(deep,vec3(.006,.060,.062),calm*.85);
  if(calm>0.)for(int i=0;i<7;i++){
    // Koi, a hand's breadth down, blurred by the water over them.
    vec4 k=koi[i];vec2 v=q+wind*.35-k.xy;if(dot(v,v)>1.)continue;float cs=cos(k.z),sn=sin(k.z);vec2 b=vec2(v.x*sn+v.y*cs,v.x*cs-v.y*sn)/k.w;
    float tail=max(0.,-b.x);b.y+=.16*sin(clock*3.4+float(i)*2.+b.x*5.)*(.25+tail*1.6);
    float body=length(vec2(b.x*1.05-.05,b.y*(3.6+1.6*max(0.,b.x))))-.46,fin=max(abs(b.y)-(.05+.34*(tail-.42)),max(.42-tail,tail-.86));float s=min(body,fin);
    float m=smoothstep(.09,-.05,s);vec3 dye=mix(vec3(.95,.90,.80),vec3(1.,.26,.05),smoothstep(-.05,.10,sin(b.x*7.+float(i)*2.4)+.35*sin(b.y*22.+float(i))));if(i==3)dye=vec3(1.,.55,.08);
    deep=mix(deep*(1.-.4*smoothstep(.30,-.1,s)),dye*(.10+.34*lit)+vec3(.0,.03,.03),m*.80);f*=1.-.42*m;
  }
  vec3 c=mix(deep,sky,f);''')
patch('c+=glimmer*(.51*sky+vec3(.005,.014,.024))', 'c+=(1.-calm)*glimmer*(.51*sky+vec3(.005,.014,.024))')
patch('+.45*r)*(.86-.81*pool)*(1.-rain);', '+.45*r)*(.86-.81*pool)*(1.-rain)*(1.-calm);')
patch("h+=${n}*vec3(sin(angle),k*cos(angle));", "h+=(1.-.9*calm)*${n}*vec3(sin(angle),k*cos(angle));")
patch("g0=`${W1}\n", "g0=`uniform float calm;${W1}\n")
patch('uniform float clock,festival,rain,blueHour;\nvarying vec3 ray;', 'uniform float clock,festival,rain,blueHour,mist,wild;uniform vec4 gloom;\nvarying vec3 ray;')
patch('if(rain>0.)c=scud(dir,c,d);\n  gl_FragColor=vec4(c,1.);', '''if(rain>0.)c=scud(dir,c,d);
  if(mist>0.)c=mix(c,mix(vec3(.082,.180,.186),vec3(.36,.45,.41),pow(max(0.,dot(dir,normalize(vec3(-.25,.30,-1.)))),5.)*.8+.16),clamp(mist*22.,0.,1.)*exp(-max(0.,dir.y)*1.15)*(1.-wild));
  if(wild>0.){c=mix(c,max(c.b,dot(c,vec3(.34,.33,.33)))*vec3(.30,.60,1.),.85*step(c.b,1.));c=mix(c,vec3(.045,.105,.19),.60*exp(-max(0.,dir.y)*3.2));c*=1.-.9992*gloom.w;}
  gl_FragColor=vec4(c,1.);''')
patch('  return c;\n}`,f1=`', '''  if(calm>0.){
    c+=ringGlow*(vec3(.10,.17,.165)+sky*.75);
    vec3 moon=normalize(vec3(-.30,.33,-1.));float g=max(0.,dot(R,moon)),h=fract(sin(dot(floor(q*11.),vec2(12.9,78.2)))*43758.5),pin=exp(-dot(fract(q*11.)-vec2(.3+.4*fract(h*37.),.3+.4*fract(h*71.)),fract(q*11.)-vec2(.3+.4*fract(h*37.),.3+.4*fract(h*71.)))*34.);
    c+=vec3(.70,.90,.86)*(pow(g,700.)*.7+pow(g,48.)*.07+pow(max(0.,sin(clock*(1.1+h)+h*61.)),30.)*step(.80,h)*pow(g,9.)*3.4*pin*detail);
    // Low mist lies on the water in slow sheets, lit by whatever lamp is near, and parts round the boat.
    vec2 b=q-vessel.xy;float n=noiseMap(q*.031+vec2(clock*.0046,-clock*.0031)).r*.62+noiseMap(q*.094-vec2(clock*.0087,clock*.0024)+wind*.2).g*.38;
    float m=smoothstep(.40,.74,n)*smoothstep(.55,1.7,length(b/vec2(vessel.z,vessel.w+.001)))*smoothstep(1.,7.,dist);
    c=mix(c,vec3(.17,.285,.28)+lamps(radiance(w+vec3(0.,.35,0.)))*.20,m*.46);
  }
  return c;
}`,f1=`''')
patch('uniform float peek,catAngle;\n${io}\n${l1}\nvec3 sea(', 'uniform float peek,catAngle;\nuniform vec4 drips[24],koi[7],vessel;\n${io}\n${l1}\nvec3 sea(')
# Light thrown up off the water, on anything just above it.
patch('vec3 misted(vec3 c,vec3 p){\n  if(mist<=0.)return c;', '''vec3 misted(vec3 c,vec3 p){
  if(mist<=0.)return c;
  if(calm>0.&&p.y>-1.12&&p.y<3.2){
    vec2 q=p.xz*1.55+vec2(p.y*.55,-p.y*.4);float a=0.;for(int i=0;i<3;i++){float k=float(i);q+=vec2(sin(q.y*1.9+clock*(.62+.17*k)+k),cos(q.x*1.7-clock*(.51+.13*k)));a+=1./(1.+22.*abs(sin(q.x+q.y*.6)*cos(q.y*.8-q.x*.4)));}
    c+=(c*1.5+vec3(.006,.012,.011))*pow(a/3.,1.35)*2.1*exp(-(p.y+1.12)*.85)*calm*mix(1.,smoothstep(pond.w,pond.z,length(p.xz-pond.xy)),wild);
  }''')
# Whatever floats rides the simulated waves.
patch('  mat4 frame=modelMatrix;\n  vec3 local=position;', '''  mat4 frame=modelMatrix;
  vec3 local=position;
  if(calm>0.&&wild<=0.&&abs(position.y+1.155)<.075){vec2 at=((position.xz-vec2(-32.))*4.+.5)/vec2(353.,281.);if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)local.y+=(textureLod(tide,at,0.).r*255.-128.)/420.+.006*sin(clock*.9+position.x*1.3+position.z);}''')
patch('attribute vec3 tint;\nattribute vec2 surface;\nuniform float clock;\nvarying vec3 p,n,albedo;\nvarying vec2 tag,st;\n#ifdef LANE', 'attribute vec3 tint;\nattribute vec2 surface;\nuniform float clock,calm,wild;\nuniform sampler2D tide;\nvarying vec3 p,n,albedo;\nvarying vec2 tag,st;\n#ifdef LANE')
# The shadow pass shares that vertex shader, so it needs the same water.
patch('uniforms:{clock:O.clock,maps:O.maps,prints:O.prints},vertexShader:m0', 'uniforms:{clock:O.clock,maps:O.maps,prints:O.prints,tide:O.tide,calm:O.calm,wild:O.wild},vertexShader:m0')
# On a slope, all of the cat leans with it.
patch('r.rotation.set(lt?.rock??0,', 'r.rotation.set(lt?.rock??N.slant??0,')
# No moonbeams in the dark.
patch('rain:O.rain,aperture:ae(0)', 'rain:O.rain,gloom:O.gloom,aperture:ae(0)')
patch('uniform float facing, clock, festival, focal, aperture, grainLevel,rain;', 'uniform float facing, clock, festival, focal, aperture, grainLevel,rain;uniform vec4 gloom;')
patch('float scatter=facing*exp(', 'float scatter=(1.-gloom.w)*facing*exp(')
# A frightened cat's tail.
patch('uniform float pixel,gape;', 'uniform float pixel,gape,puff,drench;uniform vec3 catAt;\n    #define FLUFF (puff*step(length(modelMatrix[3].xz-catAt.xz),.5))')
patch('float weight=fract(at);\n    #endif', 'float weight=fract(at);\n      p+=n*FLUFF*.115*smoothstep(0.,.22,u)*(1.-.35*u);\n    #endif')
patch('vec3 shaft=strand+n*fiber.x;', '''vec3 shaft=strand+n*fiber.x;
    #ifdef FLEX
    #ifndef LIMB
      shaft=mix(shaft,n*length(shaft)*1.9+shaft*.5,FLUFF*smoothstep(0.,.22,u));
    #endif
    #endif''')
# Wet fur is darker fur.
patch('  albedo=pigment.rgb;', '  albedo=pigment.rgb;albedo*=mix(vec3(1.),vec3(.80,.76,.80),drench*step(length(modelMatrix[3].xz-catAt.xz),.5));')
import realism, painted, anime, pose, first, soft, real
realism.cats(patch)
realism.world(patch)
painted.cats(patch, lambda: code)
painted.world(patch)
anime.patches(patch)
pose.poses(patch)
first.patches(patch)
soft.patches(patch)
real.patches(patch, lambda: code)
out = root / 'game/public/engine.js'
out.write_text(code, encoding='utf8')
print(f'{out.relative_to(root)}  {out.stat().st_size / 2**20:.1f} MB')
