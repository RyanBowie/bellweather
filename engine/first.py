"""First person: the parts of Bramble that would crowd his own eyes melt away before they get there."""


def patches(patch):
    patch('uniform float footing,hero;\nvoid main(){', '''uniform float footing,hero;
void main(){
  if(hero>.5&&hero<1.5&&!isOrthographic){float near=distance(cameraPosition,P);if(near<.47&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.33,.47,near))discard;}''')
    # Glows sit in front of the ground they light, so it never slices them in half.
    patch('gl_Position=projectionMatrix*c;\n        gl_PointSize=clamp(params.x*height', """gl_Position=projectionMatrix*c;
        if(style<.5){vec4 q=projectionMatrix*vec4(c.xy,c.z+min(d*.5,min(1.6,params.x*1.6)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}
        gl_PointSize=clamp(params.x*height""")
    # There are no bells in this story any more: the shrine gates carry a fish.
    patch('16763760,dt.wind,.828)', '16763760,dt.fish,.828)', 1)
