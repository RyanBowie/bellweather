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

# Shared by everything in the world that is lit.
LIGHT = r'''
#ifdef REAL
/*LIGHT>*/
uniform vec4 fish[2];
// The fish, and a lantern that has fallen over: two small lamps that move.
vec3 carried(vec3 p,vec3 N){vec3 c=vec3(0.);for(int i=0;i<2;i++){vec3 v=fish[i].xyz-p;float d2=dot(v,v);c+=vec3(1.,.50,.15)*fish[i].w*(.12+.88*max(0.,dot(N,v)*inversesqrt(d2+1e-4)))/(d2+.10)*exp(-d2*.16);}return c;}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// The colour of old bulbs behind paper, not of fire.
vec3 bulbs(vec4 f){return (f.r*vec3(1.,.47,.19)+f.g*vec3(1.,.62,.32)+f.b*vec3(.44,.74,.92)*.55)*7.4;}
// Rain in the air: it greys what is far off and takes a little of the light.
vec3 air(vec3 c,vec3 p){
  float d=distance(p,cameraPosition),x=1.-exp(-.017*max(0.,d-5.));
  vec3 a=mix(vec3(.0115,.0135,.0175),vec3(.018,.025,.040),blueHour);
  return mix(c*1.22,a,x*(1.-.6*smoothstep(.25,1.5,max(c.r,c.g))));
}
/*<LIGHT*/
#endif
'''

# Stone, wood, plaster, glass and lamps.
WORLD = r'''
#ifdef REAL
/*WORLD>*/
// One paving stone. x: metres to the nearest joint. yz: how its worn shoulder leans. w: which stone.
vec4 sett(vec2 q){
  q+=.0016*vec2(sin(q.y*31.+q.x*9.),sin(q.x*27.-q.y*11.));
  bool over=q.y<-10.96;vec2 a=over?q.yx:q;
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
#if !defined(SOLID) && !defined(BRUSH)
// What the wet ground sees. Lamps are far brighter than anything they light, which is why they streak.
vec3 mirrored(float id){
  if(id==-1.||id==-2.||(id>=12.&&id<16.))discard;
  vec3 ink=albedo;if(id>=16.){vec4 art=printed(id);if(art.a<.43)discard;ink=tag.y<0.?art.rgb:ink*art.rgb;}
  ink*=ink;float l=dot(ink,vec3(.3,.5,.2));if(id>0.&&id<9.)ink=mix(vec3(l),ink,.45)*.42;
  vec3 light=vec3(.010,.013,.018)+bulbs(radiance(p))*.55;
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
  // Every drawn leaf and flower. greenery.js grows real ones in their places.
  if(id==-1.||id==-2.||(id>=12.&&id<16.))discard;
  if(id==-7.){gl_FragColor=vec4(glassy(),1.);return;}
  vec3 toEye=cameraPosition-p;float dist=length(toEye);vec3 eye=toEye/dist,flatN=normalize(n);if(!gl_FrontFacing)flatN=-flatN;vec3 N=flatN;
  vec3 base=albedo;vec2 sUV=p.xz+p.y*vec2(.37,.593);vec3 broad=noiseMap(sUV*.153),mid=noiseMap(sUV*.71+.3);
  vec2 rg=vec2(0.);float rough=.7,metal=0.,tone=.62,near=1.-smoothstep(5.,16.,dist);
  #ifdef JOINERY
  if(id==8.){vec3 t=texture(maps,vec3(st,8.)).rgb;rg=t.rg*2.-1.;tone=t.b;metal=.6;rough=.32;}
  else{vec3 a=texture(hinoki,st).rgb,b=texture(hinoki,st*vec2(3.71,3.)+vec2(.317,.716)).rgb;rg=(a.rg*2.-1.)+(b.rg*2.-1.)*.5;tone=.62+.9*(a.b-.68)+.5*(b.b-.68);rough=id==-4.?.34:.5;}
  N=relief(N,rg*.5);
  #else
  #ifndef SOLID
  if(id>=16.){vec4 art=printed(id);if(art.a<.41)discard;base=tag.y<0.?art.rgb:base*art.rgb;rough=.9;}
  #endif
  if(id==-6.||id==5.){vec3 g=texture(maps,vec3(p.xz*1.05,7.)).rgb;rg=g.rg*2.-1.;tone=g.b;rough=.45;}
  else if(id==-9.){vec3 w=N*N;vec3 g=texture(maps,vec3(p.zy*.79,7.)).rgb*w.x+texture(maps,vec3(p.xz*.79,7.)).rgb*w.y+texture(maps,vec3(p.xy*.79,7.)).rgb*w.z;tone=g.b;vec3 r=g.rgr-.5;N=normalize(N+(r-N*dot(r,N))*.8);}
  else if(id==-3.){vec3 w=N*N;vec3 a=texture(maps,vec3(p.zy*vec2(1.16,.79),11.)).rgb,b=texture(maps,vec3(p.xy*vec2(1.16,.79),11.)).rgb;tone=mix(b.b,a.b,w.x/(w.x+w.z+.001))*.95;N=normalize(N+(vec3(0.,a.g-.5,a.r-.5)*w.x+vec3(b.r-.5,b.g-.5,0.)*w.z)*2.1);rough=.86;}
  #ifdef LANE
  else if(id==1.||id==2.||id==3.||id==6.||id==7.||id==8.){
    float layer=id==1.?1.:id==7.?2.:id==6.?3.:id==8.?4.:0.,metres=id==1.?3.1:id==2.?2.35:id==3.?1.7:id==6.?2.03:id==7.?1.63:1.59;vec2 at=st*metres;float seam=0.,own=1.;
    if(id==3.){float board=floor(at.y/.142),edge=abs(fract(at.y/.142)-.5)*.142,w=fwidth(at.y);seam=(smoothstep(.0652-w,.0682+w,edge)+.35*smoothstep(.050,.068,edge))*(1.-smoothstep(.01,.05,w));vec2 h=fract(sin(vec2(board+floor(st.x*.31)*7.,board*1.7+3.1))*vec2(43.7,91.3));at+=h*vec2(1.7,.61);own=.66+.62*h.x;}
    vec4 t=texture(fine,vec3(at/(layer==0.?.74:layer==1.?1.9:layer==2.?1.45:layer==3.?.83:1.05),layer));rg=t.rg*2.-1.;rough=t.a;tone=t.b*own*(1.-.80*seam);if(layer==4.)metal=.35;
    N=relief(N,rg*(layer==4.?.4:.9));
  }
  #endif
  else if(id>0.&&id<12.){vec4 t=texture(maps,vec3(st,id));rg=t.rg*2.-1.;tone=t.b;rough=t.a;N=relief(N,rg*(id==6.?.9:id==10.?.4:1.));if(id==8.){metal=.5*(1.-smoothstep(.45,.75,t.a));}}
  #endif
  // ---- paint and weather
  vec3 al=base*base;float grey=dot(al,vec3(.3,.5,.2));bool wood=id==2.||id==3.||id==11.||id==-3.||id==-5.||id==-4.,stone=id==4.||id==5.||id==7.||id==-9.||id==-6.;
  float up=smoothstep(.69,.96,flatN.y),side=1.-smoothstep(.23,.46,abs(flatN.y)),open=1.;vec3 drip=noiseMap(vec2(p.x+p.z,p.y*.10)*1.05);
  if(wood){
    // Old cedar: soot-brown, silvered where the weather reaches it, black at the foot.
    float paint=smoothstep(.55,.85,(al.r-al.b)/(al.r+.01))*step(.11,al.r);
    al=mix(mix(vec3(grey)*vec3(1.12,.94,.76),al,.20),al*vec3(.62,.50,.55),paint*.62)*.60;
    al=mix(al,vec3(dot(al,vec3(.33)))*vec3(1.05,1.03,1.)*1.25,.55*side*smoothstep(.42,.72,drip.r*.6+broad.g*.4));
    al*=.30+1.15*tone*tone*1.9;
  }else if(stone)al=mix(vec3(grey)*vec3(1.02,1.,.96),al,.25)*.62*(.25+1.6*tone*tone);
  else if(id==1.)al=mix(vec3(grey)*vec3(1.08,1.,.87),al,.35)*.55*(.3+1.55*tone*tone);
  else if(id==6.)al=vec3(grey)*vec3(.95,1.,1.06)*.55*(.25+1.7*tone*tone);
  else if(id<16.)al=mix(vec3(grey),al,.62)*.72*(.4+1.35*tone*tone);
  else al=mix(vec3(grey),al,.75)*.72;
  if(side>0.&&id<9.&&id!=0.){float foot=1.-smoothstep(.02,.75,p.y+.35*(drip.b-.5));al*=1.-side*(.34*smoothstep(.44,.74,.7*drip.r+.3*broad.b)+.45*foot);al=mix(al,al*vec3(.72,.95,.58),side*foot*smoothstep(.45,.7,broad.g)*.7);}
  // ---- the ground
  vec2 lean=vec2(0.);float wet=0.,film=.05,joint=0.;
  #ifdef JOINERY
  if(id!=8.){al*=.52;if(up>0.){lean=(N-flatN*dot(N,flatN)).xz*.22+(mid.rg-.5)*.02;film=.055;wet=up*.72;}}
  #elif !defined(BRUSH)
  if(id==-6.){
    vec2 fx=fwidth(p.xz);float foot=max(fx.x,fx.y),seen=1.-smoothstep(.07,.26,foot);vec4 q=sett(p.xz);
    joint=(1.-smoothstep(.004,.011+foot*.6,q.x))*seen;float worn=h21(vec2(q.w*91.,4.));
    // Each stone was cut from a different block, and settled its own way.
    al=vec3(.046,.049,.053)*(.55+.90*q.w)*mix(vec3(1.),vec3(1.10,.99,.88),worn)*(.30+1.85*tone*tone)*(.80+.4*broad.g);
    al*=1.-.80*joint;al=mix(al,al*vec3(.62,.86,.44),joint*.6);
    lean=(q.yz*.115+(vec2(h21(vec2(q.w,1.3)),h21(vec2(q.w,7.9)))-.5)*.042)*seen+rg*.030*near+(mid.rg-.5)*.016;
    // Water lies in the joints first, and in the few stones that have sunk.
    float sunk=smoothstep(.60,.80,.55*broad.g+.25*broad.r+.20*q.w+.05*mid.b);
    // A chapter can ask for one still pool. Its edge follows the stones and has no line round it.
    sunk=max(sunk,smoothstep(pond.w,pond.z,length(p.xz-pond.xy)+.30*(broad.r-.5)+.16*(q.w-.5)+.10*(tone-.6)));lean*=1.-.90*sunk;al*=1.-.35*sunk;
    film=mix(mix(.030,.052,worn),.010,sunk)+.030*(1.-seen);wet=(1.-.70*joint)*mix(.80,1.,sunk);
    N=normalize(vec3(lean.x,1.,lean.y));
  }else if(up>0.&&(stone||id==3.||id==2.)){lean=(N-flatN*dot(N,flatN)).xz*.10+(mid.rg-.5)*.02;film=.075;wet=up*(stone?.62:.42);}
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
  lamp/=1.+.16*dot(lamp,vec3(.3,.5,.2));
  float vis=visibility(p,flatN,1.-smoothstep(6.,12.,dist));
  // A low cloud lit by the town: barely there, and only from above.
  vec3 hemi=mix(vec3(.019,.0165,.015),mix(vec3(.052,.060,.076),vec3(.074,.098,.148),blueHour),N.y*.5+.5);
  vec3 sky=mix(vec3(.030,.036,.050),vec3(.046,.062,.100),blueHour)*max(0.,dot(N,sun))*vis;
  vec3 c=al*(hemi*ao+sky+lamp+carried(p,N))*(1.-.35*wet);
  // Wet or worn surfaces catch the nearest lamp: a broad sheen, never a spark.
  {vec3 H=normalize(eye+toLamp);float damp=side*open*.35,r=clamp(rough-.25*damp,.28,.95),e=mix(70.,7.,r),f=beer(eye,H)+.45*metal;
    c+=lamp*mix(vec3(1.),al*3.,metal)*aimed*pow(max(0.,dot(N,H)),e)*(e+8.)*.040*f*(1.1-r)*(1.+2.*damp)*step(0.,dot(N,toLamp));
    c+=beer(eye,N)*(1.-rough)*.35*ao*(vec3(.012,.016,.022)+bulbs(radiance(p+N*.2+reflect(-eye,N)*1.1))*.35)*(1.-wet);}
  #if !defined(BRUSH)
  if(wet>.01&&dist<60.){
    vec3 ring=vec3(0.);if(precipitation>0.&&dist<5.){ring=impact(p.xz)*(1.-smoothstep(2.,5.,dist));lean+=ring.xy*.018;}
    float f=beer(eye,normalize(vec3(lean.x*.6,1.,lean.y*.6)))*.80;vec3 seen=streak(p,eye,lean,film);
    c=c*(1.-f*wet)+seen*(f+.060)*wet*mix(1.,.55,1.-open);c+=ring.z*wet*(.012+.05*seen);
  }
  #endif
  if(tag.y>0.){
    float e=tag.y*(1.+.015*sin(3.18*clock+2.*p.x));vec3 dye=base*base,w=vec3(1.,.60,.28);float cool=step(dye.r*1.05,dye.b);
    bool paper=id==10.||id>=16.;float face=clamp(dot(eye,N),0.,1.),glow=1.;
    // Paper over a bulb: hottest at the belly, thin dark ribs, and the edge turning away into its own colour.
    if(paper&&tag.y>.9){float rib=sin(141.*p.y),k=1.-smoothstep(.5,2.2,fwidth(141.*p.y));glow=(.34+.86*pow(max(0.,sin(3.1416*clamp(st.y,0.,1.))),1.3))*mix(.42,1.12,face)*(1.+.13*rib*k);dye=mix(dye*vec3(1.,1.12,.95),w*(.35+.9*dot(dye,vec3(.3,.5,.2))),.24);}
    vec3 lit_=mix(dye,mix(vec3(dot(dye,vec3(.3,.5,.2))),dye,.6)*.62,cool)*e*1.25*glow;c=mix(c,lit_,min(1.,e*2.4));
  }
  c*=contact(p,vis);float r=distance(ringAt,p);c+=bellPulse.rgb*exp(-18.*abs(r-bellPulse.a))*.84;
  gl_FragColor=vec4(air(c,p),1.);
}
/*<WORLD*/
#else
'''

# Low cloud over a town at night. After the rain it thins, and there is some blue left behind it.
SKY = r'''
#ifdef REAL
/*SKY>*/
void main(){
  vec3 dir=normalize(ray);float y=max(0.,dir.y);vec2 q=dir.xz/(.34+y),w=vec2(.0060,.0021)*clock;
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
  if(id==RIDGE.){float deep=smoothstep(60.,230.,length(p.xz)),foot=1.-smoothstep(.05,.8,st.y);vec3 k=mix(vec3(.0040,.0044,.0054),vec3(.0080,.0088,.0108),deep);k=mix(k,vec3(.0135,.0150,.0185),foot*.7);gl_FragColor=vec4(mix(k,k*vec3(1.1,1.5,2.3),blueHour),1.);return;}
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
  /*<GRADEIN*/
  #else
"""

def patches(patch, get):
    real = 'window.Bellweather.real'
    patch('anime:ae(window.Bellweather.look==="anime"?1:0)', f'anime:ae(window.Bellweather.look==="anime"&&!{real}?1:0)')
    patch('vec3 haze(vec3 c, vec3 p){\\n  vec3 path', LIGHT + 'vec3 haze(vec3 c, vec3 p){\\n  vec3 path')
    patch('void main(){\n  float id=floor(tag.x+.5);\n  #if !defined(SOLID)', WORLD + 'void main(){\n  float id=floor(tag.x+.5);\n  #if !defined(SOLID)')
    patch('  gl_FragColor=vec4(haze(c,p),1.);\n}`,u1=`', '  gl_FragColor=vec4(haze(c,p),1.);\n}\n#endif\n`,u1=`')
    a = 'void main(){\n  vec3 dir=normalize(ray);\n  vec2 uv=vec2(atan(dir.x,-dir.z)/6.28318531+.5'
    patch(a, SKY + a)
    patch('  gl_FragColor=vec4(c,1.);\n}`,p1=`', '  gl_FragColor=vec4(c,1.);\n}\n#endif\n`,p1=`')
    patch('  vec3 N=normalize(n);\n  if(id==${G1}.){', '  vec3 N=normalize(n);\n' + FAR.replace('RIDGE', '${G1}') + '  if(id==${G1}.){')
    patch('vec3 sea(vec3 eye,vec3 w,vec2 slope,float froth){', 'vec3 sea(vec3 eye,vec3 w,vec2 slope,float froth){' + SEA)
    # A reflection past the edge of the picture is dark, not sky blue.
    patch('  return mix(mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival)', '  #ifdef REAL\n  return mix(vec3(.010,.012,.016),texture(mirror,clamp(coord+noise,.001,.999)).rgb,k);\n  #endif\n  return mix(mix(mix(vec3(.407,.488,.55),vec3(.044,.119,.22),festival)')
    # ---- the picture
    # Corners darken as they should, but her fur keeps the gentler shading it was drawn under.
    patch('  float shade=ao(v,P,grain);', '''  float shade=ao(v,P,grain);
  #ifdef REAL
  {vec3 k=((fromView*vec4(P,1.)).xyz-catAt-vec3(0.,.36,0.))/vec3(.72,.60,.72);shade=mix(1.-(1.-shade)*.45,shade,smoothstep(.85,1.1,length(k)));}
  #endif''')
    patch('int taps=anime>0.?36:20;', '#ifdef REAL\n  int taps=44;\n  #else\n  int taps=anime>0.?36:20;\n  #endif\n')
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
    patch('c*=3.42; a*=exp(-4.936*d);', 'c*=3.42; a*=exp(-4.936*d);\n          #ifdef REAL\n          a*=.34;\n          #endif')
    patch('  gl_FragColor=vec4(misted(c,p),1.);\n}`;function i8', '  #ifdef REAL\n  {float y=dot(paint*paint,vec3(.3,.5,.2)),far=smoothstep(20.,90.,d);c=mix(vec3(y)*vec3(.9,1.,1.12),paint*paint,.35)*mix(vec3(.020,.023,.029),vec3(.030,.042,.068),blueHour)*(.6+.8*nl);if(tag.y>0.)c=vec3(1.,.60,.28)*(.25+y)*tag.y*.42;c=mix(c,mix(vec3(.010,.012,.016),vec3(.015,.021,.034),blueHour),far*.8*(tag.y>0.?.3:1.));gl_FragColor=vec4(c,1.);return;}\n  #endif\n  gl_FragColor=vec4(misted(c,p),1.);\n}`;function i8')
    # The define goes on before anything is compiled. Cats are made later and never see it.
    patch('const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);', '''if (this.real) { const done = new Set(), on = m => { if (!m || done.has(m) || !/#ifdef REAL/.test((m.fragmentShader || '') + (m.vertexShader || ''))) return; done.add(m); m.defines = { ...m.defines, REAL: 1 }; m.needsUpdate = true; }; view.scene.traverse(o => [].concat(o.material || []).forEach(on)); view.passes.forEach(on); }
    const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);''')
    patch('recast(){lt(rt)},weather:"dusk"', 'passes:[Ct,Et,Jt,Yt,Lt,V,U,W,k,K,st],recast(){lt(rt)},weather:"dusk"')

def get_mip(code):
    """three.js calls it LinearMipmapLinearFilter, 1008. The name is gone from the packed engine; the number is not."""
    return '1008'

