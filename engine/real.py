"""The realistic look: a wet Kyoto alley at night. Chosen at load by Bellweather.real, one chapter at a time.

It has its own shading, side by side with the other looks, switched on by a REAL define. Nothing here runs without it, so
the anime look is not touched. The cats are never given the define: they keep the coats and the colours they have.

What the photographs say, and what this does about it:
- Most of the picture is deep shadow. Light comes from a few warm lamps, and falls away quickly.
- The ground is jointed stone, each stone a little domed and a little tilted. A lamp in it is one long soft streak, broken
  at the joints: never a mirror picture, never a blotch.
- Wood is nearly black until a lamp finds it, and matt. Colour is at the lamps and hardly anywhere else.
- Glass and paper glow from inside. Nobody can read the room behind them.
"""

# The air between here and there: its colour, and how much of it there is. The cats and Ember read this too, so that they
# go into the mist or the storm at the same rate as what stands beside them. Their own colours are not changed by it.
AIR = r'''uniform float real,risen;
/*AIR>*/
vec4 weather(vec3 p){
  vec3 path=p-cameraPosition;float d=length(path);vec3 dir=path/max(d,1e-3);float s=max(0.,dot(dir,sun));
  if(festival<.5){
    vec3 a=mix(vec3(.40,.53,.70)+vec3(.30,.26,.19)*pow(s,8.),mix(vec3(.37,.37,.49),vec3(1.00,.58,.36),.12+.88*pow(s,4.)),dawn);
    float x=1.-exp(-.0030*max(0.,d-8.)),w=1.-exp(-white*max(0.,d-3.2)),all=1.-(1.-x)*(1.-w);
    vec3 b=mix(mix(vec3(.74,.78,.84),vec3(.47,.51,.57),smoothstep(.02,.15,white)),vec3(.92,.74,.66),.8*dawn);
    return vec4(mix(a,b,w/max(all,1e-4)),all);
  }
  if(mist<=0.)return vec4(mix(vec3(.0115,.0135,.0175),vec3(.018,.025,.040),blueHour),1.-exp(-.017*max(0.,d-5.)));
  float low=exp(-max(0.,p.y+1.)*.20),g=pow(max(0.,dot(dir,normalize(vec3(-.25,.30,-1.)))),5.),x=1.-exp(-mist*max(0.,d-2.6)*(.30+.70*low));
  vec3 a=mix(vec3(.0165,.0220,.0250),vec3(.078,.096,.103),g*.75+.16*low);
  x*=1.-.34*smoothstep(28.,80.,d);
  if(wild>0.){a=mix(vec3(.0100,.0150,.0215),vec3(.066,.087,.115),g*.70+.10*low);x*=1.-.72*smoothstep(38.,70.,d);}
  if(warm>0.)a=mix(vec3(.0105,.0125,.0190),vec3(.034,.029,.026),.55*low);
  return vec4(a,x);
}
vec3 through(vec3 c,vec3 p){
  vec4 w=weather(p);c=mix(c,w.rgb,w.a*(1.-.55*smoothstep(.45,2.2,max(c.r,c.g))*festival));
  // In the dark there is nothing but the light he carries.
  if(gloom.w>0.){float e=length(p-gloom.xyz),k=smoothstep(2.7,.35,e);c*=mix(vec3(1.),vec3(.0016,.0022,.004)+k*mix(vec3(.9),vec3(2.5,1.45,.72),smoothstep(1.9,.2,e)),gloom.w);}
  return c;
}
/*<AIR*/
'''

# Shared by everything in the world that is lit.
LIGHT = r'''
#ifdef REAL
uniform vec4 fish[2];
// Photographed surfaces (tools/world/skins.py). Colour is how far each speck is from the surface's own average.
// 0 sand 1 stony ground 2 earth with small leaves 3 boulder 4 mossy rock 5 rock face 6 snow 7 cedar bark 8 zelkova bark
// 9 weathered boards 10 dark planks 11 decking 12 old paving 13 roof tiles 14 linen 15 mossy plaster 16 old planks (upright)
// 17 pale boards 18 pitted rock 19 river pebbles 20 fallen leaves 21 sacking 22 matting 23 plain plaster
uniform highp sampler2DArray skinA,skinB;
/*LIGHT>*/
// The fish, and a lantern that has fallen over: two small lamps that move.
vec3 carried(vec3 p,vec3 N){vec3 c=vec3(0.);for(int i=0;i<2;i++){vec3 v=fish[i].xyz-p;float d2=dot(v,v);c+=vec3(1.,.50,.15)*fish[i].w*(.12+.88*max(0.,dot(N,v)*inversesqrt(d2+1e-4)))/(d2+.10)*exp(-d2*.16);}return c;}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
struct Skin{vec3 c;vec2 g;float r,ao;};
Skin unpack(vec4 a,vec4 b){return Skin(a.rgb*a.rgb*4.,b.rg*2.-1.,b.b,a.a);}
Skin look(vec2 uv,float k){return unpack(texture(skinA,vec3(uv,k)),texture(skinB,vec3(uv,k)));}
// For a piece cut from somewhere else in the photo: the step between two pieces must not blur it.
Skin piece(vec2 uv,float k,vec2 dx,vec2 dy){return unpack(textureGrad(skinA,vec3(uv,k),dx,dy),textureGrad(skinB,vec3(uv,k),dx,dy));}
Skin both(Skin a,Skin b,float k){return Skin(mix(a.c,b.c,k),mix(a.g,b.g,k),mix(a.r,b.r,k),mix(a.ao,b.ao,k));}
// Ground: two readings, turned against each other, so that the tile never shows.
Skin lie(vec2 p,float k,float metres){
  const mat2 M=mat2(.8,.6,-.6,.8);vec2 q=p/metres;Skin a=look(q,k),b=look(M*q*.71+.37,k);b.g=b.g*M;
  return both(a,b,smoothstep(.38,.62,soft(p*.9/metres+7.)*.75+.25*clamp(dot(b.c-a.c,vec3(.25))+.5,0.,1.)));
}
// Anything round: read from three sides. bent is which way the surface leans, in the world.
Skin around(vec3 p,vec3 n,float k,float metres,out vec3 bent){
  vec3 w=n*n;w*=w;w/=w.x+w.y+w.z;vec3 q=p/metres;Skin a=look(vec2(q.z,-q.y),k),b=look(q.xz+.31,k),c=look(vec2(q.x,-q.y)+.57,k);
  bent=vec3(0.,-a.g.y,a.g.x)*w.x+vec3(b.g.x,0.,b.g.y)*w.y+vec3(c.g.x,-c.g.y,0.)*w.z;
  return Skin(a.c*w.x+b.c*w.y+c.c*w.z,vec2(0.),a.r*w.x+b.r*w.y+c.r*w.z,a.ao*w.x+b.ao*w.y+c.ao*w.z);
}
// The colour of old bulbs behind paper, not of fire.
vec3 bulbs(vec4 f){return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*7.4;}
// Rain in the air: it greys what is far off and takes a little of the light.
vec3 air(vec3 c,vec3 p){
  if(rain<=0.)return through(c*mix(1.,1.22,festival)*(1.+2.6*gloom.w),p); // in the cave, enough to make out the walls
  float d=distance(p,cameraPosition),x=1.-exp(-.017*max(0.,d-5.));
  vec3 a=mix(vec3(.0115,.0135,.0175),vec3(.018,.025,.040),blueHour);
  return mix(c*1.22,a,x*(1.-.6*smoothstep(.25,1.5,max(c.r,c.g))));
}
// What comes down from the sky and up off the ground, and what the sun or the moon adds. Every map's hour is in these two.
vec3 skylight(vec3 N){
  float u=N.y*.5+.5;
  if(festival<.5){
    vec3 d=mix(mix(vec3(.205,.230,.275),vec3(.240,.325,.480),u),mix(vec3(.185,.165,.195),vec3(.235,.270,.390),u),dawn);
    return mix(d,mix(vec3(.290,.315,.360),vec3(.420,.455,.510),u),smoothstep(.01,.12,white)*(1.-.5*dawn));
  }
  vec3 lo=vec3(.019,.0165,.015),hi=mix(vec3(.052,.060,.076),vec3(.074,.098,.148),blueHour);
  if(mist>0.){lo=vec3(.042,.050,.053);hi=vec3(.112,.136,.152);}
  if(wild>0.){lo=vec3(.034,.040,.040);hi=vec3(.126,.153,.182);}
  if(warm>0.){lo=vec3(.022,.021,.023);hi=vec3(.042,.050,.070);}
  return mix(lo,hi,u);
}
vec3 sunlight(){
  if(festival<.5)return mix(vec3(2.05,1.90,1.64),vec3(2.20,1.28,.66),dawn)*(1.-.90*smoothstep(.02,.13,white))*mix(.16,1.,risen);
  if(wild>0.)return vec3(.74,.86,1.01);
  if(warm>0.)return vec3(.165,.200,.262);
  if(mist>0.)return vec3(.280,.328,.375);
  return mix(vec3(.030,.036,.050),vec3(.046,.062,.100),blueHour);
}
// Snow: bright where the light falls on it, blue where only the sky reaches, and light soaks a little way round each edge.
vec3 snowy(vec3 P,vec3 N,float vis,float ao,float hollow){
  if(N.y>.25){float d=distance(P,cameraPosition),k=1.-smoothstep(9.,26.,d);if(k>0.){Skin s=lie(P.xz,6.,1.7);N=normalize(N+vec3(s.g.x,0.,s.g.y)*.85*k);ao*=mix(1.,.80+.24*s.c.g,k);}}
  vec3 al=vec3(.855,.872,.892);vec3 lamp=bulbs(radiance(P+N*.15));lamp/=1.+.22*dot(lamp,vec3(.3,.5,.2));
  float s=max(0.,(dot(N,sun)+.10)/1.10);
  return al*(skylight(N)*ao*(1.-.55*hollow)+sunlight()*s*vis+lamp*.62*ao);
}
/*<LIGHT*/
#endif
// Ember shining at something (game/src/shadows.js). showOf is what stands between, photographed from where he is, so its shadow is cut out of the light.
uniform sampler2D showOf;uniform mat4 showPV;uniform vec4 showAt;
vec3 shown(vec3 P,vec3 N){
  if(showAt.w<=0.)return vec3(0.);vec3 v=showAt.xyz-P;float d=length(v);vec4 q=showPV*vec4(P,1.);if(q.w<=.02)return vec3(0.);vec2 uv=q.xy/q.w;float edge=smoothstep(.98,.50,length(uv));if(edge<=0.)return vec3(0.);
  uv=uv*.5+.5;float far=smoothstep(1.3,2.1,d),s=0.;if(far>0.){for(int i=0;i<10;i++){float a=float(i)*2.39996,r=.0062*sqrt(float(i)+.3)*.33;s+=texture2D(showOf,uv+vec2(cos(a),sin(a))*r).a;}s=smoothstep(.12,.88,s*.1)*far;}
  return vec3(1.,.60,.285)*showAt.w*edge*(1.-.97*s)*(.30+.70*max(0.,dot(N,v/d)))/(1.+.085*d*d)*mix(.10,1.,smoothstep(.3,3.2,d));
}
'''

# Stone, wood, plaster, glass and lamps.
WORLD = r'''
#ifdef REAL
#ifndef LANE
uniform sampler2DArray fine;
#endif
/*WORLD>*/
// One paving stone. x: metres to the nearest joint. yz: how its worn shoulder leans. w: which stone.
vec4 sett(vec2 q){
  q+=.0016*vec2(sin(q.y*31.+q.x*9.),sin(q.x*27.-q.y*11.));
  bool over=false;
  #ifdef LANE
  over=q.y<-10.96;
  #endif
  vec2 a=over?q.yx:q;
  const float deep=.325;float row=floor(a.y/deep),v=a.y-row*deep,r=h21(vec2(row,over?9.1:3.7)),len=.50+.17*r,x=a.x/len+r*31.,k=floor(x);
  float b0=k+.34*(h21(vec2(k,row))-.5),b1=k+1.+.34*(h21(vec2(k+1.,row))-.5);
  if(x<b0){b1=b0;k-=1.;b0=k+.34*(h21(vec2(k,row))-.5);}else if(x>b1){b0=b1;k+=1.;b1=k+1.+.34*(h21(vec2(k+1.,row))-.5);}
  vec4 e=vec4((x-b0)*len,(b1-x)*len,v,deep-v);vec4 s=exp(-e*e*1300.);
  vec2 lean=vec2(s.y-s.x,s.w-s.z);if(over)lean=lean.yx;
  return vec4(min(min(e.x,e.y),min(e.z,e.w)),lean,h21(vec2(k*1.7+11.,row*2.3)));
}
// Light standing in wet stone. lean: the slope of the surface. rough: how far the film scatters it, along the line of sight.
vec3 streak(vec3 w,vec3 eye,vec2 lean,float rough){
  vec4 clip=pavingPV*vec4(w.x,2.*pavingY-w.y,w.z,1.);vec2 at=clip.xy/max(clip.w,.001)*.5+.5;
  vec2 f=normalize(eye.xz+1e-5),s=vec2(-f.y,f.x);at+=vec2(-dot(lean,s)*.9*(.10+eye.y),dot(lean,f)*1.6);
  float lod=log2(1.+rough*float(textureSize(paving,0).y)*.95);vec3 sum=vec3(0.);float all=0.;
  for(int i=-4;i<=4;i++){float k=float(i)*.5,g=exp(-k*k*.8);sum+=min(textureLod(paving,clamp(at+vec2(0.,k*rough*1.35),.004,.996),lod).rgb,vec3(26.))*g;all+=g;}
  return sum/all;
}
// Where the street has no mirror: what a damp surface picks up from the lamps along the way it reflects.
vec3 damp(vec3 w,vec3 eye,vec2 lean){
  vec3 R=reflect(-eye,normalize(vec3(lean.x,1.,lean.y))),c=skylight(vec3(0.,1.,0.))*.30;
  return c+bulbs(radiance(w+R*.45))*.20+bulbs(radiance(w+R*1.0))*.24+bulbs(radiance(w+R*1.9))*.28+bulbs(radiance(w+R*3.2))*.28;
}
float beer(vec3 eye,vec3 N){return .022+.978*pow(1.-clamp(dot(eye,N),0.,1.),5.);}
vec3 glassy(){
  vec2 tiles=floor((st+.25)*.5),pane=st-2.*tiles;vec3 view=cameraPosition-p,eye=normalize(view),right=vec3(n.z,0.,-n.x);
  vec2 ray=vec2(-dot(eye,right),eye.y)/(.68+abs(dot(eye,n))),at=vec2(pane.x,1.-pane.y)-.5;
  // Ribbed and frosted: shapes inside are only darker places in the glow.
  vec3 wall=interiorLayer(tiles.x,.5+at*.69+ray*.145,4.6).rgb;vec4 things=interiorLayer(tiles.y+8.,.5+at*.89+ray*.042,3.5);
  float room=dot(wall*wall,vec3(.3,.5,.2)),shape=1.-.62*things.a*(1.-dot(things.rgb,vec3(.33)));float h=h21(tiles+floor(p.xz*.35));
  vec2 to=at+ray*.16-vec2((h-.5)*.5,-.20);float bulb=exp(-dot(to,to)*5.5);vec2 rim=min(pane,1.-pane);
  float on=smoothstep(.08,.5,tag.y);vec3 glow=mix(vec3(1.,.50,.20),vec3(1.,.66,.36),bulb)*(.10+.95*bulb)*(.30+1.25*room)*shape*on*(.62+.5*h);
  vec3 c=glow*.95*(.45+.55*smoothstep(0.,.10,min(rim.x,rim.y)));
  c*=1.-.06*sin(pane.x*190.)*(1.-smoothstep(.10,.45,fwidth(pane.x*30.)));
  // Outside, the glass holds a little of the street.
  float f=beer(eye,normalize(n)*sign(dot(eye,n)));c+=f*(bulbs(radiance(p+reflect(-eye,n)*1.4))*.5+vec3(.010,.013,.019));
  return air(c,p);
}
// The long street for the market's race runs off the end of the map's stored lamplight. Its stalls are lit by rule instead:
// one bare bulb under each awning, either side, all the way along.
vec3 stalls(vec3 w,vec3 N){
  if(soak<=0.||w.z<38.)return vec3(0.);vec3 c=vec3(0.);float z0=floor(w.z/3.6);
  for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 v=vec3(j==0?-3.35:3.35,2.05,(z0+float(i)+step(.5,fract(w.z/3.6))-.5+.5)*3.6)-w;float d2=dot(v,v);c+=vec3(1.,.60,.30)*(.22+.78*max(0.,dot(N,v)*inversesqrt(d2+1e-4)))/(d2+.55)*exp(-d2*.075);}
  return c*1.55*smoothstep(38.,42.,w.z);
}
#if !defined(SOLID) && !defined(BRUSH)
// What the wet ground sees. Lamps are far brighter than anything they light, which is why they streak.
vec3 mirrored(float id){
  if((id==-1.&&mist<=0.)||id==-2.||(id>=12.&&id<16.))discard;
  vec3 ink=albedo;if(id>=16.){vec4 art=printed(id);if(art.a<.43)discard;ink=tag.y<0.?art.rgb:ink*art.rgb;}
  ink*=ink;float l=dot(ink,vec3(.3,.5,.2));if(id>0.&&id<9.)ink=mix(vec3(l),ink,.45)*.42;
  vec3 light=vec3(.010,.013,.018)+bulbs(radiance(p))*.55+stalls(p,normalize(n))*.55;if(mist>0.||festival<.5)light+=skylight(normalize(n))*.55+sunlight()*max(0.,dot(normalize(n),sun))*.60;light+=shown(p,normalize(n));
  float e=max(0.,tag.y);vec3 c=ink*light;
  if(id==-7.)c=vec3(1.,.58,.27)*1.7*smoothstep(.08,.5,tag.y);else if(e>0.)c=mix(c,mix(ink,vec3(1.,.60,.28),.55)*e*(1.+e*3.2)*2.2,min(1.,e*2.4));
  return air(c,p);
}
#endif
void main(){
  float id=floor(tag.x+.5);
  #if !defined(SOLID) && !defined(BRUSH)
  if(mirrorPass>.5){if(p.y<mirrorY+.012)discard;gl_FragColor=vec4(mirrored(id),1.);return;}
  #endif
  // Every drawn leaf and flower. greenery.js grows real ones in their places. Bare stems and reeds stay.
  if((id==-1.&&mist<=0.)||id==-2.||(id>=12.&&id<16.))discard;
  if(id==-7.){gl_FragColor=vec4(glassy(),1.);return;}
  vec3 toEye=cameraPosition-p;float dist=length(toEye);vec3 eye=toEye/dist,flatN=normalize(n);if(!gl_FrontFacing)flatN=-flatN;vec3 N=flatN;
  vec3 base=albedo;vec2 sUV=p.xz+p.y*vec2(.37,.593);vec3 broad=noiseMap(sUV*.153),mid=noiseMap(sUV*.71+.3);
  vec2 rg=vec2(0.);float rough=.7,metal=0.,tone=.62,near=1.-smoothstep(5.,16.,dist),up=smoothstep(.69,.96,flatN.y);
  // Snow is told from everything else by its paint: nothing else here is nearly white and a little blue.
  float snow=id==0.||id==7.?smoothstep(.56,.76,albedo.r)*step(albedo.r,albedo.b)*(1.-step(.05,tag.y)):0.;bool paved=id==-6.||(id==5.&&flatN.y>.9);
  vec3 dye_=vec3(1.),bent=vec3(0.);float pit=1.;
  #ifdef JOINERY
  if(id==8.){vec3 t=texture(maps,vec3(st,8.)).rgb;rg=t.rg*2.-1.;tone=t.b;metal=.6;rough=.32;}
  else{vec3 a=texture(hinoki,st).rgb,b=texture(hinoki,st*vec2(3.71,3.)+vec2(.317,.716)).rgb;rg=(a.rg*2.-1.)+(b.rg*2.-1.)*.5;tone=.62+.9*(a.b-.68)+.5*(b.b-.68);rough=id==-4.?.34:.5;}
  N=relief(N,rg*.5);
  #else
  #ifndef SOLID
  if(id>=16.){vec4 art=printed(id);if(art.a<.41)discard;base=tag.y<0.?art.rgb:base*art.rgb;rough=.9;}
  #endif
  // Each material only says which photograph it wears and how it is laid on. The photographs are read once, below:
  // asking for them separately in every branch took a graphics card many seconds to prepare.
  float away=1.-smoothstep(26.,60.,dist),own=fract(dot(albedo,vec3(91.7,37.3,57.1)));vec2 dx=dFdx(st),dy=dFdy(st);bool earth=id==9.||(warm>0.&&id==7.&&up>.2&&albedo.b<albedo.r*1.165);
  bool flat_=false,round_=false,over_=false;float kA=15.,kB=15.,mA=1.,mB=1.,kw=0.,amount=1.,lean_=1.05;vec2 uv=vec2(0.),ux=dx,uy=dy,flip=vec2(1.);bool turn=false;
  if(paved)rough=.45;
  else if(earth){
    // Ground: trodden grit where people go, small leaves beyond it, moss in the woods, shingle by the water.
    over_=true;float m=.62*soft(p.xz*.55)+.38*soft(p.xz*1.9+5.);
    if(wild>0.){kA=1.;mA=2.3;kB=20.;mB=2.4;kw=smoothstep(.40,.56,m);}
    else{float shore=smoothstep(-.80,-.95,p.y+.10*(mid.r-.5)),grit=smoothstep(.50,.64,soft(p.xz*.8+31.)*.6+.4*mid.b);kA=1.;mA=1.7;kB=soft(p.xz*.16+9.)<.5&&shore<.5?2.:19.;mB=1.6;kw=max(shore,kB>10.?grit*.85:smoothstep(.44,.60,m));}
    lean_=1.9;
  }
  else if(id==-9.||id==7.||id==4.||id==5.){round_=true;kA=festival<.5?(own<.6?5.:3.):wild>0.||mist>.03?(own<.65?4.:18.):(own<.55?3.:18.);mA=kA==18.?1.:kA==3.?1.25:1.9;lean_=1.25;}
  else if(id==-3.||id==11.){round_=true;kA=wild>0.||id==11.?7.:8.;mA=1.2;lean_=1.4;}
  else if(id==3.){
    // Boards come as a wall of them, of one of three kinds.
    flat_=true;vec2 at=st*1.7;if(own<.34){turn=true;kA=16.;uv=at.yx/2.+vec2(0.,floor(at.y/2.)*.37);ux=dx.yx*.85;uy=dy.yx*.85;}else{kA=own<.66?17.:9.;uv=at/1.8+vec2(floor(at.y/1.8)*.37,0.);ux=dx*.944;uy=dy*.944;}
  }
  else if(id==2.){
    // A beam, a post or a floorboard is one piece, cut from a plank chosen by its own paint.
    flat_=true;kA=10.;vec2 at=st*2.35;float one=floor(own*9.),q=fract(at.y/.56+.25);if(q<.5)flip.y=-1.;uv=vec2(at.x/1.9+one*.31,(one+.10+.80*abs(q*2.-1.))/9.);ux=dx*vec2(1.237,.904);uy=dy*vec2(1.237,.904);if(albedo.r>albedo.g*2.1)amount=.62;
  }
  else if(id==1.){flat_=true;kA=broad.g<.5?15.:23.;uv=st*(kA==15.?1.72:1.07);ux=dx*1.72;uy=dy*1.72;amount=.8;lean_=.9;}
  else if(id==6.){if(warm>0.&&abs(flatN.y)>.35&&flatN.y<.98){flat_=true;kA=13.;uv=st*1.353;ux=dx*1.353;uy=dy*1.353;}else{round_=true;kA=3.;mA=.9;lean_=.7;}amount=.85;}
  else if(id==10.||id>=16.){
    // Cloth: the weave, and the way it has hung. Straw colours are woven coarser.
    float warmth=(albedo.r-albedo.b)/(albedo.r+.01);flat_=true;kA=warmth>.34&&warmth<.64&&albedo.b<albedo.g?21.:14.;float w=(id==10.?.54:1.)*3.1;uv=st*w;ux=dx*w;uy=dy*w;amount=1.-smoothstep(3.,11.,dist);lean_=.8;
    if(abs(flatN.y)<.45&&tag.y<.5){float along=p.x*flatN.z-p.z*flatN.x,sag=soft(vec2(along*5.5,p.y*.9)),sag2=soft(vec2((along+.03)*5.5,p.y*.9)),fine_=soft(vec2(along*13.,p.y*1.7+4.))-.5;N=normalize(N-normalize(vec3(flatN.z,0.,-flatN.x))*((sag2-sag)*2.8+fine_*.30));pit=.72+.34*sag+.14*fine_;}
  }
  else if(id==8.){
    // Bright paint on metal is a glaze: fired clay, pooled and crazed. The rest is iron, and rusts.
    vec4 t=texture(fine,vec3(st*1.514,4.));float glaze=smoothstep(.24,.36,max(albedo.r,max(albedo.g,albedo.b)));vec3 g1=noiseMap(vec2(p.x+p.z,p.y)*2.3);
    tone=mix(t.b,.62,glaze);rough=mix(t.a,.16+.12*g1.r,glaze);metal=.35*(1.-glaze);N=relief(N,(t.rg*2.-1.)*mix(.4,.05,glaze));N=normalize(N+(g1-.5)*.10*glaze);dye_=mix(vec3(1.),mix(vec3(1.),vec3(.62,.66,.60),smoothstep(.45,.70,g1.g))*(.72+.56*g1.b),glaze);
  }
  else if(id==-8.){vec3 f2=noiseMap(st*9.);dye_=(.78+.40*f2.g)*mix(vec3(1.),vec3(.78,.66,.48),.30*smoothstep(.62,.80,f2.b*.6+f2.g*.4));N=relief(N,(f2.rg-.5)*.30);rough=.42;}
  else if(id==0.&&snow<=0.&&tag.y<.24&&dist<40.){round_=true;kA=15.;mA=.95;amount=.42;lean_=.28;}
  if(flat_||round_||over_){
    Skin s;if(flat_)s=piece(uv,kA,ux,uy);else if(round_)s=around(p,flatN,kA,mA,bent);else s=both(lie(p.xz,kA,mA),lie(p.xz+3.,kB,mB),kw);
    s.g*=flip;if(turn)s.g=s.g.yx;if(earth)s.c=pow(mix(vec3(dot(s.c,vec3(.33))),s.c,.8),vec3(1.35));else if(kA==4.||kA==18.)s.c=mix(vec3(dot(s.c,vec3(.33))),s.c,.42);
    dye_=mix(vec3(1.),s.c,amount*away);pit*=mix(1.,s.ao,amount);rough=earth?.72+.25*s.r:id==10.||id>=16.?.92:id==-3.||id==11.?.9:.32+.62*s.r;
    if(flat_)N=relief(N,s.g*lean_*away*min(1.,amount*1.3));else if(round_)N=normalize(N+bent*lean_*away);else N=normalize(N+vec3(s.g.x,0.,s.g.y)*lean_*away);
    if(id==9.){float lum=clamp(dot(albedo,vec3(.3,.5,.2))/.36,.45,1.35);base=mix(mix(vec3(.245,.200,.150),vec3(.185,.150,.115),mid.r),mix(vec3(.190,.235,.095),vec3(.240,.280,.120),broad.r),smoothstep(.42,.62,.42*mid.g+.30*broad.b+.16*s.c.g))*lum;}
  }
  #endif
  if(mist>0.&&wild<=0.&&warm<=0.&&id==0.&&tag.y>.1&&tag.y<.24&&albedo.g>albedo.r*1.05){vec2 q=p.xz*26.;float veins=.5*soft(q)+.5*soft(q*2.7+9.);base*=.50+.75*veins;base=mix(base,base*vec3(1.35,1.02,.55),smoothstep(.55,.75,soft(p.xz*3.1)));N=normalize(N+vec3(veins-.5,0.,soft(q+17.)-.5)*.5);rough=.34;}
  // ---- paint and weather
  vec3 al=base*base;float grey=dot(al,vec3(.3,.5,.2));bool wood=id==2.||id==3.||id==11.||id==-3.||id==-5.||id==-4.,stone=paved||id==4.||id==5.||id==7.||id==-9.||id==-6.;
  float side=1.-smoothstep(.23,.46,abs(flatN.y)),open=1.;vec3 drip=noiseMap(vec2(p.x+p.z,p.y*.10)*1.05);
  if(wood){
    // Old cedar: soot-brown, silvered where the weather reaches it, black at the foot.
    float paint=smoothstep(.55,.85,(al.r-al.b)/(al.r+.01))*step(.11,al.r);
    al=mix(mix(vec3(grey)*vec3(1.12,.94,.76),al,.20),al*vec3(.62,.50,.55),paint*.62)*.60;
    al=mix(al,vec3(dot(al,vec3(.33)))*vec3(1.05,1.03,1.)*1.25,.55*side*smoothstep(.42,.72,drip.r*.6+broad.g*.4));
    al*=1.14;
  }else if(stone)al=mix(vec3(grey)*vec3(1.02,1.,.96),al,.25)*.54;
  else if(id==1.)al=mix(vec3(grey)*vec3(1.08,1.,.87),al,.35)*.50;
  else if(id==6.)al=vec3(grey)*vec3(.95,1.,1.06)*.50;
  else if(id<16.)al=mix(vec3(grey),al,.62)*.72*(.4+1.35*tone*tone);
  else al=mix(vec3(grey),al,.75)*.72;
  if(id==17.&&flatN.y<.5){float run=fract(st.x*46.+floor(st.y*40.)*.37),near2=1.-smoothstep(2.,7.,dist);al*=mix(.62,mix(.10,.95,smoothstep(.16,.30,run)*smoothstep(1.,.84,run)),near2);}
  al*=dye_;
  if(side>0.&&id<9.&&id!=0.){float foot=1.-smoothstep(.02,.75,p.y+.35*(drip.b-.5));al*=1.-side*(.34*smoothstep(.44,.74,.7*drip.r+.3*broad.b)+.45*foot);al=mix(al,al*vec3(.72,.95,.58),side*foot*smoothstep(.45,.7,broad.g)*.7);}
  #if !defined(LANE) && !defined(JOINERY)
  if(stone&&!paved&&snow<1.){
    // Read from three sides, so that nothing is drawn out into streaks.
    vec3 tw=flatN*flatN;tw*=tw;tw/=tw.x+tw.y+tw.z;
    vec3 g1=noiseMap(p.zy*1.5)*tw.x+noiseMap(p.xz*1.5)*tw.y+noiseMap(p.xy*1.5)*tw.z,g2=vec3(soft(p.xz*7.+p.y*3.),clamp(dye_.g*.5,0.,1.),soft(p.zy*9.)),g3=g2.zyx;al*=.70+.60*g1.b;if(earth)al*=vec3(1.06,.98,.84);
    if(warm>0.&&!earth)snow=max(snow,smoothstep(.34,.58,flatN.y+.40*(g1.r-.5)+.16*(g2.g-.5))*smoothstep(-.42,-.12,p.y));
    // Carved stone left out on a mountain keeps a load of snow on every ledge.
    if(festival<.5&&id==-9.)snow=max(snow,st.x<-50.?smoothstep(.56,.70,-100.-st.x+.16*(g1.r-.5)+.05*(g2.g-.5)):smoothstep(.52,.74,flatN.y+.30*(g1.r-.5)+.10*(g2.g-.5)));
    float moss=(wild>0.?1.:warm>0.?.55:mist>0.?.8:0.)*smoothstep(.50,.66,.46*g1.r+.34*g2.g+.20*broad.r+.13*flatN.y)*smoothstep(-.35,.55,flatN.y);
    // Far off, the small patches would only show as a net.
    if(id==7.)moss=mix(moss,.72*smoothstep(-.1,.7,flatN.y),smoothstep(30.,60.,dist));
    al=mix(al,mix(vec3(.020,.034,.009),vec3(.050,.070,.016),g3.g),moss*.92);rough=mix(rough,.97,moss);al*=mix(1.75,1.,festival);
    // The hillside round the hot pools is trodden earth and grit, not stone.
    if(warm>0.&&earth)al*=.62;
  }
  if(dist>40.&&(id==0.||id==7.)){
    // A mountain far off: gullies and broken ledges that the modelling is too coarse for.
    vec3 k1=noiseMap(vec2(p.x+p.z*.7,p.y+p.x*.35)*.023),k2=noiseMap(vec2(p.x-p.z*.6,p.y*.8-p.x*.3)*.071);N=normalize(N+vec3(k1.r+.45*k2.r-.72,.2*(k2.b-.5),k1.g+.45*k2.g-.72)*1.35);al*=.62+.80*k2.b;
    snow=clamp(snow-.9*smoothstep(.50,.66,k2.g*.6+k1.b*.4)*smoothstep(.93,.60,flatN.y)+0.,0.,1.);
  }
  #endif
  // ---- the ground
  vec2 lean=vec2(0.);float wet=0.,film=.05,joint=0.;
  #ifdef JOINERY
  if(id!=8.){al*=.52;if(up>0.){lean=(N-flatN*dot(N,flatN)).xz*.22+(mid.rg-.5)*.02;film=.055;wet=up*.72;}}
  #elif !defined(BRUSH)
  // How wet the place is: rain, a street just after it, mist, or dry.
  float soaked=rain>0.||soak>0.?1.:mist>0.?.62:festival>.5?.10:0.;
  if(paved){
    vec2 fx=fwidth(p.xz);float foot=max(fx.x,fx.y),seen=1.-smoothstep(.07,.26,foot);vec4 q=sett(p.xz);
    joint=(1.-smoothstep(.004,.011+foot*.6,q.x))*seen;float worn=h21(vec2(q.w*91.,4.));
    // Each stone was cut from a different block, and settled its own way.
    Skin s=piece((p.xz*mat2(.8,.6,-.6,.8)+vec2(h21(vec2(q.w,3.1)),h21(vec2(q.w,5.7)))*9.)/1.15,worn<.5?3.:5.,dFdx(p.xz)/1.15,dFdy(p.xz)/1.15);pit=s.ao;
    al=vec3(.046,.049,.053)*(.55+.90*q.w)*mix(vec3(1.),vec3(1.10,.99,.88),worn)*mix(vec3(1.),s.c,.85*away)*(.80+.4*broad.g);rg=s.g;
    {Skin f=look(p.xz/1.3,0.);al=mix(al,vec3(.018,.0165,.012)*f.c,joint*.9);al=mix(al,al*vec3(.62,.95,.40),joint*smoothstep(.45,.7,mid.g)*.8);}
    lean=(q.yz*.115+(vec2(h21(vec2(q.w,1.3)),h21(vec2(q.w,7.9)))-.5)*.042)*seen+rg*.050*near+(mid.rg-.5)*.016;
    // Water lies in the joints first, and in the few stones that have sunk.
    float sunk=smoothstep(.60,.80,.55*broad.g+.25*broad.r+.20*q.w+.05*mid.b);
    // A chapter can ask for one still pool. Its edge follows the stones and has no line round it.
    sunk=max(sunk,smoothstep(pond.w,pond.z,length(p.xz-pond.xy)+.30*(broad.r-.5)+.16*(q.w-.5)+.10*(tone-.6)));lean*=1.-.90*sunk;al*=1.-.35*sunk;
    film=mix(mix(.030,.052,worn),.010,sunk)+.030*(1.-seen);wet=(1.-.70*joint)*mix(.80,1.,sunk)*soaked;if(soaked<.5)lean*=1.+.9*sunk;
    N=normalize(vec3(lean.x,1.,lean.y));
  }else if(up>0.&&(stone||id==3.||id==2.)){lean=(N-flatN*dot(N,flatN)).xz*.10+(mid.rg-.5)*.02;film=.075;wet=up*(stone?.62:.42)*soaked*(1.-snow);}
  #endif
  // ---- light
  #ifdef LANE
  vec4 bake=lit.x>.00005?texture(laneLight,vec3(lit.x,fract(lit.y*2.),floor(lit.y*2.))):shone;float ao=.06+.94*bake.a;open=bake.a;
  vec3 lamp=bake.rgb*bake.rgb*laneScale*7.4;{float y=dot(lamp,vec3(.3,.5,.2));lamp=mix(vec3(y)*vec3(1.20,.98,.76),lamp,lamp.b>lamp.r?.45:.48);lamp*=mix(.40,1.25,smoothstep(.02,.5,y));}
  lamp*=.45+.55*clamp(dot(N,flatN),0.,1.);
  #else
  vec4 room=radiance(p+N*.163);float ao=1.-.72*room.a;vec3 lamp=bulbs(room);
  #endif
  vec3 toLamp=vec3(0.,1.,0.);float aimed=0.;
  if(dist<18.){vec3 a=p+flatN*.2,o=vec3(1.);float c0=dot(radiance(a).rgb,o);vec3 g=vec3(dot(radiance(a+vec3(.55,0.,0.)).rgb,o),dot(radiance(a+vec3(0.,.55,0.)).rgb,o),dot(radiance(a+vec3(0.,0.,.55)).rgb,o))-c0;float m=length(g);if(m>1e-5){toLamp=g/m;aimed=smoothstep(.02,.40,m/(c0+.004))*(1.-smoothstep(12.,18.,dist));}}
  #ifndef LANE
  lamp*=mix(.9,.14+1.5*max(0.,dot(N,toLamp)*.85+.15),aimed*(id==10.||id>=16.?.35:1.));
  #else
  lamp*=mix(1.,.55+.75*max(0.,dot(N,toLamp)),aimed*.7);
  #endif
  #if !defined(LANE) && !defined(JOINERY)
  lamp+=stalls(p,N);
  #endif
  lamp/=1.+.16*dot(lamp,vec3(.3,.5,.2));
  float vis=visibility(p,flatN,1.-smoothstep(6.,12.,dist));
  // A low cloud lit by the town: barely there, and only from above.
  ao*=.45+.55*pit;lamp*=.62+.38*pit;vec3 hemi=skylight(N),sky=sunlight()*max(0.,dot(N,sun))*vis;
  vec3 c=al*(hemi*ao+sky+lamp+carried(p,N))*(1.-.35*wet);
  // Wet or worn surfaces catch the nearest lamp: a broad sheen, never a spark.
  {vec3 H=normalize(eye+toLamp);float damp=side*open*.35,r=clamp(rough-.25*damp,.28,.95),e=mix(70.,7.,r),f=beer(eye,H)+.45*metal;
    c+=lamp*mix(vec3(1.),al*3.,metal)*aimed*pow(max(0.,dot(N,H)),e)*(e+8.)*.040*f*(1.1-r)*(1.+2.*damp)*step(0.,dot(N,toLamp));
    c+=beer(eye,N)*(1.-rough)*.35*ao*(vec3(.012,.016,.022)+bulbs(radiance(p+N*.2+reflect(-eye,N)*1.1))*.35)*(1.-wet);}
  if(rain<=0.){
    // The sun or the moon on anything smooth, and snow wherever it has settled.
    vec3 H=normalize(eye+sun);c+=sunlight()*vis*beer(eye,H)*pow(max(0.,dot(N,H)),mix(160.,9.,rough))*max(0.,.97-rough)*1.7*(1.-snow);
    if(snow>0.){vec3 lump=noiseMap(p.xz*.55+p.y*.3)*.65+noiseMap(p.xz*2.3)*.35-.5;vec3 S=normalize((dist>40.?N:flatN)+vec3(lump.r,0.,lump.g)*.55*(1.-smoothstep(20.,50.,dist)));c=mix(c,snowy(p,S,vis,ao,0.),snow);}
  }
  #if !defined(BRUSH)
  if(wet>.01&&dist<60.){
    vec3 ring=vec3(0.);if(precipitation>0.&&dist<5.){ring=impact(p.xz)*(1.-smoothstep(2.,5.,dist));lean+=ring.xy*.018;}
    float f=beer(eye,normalize(vec3(lean.x*.6,1.,lean.y*.6)))*.80;vec3 seen=rain>0.||soak>0.?streak(p,eye,lean,film):damp(p,eye,lean);
    c=c*(1.-f*wet)+seen*(f+.060)*wet*mix(1.,.55,1.-open);c+=ring.z*wet*(.012+.05*seen);
  }
  #endif
  if(tag.y>.24||(tag.y>0.&&rain>0.)){
    float e=tag.y*(1.+.015*sin(3.18*clock+2.*p.x));vec3 dye=base*base,w=vec3(1.,.60,.28);float cool=step(dye.r*1.05,dye.b);
    if(cool>.5&&wild>0.){e*=.10+.34*smoothstep(.45,-.75,N.y)+.10*(1.-clamp(dot(eye,N),0.,1.));dye=vec3(.20,.95,.62)*(.35+.65*dot(dye,vec3(.3,.5,.2)));c=c*.6+dye*e*.75;e=0.;}
    if(rain<=0.&&id==10.&&tag.y>1.2&&tag.y<1.62)e*=.34+.40*smoothstep(.95,.15,st.y);
    bool paper=id==10.||id>=16.;float face=clamp(dot(eye,N),0.,1.),glow=1.;
    // Paper over a bulb: hottest at the belly, thin dark ribs, and the edge turning away into its own colour.
    if(paper&&tag.y>.9){float rib=sin(141.*p.y),k=1.-smoothstep(.5,2.2,fwidth(141.*p.y));glow=(.34+.86*pow(max(0.,sin(3.1416*clamp(st.y,0.,1.))),1.3))*mix(.42,1.12,face)*(1.+.13*rib*k);dye=mix(dye*vec3(1.,1.12,.95),w*(.35+.9*dot(dye,vec3(.3,.5,.2))),.24);}
    vec3 lit_=mix(dye,mix(vec3(dot(dye,vec3(.3,.5,.2))),dye,.6)*.62,cool)*e*1.25*glow;c=mix(c,lit_,min(1.,e*2.4));
  }
  c+=al*shown(p,N)*mix(1.,.8,snow);c*=contact(p,vis);float r=distance(ringAt,p);c+=bellPulse.rgb*exp(-18.*abs(r-bellPulse.a))*.84;
  gl_FragColor=vec4(air(c,p),1.);
}
/*<WORLD*/
#else
'''

# Low cloud over a town at night. After the rain it thins, and there is some blue left behind it.
SKY = r'''
#ifdef REAL
uniform float risen;
/*SKY>*/
void main(){
  vec3 dir=normalize(ray);float y=max(0.,dir.y),s=max(0.,dot(dir,sun)),off=length(dir-sun);vec2 q=dir.xz/(.34+y),w=vec2(.0060,.0021)*clock;
  if(festival<.5){
    // Daylight on a mountain: deep overhead, pale at the edge. At dawn one warm band lies along the edge, strongest under the sun.
    vec3 c=mix(mix(vec3(.50,.63,.77),vec3(.062,.150,.350),1.-exp(-y*3.6)),mix(mix(vec3(.80,.56,.44),vec3(.40,.37,.48),smoothstep(0.,.16,y)),vec3(.085,.150,.315),smoothstep(.06,.62,y)),dawn);
    c=mix(c,vec3(1.45,.70,.30),dawn*exp(-y*11.)*(.22+.70*pow(s,3.)));
    c+=mix(vec3(1.,.94,.82),vec3(1.5,.74,.32),dawn)*(.10*pow(s,7.)+.38*pow(s,90.)*risen);
    vec2 k=dir.xz/(.16+y);float a=texture(maps,vec3(k*vec2(.030,.095)-w*.4,0.)).r,b=texture(maps,vec3(k*vec2(.085,.21)-w*.7+a*.1,0.)).g,f=texture(maps,vec3(k*vec2(.31,.55)-w,0.)).r;
    float thin=smoothstep(.50,.84,.56*a+.31*b+.13*f)*smoothstep(.015,.20,y);
    c=mix(c,mix(mix(vec3(.66,.72,.80),vec3(1.06,1.04,1.),.35+.65*s),mix(vec3(.50,.40,.47),vec3(1.50,.80,.50),pow(s,2.)),dawn),thin*mix(.42,.62,dawn));
    c+=mix(vec3(16.,14.,11.),vec3(15.,8.,3.6),dawn)*smoothstep(.0235,.0175,off)*(1.-.6*thin)*risen;
    c=mix(c,mix(mix(vec3(.74,.78,.84),vec3(.47,.51,.57),smoothstep(.02,.15,white)),vec3(.92,.74,.66),.8*dawn),clamp(white*9.,0.,1.)*mix(1.,.80,smoothstep(.1,.9,y)));
    gl_FragColor=vec4(c,1.);return;
  }
  if(rain<=0.){
    // A clear night: nearly black, a few stars, and a moon no bigger than it is.
    vec3 c=mix(vec3(.0170,.0205,.0280),vec3(.0046,.0070,.0130),1.-exp(-y*3.2));if(wild>0.)c=mix(vec3(.040,.051,.067),vec3(.0100,.0160,.0290),1.-exp(-y*2.6));
    float a=texture(maps,vec3(q*.060-w*.6,0.)).r,b=texture(maps,vec3(q*.17-w*1.1+a*.10,0.)).g,f=texture(maps,vec3(q*.47-w*1.7,0.)).r,bank=smoothstep(.50,.80,.58*a+.29*b+.13*f);
    vec2 g=vec2(atan(dir.x,dir.z),asin(clamp(dir.y,-1.,1.)))*120.;vec2 cell=floor(g),xy=fract(g)-.25-.5*vec2(hash(cell+1.),hash(cell+2.));float h=hash(cell);
    c+=vec3(.80,.88,1.)*smoothstep(.955,1.,h)*(.10+.55*h*h*h*hash(cell+5.))*exp(-dot(xy,xy)*240.)*smoothstep(.08,.40,y)*(1.-bank)*(1.-.8*exp(-off*2.5));
    vec3 glow=vec3(.62,.72,.86)*(.050*exp(-off*3.4)+.16*exp(-off*15.));c=mix(c,c*.7+vec3(.011,.013,.017)+glow*.9,bank*.8);c+=glow*(1.-.4*bank);
    float disc=smoothstep(.0315,.0300,off);vec3 side=normalize(cross(sun,vec3(0.,1.,0.)));vec2 on=vec2(dot(dir-sun,side),dot(dir-sun,cross(side,sun)))/.031;
    float seas=smoothstep(.38,.66,.65*texture(maps,vec3(on*.085+.31,0.)).g+.35*texture(maps,vec3(on*.21+.7,0.)).r);
    c=mix(c,vec3(1.95,1.90,1.76)*(1.-.42*seas)*(.80+.20*sqrt(max(0.,1.-dot(on,on)))),disc*(1.-.72*bank));
    if(mist<=0.)c+=vec3(.024,.017,.011)*exp(-y*7.);
    else c=mix(c,warm>0.?vec3(.0135,.0140,.0190):wild>0.?mix(vec3(.020,.028,.039),vec3(.066,.087,.115),.8*pow(max(0.,dot(dir,normalize(vec3(-.25,.30,-1.)))),5.)):mix(vec3(.0190,.0250,.0285),vec3(.078,.096,.103),.8*pow(max(0.,dot(dir,normalize(vec3(-.25,.30,-1.)))),5.)),clamp(mist*24.,0.,1.)*exp(-y*(warm>0.?9.:3.4)));
    gl_FragColor=vec4(c*(1.-.9992*gloom.w),1.);return;
  }
  float a=texture(maps,vec3(q*.085-w,0.)).r,b=texture(maps,vec3(q*.21-w*1.7+a*.10,0.)).g,d=texture(maps,vec3(q*.55-w*2.6,0.)).r,cloud=.58*a+.29*b+.13*d;
  float body=smoothstep(.30,.72,cloud);
  vec3 rainy=mix(vec3(.0068,.0082,.0115),vec3(.0190,.0205,.0235),body);
  vec3 clear=mix(vec3(.030,.046,.078),vec3(.0070,.0140,.0330),smoothstep(0.,.75,y)),bank=mix(vec3(.0085,.0105,.0155),vec3(.030,.034,.043),smoothstep(.45,.80,cloud));
  vec3 c=mix(rainy,mix(clear,bank,smoothstep(.36,.58,cloud)*.92),blueHour);
  c+=mix(vec3(.030,.021,.014),vec3(.034,.029,.027),blueHour)*exp(-y*6.)*(.55+.6*body);
  gl_FragColor=vec4(c,1.);
}
/*<SKY*/
#else
'''

# Canal water at night: black, and every lamp on the bank hanging in it.
SEA = r"""
  #ifdef REAL
  /*SEA>*/
  if(calm>0.){vec2 q=w.xz;float dist=distance(cameraPosition,w),far=smoothstep(4.,40.,dist),t=clock;
  vec3 a=texture2D(waves,q*.10+vec2(.006,-.018)*t).rgb-.5,b=texture2D(waves,mat2(.8,.6,-.6,.8)*q*.31+vec2(.011,.027)*t).rgb-.5;
  // The worked-out water (game/src/flow.js): W0 height, slope, foam. W1 the current, and how troubled it is.
  vec4 W0=vec4(0.),W1=vec4(drift,0.,0.);float here=0.;
  if(flowAt.w>0.){vec2 g=(q-flowAt.xy)*flowAt.z,e=min(g,1.-g);here=smoothstep(.01,.07,min(e.x,e.y));if(here>0.){W0=texture(flow,vec3(g,0.))*here;W1=mix(W1,texture(flow,vec3(g,1.)),here);}}
  // Fine ripples ride on the current. Two copies take turns, so neither is ever stretched far.
  vec2 cur=W1.xy*min(1.,1.6/(length(W1.xy)+.01));float T=2.2,k0=fract(t/T),k1=fract(k0+.5),turn=abs(2.*k0-1.);vec2 qa=q-cur*(k0-.5)*T,qb=q-cur*(k1-.5)*T+.37;
  vec2 m1=mix(texture2D(waves,qa*.37).xy,texture2D(waves,qb*.37).xy,turn)-.5,m2=mix(texture2D(waves,qa*1.15).xy,texture2D(waves,qb*1.15).xy,turn)-.5;float ruffle=(.42+.75*wild+1.3*min(1.,length(cur))+1.5*W1.z+1.2*W0.w)*(1.-far);
  vec2 tilt=-slope*1.15*(1.-here)-W0.yz*1.9+a.xy*.020+b.xy*.013*(1.-far)+(m1*.085+m2*.075)*ruffle;float ring=0.,foam=0.;if(warm>0.)tilt+=(a.yx*.030+b.yx*.022)*(1.-far);
  if(W0.w>.01){
    // Foam comes apart into lace as it ages.
    float l1=mix(noiseMap(qa*2.3).g,noiseMap(qb*2.3).g,turn),l2=mix(noiseMap(qa*8.7).r,noiseMap(qb*8.7).r,turn),l3=mix(noiseMap(qa*.7).r,noiseMap(qb*.7).r,turn),web=1.-abs(2.*l1-1.)*1.9,lace=.42*web+.33*l2+.25*l3;foam=smoothstep(.78-.50*W0.w,1.02-.44*W0.w,lace)*smoothstep(.02,.30,W0.w);}
  // Where the hot water comes down it never settles.
  if(warm>0.&&pond.z<.2&&here<.5){vec2 v=q-pond.xy;float d=length(v)+.001,k=exp(-d*.62);tilt+=v/d*k*(.085*sin(d*15.-t*5.5+a.x*9.)+.05*sin(d*27.-t*8.+b.x*11.));foam=smoothstep(.95,.15,d)*smoothstep(-.18,.22,a.x+b.y+.25*sin(d*21.-t*6.));}
  for(int i=0;i<24;i++){vec4 e=drips[i];float age=clock-e.z;if(age<0.||age>7.)continue;vec2 v=q-e.xy;float d=length(v)+.0001,r=.40*age,k=.045+.034*age,x=(d-r)/k;if(abs(x)>3.2)continue;tilt+=v/d*sin(x*4.6)*exp(-x*x*.8)*e.w*exp(-age*.62)*min(1.,age*7.)/(1.+r*.8)*.26;}
  vec3 N=normalize(vec3(tilt.x,1.,tilt.y)),sum=vec3(0.);float all=0.;
  for(int i=-2;i<=2;i++){float k=float(i)*.5,g=exp(-k*k*1.6);sum+=min(reflection(w,vec2(tilt.x*.09,tilt.y*.20+k*.011)),vec3(9.))*g;all+=g;}sum/=all;
  // A few inches of dark water over silt. In the hot pools it is milky, and the lamps soak into it.
  vec3 near=bulbs(radiance(w+vec3(0.,.3,0.)));vec3 deep=vec3(.0024,.0042,.0040)+near*vec3(.0042,.0062,.0044)+sunlight()*.012;
  if(warm>0.)deep=(vec3(.0075,.0135,.0140)+near*vec3(.024,.036,.031)+sunlight()*vec3(.022,.040,.040))*(.62+.85*noiseMap(q*.19+a.xy*.10).g);
  // Cloudy water shows the shape of its waves: the side towards the light is paler.
  vec2 lamp=vec2(0.);{vec3 k=vec3(1.),e=vec3(.5,0.,.3);float l0=dot(near,k);vec2 g=vec2(dot(bulbs(radiance(w+e.xzy)),k),dot(bulbs(radiance(w+e.yzx)),k))-l0;lamp=g/(length(g)+.02);vec2 to=lamp*min(1.,l0*2.)+sun.xz*.6;deep*=clamp(1.-dot(W0.yz,to)*mix(5.,11.,warm),.35,2.6);}
  float f=mix(.022,.060,warm)+.94*pow(1.-sat(dot(eye,N)),mix(5.,3.6,warm)),under=9.;
  if(bedAt.w>0.){vec2 b0=(q-bedAt.xy)*bedAt.z;if(min(b0.x,b0.y)>0.&&max(b0.x,b0.y)<1.){
    // The bed: pebbles and silt, seen bent through the surface, and gone within an arm's length in the milky pools.
    vec2 rim=min(b0,1.-b0);under=mix(3.,texture(bed,vec3(b0,0.)).r,smoothstep(0.,.10,min(rim.x,rim.y)));vec2 into=eye.xz/1.33,at=q-into/sqrt(1.-dot(into,into))*under+tilt*under*1.6;Skin s=lie(at,19.,1.9);float clear=exp(-under*(warm>0.?4.2:4.6)/max(.42,eye.y));
    vec3 stones=vec3(.088,.080,.064)*s.c*s.ao*(skylight(vec3(0.,1.,0.))*1.2+near*.55+sunlight()*.45);deep=mix(deep,stones,clear);
    f*=smoothstep(-.01,.05,under);}}
  for(int i=0;i<7;i++){vec4 k=koi[i];vec2 v=q+tilt*.35-k.xy;if(dot(v,v)>1.)continue;float cs=cos(k.z),sn=sin(k.z);vec2 z=vec2(v.x*sn+v.y*cs,v.x*cs-v.y*sn)/k.w;float tail=max(0.,-z.x);z.y+=.16*sin(clock*3.4+float(i)*2.+z.x*5.)*(.25+tail*1.6);
    float body=length(vec2(z.x*1.05-.05,z.y*(3.6+1.6*max(0.,z.x))))-.46,fin=max(abs(z.y)-(.05+.34*(tail-.42)),max(.42-tail,tail-.86)),m=smoothstep(.10,-.10,min(body,fin));
    vec3 dye=mix(vec3(.62,.58,.50),vec3(.62,.13,.03),smoothstep(-.05,.10,sin(z.x*7.+float(i)*2.4)+.35*sin(z.y*22.+float(i))));deep=mix(deep,dye*(near*.16+sunlight()*.45+vec3(.014,.018,.018)),m*.72);}
  vec3 c=deep*(1.-f)+sum*f;if(foam>0.)c=mix(c,vec3(.62,.68,.68)*(skylight(vec3(0.,1.,0.))+near*.5+sunlight()*.5),foam*.75);
  {vec2 z=q*vec2(1.,.55);vec3 r1=texture2D(waves,z*.9+vec2(.02,-.05)*t).rgb-.5,r2=texture2D(waves,z*2.3+vec2(-.03,.07)*t).rgb-.5;vec3 M=normalize(vec3(tilt.x+r1.x*.050+r2.x*.030,1.,tilt.y+r1.y*.11+r2.y*.06));float g=max(0.,dot(reflect(-eye,M),sun));c+=sunlight()*(pow(g,420.)*2.6+pow(g,60.)*.10)*visibility(w,vec3(0.,1.,0.),0.);
    // The nearest lamp catches the top of every wave that leans its way.
    vec3 H=normalize(eye+normalize(vec3(lamp.x,.42,lamp.y)));float s=max(0.,dot(M,H));c+=near*(pow(s,90.)*.85+pow(s,16.)*.05)*(.25+.75*here);}
  // Mist lying on the water in slow sheets, parting round the boat.
  vec2 b2=q-vessel.xy;float n=noiseMap(q*.031+vec2(clock*.0046,-clock*.0031)).r*.62+noiseMap(q*.094-vec2(clock*.0087,clock*.0024)).g*.38,m=smoothstep(.42,.76,n)*smoothstep(.55,1.7,length(b2/vec2(vessel.z,vessel.w+.001)))*smoothstep(1.,7.,dist);
  return mix(c,weather(w+vec3(0.,.3,0.)).rgb*1.5+near*.05,m*(.34-.20*here)*(1.-.5*warm));}
  {vec2 q=w.xz;float far=smoothstep(4.,40.,distance(cameraPosition,w)),t=clock;
  vec3 a=texture2D(waves,q*.11+vec2(.010,-.041)*t).rgb-.5,b=texture2D(waves,mat2(.8,.6,-.6,.8)*q*.27+vec2(.016,.061)*t).rgb-.5;
  vec2 tilt=-slope*.45+a.xy*.085+b.xy*.050*(1.-far);if(precipitation>0.)tilt+=.06*impact(q).xy*(1.-smoothstep(5.,14.,distance(cameraPosition,w)));
  vec3 N=normalize(vec3(tilt.x,1.,tilt.y)),sum=vec3(0.);float all=0.;
  for(int i=-3;i<=3;i++){float k=float(i)/3.,g=exp(-k*k*1.6);sum+=reflection(w,vec2(tilt.x*.05,tilt.y*.20+k*.055))*g;all+=g;}
  float f=.03+.85*pow(1.-sat(dot(eye,N)),4.);return vec3(.0016,.0030,.0036)+bulbs(radiance(w+vec3(0.,.4,0.)))*vec3(.004,.007,.006)+sum/all*f;}
  /*<SEA*/
  #endif
"""

# The hills and towns across the water: one dark shape behind another, with a few lit windows.
FAR = r"""
  #ifdef REAL
  /*FAR>*/
  if(id==RIDGE.){float deep=smoothstep(60.,230.,length(p.xz)),foot=1.-smoothstep(.05,.8,st.y);vec3 k=mix(vec3(.0040,.0044,.0054),vec3(.0080,.0088,.0108),deep);k=mix(k,vec3(.0135,.0150,.0185),foot*.7);k=mix(k,k*vec3(1.1,1.5,2.3),blueHour);gl_FragColor=vec4(rain<=0.&&mist>0.?through(k,p):k,1.);return;}
  /*<FAR*/
  #endif
"""

# The last step. The curve that turns light into colour is the one the cats were drawn under, so their coats come out the same.
GRADE_IN = r"""
  #ifdef REAL
  /*GRADEIN>*/
  // Lamps in rain wear a soft halo. Nothing else glows.
  c+=light.rgb*.20+(texture(bloom,at+inv*vec2(31.,23.)).rgb+texture(bloom,at-inv*vec2(31.,23.)).rgb+texture(bloom,at+inv*vec2(-23.,31.)).rgb+texture(bloom,at+inv*vec2(23.,-31.)).rgb)*.022;
  c*=1.-.34*barrel;c*=.93;
  // Before sunrise, or late at night: everything sinks towards blue-black, and only what is warm holds on.
  if(dusk>0.){float g=smoothstep(-.04,.55,c.r-c.b);c*=mix(vec3(1.),mix(mix(vec3(.050,.072,.128),vec3(.20,.22,.28),festival),vec3(1.,.90,.74),g),dusk);}
  if(festival<.5){vec2 z=(v-sunUV)*vec2(inv.y/inv.x,1.);c+=vec3(1.,.80,.56)*facing*exp(-dot(z,z)*5.)*.055*(1.-.7*dusk);}
  /*<GRADEIN*/
  #else
"""

def patches(patch, get):
    real = 'window.Bellweather.real'
    patch('anime:ae(window.Bellweather.look==="anime"?1:0)', f'anime:ae(window.Bellweather.look==="anime"&&!{real}?1:0)')
    patch('vec3 misted(vec3 c,vec3 p){\n  if(mist<=0.)return c;', AIR + 'vec3 misted(vec3 c,vec3 p){\n  if(real>0.&&rain<=0.)return through(c,p);\n  if(mist<=0.)return c;')
    patch('vec3 haze(vec3 c, vec3 p){\\n  vec3 path', LIGHT + 'vec3 haze(vec3 c, vec3 p){\\n  if(real>0.&&rain<=0.)return through(c,p);\\n  vec3 path')
    patch('white:ae(0),dawn:ae(0),', f'white:ae(0),dawn:ae(0),real:ae({real}?1:0),risen:ae(1),skinA:ae(window.Bellweather.skin?.a||null),skinB:ae(window.Bellweather.skin?.b||null),bed:ae(null),bedAt:ae(new dn(0,0,0,0)),flow:ae(null),flowAt:ae(new dn(0,0,0,0)),drift:ae(new De(0,0)),showOf:ae(null),showPV:ae(new we),showAt:ae(new dn(0,0,0,0)),')
    patch('void main(){\n  float id=floor(tag.x+.5);\n  #if !defined(SOLID)', WORLD + 'void main(){\n  float id=floor(tag.x+.5);\n  #if !defined(SOLID)')
    patch('  gl_FragColor=vec4(haze(c,p),1.);\n}`,u1=`', '  c+=albedo*albedo*shown(p,normalize(n));gl_FragColor=vec4(haze(c,p),1.);\n}\n#endif\n`,u1=`')
    a = 'void main(){\n  vec3 dir=normalize(ray);\n  vec2 uv=vec2(atan(dir.x,-dir.z)/6.28318531+.5'
    patch(a, SKY + a)
    patch('  gl_FragColor=vec4(c,1.);\n}`,p1=`', '  gl_FragColor=vec4(c,1.);\n}\n#endif\n`,p1=`')
    patch('  vec3 N=normalize(n);\n  if(id==${G1}.){', '  vec3 N=normalize(n);\n' + FAR.replace('RIDGE', '${G1}') + '  if(id==${G1}.){')
    patch('vec3 sea(vec3 eye,vec3 w,vec2 slope,float froth){', '#ifdef REAL\nuniform highp sampler2DArray bed,flow;uniform vec4 bedAt,flowAt;uniform vec2 drift;\n#endif\nvec3 sea(vec3 eye,vec3 w,vec2 slope,float froth){' + SEA)
    # A reflection past the edge of the picture is dark, not sky blue.
    patch('  return mix(mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival)', '  #ifdef REAL\n  return mix(vec3(.010,.012,.016),texture(mirror,clamp(coord+noise,.001,.999)).rgb,k);\n  #endif\n  return mix(mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival)')
    # ---- the picture
    # Corners darken as they should, but her fur keeps the gentler shading it was drawn under.
    patch('  float shade=ao(v,P,grain);', '''  float shade=ao(v,P,grain);
  #ifdef REAL
  {vec3 k=((fromView*vec4(P,1.)).xyz-catAt-vec3(0.,.36,0.))/vec3(.72,.60,.72);shade=mix(1.-(1.-shade)*.45,shade,smoothstep(.85,1.1,length(k)));}
  #endif''')
    patch('int taps=anime>0.?36:20;', '#ifdef REAL\n  int taps=40;\n  #else\n  int taps=anime>0.?36:20;\n  #endif\n')
    patch('  vec2 q=(v-sunUV)*vec2(inv.y/inv.x,1.);', GRADE_IN + '  vec2 q=(v-sunUV)*vec2(inv.y/inv.x,1.);')
    patch('  // Preserve texture below the old black point without lifting the midtones.', '  #endif\n  // Preserve texture below the old black point without lifting the midtones.')
    patch('if(anime>0.){mapped=pow(max(mapped,vec3(0.)),vec3(.86));mapped=max(vec3(0.),mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,1.22));}', """
  #ifdef REAL
    mapped=pow(max(mapped,vec3(0.)),vec3(.86));mapped=max(vec3(0.),mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,1.22));
  #else
    if(anime>0.){mapped=pow(max(mapped,vec3(0.)),vec3(.86));mapped=max(vec3(0.),mix(vec3(dot(mapped,vec3(.25,.657,.093))),mapped,1.22));}
  #endif
  """)
    # Less added sharpness: it is what makes fine things crawl.
    patch('c=max(c*.4,c+(c-soft)*.42*', """
  #ifdef REAL
  #define CRISP .16
  #else
  #define CRISP .42
  #endif
  c=max(c*.4,c+(c-soft)*CRISP*""")
    # Rain is only seen where a lamp is behind it, and then only just.
    patch('dye=fade*(.51+.49*drop.w)*(vec3(.17,.25,.36)+vec3(2.7,1.05,.24)*(light.r+light.g));', """
        #ifdef REAL
        dye=fade*(.4+.6*drop.w)*(vec3(.012,.014,.018)+vec3(1.,.72,.44)*min(.34,(light.r+light.g)*1.1));
        #else
        dye=fade*(.51+.49*drop.w)*(vec3(.17,.25,.36)+vec3(2.7,1.05,.24)*(light.r+light.g));
        #endif""")
    # Lamp halos at a third of their size in light, and the colour of the paper.
    patch('      varying vec3 col;\n      void main(){\n        vec2 q=gl_PointCoord*2.-1.;', """      varying vec3 col;
      void main(){
        #ifdef REAL
        {float r=length(gl_PointCoord*2.-1.),y=dot(col,vec3(.3,.5,.2)),k=(.55*exp(-4.2*r)+.25*exp(-15.*r))*(1.-smoothstep(.6,1.,r));gl_FragColor=vec4(mix(vec3(y)*vec3(1.5,.95,.50),col,.25)*.42,k);return;}
        #endif
        vec2 q=gl_PointCoord*2.-1.;""")
    # Fireflies stay, but only a few: a hundred and fifty of them read as specks.
    patch('length:window.Bellweather.quiet=="dark"?0:window.Bellweather.quiet?34:152}', f'length:window.Bellweather.quiet=="dark"?0:window.Bellweather.quiet?34:{real}?14:152}}')
    # The street's mirror keeps smaller copies of itself, so a wide soft streak costs nine reads and never sparkles.
    patch('qt=new En(1,1,{type:_}),Ft', f'qt=new En(1,1,{real}?{{type:_,generateMipmaps:!0,minFilter:{get_mip(get)}}}:{{type:_}}),Ft')
    patch('puff:ae(0),soak:', 'puff:ae(0),fish:ae([new dn(0,0,0,0),new dn(0,0,0,0)]),soak:')
    # Splashes: a glint, not a white dot.
    patch('light=fade*(vec3(.49,.68,.94)+vec3(3.,1.7,.6)*(lamps.r+lamps.g));', 'light=fade*(vec3(.49,.68,.94)+vec3(3.,1.7,.6)*(lamps.r+lamps.g));\n        #ifdef REAL\n        light=fade*(vec3(.020,.023,.028)+vec3(1.,.72,.44)*min(.16,(lamps.r+lamps.g)*.5));\n        #endif')
    # A lamp's glow in the air is faint now that the lamp itself lights things.
    patch('uniforms:i.u,transparent:!0,depthWrite:!1,vertexShader:`\n      uniform float height,clock;\n      attribute vec3 dye,params;', f'uniforms:i.u,defines:{real}?{{REAL:1}}:{{}},transparent:!0,depthWrite:!1,vertexShader:`\n      uniform float height,clock;\n      attribute vec3 dye,params;')
    patch('c*=3.42; a*=exp(-4.936*d);', 'c*=3.42; a*=exp(-4.936*d);\n          #ifdef REAL\n          a*=.42*exp(-5.*d)*(1.-min(1.,d));\n          #endif')
    patch('  gl_FragColor=vec4(misted(c,p),1.);\n}`;function i8', '  #ifdef REAL\n  if(festival>.5){float y=dot(paint*paint,vec3(.3,.5,.2)),far=smoothstep(20.,90.,d);c=mix(vec3(y)*vec3(.9,1.,1.12),paint*paint,.35)*mix(vec3(.020,.023,.029),vec3(.030,.042,.068),blueHour)*(.6+.8*nl);if(tag.y>0.)c=vec3(1.,.60,.28)*(.25+y)*tag.y*.42;c=mix(c,mix(vec3(.010,.012,.016),vec3(.015,.021,.034),blueHour),far*.8*(tag.y>0.?.3:1.));gl_FragColor=vec4(mist>0.?through(c,p):c,1.);return;}\n  #endif\n  gl_FragColor=vec4(misted(c,p),1.);\n}`;function i8')
    # The define goes on before anything is compiled. Cats are made later and never see it.
    patch('const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);', '''if (this.real) { const done = new Set(), on = m => { if (!m || done.has(m) || !/#ifdef REAL/.test((m.fragmentShader || '') + (m.vertexShader || ''))) return; done.add(m); m.defines = { ...m.defines, REAL: 1 }; m.needsUpdate = true; }; view.scene.traverse(o => [].concat(o.material || []).forEach(on)); view.passes.forEach(on); }
    const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);''')
    # Some maps keep their street at a height of their own. Without this the mirror lies where the old town had steps.
    patch('F=_i>18?_i>40&&_i<42.5&&Qn>-5.5&&Qn<1?Math.min($i,2.44):0:Qn>24?2.88:Qn>18?1.44:Qn<-22?5.28:Qn<-15&&_i>-4?2.72:Math.abs(_i)<2.1&&Math.abs(Qn)<5.1?Math.min(1.26,$i):0;', 'F=window.Bellweather.flat??(_i>18?_i>40&&_i<42.5&&Qn>-5.5&&Qn<1?Math.min($i,2.44):0:Qn>24?2.88:Qn>18?1.44:Qn<-22?5.28:Qn<-15&&_i>-4?2.72:Math.abs(_i)<2.1&&Math.abs(Qn)<5.1?Math.min(1.26,$i):0);')
    # Leaves and petals on the wind are lit by the evening, not from inside.
    patch('c*=(1.219+.349*sin(angle))*(1.-festival*.521);', 'c*=(1.219+.349*sin(angle))*(1.-festival*.521);\n          #ifdef REAL\n          c*=mix(.85,.20,festival);\n          #endif')
    patch('recast(){lt(rt)},weather:"dusk"', 'passes:[Ct,Et,Jt,Yt,Lt,V,U,W,k,K,st],recast(){lt(rt)},weather:"dusk"')

def get_mip(code):
    """three.js calls it LinearMipmapLinearFilter, 1008. The name is gone from the packed engine; the number is not."""
    return '1008'

