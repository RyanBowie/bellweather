// A small, four-pointed light suspended in the lane. It faces the camera so it
// can't disappear edge-on like the loose flakes on the ground.
function star(E, view) {
  const quad = new E.Geometry();
  quad.setAttribute('position', new E.Attribute(new Float32Array([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const material = new E.Shader({
    transparent: true, depthWrite: false, uniforms: { clock: view.u.clock },
    vertexShader: `varying vec2 v;
      void main() {
        v = position.xy;
        vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.);
        p.xy += v * .53 * length(modelMatrix[0].xyz) * clamp(.23 * -p.z + .25, .42, 1.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec2 v;
      uniform float clock;
      void main() {
        float r = length(v), pulse = .5 + .5 * sin(clock * 2.8);
        float angle = atan(v.y, v.x) - clock * .46;
        float ring = 1. - smoothstep(.012, .036, abs(r - .62 - .025 * pulse));
        ring *= smoothstep(.10, .34, abs(sin(2. * angle)));
        vec2 p = abs(v * vec2(1.18, 1.));
        float d = p.x + p.y + 5. * p.x * p.y;
        float a = 1. - smoothstep(.49, .52, d);
        vec3 gold = mix(vec3(1.7,.47,.05), vec3(2.,1.22,.26), step(p.y, p.x));
        gold = mix(gold, vec3(2.,1.9,1.25), 1. - smoothstep(.18,.29,d));
        gold = mix(gold, vec3(1.8,1.5,.78), smoothstep(.4,.46,d));
        vec3 air = mix(vec3(.015,.21,.27), vec3(.48,1.9,1.65), ring);
        float glow = exp(-4.8*r*r) + .3 * exp(-42.*(r-.58)*(r-.58));
        gl_FragColor = vec4(mix(air, gold, a), max(a, max(ring, glow * ( .76 + .16 * pulse))));
      }`
  });
  return () => {
    const m = new E.Mesh(quad, material);
    m.layers.set(1);
    m.renderOrder = 7;
    m.visible = false;
    view.scene.add(m);
    return m;
  };
}

export function lostScales(E, view, ch) {
  const make = star(E, view);
  const all = [6.8, 12.4, 18, 23.6].map((s, i) => ({ s, i, mesh: make() }));
  const Q = { all, count: 0 };
  const trail = ch.trail;
  let hud, chase;
  function progress() {
    const complete = Q.count === all.length;
    hud.querySelector('span').textContent = complete ? 'Ember’s light restored' : chase ? (Q.count ? 'Chase the lights' : 'Walk to the first light') : 'Walk through the lights';
    hud.querySelector('b').textContent = Q.count + ' / ' + all.length;
    const lights = hud.querySelectorAll('i');
    for (const o of all) lights[o.i].className = o.i < Q.count ? 'found' : o.i === Q.count ? 'next' : '';
    if (!complete) all[Q.count].mesh.visible = true;
  }
  Q.start = g => {
    chase = !!g.preview;
    if (chase) {
      for (const o of all) o.u = [0, .44, -.65, .52][o.i];
    }
    hud = document.getElementById('hud');
    hud.innerHTML = '<span></span>' + '<i aria-hidden="true">✦</i>'.repeat(all.length) + '<b></b>';
    hud.setAttribute('role', 'status');
    hud.hidden = false;
    g.pip.light = .55;
    trail.reach.value = all[0].s;
    progress();
  };
  function take(g, o) {
    o.got = g.t;
    o.from = o.mesh.position.clone();
    Q.count++;
    g.pip.light = .55 + .45 * Q.count / all.length;
    g.pip.sparkle = 3;
    const hz = 523 * 2 ** ([0, 4, 7, 12][o.i] / 12);
    g.sound.tone(hz, { d: 1.3, g: .040, wet: 1.2 });
    g.sound.tone(hz * 2, { t: .06, d: .9, g: .016, wet: 1.4 });
    progress();
  }
  Q.catch = take;
  Q.update = (t, dt, fx, g) => {
    const next = all[Q.count];
    const reach = next ? next.s : ch.end + 3;
    trail.reach.value = Math.min(reach, trail.reach.value + dt * 9);
    if (!next && !hud.hidden && t - all.at(-1).got > 1.65) hud.hidden = true;
    for (const o of all) {
      if (!o.mesh.visible) continue;
      const m = o.mesh.position;
      if (o.got !== undefined) {
        const k = Math.min(1, (t - o.got) / .65), e = k * k * (3 - 2 * k);
        m.copy(o.from).lerp(g.pip.pos, e);
        m.y += .23 * Math.sin(k * Math.PI);
        o.mesh.scale.setScalar(1 - .92 * e);
        o.mesh.visible = k < 1;
        fx.dot(m.x, m.y, m.z, .27, 0xffc050, .6 * (1 - k), 0);
        continue;
      }
      if (o !== next) continue;
      if (g.preview && o.i > 0) {
        const p = ch.place(o.s, o.u);
        m.set(p.x, .48 + .055 * Math.sin(3 * t) + (o.bounce || 0), p.z);
        continue;
      }
      // The whole cross-section of the street counts, even on a running jump.
      // Draw the light into Bramble's line as he nears it, then home to Ember.
      const distance = o.s - g.s, pull = Math.max(0, Math.min(1, (4.5 - distance) / 3.4));
      const p = ch.place(o.s, g.u * pull);
      m.set(p.x, .46 + .04 * Math.sin(t * 2.7) + pull * g.fy, p.z);
      fx.dot(m.x, .045, m.z, .92, 0x73ffef, .28, 0);
      for (let i = 0; i < 5; i++) {
        const k = (t * .48 + i / 5) % 1, a = i * 4 + t * 1.4;
        fx.dot(m.x + .17 * Math.cos(a), m.y - .39 + k * .72, m.z + .17 * Math.sin(a), .025, 0xffe7a8, Math.sin(k * Math.PI), 0);
      }
      if (g.control && distance <= 1.15) take(g, o);
    }
  };
  return Q;
}
