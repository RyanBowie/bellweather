"""Realism patches: the Blender cats, and (further down) the world's materials and light.

Applied by extract.py to the released engine. Shapes come from tools/cat/sculpt.py by way of game/public/cat.bin.
"""

SCULPT = r'''
// The Blender sculpt, laid over each part of the rig: same vertices, new shape, and a groom for the fur.
function sculpted(name, g, low) {
  const S = window.Bellweather?.sculpt?.[name + (low ? '-low' : '')]; if (!S) return g; const A = g.attributes;
  if (S.index) { g = new gn(); g.setAttribute('position', new an(S.P.slice(), 3)); g.setAttribute('normal', new an(S.N.slice(), 3)); g.setIndex(new an(S.index, 1)); }
  else { if (A.position.count !== S.n) throw new Error('The cat sculpt does not fit: ' + name); A.position.array.set(S.P); A.normal.array.set(S.N); A.position.needsUpdate = A.normal.needsUpdate = true; }
  g.userData.groom = S; return g;
}
// Reads the groom at a point on a triangle and combs one hair (or one patch of skin) with it.
function combed(S, kind, d, p, a, wa, b, wb, c, wc) {
  if (!S) return; const M = S.map, F = S.flow, at = k => (M[a * 4 + k] * wa + M[b * 4 + k] * wb + M[c * 4 + k] * wc) / 255, keep = d.ao;
  const chin = kind === 'HEAD' ? .75 * Z(.1, .4, p.z) : 0; d.ao = Math.min(1, .12 + .92 * at(0) + chin * (1 - at(0))) * (.5 + .5 * keep); if (kind === 'EAR') { d.length *= .92; return; }
  const face = kind === 'HEAD' ? Z(.02, .34, p.z) * (1 - .55 * Z(.40, .60, Re(p.x)) * Z(.02, -.12, p.y)) : 0, x = F[a * 3] * wa + F[b * 3] * wb + F[c * 3] * wc, y = F[a * 3 + 1] * wa + F[b * 3 + 1] * wb + F[c * 3 + 1] * wc, z = F[a * 3 + 2] * wa + F[b * 3 + 2] * wb + F[c * 3 + 2] * wc, m = Math.hypot(d.flow.x, d.flow.y, d.flow.z) || 1, n = 127;
  // Hair falls in locks: neighbours lean the same way, a hand's breadth apart they don't.
  const f = 15, lx = mn(p.x * f + 3.1, p.y * f, p.z * f), ly = mn(p.x * f, p.y * f + 7.7, p.z * f), lz = mn(p.x * f, p.y * f, p.z * f + 5.3), w = .34 * (1 - .6 * face);
  d.flow.set(x / n * (1 - face) + d.flow.x / m * face + lx * w, y / n * (1 - face) + d.flow.y / m * face + ly * w, z / n * (1 - face) + d.flow.z / m * face + lz * w);
  d.length = at(1) / 4 * (1 - face) + d.length * face; d.lift = at(2) * (1 - face) + d.lift * .85 * face; d.roughness *= .8; d.amount = Math.min(d.amount, at(3));
}
'''

HAIR_LIGHT = '''
  // Which way the lamplight comes from: up its own gradient.
  { vec3 g=vec3(glow(P+vec3(.5,0.,0.))-glow(P-vec3(.5,0.,0.)),glow(P+vec3(0.,.5,0.))-glow(P-vec3(0.,.5,0.)),glow(P+vec3(0.,0.,.5))-glow(P-vec3(0.,0.,.5)));
    float m=length(g);lampward=g/max(m,1e-5)*smoothstep(0.,.35,m/(glow(P)+1e-3)); }
'''

def cats(patch):
    patch('function Np(i,t,e,n,s,o,a){', SCULPT + 'function Np(i,t,e,n,s,o,a){let groom=t.userData.groom;')
    patch('s(d,p,x,D,U)}for(let D=0;D<c.count;D++)p.fromBufferAttribute(c,D),x.fromBufferAttribute(l,D),A(h?.getX(D),h?.getY(D)),',
          's(d,p,x,D,U)}for(let D=0;D<c.count;D++)p.fromBufferAttribute(c,D),x.fromBufferAttribute(l,D),A(h?.getX(D),h?.getY(D)),combed(groom,n,d,p,D,1,D,0,D,0),')
    patch('if(A(ct,gt),d.amount<1&&r()>d.amount)continue;', 'if(A(ct,gt),combed(groom,n==="EAR"||n==="HEAD"?n:"",d,p,U,st,W,yt,k,At),d.amount<1&&r()>d.amount)continue;')
    patch('v(l,_p(s),h,"HEAD"', 'v(l,sculpted("head",_p(s),s),h,"HEAD"')
    patch('v(gt,wp(ct,s),h,"EAR"', 'v(gt,sculpted("ear"+ct,wp(ct,s),s),h,"EAR"')
    patch('v(c,Sb(s),h,"BODY"', 'v(c,sculpted("body",Sb(s),s),h,"BODY"')
    patch('v(r,Ob(s),{...h', 'v(r,sculpted("tail",Ob(s),s),{...h')
    patch('v(r,lt,{...h,joints:{value:V},bend', 'v(r,sculpted((ct?"back":"front")+gt,lt,s),{...h,joints:{value:V},bend')
    # Each hair is a curved blade now: it leaves the skin steeply, then lies down.
    patch('O.setAttribute("position",new Ce([-1,0,0,1,0,0,0,1,0],3));', 'O.setAttribute("position",new Ce([-1,0,0,1,0,0,-.8,.42,0,.8,.42,0,0,1,0],3));O.setIndex([0,1,2,2,1,3,2,3,4]);')
    patch('    p+=shaft*tip-.0009*n;\n', '''    vec3 bow=(n*fiber.x*1.1-strand*.45)*(length(shaft)/(length(strand+n*fiber.x)+1e-5));
    p+=shaft*tip+bow*tip*(1.-tip)-.0009*n;
    shaft+=bow*(1.-2.*tip);
''')
    patch('varying float rootShade,tip;\nuniform float pixel', 'varying float rootShade,tip;\nvarying vec3 lampward,along;\nuniform highp sampler3D field;\nfloat glow(vec3 p){vec3 q=(p+vec3(32.,2.,32.))/vec3(112.,24.,72.);vec4 f=textureLod(field,q,0.);return f.r+f.g+f.b;}\nuniform float pixel')
    patch('  N=normalize(mat3(modelMatrix)*n);\n  vec4 mv=viewMatrix*vec4(P,1.);\n', '  N=normalize(mat3(modelMatrix)*n);\n  along=vec3(0.);\n' + HAIR_LIGHT + '''  vec4 mv=viewMatrix*vec4(P,1.);
  #ifdef FUR
    along=normalize(mat3(modelMatrix)*shaft+vec3(1e-8));
    // Pale undercoat, a warm band, and now and then a dark tip: what a real coat's colour is made of.
    float grey=dot(albedo,vec3(.3,.55,.15));
    albedo=mix(albedo,mix(vec3(grey),albedo,.72)*1.04,(1.-smoothstep(.0,.55,tip))*.8);
    // Black fur is black: it keeps its shine and loses the warm cast.
    albedo=mix(mix(vec3(grey),albedo,.30)*vec3(.60,.70,.86),albedo,smoothstep(.10,.34,grey));
    albedo*=1.+.10*smoothstep(.45,.8,tip)-.30*smoothstep(.72,1.,tip)*step(.07,fiber.z);
  #endif
''')
    patch('varying float rootShade,tip;\nuniform float footing;', 'varying float rootShade,tip;\nvarying vec3 lampward,along;\nuniform float footing;')
    patch('+lamps(light)*.76;\n  power+=vec3(.232,.184,.123)*max(0.,dot(n,eye));', '''+lamps(light)*.76*mix(1.,1.62*max(0.,dot(n,normalize(lampward+vec3(1e-6)))*.62+.38),length(lampward));
  power+=vec3(.150,.128,.098)*max(0.,dot(n,eye));''')
    patch('    color+=mix(vec3(1.04,.747,.443),vec3(.62,.801,1.12),festival)*rim*(.076+.65*edge)*(.58+.45*tip);\n    color+=vec3(.066,.046,.033)*edge*tip;', '''    vec3 dye=albedo*albedo,tone=mix(vec3(1.),dye/(max(dye.r,max(dye.g,dye.b))+.02),.72)*mix(.45,1.,smoothstep(.01,.10,dye.g));
    color+=mix(vec3(1.04,.747,.443),vec3(.62,.801,1.12),festival)*tone*rim*(.05+.42*edge)*(.4+.6*tip);
    #ifdef FUR
      // Light on a hair runs along it: a clear glint off the surface, and a wider, coloured one from inside.
      vec3 T=normalize(along),Ts=normalize(T-n*.10),Tc=normalize(T+n*.14),La=normalize(lampward+vec3(1e-6)),Ha=normalize(La+eye),Hs=normalize(sun+eye);
      vec3 beamed=mix(vec3(2.41,1.51,.842),vec3(.36,.574,1.21),festival)*k*max(0.,dot(n,sun)*.6+.4),lamped=lamps(light)*length(lampward)*max(0.,dot(n,La)*.6+.4),sky=hemi*.55*max(0.,n.y*.6+.4);
      #define LOBE(t,h,e) pow(max(0.,1.-dot(t,h)*dot(t,h)),e)
      vec3 Hu=normalize(vec3(0.,1.,0.)+eye);
      color+=(beamed*LOBE(Ts,Hs,52.)+lamped*LOBE(Ts,Ha,52.)+sky*LOBE(Ts,Hu,22.))*.052*tip;
      color+=(beamed*LOBE(Tc,Hs,11.)+lamped*LOBE(Tc,Ha,11.)+sky*LOBE(Tc,Hu,7.))*dye*.40*(.35+.65*tip);
      // Down among the roots, less light gets in.
      color*=mix(.50,1.10,smoothstep(0.,.85,tip));
    #else
      color*=.62;
    #endif''')
    # Stripes are deep brown, not black paint, and the ginger is a coat rather than a colour.
    patch('Vp=ve(231,143,66),Mb=ve(213,109,36)', 'Vp=ve(214,136,72),Mb=ve(196,104,42)')
    patch('Hh=ve(45,37,32)', 'Hh=ve(66,41,28)')
    # Finer hair, and more of it on the cat you walk behind. Touch screens keep the lighter coat.
    patch('a=e?.density??(s?.223:1)', 'a=e?(e.density??(s?.223:1))*1.25:matchMedia("(pointer:coarse)").matches?1:1.75')
    patch('S[$*3+1]=(51e-5+d.length*.0042)*(.78+.49*r())', 'S[$*3+1]=(43e-5+d.length*.0030)*(.70+.60*r())')
    # Ear tufts: wisps, not wires.
    patch('opacity:.47+.41*n(),width:72e-5+98e-5*n(),segments:7', 'opacity:.16+.26*n(),width:34e-5+48e-5*n(),segments:9')
    # Eyes: clear deep green over gold, a dark rim, and lids at rest instead of a stare.
    patch('vec3 gold = vec3(.706,.544,.247), mint = vec3(.557,.622,.397);', 'vec3 gold = vec3(.70,.52,.17), mint = vec3(.43,.52,.23);')
    patch('c = mix(c,vec3(.286,.362,.259), smoothstep(.695,1.,rr)*.917);', 'c = mix(c,vec3(.17,.29,.10), smoothstep(.66,.97,rr)*.93);')
    patch('c = mix(c,vec3(.132,.119,.079),smoothstep(.869,1.019,rr));', 'c = mix(c,vec3(.050,.052,.030),smoothstep(.84,.99,rr));')
    patch('vec3 c = vec3(.145,.177,.204)*sky + vec3(.049,.054,.049)*smoothstep(.7,1.,-ray.y);', 'vec3 c = vec3(.055,.070,.084)*sky + vec3(.020,.022,.020)*smoothstep(.7,1.,-ray.y);')
    patch('color *= (.68 + .32*occ) * (.53+.47*smoothstep(0.,.091,height));', 'color *= (.40 + .60*smoothstep(0.,.13,lid.z)) * (.53+.47*smoothstep(0.,.091,height));')
    patch('Zt=St(lt?.blink??0,', 'Zt=St(lt?.blink??0,.13,')

def world(patch):
    # New surfaces (tools/world/textures.py): twice the detail, with roughness in the spare channel.
    patch('d.canvas.width=d.canvas.height=512;let p=new Uint8Array(512*512*4*16);for(let b=0;b<16;b++)d.clearRect(0,0,512,512),d.drawImage(i,-512*(b%4),-512*Math.floor(b/4)),p.set(d.getImageData(0,0,512,512).data,512*512*4*b);',
          'let Zn=matchMedia("(pointer:coarse)").matches?512:1024,p=await window.Bellweather.surfaces(i,Zn);')
    patch('let v=$1(p,512,16,Qi);return v.anisotropy=4', 'let v=$1(p,Zn,16,Qi);return v.anisotropy=8')
    patch('''    float bump=(id==4.||id==5.)?.78:(id==6.?.89:.46);
    reliefRG=tex.rg*2.-1.;
    N=relief(N,reliefRG*bump);
    base*=tex.b*1.475*(.857+.274*grain.r);''', '''    float bump=(id==4.||id==5.)?1.05:id==6.?.95:id==10.?.55:id==9.?1.1:.95;
    reliefRG=tex.rg*2.-1.;
    N=relief(N,reliefRG*bump);roughness=tex.a;
    base*=tex.b*1.475*(.857+.274*grain.r);
    // Real materials shift in colour as well as tone: late rings redden, soil shows through moss, iron rusts.
    if(id==2.||id==3.)base*=mix(vec3(1.10,.90,.74),vec3(.98,1.01,1.05),smoothstep(.34,.76,tex.b))*(.90+.20*grain.g);
    else if(id==4.||id==5.||id==7.){float l=dot(base,vec3(.3,.5,.2));base=mix(vec3(l)*mix(vec3(1.05,1.,.92),vec3(.94,1.,1.07),smoothstep(.3,.7,grain.b)),base,.62);}
    else if(id==9.){float soil=smoothstep(.60,.40,tex.b);base=mix(base,vec3(.33,.27,.20)*(.55+tex.b),soil*.72);base=mix(base,base*vec3(1.25,1.08,.62),smoothstep(.55,.8,grain.g)*.5);}
    else if(id==8.)base=mix(base,vec3(.42,.24,.14)*(.5+tex.b),smoothstep(.52,.80,tex.a)*.85);
    spec=mix(.30,.020,smoothstep(.25,.95,tex.a));gloss=mix(150.,10.,sqrt(tex.a));''')
    patch('if(id==2.)spec=.058;', '')
    patch('if(id==6.){spec=.218;gloss=104.;}\n    if(id==8.){spec=.46;gloss=92.;metal=.56;}', 'if(id==8.){float bare=1.-smoothstep(.45,.75,tex.a);spec=mix(.04,.5,bare);gloss=mix(12.,95.,bare);metal=.62*bare;}')
    patch('base*=clamp(.23+1.14*bark.b+.55*(flake.r-.49)+.135*(grain.g-.5),.42,1.43);\n    N=relief(N,.52*(bark.rg*2.-1.)+.23*(flake.rg-.5));',
          '''base*=clamp(.05+1.42*bark.b+.35*(flake.r-.49)+.135*(grain.g-.5),.16,1.5);base*=mix(vec3(1.10,.93,.80),vec3(1.),smoothstep(.3,.7,bark.b));
    {vec3 b0=texture(maps,vec3(p.zy*vec2(1.16,.79)+jitter,11.)).rgb-.5,b2=texture(maps,vec3(p.xy*vec2(1.16,.79)+jitter,11.)).rgb-.5;N=normalize(N+(vec3(0.,b0.g,b0.r)*weight.x+vec3(b2.r,b2.g,0.)*weight.z)*1.9);}''')
    # Lamps have a direction. It is read from how the light falls off around the point.
    patch('  vec4 room=radiance(p+N*.163);\n  float ao=1.-.67*room.a;\n', '''  vec4 room=radiance(p+N*.163);
  float ao=1.-.67*room.a;
  vec3 lampward=vec3(0.,1.,0.);float aimed=0.;
  { vec3 at=p+n*.2,one=vec3(1.);float c0=dot(radiance(at).rgb,one);vec3 g=vec3(dot(radiance(at+vec3(.55,0.,0.)).rgb,one),dot(radiance(at+vec3(0.,.55,0.)).rgb,one),dot(radiance(at+vec3(0.,0.,.55)).rgb,one))-c0;
    float m=length(g);if(m>1e-5){lampward=g/m;aimed=smoothstep(.02,.40,m/(c0+.004));} }
''')
    patch('  #else\n  vec3 lamplight=lamps(room);\n  #endif', '''  #else
  vec3 lamplight=lamps(room);
  // Hold hot spots back, as film does, and let each surface turn away from the lamp into shade.
  lamplight/=1.+.10*dot(lamplight,vec3(.3,.5,.2));
  vec3 lampRaw=lamplight;
  // Thin cloth and paper let light through from behind.
  float thin=(id==10.||id>=16.||tag.y<0.)?.62:0.;
  if(!plant)lamplight*=mix(.92,mix(.30+1.30*max(0.,dot(N,lampward)*.78+.22),1.18*(.62+.38*abs(dot(N,lampward))),thin),aimed);
  #endif''')
    patch('  c+=metal*base*(rim*.28+pow(max(0.,N.y),6.)*.23+.056);', '''  c+=metal*base*(rim*.28+pow(max(0.,N.y),6.)*.23+.056);
  #ifndef LANE
  { vec3 Hl=normalize(eye+lampward);float fr=.04+.55*pow(1.-sat(dot(eye,Hl)),5.)+.5*metal;
    c+=lampRaw*aimed*mix(vec3(1.),base,metal)*pow(max(0.,dot(N,Hl)),gloss)*(gloss+6.)*.055*fr*min(1.,spec*7.)*step(0.,dot(N,lampward)); }
  #endif''')
    # Where things meet, it gets dark: a close, tight shadow in the corners and a broad one under eaves.
    patch('float r=.495;', 'float r=mod(tick,2.)<1.?.42:1.45;')
    patch('for(int i=0;i<5;i++){\n    vec2 u=at+q*size*(.07+(float(i)+jitter)*.17);', 'for(int i=0;i<7;i++){\n    vec2 u=at+q*size*(.05+(float(i)+jitter)*.128);')
    patch('vec2(.003),vec2(.079));', 'vec2(.003),vec2(.13));')
    patch('return clamp(1.-blocked*.355,.47,1.);', 'return clamp(1.-blocked*.40,.26,1.);')
    # The grade: less candy, deeper toe, softer shoulder.
    patch('mapped=mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,1.067);', 'mapped=mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,.93);mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.22);')
    patch('mapped+=vec3(.007,.013,.026)*(1.-mapped);', 'mapped+=vec3(.004,.008,.015)*(1.-mapped);')
    # Moonlight reaches the forest floor.
    patch('  hemi+=blueHour*vec3(.062,.071,.098)*(.64+.36*N.y);', '  hemi+=blueHour*vec3(.062,.071,.098)*(.64+.36*N.y);\n  hemi*=1.+.85*wild*(1.-gloom.w);')
    patch('Jb=ve(58,48,43)', 'Jb=ve(40,39,44)')
    # Rounder round things, in the new maps only: the harbour's baked light is stored against its original vertices.
    patch('ball(t,e,n,s,o,a,r,c=0,l=9,h=6,f=0){this.grid(l,h,', 'ball(t,e,n,s,o,a,r,c=0,l=9,h=6,f=0){let Bs=Math.max(ht(s),ht(a)),Bk=window.Bellweather.boats&&Bs>.018&&l<18?(Bs>.05?1.8:1.35):1;l=Math.round(l*Bk);h=Math.round(h*Bk);this.grid(l,h,')
    patch('this.world&&r<20&&s.some(f=>f[1]>.06)&&this.chunk(t,n).fine&&(r=20);', 'this.world&&r<20&&s.some(f=>f[1]>.06)&&this.chunk(t,n).fine&&(r=20);window.Bellweather.boats&&s.some(f=>f[1]>.05)&&(r=Math.max(r,24));')
    # Glazed pots share the metal's slot; bright paint there is glaze, so it stays clean and shiny.
    patch('metal=.62*bare;}', 'metal=.62*bare;\n      float glaze=smoothstep(.24,.36,max(albedo.r,max(albedo.g,albedo.b)));base=mix(base,albedo*(.90+.16*grain.g),glaze);spec=mix(spec,.34,glaze);gloss=mix(gloss,120.,glaze);metal*=1.-glaze;}')
    patch('gl_FragColor = vec4(color*color*1.51,1.);', 'gl_FragColor = vec4(color*color*1.22,1.);')
    patch('i.grid(14,tc.length-1,(l,h,f,u)=>{let d=l*ut,[p,x]=tc[u]', 'i.grid(window.Bellweather.boats?26:14,tc.length-1,(l,h,f,u)=>{let d=l*ut,[p,x]=tc[u]')
