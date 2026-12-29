"""The painted cats: every hair becomes a dab of gouache. Applied after realism.py, which gives them their shape and groom."""

PALETTE = r'''
// Mix every colour down to a few pots of paint. Bramble has three: cream, ginger, umber.
function pot(d, bramble, kind) {
  const c = d.color, r = c.r * c.r, g = c.g * c.g, b = c.b * c.b, l = .3 * r + .55 * g + .15 * b, hi = Math.max(r, g, b), sat = (hi - Math.min(r, g, b)) / (hi + .001), set = (x, y, z) => c.setRGB(Math.sqrt(x), Math.sqrt(y), Math.sqrt(z));
  if (bramble) { if (sat < .62 && l > .27) set(.92, .80, .62); else if (l < .110) set(.15, .040, .022); else if (sat < .72 && hi > .2 && r < g * 2.3) set(.86, .55, .30); else set(.84, .27, .045); }
  else { const step = [.004, .09, .19, .38, .76], q = l < .05 ? .004 : step.reduce((a, v) => Math.abs(Math.log(v / (l + .004))) < Math.abs(Math.log(a / (l + .004))) ? v : a), k = q / (l + .004), w = q < .03 ? .4 : 1.12, m = (r + g + b) / 3; set(...[r, g, b].map(v => Math.min(.95, Math.max(.003, (m + (v - m) * w) * k)))); }
  d.variation = .30;
}
'''

EYE = r'''void main() {
  vec2 xy = (point.xy - vec2(side,1.)*center - focus*.8)/.132;
  float height = lid.y;
  if (height >= 0. && height <= 1.) {
    float r = length(xy), a = atan(xy.y,xy.x), rag = .035*(noise(vec2(a*3.+4.,2.))-.5);
    // Three greens laid one inside another, then the pupil, then two touches of white.
    vec3 c = mix(vec3(.40,.60,.12),vec3(.20,.40,.09),step(.70+rag,r)); c = mix(c,vec3(.60,.74,.22),step(xy.y,-.28+rag*3.)*step(r,.70+rag));
    c = mix(c,vec3(.07,.13,.05),step(.93+rag,r)); c *= irisTint*mix(1.,.72,smoothstep(.10,.80,xy.y));
    vec2 q = xy/vec2(mix(.36,.62,dilation),.66); c = mix(vec3(.010,.009,.013),c,smoothstep(.97,1.03,length(q)+rag));
    c = mix(c,vec3(1.,.96,.88),smoothstep(.255,.225,length((xy-vec2(-.24,.34))*vec2(1.,.92))+rag)); c = mix(c,vec3(.95,.95,.88),.55*smoothstep(.09,.07,length(xy-vec2(.27,-.32))));
    gl_FragColor = vec4(c*mix(1.,.55,smoothstep(.12,0.,height)*0.+smoothstep(.90,1.,height)),1.);
  } else gl_FragColor = vec4(.030,.012,.010,1.);
}'''

def shape(patch):
    # Big round eyes, and a socket to sit them in. rest.mjs must be run again if these change.
    patch('Zs=.139,', 'Zs=.146,')
    patch('(t-os(s/Zs))/.115)', '(t-os(s/Zs))/.132)')
    patch('Ve(os(g)+.102*y*(1-.059*g),A,p)', 'Ve(os(g)+.128*y*(1-.05*g),A,p)')
    patch('Ve(os(g)-.093*y*(1-.047*g),A,p)', 'Ve(os(g)-.110*y*(1-.04*g),A,p)')
    patch('h/(h>0?.1:.096)', 'h/(h>0?.128:.112)')

def cats(patch, code):
    shape(patch)
    patch('l.scale.setScalar(e?.head??1)', 'l.scale.setScalar((e?.head??1)*1.07)')
    patch('Zt=St(lt?.blink??0,.13,', 'Zt=St(lt?.blink??0,.09,')
    a = code().index('void main() {\n  vec2 xy = point.xy - vec2(side,1.)*center;'); b = code().index('`;function Qp(', a)
    patch(code()[a:b], EYE)
    patch('function Np(i,t,e,n,s,o,a){let groom', PALETTE + 'function Np(i,t,e,n,s,o,a){let groom')
    patch('f+=Np(ct,gt,V,rt,L,I*a*Mt,N)', 'f+=Np(ct,gt,V,rt,(...q)=>{L(...q);pot(q[0],!e,rt)},I*a*Mt,N)')
    # Fewer, broader, blunter: dabs that lie on the form and follow its nap.
    patch('new Ce([-1,0,0,1,0,0,-.8,.42,0,.8,.42,0,0,1,0],3));O.setIndex([0,1,2,2,1,3,2,3,4]);', 'new Ce([-.55,0,0,.62,0,0,-1,.34,0,1,.38,0,-.92,.74,0,.86,.80,0,-.30,1,0,.42,.97,0],3));O.setIndex([0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7]);')
    patch('a=e?(e.density??(s?.223:1))*1.25:matchMedia("(pointer:coarse)").matches?1:1.75', 'a=e?(e.density??(s?.223:1))*.62:.62')
    patch('S[$*3+1]=(43e-5+d.length*.0030)*(.70+.60*r())', 'S[$*3+1]=(.0050+Math.min(.11,d.length)*.115)*(.70+.65*r())')
    patch('S[$*3]=I*d.lift*(.79+.421*r())', 'S[$*3]=I*(n==="EAR"?.06:.075)*(.7+.6*r())')
    patch('I=d.length*(.703+.53*r())*(lt?1.27:1);', 'I=d.length<.015?0:Math.max(.030,d.length*.80)*(.75+.5*r());if(!I)continue;')
    patch('    p+=shaft*tip+bow*tip*(1.-tip)-.0009*n;', '    vec3 rooted=p;\n    p+=shaft*tip+bow*tip*(1.-tip)+.002*n*(.5+fiber.z);')
    patch('vec3 across=normalize(cross(tangent,-mv.xyz)+vec3(1.e-8));', 'vec3 across=normalize(mix(normalize(cross(tangent,mat3(modelViewMatrix)*n)+vec3(1.e-8)),normalize(cross(tangent,-mv.xyz)+vec3(1.e-8)),.35));')
    patch('float r=max(fiber.y,min(.0043,pitch*.536));', 'float r=max(fiber.y*length(modelMatrix[0].xyz)*3.4,pitch*.536);')
    patch('albedo*=1.+(fiber.z+.145*(tip-.5))*(.23+.77*detail);', 'albedo*=1.+fiber.z*.8;\n    P=(modelMatrix*vec4(rooted,1.)).xyz;')
    # No undercoat, no ticking: one dab, one colour.
    a = code().index('    // Pale undercoat, a warm band,'); b = code().index('  #endif\n', a); patch(code()[a:b], '')
    # Light in a few flat values, warm above, blue-violet below.
    a = code().index('  vec3 color=albedo*albedo*power;\n'); b = code().index('  gl_FragColor=vec4(color*rootShade*occlusion,1.);', a)
    patch(code()[a:b], '''  float value=dot(power,vec3(.3,.5,.2))*mix(.62,1.,rootShade),grit=fract(sin(dot(floor(N*37.),vec3(12.9,78.2,37.7)))*4375.5)-.5;
  float steps=1.55,band=floor(log2(max(value,.004))*steps+.5+.28*grit)/steps;
  vec3 hue=power/max(dot(power,vec3(.3,.5,.2)),.001);hue=mix(vec3(1.),hue,.62);
  float turned=dot(n,normalize(vec3(.15,1.,.1)+lampward*1.4));
  float lit=smoothstep(-.42,-.30,turned+.18*grit),top=smoothstep(.62,.70,turned+.14*grit);
  vec3 color=albedo*albedo*hue*exp2(band)*mix(vec3(.50,.50,.80),vec3(1.06,1.,.94),lit)*(1.+.34*top)*1.12;
  #ifdef LEATHER
    color+=.05*step(.93,dot(n,normalize(eye+vec3(0.,.6,0.))));
  #endif
''')
    patch('  gl_FragColor=vec4(color*rootShade*occlusion,1.);', '  gl_FragColor=vec4(color*mix(1.,occlusion,.7),1.);')
    # A flat red scarf, and hardly any ear wisps.
    patch('n,10,0,6,1);for(let h of[.061,.934])', 'n,0,0,6,1);for(let h of[.061,.934])')
    patch('opacity:.16+.26*n(),width:34e-5', 'opacity:0*n(),width:34e-5')

def world(patch):
    """An optional painter's eye over the whole picture: flat patches with brushed edges. settings.gouache, 0 to 1."""
    patch('uniform float blueHour,wide;', 'uniform float blueHour,wide,gouache;')
    patch('grainLevel:ae(', 'gouache:ae(0),grainLevel:ae(')
    patch('vec3 lens(vec2 u,vec3 center,float dist,float jitter){', '''vec3 dabbed(vec2 u,vec3 c0){
  // Each point takes the calmest of eight neighbouring patches, turned to follow the edges around it.
  vec2 px=inv*max(1.,(1./inv.y)/900.)*1.25;vec3 w=vec3(.3,.5,.2);
  #define L(o) dot(min(textureLod(image,u+px*o,0.).rgb,vec3(3.)),w)
  float gx=L(vec2(2.,0.))-L(vec2(-2.,0.)),gy=L(vec2(0.,2.))-L(vec2(0.,-2.)),ang=atan(gy,gx)+1.5708;
  if(abs(gx)+abs(gy)<.004)ang=.35;vec2 X=vec2(cos(ang),sin(ang)),Y=vec2(-X.y,X.x);X*=1.75;
  vec3 sum=vec3(0.);float tot=0.;
  for(int k=0;k<8;k++){
    float a=float(k)*.785398+.39;vec2 d=vec2(cos(a),sin(a)),e=vec2(-d.y,d.x);vec3 m=vec3(0.);float q=0.;
    for(int i=0;i<6;i++){vec2 o=d*(i<1?.9:i<3?2.4:4.1)+e*(i<1?0.:i<3?(i==1?-.9:.9):(float(i)-4.)*1.7);vec3 s=min(textureLod(image,u+px*(X*o.x+Y*o.y),0.).rgb,vec3(6.));s/=1.+s;m+=s;q+=dot(s,s);}
    m/=6.;float v=max(0.,q/6.-dot(m,m)),g=1./(1.+pow(v*900.,4.)+v*4000.);sum+=m*g;tot+=g;
  }
  sum/=max(tot,1e-6);return mix(c0,sum/max(vec3(.02),1.-sum),gouache);
}
vec3 lens(vec2 u,vec3 center,float dist,float jitter){''')
    patch('c=max(c*.4,c+(c-soft)*.42/(1.+max(c.r,max(c.g,c.b))));', 'c=max(c*.4,c+(c-soft)*.42*(1.-gouache)/(1.+max(c.r,max(c.g,c.b))));if(gouache>0.)c=dabbed(at,c);')
    patch('mapped+=(jitter-.5)*grainLevel;', '''if(gouache>0.){
    // Dry brush: a little of the paper's tooth, and values gathered into steps.
    vec2 z=v/inv*(900.*inv.y);float tooth=sin(z.x*.9+sin(z.y*.31)*2.)*sin(z.y*1.7+sin(z.x*.045)*5.);float y=dot(mapped,vec3(.3,.5,.2)),b=floor(y*13.+.5+.35*tooth)/13.;
    mapped=mix(mapped,mapped*mix(1.,b/max(y,.02),.45)*(1.+.028*tooth),gouache);
  }
  mapped+=(jitter-.5)*grainLevel;''')
