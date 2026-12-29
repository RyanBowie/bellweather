"""The anime look: flat colour, two tones, a drawn line, and tall clouds. Chosen at load by Bellweather.look === 'anime'."""

CAT = r'''
  #ifdef ANIME
  {
    // Colour in clean shapes: the coat's own markings, cut along a crisp edge.
    vec3 a=albedo*albedo;float l=dot(a,vec3(.3,.55,.15)),hi=max(a.r,max(a.g,a.b)),chroma=(hi-min(a.r,min(a.g,a.b)))/(hi+.001);
    #define CUT(x) smoothstep(-.7*fwidth(x)-1e-4,.7*fwidth(x)+1e-4,x)
    #ifndef LEATHER
    if(hero>1.5){
      // Odin and Solaire, from their own character sheets: near-black with a green cast, warm cream, dusky pink ears.
      a=mix(vec3(.0105,.0125,.0112),vec3(.90,.76,.66),CUT(l-.20));
      #ifdef EAR
        a=mix(a,vec3(.17,.075,.080),CUT(min(chroma-.34,l-.045)));
      #endif
    }else if(hero>.5){
      vec3 k=mix(vec3(.23,.060,.026),vec3(.90,.285,.048),CUT(l-.150));float cream=min(l-.26,(.64-chroma)*.45);a=mix(k,vec3(.98,.85,.70),CUT(cream));
      #ifdef EAR
        vec3 raw=albedo*albedo;float pink=min(min((chroma-.40)*.6,l-.10),(raw.b/max(raw.g,.001)-.62)*.4);a=mix(a,vec3(.70,.32,.30),CUT(pink));
      #endif
    }else{
      vec3 h=a/max(l,.004);float m=max(h.r,max(h.g,h.b));h=mix(vec3(1.),h,.85);
      float v=.030;v=mix(v,.085,CUT(l-.045));v=mix(v,.24,CUT(l-.13));v=mix(v,.50,CUT(l-.32));v=mix(v,.86,CUT(l-.56));if(l<.045)h=vec3(1.,1.06,1.);a=min(h*v,vec3(1.));
    }
    #endif
    #ifdef MOUTH
      if(l>.13&&a.r<a.g*1.9)discard;if(l<=.13)a=vec3(.030,.010,.010);
    #endif
    float level=dot(hemi*.55+lamps(light)*.42+mix(vec3(2.41,1.51,.842),vec3(.36,.574,1.21),festival)*.42*mix(.5,1.,k),vec3(.3,.5,.2));
    vec3 tint=hemi*.55+lamps(light)*.42+vec3(.05);tint=mix(vec3(1.),tint/dot(tint,vec3(.3,.5,.2)),.32);
    vec3 key=normalize(vec3(.12,.85,.10)+lampward*1.1+sun*.5);float t=dot(n,key),lit=smoothstep(-.015,.015,t-.10),edge=smoothstep(.0,.02,pow(1.-sat(dot(n,eye)),2.)-.42)*smoothstep(-.1,.1,t);
    vec3 c=a*tint*level*1.5*mix(vec3(.50,.45,.66),vec3(1.),lit);c+=edge*level*(a*.45+vec3(.012,.016,.024));
    gl_FragColor=vec4(c*mix(1.,occlusion,.6),1.);return;
  }
  #endif
'''

CLOUDS = r'''
float puffs(vec2 p){float a=0.,k=.52;for(int i=0;i<5;i++){vec2 c=floor(p),f=fract(p);float m=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),r=vec2(hash(c+o),hash(c+o+17.3));m=min(m,length(o+r-f));}a+=k*(1.-m*m*1.15);k*=.52;p=p*2.03+3.7;}return a;}
float bank(vec2 q){float hill=.5+.5*sin(q.x*1.9+.6)*sin(q.x*.83+2.1)+.22*sin(q.x*4.7);return puffs(q*vec2(2.1,3.1))*.95-.30-max(0.,q.y-.05)*(3.4-2.5*hill);}
vec3 cumulus(vec3 dir,vec3 sky,float d){
  vec2 q=vec2(atan(dir.x,-dir.z)+clock*.0011,asin(clamp(dir.y,-1.,1.)));if(q.y<-.05||q.y>.80)return sky;
  float h=bank(q);if(h<=.12)return sky;vec2 to=normalize(vec2(atan(sun.x,-sun.z)-q.x+clock*.0011,asin(sun.y)-q.y+.25))*.035;
  float glow=h-bank(q+to),up=smoothstep(-.06,.10,glow+.02),crest=smoothstep(.05,.15,glow);
  vec3 c=mix(vec3(.050,.085,.23),vec3(.15,.20,.46),up);c=mix(c,vec3(.52,.58,.95),crest*(.55+.45*exp(-d*1.1)));c+=vec3(.30,.36,.55)*exp(-d*5.)*.6;
  if(festival<.5)c=mix(mix(vec3(.30,.36,.80),vec3(.72,.66,1.02),up),vec3(1.75,1.52,1.68),crest)*1.15;
  return mix(sky,mix(c,sky,.45*smoothstep(.22,-.02,q.y)),smoothstep(.12,.145,h));
}
'''

def patches(patch):
    patch('vec3 relief(vec3 N,vec2 grad){', 'float grainSoft(vec3 q){return .5+.25*(sin(q.x*1.3+sin(q.z*.9)*1.4)+sin(q.z*1.7+q.y*1.1+sin(q.x*.7)*1.6));}\nvec3 relief(vec3 N,vec2 grad){')
    look = 'window.Bellweather.look==="anime"'
    patch('puff:ae(0),', f'puff:ae(0),anime:ae({look}?1:0),')
    patch('uniform float mist,calm,wild;uniform vec4 gloom,pond;', 'uniform float mist,calm,wild,anime;uniform vec4 gloom,pond;')
    # ---- the cats
    patch('cuff:{value:-1}}', 'cuff:{value:-1},hero:{value:e?(e.name==="Odin"||e.name==="Solaire"?2:0):1}}')
    patch('let o={[n]:1,[s]:1};if(e.bend)', f'let o={{[n]:1,[s]:1}};if({look})o.ANIME=1;if(e.bend)')
    patch('r=new Be(t,a);return r.frustumCulled=!1,i.add(r),r}function jh', 'r=new Be(t,a);if(o.ANIME&&s==="BASE"){let q={...o,OUTLINE:1};delete q.BASE;let w=new Be(t,new ge({uniforms:e,vertexShader:xb,fragmentShader:yb,defines:q,side:Nn}));w.frustumCulled=!1;i.add(w)}return r.frustumCulled=!1,i.add(r),r}function jh')
    patch('  P=(modelMatrix*vec4(p,1.)).xyz;\n  N=', '''  #ifdef OUTLINE
    { vec3 w0=(modelMatrix*vec4(p,1.)).xyz;p+=normalize(n)*clamp(length(cameraPosition-w0)*pixel*.95/length(modelMatrix[0].xyz),.007,.040); }
  #endif
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=''')
    patch('uniform float footing;\nvoid main(){', 'uniform float footing,hero;\nvoid main(){\n  #ifdef OUTLINE\n    {float l=dot(albedo*albedo,vec3(.3,.55,.15));gl_FragColor=vec4(mix(vec3(.004,.004,.009),vec3(.060,.018,.012),smoothstep(.02,.2,l))*(1.-.96*gloom.w),1.);return;}\n  #endif')
    patch('  float value=dot(power,vec3(.3,.5,.2))*mix(.62,1.,rootShade)', CAT + '  float value=dot(power,vec3(.3,.5,.2))*mix(.62,1.,rootShade)')
    # No dabs; and the markings smoothed a little so their edges draw as one line.
    patch('t.setAttribute("pigment",new an(u,4)),Y0(i,t,e,n,"BASE");', f'''if({look})for(let z=0;z<(n==="FLEX"?1:2);z++){{let w=u.slice(),c2=new Float32Array(c.count);for(let D=0;D<f.length;D+=3)for(let k=0;k<3;k++){{let a=f[D+k],b=f[D+(k+1)%3];for(let j=0;j<3;j++)w[a*4+j]+=u[b*4+j];c2[a]++}}for(let D=0;D<c.count;D++)for(let j=0;j<3;j++)u[D*4+j]=w[D*4+j]/(1+c2[D])}}
t.setAttribute("pigment",new an(u,4)),Y0(i,t,e,n,"BASE");''')
    # Sparse pointed tufts in the coat's own flat colour: they vanish inside a shape, and jag its edges.
    patch('q[D/3]=Math.floor(U*o*W+r())', f'q[D/3]=Math.floor(U*o*W*({look}?.42:1)+r())')
    patch('d.amount<1&&r()>d.amount)continue;', f'd.amount<1&&r()>d.amount)continue;if({look}){{let g3=j=>u[U*4+j]*st+u[W*4+j]*yt+u[k*4+j]*At;d.color.setRGB(g3(0),g3(1),g3(2));if(n==="HEAD"&&p.z>.40&&Re(p.x)<.33&&p.y<-.06)continue}}')
    patch('O.setAttribute("position",new Ce([-.55,', f'O.setAttribute("position",new Ce({look}?[-1,0,0,1,0,0,-.86,.35,0,.86,.35,0,-.45,.72,0,.45,.72,0,0,1,0,.02,1,0]:[-.55,')
    patch('.42,.97,0],3));O.setIndex', '.42,.97,0],3));O.setIndex')
    patch('S[$*3]=I*(n==="EAR"?.06:.075)', f'S[$*3]=I*(n==="EAR"?.06:{look}?.06:.075)')
    # Gold eyes for Odin and Solaire, and narrower pupils for everyone.
    patch('eye:[1.41,1.26,.59],pupil:.65', 'eye:[2.35,.98,.60],pupil:.22')
    patch('eye:[1.03,1.26,.81],pupil:.55', 'eye:[2.25,1.00,.65],pupil:.20')
    patch('mix(.36,.62,dilation),.66)', 'mix(.27,.60,dilation),.68)')
    # Light that spills.
    patch('  vec4 light=texture(bloom,at);\n  c=lens', '''  vec4 light=texture(bloom,at);
  c=lens''')
    patch('c+=light.rgb*(.18+.115*rain);', 'c+=light.rgb*(.18+.115*rain+.22*anime*mix(.25,1.,festival));')
    patch('vec3 glow=s*max(0.,l-.89)/max(l,.01);', 'vec3 glow=s*max(0.,l-mix(.89,.50,anime))/max(l,.01);')
    patch('uniform vec2 sunUV,inv;\nuniform float facing;\nvoid main(){', 'uniform vec2 sunUV,inv;\nuniform float facing,anime;\nvoid main(){')
    patch('(...q)=>{L(...q);pot(q[0],!e,rt)}', f'(...q)=>{{L(...q);{look}||pot(q[0],!e,rt)}}')
    # ---- the world
    patch('  vec3 gold=mix(vec3(1.98,1.15,.57),vec3(.19,.298,.68),festival);\n  gold*=', '''  if(anime>0.&&id!=-6.){
    // Backgrounds as a painter would simplify them: the paint's own colour, a few tones of texture, gentle relief.
    vec3 flatN=normalize(n)*(gl_FrontFacing||plant?1.:-1.);if(!plant)N=normalize(mix(N,flatN,.70));vec3 w=vec3(.3,.5,.2);float la=max(dot(albedo,w),.03),tone=clamp(dot(base,w)/la,.25,1.5);
    if(tag.y<.5&&id<16.&&!plant){float q=tone*3.5,s=id==9.?tone:(floor(q)+smoothstep(.25,.75,fract(q)))/3.5;base=mix(base*(s/tone),albedo*mix(1.,s,.72),.60);}
    base=max(vec3(0.),mix(vec3(dot(base,w)),base,1.24));if(plant)base*=vec3(.92,1.12,.98);spec*=.55;
  }
  vec3 gold=mix(vec3(1.98,1.15,.57),vec3(.19,.298,.68),festival);
  gold*=''')
    patch('float nl=max(0.,.953*dl+.047);', 'float nl=max(0.,.953*dl+.047);if(anime>0.)nl=mix(nl,smoothstep(-.02,.09,dl)*.9,.75);')
    patch('  hemi*=1.+.85*wild*(1.-gloom.w);', '  hemi*=1.+.85*wild*(1.-gloom.w);\n  if(anime>0.)hemi*=mix(vec3(1.),vec3(1.45,1.60,1.85),1.-gloom.w);')
    patch('vec3 nightSky(vec3 dir,vec3 clouds,float d){', CLOUDS + 'vec3 nightSky(vec3 dir,vec3 clouds,float d){')
    patch('uniform float clock,festival,rain,blueHour,mist,wild;', 'uniform float clock,festival,rain,blueHour,mist,wild,anime;')
    patch('  color+=vec3(2.43,2.89,3.18)*(1.-smoothstep(.059,.061,d))*(.53+.42*clouds.g);\n  return color;', '''  if(anime>0.)color=mix(vec3(.012,.040,.17),vec3(.10,.20,.52),edge)+color*.45;
  color+=vec3(2.43,2.89,3.18)*(1.-smoothstep(.059,.061,d))*(.53+.42*clouds.g);
  if(anime>0.)color=cumulus(dir,color,d);
  return color;''')
    patch('uniform float blueHour,wide,gouache;', 'uniform float blueHour,wide,gouache,anime;')
    patch('gouache:ae(0),', 'gouache:ae(0),anime:O.anime,')
    patch('mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.22);', 'mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.22);if(anime>0.){mapped=pow(max(mapped,vec3(0.)),vec3(.86));mapped=max(vec3(0.),mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,1.22));}')

    # A summer sky: cyan at the sea's edge, deep azure overhead.
    patch('  if(festival>0.)c=mix(c,nightSky(dir,paint,d),festival);', "  if(anime>0.){float y=max(0.,dir.y);c=mix(vec3(.34,.90,1.18),vec3(.010,.17,.62),smoothstep(0.,.55,pow(y,.72)));c+=vec3(1.2,1.1,.8)*exp(-d*7.)*.5;c=cumulus(dir,c,d);}\n  if(festival>0.)c=mix(c,nightSky(dir,paint,d),festival);")
    patch('uniform float fresh,tick;', 'uniform float fresh,tick,anime;')
    patch('return clamp(1.-blocked*.40,.26,1.);', 'return clamp(1.-blocked*.40*(1.-.55*anime),.26,1.);')
    # Leaves and grass: yellow-green where the light lands, cool where it doesn't.
    patch('if(plant)base*=vec3(.92,1.12,.98);spec*=.55;', """if(plant||id==9.){float up=smoothstep(.36,.80,.5*grainSoft(p)+tone*.30+.16*n.y),g=step(albedo.r,albedo.g*1.05);vec3 cool=base*vec3(.66,.98,.88),warm=base*vec3(1.32,1.34,.58);base=mix(base,mix(cool,warm,up),.85*g);}spec*=.55;""")
    # By day the light is white and the shade is blue, not the old sunset's gold.
    patch('  gold*=mix(vec3(1.),vec3(.74,.98,.91),rain);', '  if(anime>0.)gold=mix(vec3(1.85,1.70,1.42),gold,festival);\n  gold*=mix(vec3(1.),vec3(.74,.98,.91),rain);')
    patch('hemi*=mix(vec3(1.),vec3(1.45,1.60,1.85),1.-gloom.w);', 'hemi*=mix(vec3(1.),mix(vec3(1.7,1.9,2.0),vec3(1.45,1.60,1.85),festival),1.-gloom.w);')
    patch('vec3 haze(vec3 c, vec3 p){\n  vec3 path=p-cameraPosition;\n  float dist=length(path);', 'vec3 haze(vec3 c, vec3 p){\n  vec3 path=p-cameraPosition;\n  float dist=length(path);\n  if(anime>0.&&festival<.01&&rain<=0.)return mix(c,vec3(.30,.72,.98),1.-exp(-.0075*max(0.,dist-9.)));')

    # Backgrounds are painted broadly: read each texture a couple of sizes softer.
    patch('vec4 tex=texture(maps,vec3(st,id));', 'vec4 tex=texture(maps,vec3(st,id),anime*(id==9.?3.:1.6));')
    patch('gl_FragColor=vec4(misted(mix(col,evening,festival),p),1.);', 'if(anime>0.){float l=dot(col,vec3(.3,.5,.2)),m=l/(l+.45);vec3 day=mix(vec3(.030,.13,.095),vec3(.34,.62,.16),smoothstep(.15,.62,m));day=mix(day,col*.9,smoothstep(.05,.30,(col.r-col.g)/(col.r+.05)-.42)*.6);col=mix(day,vec3(.30,.72,.98),.42);}\n  gl_FragColor=vec4(misted(mix(col,evening,festival),p),1.);')
    # The far hills keep the same hours as everything else.
    patch('  vec3 dusk=vec3(.066,.114,.236)+vec3(.131,.203,.356)*nl;', '  vec3 dusk=vec3(.066,.114,.236)+vec3(.131,.203,.356)*nl;\n  if(anime>0.){day=vec3(.50,.66,.86)+vec3(1.45,1.32,1.02)*smoothstep(.02,.22,nl);dusk*=1.5;float g=step(.02,paint.g-paint.b);paint=mix(paint,paint*vec3(.80,1.22,.80),g*(1.-festival));}')
    patch('  air=mix(air,vec3(.047,.108,.248),festival);', '  if(anime>0.)air=vec3(.36,.72,.98);\n  air=mix(air,vec3(.047,.108,.248),festival);')
    patch('smoothstep(12.,46.,d)*(1.-festival+.27*blueHour);', 'smoothstep(12.,46.,d)*(1.-festival+.27*blueHour)*(1.-anime*step(blueHour,0.));')

    # Meadow: the ground and every blade on it share one colour and one pattern of light through leaves.
    patch('vec3 haze(vec3 c, vec3 p){\n  vec3 path', """float dapple(vec3 p){vec2 q=p.xz+.10*sin(clock*.5+p.zx*.7);float a=sin(q.x*1.10+sin(q.y*.83)*1.7)+sin(q.y*1.31+sin(q.x*.61+2.)*1.9)+.7*sin(q.x*2.7-q.y*2.1+sin(q.y*1.9)*1.2);return smoothstep(-.55,.45,a);}
vec3 turf(vec3 p){float a=.5+.5*sin(p.x*.7+sin(p.z*.9)*1.6),b=.5+.5*sin(p.z*1.7+p.x*1.3+sin(p.x*2.3)*1.3);return mix(vec3(.050,.215,.030),vec3(.135,.40,.040),.55*a+.45*b);}
vec3 haze(vec3 c, vec3 p){\\n  vec3 path""")
    patch('  if(anime>0.&&id!=-6.){\n', '  if(anime>0.&&id==9.&&wild>0.){N=normalize(mix(N,normalize(n)*(gl_FrontFacing?1.:-1.),.9));base=sqrt(turf(p)*mix(.36,.72,dapple(p)));spec=0.;}\n  else if(anime>0.&&id!=-6.){\n')
    # Whiskers as they are drawn: four a side, two above each eye, one clean tapering stroke each.
    patch('function Gp(i,t){let e=co(9027),n=[];for(let{side:s,x:o,y:a,row:r,col:c}of ic){', f'function Gp(i,t){{let e=co(9027),n=[],wk={look};for(let{{side:s,x:o,y:a,row:r,col:c}}of ic){{if(wk&&c!==3)continue;')
    patch('n.push({curve:new gr(l,p,x,m),width:.00132+e()*.00108,color:e()<.118&&c>1?ve(92,76,59):ve(255,251,236),opacity:.723+.277*e(),segments:24})', 'if(wk){o=.175+.022*(r===1||r===2);a=-.165-.052*r;l=$e(s*o,a,Gr(o,a)+.002);let q=.50+.06*(r===1||r===2),D=[.13,.045,-.045,-.135][r],B=$e(s*(Re(o)+q),a+D+.01,l.z-.36);n.push({curve:new gr(l,$e(s*(Re(o)+q*.36),a+D*.42+.030,l.z-.015),$e(s*(Re(o)+q*.74),a+D*.82+.032,l.z-.14),B),width:.0056,color:ve(255,250,240),opacity:1,segments:30});continue}n.push({curve:new gr(l,p,x,m),width:.00132+e()*.00108,color:e()<.118&&c>1?ve(92,76,59):ve(255,251,236),opacity:.723+.277*e(),segments:24})')
    patch('for(let s of[-1,1])for(let o=0;o<8;o++){let a=.222+e()*.177', 'for(let s of[-1,1])for(let o=0;o<8;o++){if(wk){if(o>1)break;let c=$e(s*(.245+.055*o),.225,Gr(.245+.055*o,.225));n.push({curve:new Ma(c,c.clone().add($e(s*.045,.13,.05)),c.clone().add($e(s*(.13+.05*o),.25-.02*o,-.02))),width:.0046,color:ve(255,250,240),opacity:.9,segments:16});continue}let a=.222+e()*.177')
    # Clouds built of round heads, each one lit on its own.
    a=CLOUDS.index('float puffs('); b=CLOUDS.index('float bank('); patch(CLOUDS[a:b], CLOUDS[a:b]+"""vec3 heads(vec2 p){vec2 s=vec2(0.);float w=0.,z=0.;vec2 c=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=c+vec2(float(x),float(y)),q=p-o-vec2(hash(o+3.1),hash(o+9.7));float r=.55+.45*hash(o+21.),m=1.-dot(q,q)/(r*r);if(m>0.){float k=exp(m*9.)-1.;s+=q/r*k;w+=k;z=max(z,m);}}return vec3(s/(w+1e-3),1.-z);}
""")
    patch('float glow=h-bank(q+to),up=smoothstep(-.06,.10,glow+.02),crest=smoothstep(.05,.15,glow);', """vec2 L=normalize(to);vec3 h1=heads(q*vec2(6.5,8.)),h2=heads(q*vec2(14.,17.)+4.),h3=heads(q*vec2(31.,37.)+8.);float glow=(h-bank(q+to))*2.2+dot(h1.xy,L)*.46+dot(h2.xy,L)*.32+dot(h3.xy,L)*.10-.10+.75*max(0.,q.y);h+=.075*(1.-h1.z)+.040*(1.-h2.z)+.018*(1.-h3.z)-.150-.42*max(0.,q.y-.10)-.22*smoothstep(.2,1.,sin(q.x*2.3+1.1));if(h<=.12)return sky;
  float up=smoothstep(-.16,.02,glow),crest=smoothstep(.10,.24,glow);""")

    # Whatever mist lies in the woods by day is thin and blue.
    patch('if(wild>0.)m*=1.-.78*smoothstep(38.,70.,d);', 'if(wild>0.)m*=1.-.78*smoothstep(38.,70.,d);if(anime>0.){air=mix(vec3(.34,.74,.98),air,festival);m*=mix(.42,1.,festival);}')
    patch('c=mix(c,vec3(.045,.105,.19),.60*exp(-max(0.,dir.y)*3.2));', 'if(anime<.5||festival>.5)c=mix(c,vec3(.045,.105,.19),.60*exp(-max(0.,dir.y)*3.2));')
    patch('if(wild>0.){c=mix(c,max(c.b,', 'if(wild>0.){if(anime<.5||festival>.5)c=mix(c,max(c.b,')
    patch('if(mist>0.)c=mix(c,mix(vec3(.082,.180,.186)', 'if(mist>0.&&(anime<.5||festival>.5))c=mix(c,mix(vec3(.082,.180,.186)')
