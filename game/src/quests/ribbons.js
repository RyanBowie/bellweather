// Solaire's ribbons, hung where a paw can reach them. Try them on. One of them is right.
export function ribbonStall(E, view, kit, list) {
  const g = list.map((o, i) => { const n = 26, geo = new E.Geometry(), P = [], N = [], I = []; for (let j = 0; j <= n; j++) for (const s of [-1, 1]) { P.push(s * .045, -j / n * o.len, 0); N.push(0, 0, 1); } for (let j = 0; j < n; j++) I.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2); geo.setAttribute('position', new E.Attribute(new Float32Array(P), 3)); geo.setAttribute('normal', new E.Attribute(new Float32Array(N), 3)); geo.setIndex(I); const u = { swing: { value: 0 }, dye: { value: E.vec(...o.dye) }, lit: { value: 0 }, id: { value: i } }, m = new E.Mesh(geo, new E.Shader({ uniforms: { ...view.u, ...u }, side: E.bothSides, vertexShader: `uniform float clock,swing,id;varying vec3 P;varying vec2 q;void main(){vec3 p=position;float k=-p.y/${o.len.toFixed(2)};float a=clock*1.1+id*1.7,tw=k*2.4+.5*sin(a*.7)+swing*2.*k;p=vec3(p.x*cos(tw),p.y,p.x*sin(tw));p.x+=k*k*(.05*sin(a)+swing*.28*sin(clock*7.));p.z+=k*k*(.05*cos(a*.8)+swing*.38);q=vec2(position.x/.045,k);P=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`, fragmentShader: `${E.common}uniform vec3 dye;uniform float lit;varying vec3 P;varying vec2 q;void main(){vec3 n=normalize(cross(dFdx(P),dFdy(P))),v=normalize(cameraPosition-P);float d=abs(dot(n,v)),s=pow(abs(dot(n,normalize(v+vec3(.2,.9,.2)))),12.);vec3 c=dye*(.35+.8*d)+vec3(1.,.8,.55)*s*.35;c*=1.+.35*smoothstep(.80,.92,abs(q.x));c+=dye*lit*.9;if(q.y>.985-.05*abs(q.x))discard;gl_FragColor=vec4(haze(c,P),1.);}` })); m.layers.set(1); m.frustumCulled = false; m.position.set(o.x, o.y, o.z); m.rotation.y = o.turn || 0; view.scene.add(m); return { ...o, mesh: m, u, swing: 0 }; });
  const Q = { list: g, tried: 0, chosen: false, goal: () => { const o = g.find(o => o.right) ; return { x: o.x, y: 0, z: o.z }; }, show: on => g.forEach(o => { o.mesh.visible = on && !(o.right && Q.chosen); }), update(t, dt) { for (const o of g) { o.swing *= Math.exp(-dt * 1.7); o.u.swing.value = o.swing;
        const sign = o.name === 'red' || o.name === 'blue' ? -1 : 1;
        o.mesh.rotation.z += ((Q.parted ? sign * .72 : 0) - o.mesh.rotation.z) * Math.min(1, dt * 5); o.u.lit.value += ((o.right || o === Q.focus ? .7 : 0) - o.u.lit.value) * Math.min(1, dt * 3); } } };
  Q.play = async (game, say) => {
    const guide = game.ch.guide, choices = document.createElement('div');
    choices.id = 'ribbon-choices';
    document.body.append(choices);
    guide.objective('A ribbon for Ember', game.touch ? 'Try the colours, then choose gold' : 'Browse with ← →, then pull gold');
    Q.busy = true;
    let lastLook = game.look.x;
    let chosen = null, focus = g.findIndex(o => o.right), held = false, waiting = false;
    const choose = index => {
      if (!waiting || game.ui.open) return;
      waiting = false;
      chosen = g[index];
      focus = index;
      guide.hide();
      chosen.swing = 1.2;
      game.sound.hiss({ d: .22, f: 2600, q: .5, g: .03 });
    };
    const buttons = g.map((o, i) => {
      const b = document.createElement('button');
      b.textContent = o.name[0].toUpperCase() + o.name.slice(1);
      b.style.setProperty('--silk', ['#f76a53','#67adff','#ffbf46','#81d697','#d596e8'][i]);
      b.onclick = () => choose(i);
      choices.append(b);
      return b;
    });
    Q.steer = (player, input) => {
      const side = Math.abs(input.x) > .3 ? Math.sign(input.x) : 0;
      if (side && !held && waiting) {
        focus = (focus + side + g.length) % g.length;
        player.look.x = Math.atan2(player.u - g[focus].x, player.hero.pos.z - g[focus].z);
      } else if (waiting && Math.abs(player.look.x - lastLook) > .001) {
        player.look.x = Math.min(2.3, Math.max(.84, player.look.x));
        const z = player.hero.pos.z - (player.u - g[0].x) / Math.tan(player.look.x);
        focus = g.reduce((closest, o, i) => Math.abs(o.z - z) < Math.abs(g[closest].z - z) ? i : closest, focus);
      }
      lastLook = player.look.x;
      held = !!side;
      input.x = input.y = 0;
      if (!waiting) return;
      const o = Q.focus = g[focus];
      guide.show({ x: o.x, y: o.y - o.len * .72, z: o.z }, 'Pull ' + o.name, () => choose(focus));
      buttons.forEach((b, i) => b.classList.toggle('selected', focus === i));
    };
    game.vel = null;
    while (!Q.chosen) {
      chosen = null;
      waiting = true;
      choices.hidden = false;
      await game.until(() => chosen);
      choices.hidden = true;
      Q.tried++;
      Q.chosen = chosen.right;
      if (!chosen.told) { chosen.told = true; await say(chosen); }
      focus = g.findIndex(o => o.right);
      game.look.x = lastLook = Math.PI / 2;
    }
    delete Q.steer;
    choices.remove();
    guide.clear();
    Q.busy = false;
  };
  return Q;
}
