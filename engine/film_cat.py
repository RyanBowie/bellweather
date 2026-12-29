"""Bramble as he is in the films: round head, small muzzle, short thick legs, clean ginger stripes.

A new skin over the original movement. The walk, the sit, the curl, the blink and the head turns are untouched.
On when Bellweather.film is set before the engine opens.
"""

COAT = r'''
  #ifdef TOON
  {
    vec3 q=rest;float ax=abs(q.x),sx=sign(q.x);
    #define E(x,w) smoothstep(-(w),(w),x)
    float wob=.020*sin(q.y*17.+q.z*9.)+.014*sin(q.x*23.-q.y*13.),brush=sin(q.x*31.+q.z*17.+sin(q.y*9.)*2.)*sin(q.y*27.-q.z*21.);
    vec3 GINGER=vec3(.80,.345,.105),STRIPE=vec3(.545,.150,.030),CREAM=vec3(.96,.83,.66),PINK=vec3(.86,.36,.29);
    vec3 a=GINGER;float s=0.,white=0.,glow=0.;
    #if TOON==1
      // Face: a white blaze and muzzle, three bars over the brow, two on each cheek.
      white=E(.085+.50*max(0.,-.06-q.y)-ax+wob*.4,.02)*E(q.z-.05,.05)*E(.30-q.y,.05);
      white=max(white,E(.40-length(vec2(ax*.92,(q.y+.36)*1.15))+wob*.5,.02)*E(q.z-.02,.06));white=max(white,E(-.46-q.y+wob,.03));
      float top=E(q.y-.34-.10*ax,.03);
      s=max(s,top*E(.034-abs(ax-.0),.012)*E(.86-q.y,.05)*step(q.z,.9));
      s=max(s,top*E(.036-abs(ax-.150-.10*(q.y-.4)),.012));s=max(s,E(q.y-.44-.05*ax,.03)*E(.036-abs(ax-.315-.16*(q.y-.45)),.012));
      float side=E(ax-.56,.03);s=max(s,side*E(.034-abs(q.y-.02-.16*(ax-.6)+wob*.5),.012)*E(.55-q.z,.3));s=max(s,side*E(.034-abs(q.y+.17-.10*(ax-.6)+wob*.5),.012));
      s=max(s,E(-.18-q.z,.05)*E(sin(q.y*13.+wob*20.)-.35,.15)*E(q.y+.30,.05));
    #elif TOON==2
      // Back and sides: soft bars that taper as they come down. Chest and belly white.
      float bar=sin(q.z*10.4+.7+.55*sin(q.y*2.4)+wob*7.),down=smoothstep(1.05,2.0,q.y);
      s=E(bar-mix(.95,.42,down),.10)*E(q.y-1.16+wob,.05)*E(.74-q.z,.08)*E(q.z+.78,.12);s=max(s,E(.050-ax+wob*.3,.02)*E(q.y-1.95,.05)*E(.75-q.z,.1));
      white=max(E(1.10-q.y+.30*max(0.,q.z)+wob,.04),E(q.z-.56-.80*max(0.,ax-.17)-.10*(1.8-q.y)+wob,.03)*E(2.35-q.y,.05));
    #elif TOON==3
      // Legs: two or three bars, and white socks.
      float y=q.y;s=E(sin(y*13.5+1.1+wob*9.)-.42,.14)*E(y-.56,.04)*E(1.62-y,.1);white=E(.44+.03*sin(q.x*30.)-y,.025);
      if(y<.13)s=0.;
    #elif TOON==4
      s=E(sin(q.z*7.4+.4)-.25,.14)*E(2.46-q.z,.04);white=E(q.z-2.52+wob,.03);
    #elif TOON==5
      a=mix(GINGER*.92,PINK*1.02,inner);
    #elif TOON==6
      a=vec3(.62,.030,.026)*(1.+.10*sin(q.x*9.+q.y*14.)*sin(q.z*11.));
    #elif TOON==7
      a=vec3(1.,.97,.90);
    #endif
    a=mix(a,STRIPE,s*(1.-white)*.92);a=mix(a,CREAM,white);a*=1.+.035*brush;
    #if TOON==1
      if(q.z>.18){
        // Rosy cheeks and nose; a small w of a mouth, that opens when he meows.
        a=mix(a,PINK,.24*exp(-dot(vec2(ax-.50,q.y+.15)*vec2(7.,9.),vec2(ax-.50,q.y+.15)*vec2(7.,9.))));
        vec2 f=vec2(q.x,q.y+.155);float nose=max(abs(f.x)*1.05+max(0.,-f.y)*1.25-.066,abs(f.y)-.040);a=mix(a,vec3(.80,.21,.17),E(-nose,.008));a=mix(a,vec3(1.,.62,.52),E(.010-length((f-vec2(-.018,.018))*vec2(.8,1.5)),.008)*.8);
        float open=gape,m=1e3;m=min(m,max(abs(f.x)-.007,abs(f.y+.075)-.030));
        vec2 w=vec2(abs(f.x)-.062,f.y+.100);m=min(m,max(abs(length(w)-.062)-.0075,w.y));
        a=mix(a,vec3(.20,.045,.035),E(-m,.006)*.95);
        vec2 o=vec2(f.x,f.y+.130+.085*open)/vec2(.085,.012+.105*open);float mouth=1.-length(o);if(open>.02){a=mix(a,vec3(.16,.020,.022),E(mouth,.05));a=mix(a,vec3(.80,.24,.22),E(mouth,.05)*E(.45-length((o+vec2(0.,.62))*vec2(.9,1.)),.08));}
        // Whisker dots.
        for(int i=0;i<3;i++){float k=float(i);a=mix(a,STRIPE*1.1,.55*E(.010-length(vec2(ax-.165-.045*mod(k,2.),q.y+.235+.045*(k-1.))),.005));}
        // Eyes: green, deep at the top, a tall soft pupil, two sparks, and one drawn line for the lid.
        vec2 e=vec2(ax-.345,q.y-.045);e.x+=.10*e.y;vec2 R=vec2(.150,.178);float lid=mix(1.,-1.25,shutEye),r=length(e/R),inside=1.-r,cover=e.y/R.y-lid*sqrt(max(0.,1.-e.x*e.x/(R.x*R.x)));
        float in_=E(inside,.035);
        vec3 iris=mix(vec3(.30,.50,.09),vec3(.055,.17,.035),smoothstep(-.6,.8,e.y/R.y));iris=mix(iris,vec3(.03,.075,.02),smoothstep(.80,.97,r));
        vec2 l=(e-vec2(gaze.x*sx,gaze.y))/vec2(mix(.050,.098,dilate),.128);iris=mix(iris,vec3(.012,.012,.014),E(1.-length(l),.07));
        vec2 h=vec2(q.x*1.-sx*.345+.040,q.y-.115);float spark=E(.036-length(h*vec2(1.,.9)),.007)+.75*E(.016-length(h-vec2(.082,-.125)),.006);iris=mix(iris,vec3(1.),min(1.,spark));glow=min(1.,spark);
        float shown=in_*E(-cover,.05);a=mix(a,iris,shown);
        float line=E(.075-abs(r-1.0),.03)*E(e.y/R.y-mix(.02,-2.,step(.5,shutEye))*1.,.10);line*=1.-shutEye;
        float shut=E(.016-abs(e.y+.035-.055*(1.-pow(e.x/R.x,2.))*-1.-.055),.007)*E(R.x-abs(e.x),.01)*smoothstep(.75,.95,shutEye);
        float edge=in_*E(.10-abs(cover),.05)*step(.02,shutEye)*(1.-smoothstep(.85,.95,shutEye));
        a=mix(a,vec3(.075,.022,.014),max(max(line,shut),edge));glow=max(glow,.18)*shown;
      }
    #endif
    float level=dot(hemi*.55+lamps(light)*.42+mix(vec3(2.41,1.51,.842),vec3(.36,.574,1.21),festival)*.42*mix(.5,1.,k),vec3(.3,.5,.2));
    vec3 tint=hemi*.55+lamps(light)*.42+vec3(.05);tint=mix(vec3(1.),tint/dot(tint,vec3(.3,.5,.2)),.30);
    vec3 key=normalize(vec3(.12,.85,.10)+lampward*1.1+sun*.5);float t=dot(n,key)+.02*brush,lit=smoothstep(-.20,.16,t);
    float edge=smoothstep(.30,.62,pow(1.-sat(dot(n,eye)),1.6))*smoothstep(-.2,.3,t);
    vec3 c=a*tint*level*1.42*mix(mix(vec3(.64,.47,.52),vec3(.60,.56,.72),white),vec3(1.03,1.,.95),lit);c+=edge*level*a*.42+glow*level*.35*a;
    gl_FragColor=vec4(c*mix(1.,occlusion,.55),1.);return;
  }
  #endif
'''

SKIN = r'''
// The film cat's shapes, in the engine's own units, hung on the original joints.
const filmCat = (() => {
  const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mixn = (a, b, k) => a + (b - a) * k, blob = Xa;
  const melt = (...a) => a.reduce((p, [d, k]) => p === null ? d : Zr(p, d, k), null);
  const skull = (x, y, z) => { const X = Math.abs(x); return melt([blob(x, y - .16, z + .02, .80, .665, .69)], [blob(X - .37, y + .13, z - .18, .40, .36, .46), .22], [blob(X - .105, y + .235, z - .57, .165, .125, .155), .12], [blob(x, y + .33, z - .50, .15, .10, .15), .10]); };
  const LONG = .80, trunk = (x, y, z0, z = z0 / LONG) => melt([blob(x, y - 1.50, z + .10, .70, .68, 1.18)], [blob(x, y - 1.50, z + .66, .74, .73, .72), .25], [blob(x, y - 1.66, z - .74, .56, .70, .52), .25], [blob(x, y - 2.06, z - .98, .40, .46, .36), .25]);
  const dressed = (g, toon) => { g.userData.toon = toon; const n = g.attributes.position.count, p = new Float32Array(n * 4).fill(1); g.setAttribute('pigment', new an(p, 4)); return g; };
  let head = null;
  const uniforms = { shutEye: { value: 0 }, dilate: { value: .4 }, gaze: { value: new De() } };
  return { uniforms,
    part(at, g, V, kind, name) {
      const U = { ...V, ...uniforms };
      if (name === 'HEAD') { Y0(at, dressed(ah(skull, [-1.0, -.72, -.86], [1.0, .98, .92], .040), 1), U, 'RIGID', 'BASE'); return; }
      if (name === 'BODY') { Y0(at, dressed(ah(trunk, [-.86, .66, -1.3], [.86, 2.7, 1.3], .050), 2), U, 'BODY', 'BASE'); return; }
      if (/Ear$/.test(name)) {
        const s = name === 'leftEar' ? -1 : 1, inner = [], e = Xi(40, 22, (u, v) => { const a = u * 2 * Math.PI, w = Math.pow(1 - v, .80) * (1 - .10 * v), front = Math.cos(a) > 0, x = Math.sin(a) * .315 * w, dish = front ? -.10 * Math.pow(Math.max(0, Math.cos(a)), .7) * Math.sin(Math.PI * Math.min(1, v * 1.02)) : 0; return $e(x + s * .13 * v, .56 * v - .10 * (1 - v), Math.cos(a) * (front ? .11 : .24) * w + dish * w - .10 * v); }, !1, !0);
        const p = e.attributes.position, uv = e.attributes.uv; for (let i = 0; i < p.count; i++) { const a = uv.getX(i) * 2 * Math.PI, v = uv.getY(i); inner.push(S(.30, .62, Math.cos(a)) * S(.93, .78, v)); } e.setAttribute('pink', new an(new Float32Array(inner), 1)); at.position.set(s * .47, .60, -.02); at.userData.film = s; Y0(at, dressed(e, 5), U, 'RIGID', 'BASE'); return; }
      if (name === 'tail') { const G = Xi(22, 80, (u, v) => { const a = u * 2 * Math.PI, r = (.150 + .035 * S(.2, .9, v)) * Math.sqrt(Math.max(.001, 1 - S(.90, 1, v) ** 2)); return $e(Math.cos(a) * r, Math.sin(a) * r, v * 3.07); }, !1, !0); Y0(at, dressed(G, 4), U, 'FLEX', 'BASE'); return; }
      // Legs keep their joints and gain some flesh; the paws are round.
      const p = g.attributes.position, uv = g.attributes.uv, c = p.count, rear = name === 'back', side = p.getX(0) < 0 ? -1 : 1;
      for (let i = 0; i < c; i++) { const h = uv.getY(i) * 14, k = Math.min(13, Math.floor(h)), f = h - k, B = V.rest_, cx = mixn(B[k].x, B[k + 1].x, f), cz = mixn(B[k].z, B[k + 1].z, f), y = mixn(B[k].y, B[k + 1].y, f), a = uv.getX(i) * 2 * Math.PI, paw = S(.36, .14, y), up = S(.75, 1.5, y), end = Math.sqrt(Math.max(0, 1 - (1 - S(-.02, .13, y)) ** 2)), cap = Math.sqrt(Math.max(0, 1 - S(1.75, 2.17, y) ** 2)), rx = (mixn(.185, .225, paw) + (rear ? .13 : .04) * up) * end * cap, rz = (mixn(.185, .275, paw) + (rear ? .22 : .08) * up) * end * cap, toe = paw * .012 * Math.max(0, Math.cos(a)) * Math.abs(Math.cos(a * 5)); p.setXYZ(i, cx + Math.sin(a) * rx, y, cz * (1 - paw) + .07 * paw + Math.cos(a) * rz - toe); }
      p.needsUpdate = !0; g.computeVertexNormals(); { const N = g.attributes.normal, nx = 35, ny = N.count / nx; for (let j = 0; j < ny; j++) { const a = j * nx, b = a + nx - 1, v = $e().fromBufferAttribute(N, a).add($e().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } } Y0(at, dressed(g, 3), U, 'FLEX', 'BASE');
    },
    eye(s) { return (shut, x, y, d) => { uniforms.shutEye.value = Math.min(1, shut); uniforms.gaze.value.set(x, y); uniforms.dilate.value = Math.min(1, Math.max(0, (d - .2) * 1.4)); }; },
    whiskers(at, V) { const g = new wn(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const y0 = -.215 - .045 * i, D = [.10, .0, -.10][i], P = v => $e(s * (.30 + .74 * v), y0 + D * v + .06 * Math.sin(v * 2.6), .60 - .30 * v * v), G = Xi(5, 12, (u, v) => { const a = u * 2 * Math.PI, q = P(v), r = .0085 * (1 - .8 * v); q.y += Math.cos(a) * r; q.z += Math.sin(a) * r; return q; }, !1, !0); Y0(g, dressed(G, 7), { ...V, ...uniforms }, 'RIGID', 'FINE'); } at.add(g); return g; },
    // A soft red scarf: one fat fold round the neck, a point at the front, and two short ends behind.
    scarf(V) {
      const U = { ...V, ...uniforms }, c = new wn(), tails = [], fold = (x, y, z) => { const Y = y - 2.02, Z = z - .86, t = .30, yy = Y * Math.cos(t) + Z * Math.sin(t), zz = Z * Math.cos(t) - Y * Math.sin(t), a = Math.atan2(x, zz), r = Math.hypot(x / 1.05, zz), w = .155 + .030 * Math.sin(a * 3 + 1) + .012 * Math.sin(a * 11 + yy * 24); return Math.hypot((r - .50) * 1.0, (yy + .03 * Math.sin(a * 2)) / 1.30) - w; };
      Y0(c, dressed(ah(fold, [-.95, 1.45, -.06], [.95, 2.62, 1.74], .042), 6), U, 'RIGID', 'BASE');
      const flap = (len, wd) => Xi(18, 16, (u, v) => { const a = u * 2 * Math.PI, w = wd * Math.sin(Math.PI * Math.min(1, .16 + .84 * v)) * (1 - .12 * v); return $e(-Math.sin(a) * w, -len * v, Math.cos(a) * .045 * (1 - .4 * v) + .04 * Math.sin(v * 3)); }, !1, !0);
      const front = new wn(); front.position.set(0, 1.90, 1.40); front.rotation.x = -.16; Y0(front, dressed(flap(.40, .155), 6), U, 'RIGID', 'BASE'); c.add(front);
      const knot = new wn(); knot.position.set(-.50, 2.20, .46); Y0(knot, dressed(ah((x, y, z) => blob(x, y, z, .125, .115, .115), [-.2, -.2, -.2], [.2, .2, .2], .035), 6), U, 'RIGID', 'BASE'); c.add(knot);
      for (let i = 0; i < 2; i++) { const p = new wn(); p.position.set(-.52, 2.22, .44); Y0(p, dressed(flap([.52, .42][i], .13), 6), U, 'RIGID', 'BASE'); c.add(p); tails.push(p); } // It goes where the neck goes, so it still shows when he sits up.
      return { collar: c, tails, follow(head, body) { c.position.set(head.position.x, head.position.y - 2.34 - .02, head.position.z - 1.16 + .30 * Math.max(0, -body.rotation.x)); c.rotation.set(0, 0, 0); } }; } };
})();
'''


def patches(patch):
    f = 'window.Bellweather.film&&!e'
    patch('// The Blender sculpt, laid over each part of the rig', SKIN + '// The Blender sculpt, laid over each part of the rig')
    patch('if(window.Bellweather.look==="anime")o.ANIME=1;if(e.bend)', 'if(window.Bellweather.look==="anime")o.ANIME=1;if(t.userData.toon)o.TOON=t.userData.toon;if(e.bend)')
    patch('attribute vec4 pigment;\nvarying vec3 P,N,albedo;', 'attribute vec4 pigment;\n#ifdef TOON\nvarying vec3 rest;varying float inner;\n#if TOON==5\nattribute float pink;\n#endif\n#endif\nvarying vec3 P,N,albedo;')
    patch('    p=position;\n    n=normal;\n    u=uv.y;', '    p=position;\n    n=normal;\n    u=uv.y;\n    #ifdef TOON\n      rest=position;inner=0.;\n      #if TOON==5\n        inner=pink;\n      #endif\n    #endif')
    patch('uniform float footing,hero;\nvoid main(){', 'uniform float footing,hero;\n#ifdef TOON\nvarying vec3 rest;varying float inner;uniform float shutEye,dilate,gape;uniform vec2 gaze;\n#endif\nvoid main(){')
    patch('    {float l=dot(albedo*albedo,vec3(.3,.55,.15));', '    #ifdef TOON\n    {vec4 li=radiance(P);float lv=dot(vec3(.3,.34,.42)*.5+lamps(li)*.42,vec3(.3,.5,.2));gl_FragColor=vec4((TOON==6?vec3(.16,.010,.010):vec3(.22,.062,.018))*lv*(1.-.96*gloom.w),1.);return;}\n    #endif\n    {float l=dot(albedo*albedo,vec3(.3,.55,.15));')
    patch('.95/length(modelMatrix[0].xyz),.007,.040);', '.95/length(modelMatrix[0].xyz),.007,.040)\n    #ifdef TOON\n      *.62\n    #endif\n    ;')
    patch('  #ifdef ANIME\n  {\n    // Colour in clean shapes', COAT + '  #ifdef ANIME\n  {\n    // Colour in clean shapes')
    # Each part of him goes to the new skin instead of the old one.
    patch('function v(ct,gt,V,rt,lt,I,N,ft=rt){', f'function v(ct,gt,V,rt,lt,I,N,ft=rt){{if({f}){{filmCat.part(ct,gt,V,rt,ft);return}}')
    patch('{...h,joints:{value:V},bend:{value:rt}},"FLEX",tm', '{...h,joints:{value:V},bend:{value:rt},rest_:I},"FLEX",tm')
    patch('Up(gt,h,ct),{s:ct', f'{f}||Up(gt,h,ct),{{s:ct')
    patch('aim:Qp(l,ct,', f'aim:{f}?filmCat.eye(ct):Qp(l,ct,')
    patch('Jp(l,h,e?.nose);let g=Yp(l,h),y=Gp(l,h);', f'{f}||Jp(l,h,e?.nose);let g={f}?()=>{{}}:Yp(l,h),y={f}?filmCat.whiskers(l,h):Gp(l,h);')
    patch('null:jb(i.material,e?.scarf);', f'null:{f}?filmCat.scarf(h):jb(i.material,e?.scarf);')
    # His feet and head sit closer together to match.
    patch('en=Ee?-1:1,di=en*.878', f'en=Ee?-1:1,di=en*({f}?.70:.878)')
    patch('l.position.set(0,2.382,1.38)', f'l.position.set(0,{f}?2.34:2.382,{f}?1.16:1.38)')
    patch('mt[0].set(0,1.743,-1.051)', f'mt[0].set(0,{f}?1.80:1.743,{f}?-.90:-1.051)')
    patch('q&&c.add(q.collar);', f'q&&({f}?r:c).add(q.collar);')
    patch('Wt.position.copy(zt).multiplyScalar(.183);', f'if(!({f}))Wt.position.copy(zt).multiplyScalar(.183);')
    patch('ft&&(zt.set(0,0,0),l.position.set(.193', 'q?.follow?.(l,c),ft&&(zt.set(0,0,0),l.position.set(.193')
    # Shorter in the leg, except when he is lying down.
    patch('+(lt?.rise??0),Jt=', f'+(lt?.rise??0)-({f}?.20*(1-w)*(1-ot)*(1-(lt?.sit??0)*.5):0),Jt=')
