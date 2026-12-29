"""The Natural look for Odin and Solaire: real fur, a softer face and calm amber eyes. Any resident with soft:1 wears it; every other cat, Bramble included, is untouched.

Rig parts are built one cat at a time, so Bellweather.soft says whose turn it is while Bh runs.
"""

# One gentle reshaping for skin, fur, nose, mouth, eyes and whiskers alike, so nothing comes apart.
WARP = '''vec3 soften(vec3 p){
  float front=smoothstep(.18,.62,p.z);p.z-=front*(p.z-.18)*.24;
  vec2 m=vec2(0.,-.17),d=vec2(p.x*2.3,(p.y+.24)*2.5);p.xy=mix(p.xy,m+(p.xy-m)*.78,front*exp(-dot(d,d)));
  vec2 e=p.xy-vec2(sign(p.x)*.305,.005);p.xy+=e*exp(-dot(e*3.4,e*3.4))*smoothstep(.05,.35,p.z)*.04;
  p.y+=front*exp(-pow((p.y+.30)*7.,2.))*min(p.x*p.x*1.6,.045);
  p.x*=1.+.03*exp(-pow((p.y+.13)*3.2,2.))*smoothstep(-.5,.2,p.z);p.y*=1.+.02*smoothstep(-.05,.5,p.y);return p;}
'''

# Relaxed lids, a wide round pupil, amber that deepens under the lid, one clear light.
EYE = '''void main() {
  vec2 xy=(point.xy-vec2(side,1.)*center-focus*.8)/.139;float height=lid.y;
  if(height>=0.&&height<=1.){
    vec3 v=normalize(sight),c=iris(xy);c=mix(c,vec3(dot(c,vec3(.45))),.45)*vec3(1.36,.84,.31);
    c=mix(vec3(.010,.009,.010),c,smoothstep(.90,1.08,length(xy/vec2(.64,.74))));
    c=c*c*1.75+cornea(v,xy)*.10;c=mix(c,vec3(1.,.98,.93),smoothstep(.17,.12,length(xy-vec2(-.22,.28))));c=mix(c,vec3(.80,.76,.70),.5*smoothstep(.10,.05,length(xy-vec2(.24,-.30))));
    c*=mix(1.,.38,smoothstep(.70,1.,height))*mix(1.,.7,smoothstep(.10,.0,height));gl_FragColor=vec4(c,1.);
  }else gl_FragColor=vec4(.022,.018,.018,1.);
}'''

COAT = '''  #ifdef SOFT
  {
    vec3 raw=albedo*albedo,a=raw;float l=dot(raw,vec3(.3,.55,.15)),hi=max(raw.r,max(raw.g,raw.b)),chroma=(hi-min(raw.r,min(raw.g,raw.b)))/(hi+.001);
    #ifndef LEATHER
      a=mix(mix(vec3(.0105,.0098,.0122),vec3(.0150,.0136,.0160),smoothstep(.15,1.,tip)),vec3(.74,.70,.64),smoothstep(.20,.38,l));
      #ifdef EAR
        a=mix(a,vec3(.46,.215,.205),smoothstep(.22,.42,chroma)*smoothstep(.02,.07,l));
      #endif
      #ifdef FUR
        a*=mix(mix(.88,.70,smoothstep(.1,.5,a.g)),mix(1.05,1.16,smoothstep(.1,.5,a.g)),tip)*(1.+.06*sin(dot(P,vec3(311.,173.,247.))));
      #else
        a*=mix(.94,.72,smoothstep(.1,.5,a.g));
      #endif
    #endif
    #ifdef MOUTH
      if(l>.13&&raw.r<raw.g*1.9)discard;if(l<=.13)a=vec3(.045,.020,.022);
    #endif
    float level=dot(hemi*.55+lamps(light)*.42+mix(vec3(2.41,1.51,.842),vec3(.36,.574,1.21),festival)*.42*mix(.5,1.,k),vec3(.3,.5,.2));vec3 tint=hemi*.55+lamps(light)*.42+vec3(.05);tint=mix(vec3(1.),tint/dot(tint,vec3(.3,.5,.2)),.30);
    vec3 key=normalize(vec3(.12,.85,.10)+lampward*1.1+sun*.5);float d=smoothstep(-.75,.95,dot(n,key)),nv=sat(dot(n,eye));
    // The shine belongs to the coat: a black cat stays black.
    float body=.10+.90*smoothstep(.02,.45,dot(a,vec3(.3,.55,.15)));
    vec3 c=a*tint*level*1.62*mix(vec3(.46,.46,.52),vec3(1.10,1.04,.96),d);
    #ifdef FUR
      vec3 T=normalize(along),h=normalize(key+eye);float s=sqrt(max(0.,1.-dot(T,h)*dot(T,h)));
      c+=body*tint*level*(pow(s,18.)*.085+pow(s,70.)*.10)*smoothstep(.15,.9,tip)*(.35+.65*d)+mix(.32,1.,body)*tint*level*pow(1.-nv,3.2)*.055*tip;
    #else
      c+=body*tint*level*pow(1.-nv,3.)*.05;
      #ifdef LEATHER
        c+=level*.16*pow(sat(dot(n,normalize(key+eye))),26.);
      #endif
    #endif
    gl_FragColor=vec4(c*mix(1.,occlusion,.6)*mix(.78,1.,rootShade),1.);return;
  }
  #endif
'''
S = 'window.Bellweather.soft'
ANIME = 'window.Bellweather.look==="anime"'


def patches(patch):
    for who in ('Odin', 'Solaire'):
        patch(f'name:"{who}",role:', f'soft:1,name:"{who}",role:')
    patch('function Bh(i,t,e){let n=e?.lounge', f'function Bh(i,t,e){{const soft={S}=!!e?.soft&&{ANIME};let n=e?.lounge')
    patch('rig = Bh(view, actor, look)', f'rig = (r => ({S} = false, r))(Bh(view, actor, look))')
    patch('(e?.head??1)*1.07', '(e?.head??1)*(soft?1.06:1.07)')
    patch('a=e?(e.density??(s?.223:1))*.62:.62', 'a=soft?3.2:e?(e.density??(s?.223:1))*.62:.62')
    patch('jt(St(Zt,lt?0:w**3),', 'jt(St(Zt,soft?.22:0,lt?0:w**3),')
    patch(f'if({ANIME})o.ANIME=1;', f'if({ANIME})o[{S}?"SOFT":"ANIME"]=1;')
    # skin and fur
    patch('attribute vec4 pigment;\nvarying vec3 P,N,albedo;', '#ifdef SOFT\n' + WARP + '#endif\nattribute vec4 pigment;\nvarying vec3 P,N,albedo;')
    patch('  #ifdef HEAD\n    float lip=', '  #if defined(SOFT)&&(defined(HEAD)||defined(RIGID)||defined(MOUTH))\n    p=soften(p);\n  #endif\n  #ifdef HEAD\n    float lip=')
    patch('float r=max(fiber.y*length(modelMatrix[0].xyz)*3.4,pitch*.536);', '#ifdef SOFT\n    float r=max(fiber.y,pitch*.40);\n    #else\n    float r=max(fiber.y*length(modelMatrix[0].xyz)*3.4,pitch*.536);\n    #endif\n')
    patch('  #ifdef ANIME\n  {\n    // Colour in clean shapes', COAT + '  #ifdef ANIME\n  {\n    // Colour in clean shapes')
    patch(f'q[D/3]=Math.floor(U*o*W*({ANIME}?.42:1)+r())', f'q[D/3]=Math.floor(U*o*W*({ANIME}&&!{S}?.42:1)+r())')
    patch('if(n==="HEAD"&&p.z>.40&&Re(p.x)<.33&&p.y<-.06)continue}', f'if(n==="HEAD"&&p.z>.40&&Re(p.x)<.33&&p.y<-.06){{if(!{S})continue;d.length*=.34}}}}')
    patch('Math.max(.030,d.length*.80)*(.75+.5*r())', f'({S}?Math.max(.022,d.length*.92)*(.70+.55*r()):Math.max(.030,d.length*.80)*(.75+.5*r()))')
    patch('S[$*3+1]=(.0050+Math.min(.11,d.length)*.115)*(.70+.65*r())', f'S[$*3+1]={S}?(.0012+Math.min(.11,d.length)*.006)*(.75+.5*r()):(.0050+Math.min(.11,d.length)*.115)*(.70+.65*r())')
    patch(f'{ANIME}?[-1,0,0,1,0,0,-.86,.35,0,.86,.35,0,-.45,.72,0,.45,.72,0,0,1,0,.02,1,0]', f'{S}?[-.9,0,0,.9,0,0,-.86,.35,0,.86,.35,0,-.60,.70,0,.60,.70,0,0,1,0,.02,1,0]:{ANIME}?[-1,0,0,1,0,0,-.86,.35,0,.86,.35,0,-.45,.72,0,.45,.72,0,0,1,0,.02,1,0]')
    # eyes and whiskers have shaders of their own
    patch('s=new ge({vertexShader:_b,fragmentShader:wb,uniforms:n,side:sn})', f's=new ge({{vertexShader:_b,fragmentShader:{S}?wb.slice(0,wb.lastIndexOf("void main() {{"))+softEye:wb,uniforms:n,side:sn,defines:{S}?{{SOFT:1}}:{{}}}})')
    patch('function Qp(i,t,e){', 'const softEye=`' + EYE + '`;function Qp(i,t,e){')
    patch('attribute vec3 aperture;\nvarying vec3 point, lid, sight;', '#ifdef SOFT\n' + WARP + '#endif\nattribute vec3 aperture;\nvarying vec3 point, lid, sight;')
    patch('  vec4 world = modelMatrix*vec4(position,1.);\n  sight', '''  vec3 q=position;
  #ifdef SOFT
    q=soften(q)+vec3(0.,0.,.004);
  #endif
  vec4 world = modelMatrix*vec4(q,1.);
  sight''')
    patch('for(let{curve:f,width:u,color:d,opacity:p,segments:x}of e){let m=n.length/3;', f'for(let{{curve:f,width:u,color:d,opacity:p,segments:x}}of e){{if({S}){{let q=f.getPoint(0);if(q.y>.05&&q.z>.2)continue;u*=.55;p*=.8}}let m=n.length/3;')
    patch('      uniform float pixel;\n      attribute vec3 axis;', '      uniform float pixel;\n      #ifdef SOFT\n' + WARP + '      #endif\n      attribute vec3 axis;')
    patch('vec4 mv = modelViewMatrix * vec4(position,1.);\n        vec3 across', '''vec3 q=position;
        #ifdef SOFT
          q=soften(q);
        #endif
        vec4 mv = modelViewMatrix * vec4(q,1.);
        vec3 across''')
    patch('fragmentShader:"varying vec4 color; void main(){gl_FragColor = color;}",transparent:!0', f'fragmentShader:"varying vec4 color; void main(){{gl_FragColor = color;}}",defines:{S}?{{SOFT:1}}:{{}},transparent:!0')
