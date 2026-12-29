// Loads the original Bellweather engine and gives the story a few simple handles on it.
export function loadEngine() {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'engine.js'; s.onload = () => window.Bellweather ? ok(window.Bellweather) : no(new Error('The game file is incomplete')); s.onerror = () => no(new Error('The game file could not be loaded')); document.head.append(s); });
}
// Small props built with the original drawing tools, away from the baked street.
export function props(E, view) {
  const loose = () => new E.Shapes({ space: { add: () => ({}), perch() {} }, lights: [], glows: [], petals: [], steam: [], piles: [] });
  const add = pen => { const o = pen.finish(view.material); o.traverse(c => c.layers.set(1)); view.scene.add(o); return o; };
  return { pen: () => new E.Shapes(), loose, add, group: () => { const g = new E.Group(); view.scene.add(g); return g; } };
}
export function makePip(E, view, fx) {
  // The original skyfish, made young: orange back, cream belly, big eyes and no whiskers yet.
  const swap = (text, a, b) => { if (!text.includes(a)) throw new Error('The skyfish has changed'); return text.replace(a, b); };
  const shape = swap(E.fishVertex, 'vec3 q=position;', 'vec3 q=position;rest=position;if(surface.x>2.5&&surface.x<3.5){vec3 e=vec3(.67,.10,.262*sign(position.z));if(length(position-e)<.15)q=e+(position-e)*vec3(1.42,1.42,1.15);}').replace('varying float part;', 'varying float part;varying vec3 rest;');
  const colour = swap(swap(E.fishFragment, 'varying float part;', 'varying float part;varying vec3 rest;'), 'gl_FragColor=vec4(haze(c*1.063,p),1.);', `if(part>3.5&&part<4.5)discard;
  float shade=dot(c,vec3(.3,.5,.2)),edge=pow(1.-abs(dot(normalize(N),eye)),2.);vec2 look=(rest.xy-vec2(.675,.102))/.115;
  if(part>2.5&&part<3.5&&rest.x<.86){
    float r=length(look);c=mix(vec3(.030,.014,.018),vec3(.22,.075,.02),smoothstep(.25,.72,r)*step(look.y,.1));c=mix(c,vec3(1.,.60,.24),smoothstep(.80,.88,r));
    c=mix(c,vec3(1.9,1.75,1.45),smoothstep(.27,.20,length(look-vec2(.24,.32)))+.7*smoothstep(.15,.09,length(look+vec2(.26,.34))));
  }else if(part>2.5){c=vec3(.62,.13,.03);}
  else{
    float back=smoothstep(-.27,.17,rest.y+.05*sin(rest.x*9.));vec3 warm=mix(vec3(1.,.50,.17),vec3(1.,.135,.006),back);
    if(part>1.5)warm=mix(vec3(1.,.15,.01),vec3(1.,.47,.15),smoothstep(.1,1.,st.y));
    c=warm*(.72+.52*shade)+vec3(1.,.40,.08)*edge*.5;c+=vec3(1.,.25,.10)*.18*smoothstep(.13,.03,length(rest.xy-vec2(.52,-.07)))*step(part,1.5);
  }
  gl_FragColor=vec4(haze(c,p),1.);`);
  const mesh = new E.Fish(E.fishShape(false), new E.Shader({ uniforms: view.u, vertexShader: shape, fragmentShader: colour, side: E.bothSides }), 1); mesh.layers.set(1); mesh.frustumCulled = false; view.scene.add(mesh);
  const body = new E.Group(), P = { pos: body.position, yaw: Math.PI, pitch: 0, roll: 0, light: 1, sparkle: 1, visible: true, last: null, carry: 0, dust: [] };
  P.update = (t, dt) => {
    mesh.visible = P.visible; const p = body.position, v = P.last ? Math.hypot(p.x - P.last.x, p.y - P.last.y, p.z - P.last.z) / Math.max(dt, .001) : 0; P.last = p.clone();
    // The skyfish model faces +x; baby Pip is shorter and rounder than his family.
    body.rotation.set(0, P.yaw - Math.PI / 2, P.pitch + .06 * Math.sin(t * 2.4), 'YXZ'); body.rotation.x = P.roll + .05 * Math.sin(t * 1.9); body.scale.set(.150, .176, .182); const y = p.y; p.y += .014 * Math.sin(t * 2.7); body.updateMatrix(); p.y = y; mesh.setMatrixAt(0, body.matrix); mesh.instanceMatrix.needsUpdate = true;
    if (!P.visible) return; const { x, z } = p; fx.dot(x, p.y, z, 1.0, 0xff8a24, .045 * P.light, 0); fx.dot(x, .03, z, 1.0, 0xff8f2e, .12 * P.light * Math.max(0, 1 - p.y * .5), 0);
    P.carry += dt * P.sparkle * (9 + Math.min(70, v * 30)); while (P.carry > 1) { P.carry--; P.dust.push({ x: x + (Math.random() - .5) * .10, y: p.y + (Math.random() - .5) * .1, z: z + (Math.random() - .5) * .1, a: 1, d: .5 + Math.random() * .7 }); }
    P.dust = P.dust.filter(d => { d.a -= dt * d.d; d.y -= dt * .07; if (d.a > 0) fx.dot(d.x, d.y, d.z, .03 + .022 * d.a, 0xffd27a, d.a * .9, 1); return d.a > 0; });
  }; return P;
}
