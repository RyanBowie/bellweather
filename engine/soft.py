"""First Light, the default 3D cast for The Golden Trail. Applied after anime and first.

The game still owns the skeleton, poses, markings, gaze, mouth and paw contacts.
All offsets here are in the sculpt's local units before skinning.
"""

ANIME = 'window.Bellweather.look==="anime"'

# Keep the eye surfaces, whisker roots and lips on the same sculpt as the coat.
WARP = '''
vec3 soften(vec3 p){
  float f=smoothstep(.08,.44,p.z);
  float chin=exp(-pow(abs(p.y+.34)*4.,2.));
  vec2 nose=(p.xy-vec2(0.,-.23))*vec2(3.5,4.5);
  p.z-=.38*f*(p.z-.21);
  p.xy=mix(p.xy,vec2(0.,-.222),.31*f*exp(-dot(nose,nose)));
  float side=sign(p.x);
  vec2 d=p.xy-vec2(side*.271,.038);
  float eye=f*exp(-dot(d,d)*15.);
  p.x+=d.x*.16*eye;
  p.y+=(d.y*.135-side*d.x*.24-.018)*eye;
  float cheek=smoothstep(.1,.57,abs(p.x));
  p.x*=1.+cheek*.03;
  p.x*=1.-cheek*exp(-pow(abs(p.y+.213)*5.,2.))*.087;
  p.x*=1.+chin*.045;
  p.y+=f*smoothstep(.055,.23,abs(p.x))*exp(-pow(abs(p.y+.35)*8.,2.))*.049;
  return p;
}
'''

# Preserve the original per-eye palette, including Kumo's odd eye.
EYE = '''
void main(){
  vec2 uv=(point.xy-vec2(side,1.)*center-focus*.8)/.139;
  float h=lid.y;
  if(h<0.||h>1.){gl_FragColor=vec4(.009,.004,.008,1.);return;}
  uv.y+=.012;
  float r=length(uv),angle=atan(uv.y,uv.x);
  float striae=noise(vec2(58.*angle,4.*r))*.6+noise(vec2(136.*angle,3.*r))*.4;
  vec3 low=vec3(1.,.57,.089), high=vec3(.22,.054,.018);
  if(irisTint.b>irisTint.g){low=vec3(.23,.74,1.);high=vec3(.028,.082,.24);}
  else if(irisTint.g>irisTint.r){low=vec3(.52,.78,.33);high=vec3(.042,.14,.065);}
  vec3 irisCol=mix(low,high,smoothstep(.22,.77,h));
  irisCol*=(.66+striae*.31)*(1.-.8*smoothstep(.76,1.12,r));
  float pupil=length(uv/vec2(.555,.70));
  vec3 col=mix(vec3(.009,.005,.012),irisCol,smoothstep(.955,1.043,pupil));
  col+=vec3(.13,.085,.049)*exp(-abs(1.-pupil)*11.);
  col*=(.48+.52*smoothstep(.0,.24,h))*(1.-.70*smoothstep(.62,1.,h));
  col+=vec3(.053,.057,.076)*smoothstep(-.07,.23,uv.y)*(1.-smoothstep(.14,.6,uv.y));
  col+=cornea(normalize(sight),uv)*.12;
  col=mix(col,vec3(1.,.967,.90),1.-smoothstep(.108,.147,length(uv-vec2(-.24,.21))));
  col+=vec3(.66,.58,.48)*(1.-smoothstep(.024,.055,length(uv-vec2(.24,-.21))));
  gl_FragColor=vec4(col,1.);
}'''

COAT = '''
  #ifdef SOFT
  {
    vec3 raw=albedo*albedo;
    float l=dot(raw,vec3(.3,.55,.15)),hi=max(raw.r,max(raw.g,raw.b));
    float chroma=(hi-min(raw.r,min(raw.g,raw.b)))/(hi+.001);
    float white=smoothstep(.17,.44,l);
    vec3 ink=clamp(raw*.94+vec3(.009,.008,.016),0.,1.);
    if(hero>1.5){
      ink=mix(vec3(.013,.012,.024),vec3(.80,.77,.722),white);
    }else if(hero>.5){
      // Bramble's chest, muzzle, socks and forehead blaze carry through the F5 films.
      float cream=smoothstep(.31,.51,l)*(1.-smoothstep(.50,.73,chroma));
      ink=mix(vec3(.33,.071,.018),vec3(.86,.315,.064),smoothstep(.068,.26,l));
      #ifdef HEAD
        float x=abs(facePoint.x), y=facePoint.y;
        float blaze=(1.-smoothstep(.026,.086,x+.24*y))*(1.-smoothstep(.065,.225,y));
        float muzzle=(1.-smoothstep(-.205,-.118,y+.21*x*x))*(1.-smoothstep(.39,.54,x));
        cream*=1.-.88*smoothstep(.09,.19,y);
        cream=max(cream,max(blaze,muzzle)*smoothstep(.19,.405,facePoint.z));
      #endif
      white=cream;
      ink=mix(ink,vec3(1.,.83,.62),cream);
    }
    vec3 sky=hemi*.55+lamps(light)*.42;
    float level=dot(sky+mix(vec3(2.41,1.51,.842),vec3(.36,.574,1.21),festival)*.42*mix(.5,1.,k),vec3(.3,.5,.2));
    vec3 tint=sky+vec3(.05);
    tint=mix(vec3(1.),tint/dot(tint,vec3(.3,.5,.2)),.30);
    vec3 key=normalize(vec3(.12,.85,.10)+lampward*1.1+sun*.5);
    float d=smoothstep(-.75,.95,dot(n,key)),nv=sat(dot(n,eye));
    float lit=dot(n,normalize(vec3(.39,.89,.32)+lampward*.42));
    float edgeLight=pow(1.-nv,3.);
    float grain=sin(327.*P.y+sin(P.x*137.+P.z*179.))*sin(153.*P.x+P.z*211.);
    float v=lit+grain*.1;
    float brush=.54+.32*smoothstep(-.25,-.12,v)+.29*smoothstep(.42,.57,v)+.17*smoothstep(.78,.91,v);
    vec3 c=ink*mix(vec3(.84,.81,1.03),vec3(1.17,.95,.77),d)*brush*tint*(.79+.34*min(level,1.));
    c+=vec3(.033,.030,.043)*smoothstep(.34,.96,lit)*(1.-white);
    float gleam=smoothstep(-.15,.85,dot(n,normalize(vec3(-.65,1.,-.35))));
    c+=vec3(1.,.57,.21)*gleam*.28*smoothstep(.24,.83,edgeLight);
    c+=vec3(.085,.086,.14)*edgeLight*(1.-gleam);
    #ifdef FUR
      c*=.91+.14*tip+grain*.055;
    #endif
    #ifdef HEAD
      if(facePoint.z>.16&&abs(facePoint.x)>.091&&facePoint.y<-.14){
        vec2 u=vec2(abs(facePoint.x),facePoint.y)-vec2(.167,-.25);
        float mark=min(length(u),min(length(u-vec2(.054,-.009)),length(u-vec2(.031,-.038))));
        c=mix(c,mix(vec3(.39,.27,.20),vec3(.122,.075,.061),white),.655*(1.-smoothstep(.006,.015,mark)));
      }
    #endif
    #ifdef EAR
      float pink=smoothstep(.23,.49,chroma)*smoothstep(.01,.055,l);
      if(hero<1.5)pink*=smoothstep(.5,.85,raw.b/max(raw.g,.001))*smoothstep(.03,.18,raw.r-raw.g);
      c=mix(c,vec3(.478,.171,.156)*(.47+.53*d),pink);
    #endif
    #ifdef PAW_VIEW
      // Pick out the soft folds between toes, even in snow or direct sunlight.
      float toeX=abs(abs(facePoint.x)-.259);
      float fold=min(toeX,abs(toeX-.094));
      float toes=smoothstep(.142,.32,facePoint.z)*(1.-smoothstep(.18,.25,facePoint.y));
      float shadow=(1.-smoothstep(.001,.016,fold))*toes;
      float band=facePoint.y+.62*facePoint.z+.12*sin(12.*facePoint.x);
      float stripe=(1.-smoothstep(.025,.104,min(abs(band-.56),abs(band-.89))));
      c*=mix(vec3(1.),vec3(.76,.46,.39),stripe*(1.-white)*.83);
      c*=mix(vec3(1.),vec3(.86,.81,.82),white);
      c*=1.-.46*shadow;
    #endif
    #ifdef LEATHER
      c=mix(vec3(.065,.026,.033),vec3(.34,.116,.092),d)*.968;
      if(hero>.5&&hero<1.5)c*=vec3(1.85,1.51,1.23);
      c+=.06*pow(sat(dot(n,normalize(key+eye))),25.);
    #endif
    #ifdef MOUTH
      c=vec3(.032,.009,.014);
    #endif
    gl_FragColor=vec4(c*mix(1.,occlusion,.6)*mix(.78,1.,rootShade),1.);return;
  }
  #endif
'''

def patches(patch):
    # Scale the body without distorting the head, or changing the simulation's stride.
    patch('function Bh(i,t,e){let n=e?.lounge', 'function Bh(i,t,e){const soft=' + ANIME + ';let n=e?.lounge')
    patch('l.scale.setScalar((e?.head??1)*1.07);', '''l.scale.setScalar((e?.head??1)*1.07);
if(soft){
  const head=(e?.head??1)*1.06*1.038;
  r.scale.set(o*1.051,o*.962,o*.962);
  l.scale.set(head/1.051,head/.962,head/.962);
}''')
    patch('gt.position.copy(O0(ct))', 'soft&&gt.scale.set(1,.95,.95),gt.position.copy(O0(ct))')
    patch('e.oddEye:e?.eye', 'e?.oddEye:soft&&!e?[.78,1.3,.69]:e?.eye')
    patch('jt(St(Zt,lt?0:w**3),', 'jt(St(Zt,soft?(e?.15:.306):0,lt?0:w**3),')
    patch('gi=.602*B(en);mt[Wt]', '''sweep=e?.name==="Solaire"?.56:-.56;
if(soft)en=en*.45+sweep*Z(0,.53,jt);
let gi=.602*B(en);mt[Wt]''')
    # The red scarf belongs to the plot. Keep its knot, tails and collar handle.
    patch('let q=n||e?.scarf===null?', 'let q=n||(soft&&e)||e?.scarf===null?')
    # Suppress the old gold piping and glowing highlights on the red fabric.
    patch('function jb(i,t){let e=new Ye,n=t??13902881;', '''function jb(i,t){let e=new Ye,n=t??13902881;
if(t===undefined && window.Bellweather.look==="anime"){
  i=new ge({side:sn,vertexShader:`
    attribute vec3 tint;
    varying vec3 dye,n;
    void main(){
      dye=tint;
      n=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec3 dye,n;
    uniform vec4 gloom;
    void main(){
      float light=dot(normalize(n),normalize(vec3(-.38,1.,.28)));
      vec3 red=mix(vec3(.21,.009,.018),vec3(.70,.041,.029),smoothstep(-.5,.8,light));
      red*=.49+.63*dye.r;
      gl_FragColor=vec4(red*(1.-.92*gloom.w),1.);
    }`,uniforms:i.uniforms});
}''')
    patch('a=e?(e.density??(s?.223:1))*.62:.62', '''a=soft?(
        e?.firstLightDensity??(e?.name==="Odin"||e?.name==="Solaire"?3.2:
        !e||n||e.name==="Mabel"?1.48:.38)
      ):e?(e.density??(s?.223:1))*.62:.62''')
    patch(f'if({ANIME})o.ANIME=1;', f'if({ANIME})o.SOFT=1;')
    # Deform the skin, fur, nose and mouth together, before the open-mouth pose.
    patch('attribute vec4 pigment;', '#ifdef SOFT\n' + WARP + '\nvarying vec3 facePoint;\n#endif\nattribute vec4 pigment;')
    patch('uniform float footing,hero;', '#ifdef SOFT\nvarying vec3 facePoint;\n#endif\nuniform float footing,hero;')
    patch('return jh(i,o,t,()=>Cp),s}', 'return jh(i,o,t,()=>Cp,' + ANIME + '?"PHILTRUM":"RIGID"),s}')
    patch('  #ifdef HEAD\n    float lip=', '''  #ifdef SOFT
    facePoint=p;
    #if defined(HEAD)||defined(RIGID)||defined(MOUTH)||defined(PHILTRUM)
      p=soften(p);
    #endif
    #if defined(MOUTH)||defined(PHILTRUM)
      p.z+=.022-.095*smoothstep(.155,.234,abs(p.x));
      p.y+=.014*smoothstep(.08,.186,abs(p.x));
    #endif
  #endif
  #ifdef HEAD
    float lip=''')
    patch('vec3 shaft=strand+n*fiber.x;', '''vec3 shaft=strand+n*fiber.x;
    #ifdef SOFT
      #ifdef BODY
        shaft*=.92;
      #endif
      #ifdef HEAD
        if(root.z>.39&&root.y<-.2&&abs(root.x)<.28)shaft*=.38;
      #endif
      #if defined(FLEX)&&!defined(LIMB)
        shaft=shaft*1.15+n*.00825;
      #endif
    #endif''')


    patch('float r=max(fiber.y*length(modelMatrix[0].xyz)*3.4,pitch*.536);', '#ifdef SOFT\n    float r=max(fiber.y,pitch*.40);\n    #else\n    float r=max(fiber.y*length(modelMatrix[0].xyz)*3.4,pitch*.536);\n    #endif\n')
    patch('  #ifdef ANIME\n  {\n    // Colour in clean shapes', COAT + '  #ifdef ANIME\n  {\n    // Colour in clean shapes')
    patch(f'q[D/3]=Math.floor(U*o*W*({ANIME}?.42:1)+r())', 'q[D/3]=Math.floor(U*o*W+r())')
    patch('if(n==="HEAD"&&p.z>.40&&Re(p.x)<.33&&p.y<-.06)continue}', f'if(n==="HEAD"&&p.z>.40&&Re(p.x)<.33&&p.y<-.06){{if(!({ANIME}))continue;d.length*=.34}}}}')
    patch('Math.max(.030,d.length*.80)*(.75+.5*r())', f'({ANIME}?Math.max(.022,d.length*.92)*(.70+.55*r()):Math.max(.030,d.length*.80)*(.75+.5*r()))')
    patch('S[$*3+1]=(.0050+Math.min(.11,d.length)*.115)*(.70+.65*r())', f'S[$*3+1]={ANIME}?(.0012+Math.min(.11,d.length)*.006)*(.75+.5*r()):(.0050+Math.min(.11,d.length)*.115)*(.70+.65*r())')
    patch(f'{ANIME}?[-1,0,0,1,0,0,-.86,.35,0,.86,.35,0,-.45,.72,0,.45,.72,0,0,1,0,.02,1,0]', f'{ANIME}?[-.9,0,0,.9,0,0,-.86,.35,0,.86,.35,0,-.60,.70,0,.60,.70,0,0,1,0,.02,1,0]')
    # eyes and whiskers have shaders of their own
    patch('s=new ge({vertexShader:_b,fragmentShader:wb,uniforms:n,side:sn})', f's=new ge({{vertexShader:_b,fragmentShader:{ANIME}?wb.slice(0,wb.lastIndexOf("void main() {{"))+softEye:wb,uniforms:n,side:sn,defines:{ANIME}?{{SOFT:1}}:{{}}}})')
    patch('function Qp(i,t,e){', 'const softEye=`' + EYE + '`;function Qp(i,t,e){')
    patch('attribute vec3 aperture;\nvarying vec3 point, lid, sight;', '#ifdef SOFT\n' + WARP + '#endif\nattribute vec3 aperture;\nvarying vec3 point, lid, sight;')
    patch('  vec4 world = modelMatrix*vec4(position,1.);\n  sight', '''  vec3 q=position;
  #ifdef SOFT
    q=soften(q)+vec3(0.,0.,.004);
  #endif
  vec4 world = modelMatrix*vec4(q,1.);
  sight''')
    patch('for(let{curve:f,width:u,color:d,opacity:p,segments:x}of e){let m=n.length/3;', f'for(let{{curve:f,width:u,color:d,opacity:p,segments:x}}of e){{if({ANIME}){{let q=f.getPoint(0);if(q.y>.05&&q.z>.2)continue;u*=.55;p*=.8}}let m=n.length/3;')
    patch('      uniform float pixel;\n      attribute vec3 axis;', '      uniform float pixel;\n      #ifdef SOFT\n' + WARP + '      #endif\n      attribute vec3 axis;')
    patch('vec4 mv = modelViewMatrix * vec4(position,1.);\n        vec3 across', '''vec3 q=position;
        #ifdef SOFT
          q=soften(q);
        #endif
        vec4 mv = modelViewMatrix * vec4(q,1.);
        vec3 across''')
    patch('fragmentShader:"varying vec4 color; void main(){gl_FragColor = color;}",transparent:!0', f'fragmentShader:"varying vec4 color; void main(){{gl_FragColor = color;}}",defines:{ANIME}?{{SOFT:1}}:{{}},transparent:!0')
