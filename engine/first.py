"""First person: the parts of Bramble that would crowd his own eyes melt away before they get there."""


def patches(patch):
    patch('uniform float footing,hero;\nvoid main(){', '''uniform float footing,hero;
void main(){
  if(hero>.5&&hero<1.5&&!isOrthographic){float near=distance(cameraPosition,P);if(near<.47&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.33,.47,near))discard;}''')
