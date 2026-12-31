"""First person: the parts of Bramble that would crowd his own eyes melt away before they get there."""


def patches(patch):
    patch('uniform float footing,hero;\nvoid main(){', '''uniform float footing,hero;
void main(){
  #ifndef PAW_VIEW
  if(hero>.5&&hero<1.5&&!isOrthographic){float near=distance(cameraPosition,P);if(near<.47&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.33,.47,near))discard;}
  #endif
''')
    # Close-up silhouette of the cream mittens. Apply to both skin and groom.
    patch('  #ifdef BODY\n    p+=nape', '''  #ifdef PAW_VIEW
    float dx=abs(p.x)-.259;
    float pad=1.-smoothstep(.19,.38,p.y);
    p.x+=sign(p.x)*dx*pad*.26;
    p.z-=max(0.,p.z-.286)*pad*.62;
    p.z+=.019*pad*smoothstep(.10,.23,p.z)*(1.-smoothstep(.092,.17,abs(dx)));
  #endif
  #ifdef BODY
    p+=nape''')
    # Solve only the two controlled front legs. The original bend, fur, shadow
    # and snow routines read the same joint matrices and contact positions.
    patch('let{rear:Ee,s:xe,joints:Sn}=jt,en=Ee?-1:1',
          'if(!jt.rear&&lt?.foreleg){lt.foreleg(Wt,jt,r,i.u.paws.value[Wt]);continue}let{rear:Ee,s:xe,joints:Sn}=jt,en=Ee?-1:1')
    # Glows sit in front of the ground they light, so it never slices them in half.
    patch('gl_Position=projectionMatrix*c;\n        gl_PointSize=clamp(params.x*height', """gl_Position=projectionMatrix*c;
        if(style<.5){vec4 q=projectionMatrix*vec4(c.xy,c.z+min(d*.5,min(1.6,params.x*1.6)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}
        gl_PointSize=clamp(params.x*height""")
    # There are no bells in this story any more: the shrine gates carry a fish.
    patch('16763760,dt.wind,.828)', '16763760,dt.fish,.828)', 1)
