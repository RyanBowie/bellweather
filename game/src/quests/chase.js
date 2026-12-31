import { playShot } from './play.js';

const mix = (a,b,k) => a + (b-a)*k;
const stride = 1.08;
const course = [
  // distance, landing lane, height, sideways travel
  [3.2,0,0], [5.38,0,.54], [7.55,-1,.87], [9.75,0,1.3],
  [11.9,1,1.68], [14.07,0,1.19,.82], [16.24,-1,.85],
  [18.42,0,.51,1.06], [20.6,0,0]
];

export function landing(i, t) {
  const [s, lane, y, travel = 0] = course[i];
  return { s, y, u: lane * stride + travel * Math.sin(t * 1.55 + i), moving: travel !== 0 };
}

export function jumpTo(i, lane, t) {
  const next = landing(i, t + .64), aim = lane * stride;
  return { ...next, good: Math.abs(next.u - aim) < .56, aim };
}

function cargo(g, index) {
  const p = g.kit.loose(), T = g.E.kit.textures, { y, moving } = landing(index, 0);
  const wood = 0x985334, frame = 0xcf8554, trim = 0xffc960;
  const dye = [0x187778,0xce3f2b,0x24548f][index % 3];
  p.box(0,y*.5,0,1.24,y,1.21,wood,T.boards);
  for (const side of [-1,1]) {
    for (const h of [.07,y-.08]) {
      p.box(0,h,side*.625,1.3,.118,.064,frame,T.wood);
      p.box(side*.625,h,0,.064,.118,1.22,frame,T.wood);
    }
    p.rod([-.55,.09,side*.635],[.55,y-.09,side*.635],.05,frame,T.wood);
    p.box(side*.55,y/2,.647,.095,y,.068,frame,T.wood);
    if (moving) for (const z of [-.5,.5]) p.ball(.54*side,.092,z,.12,.12,.13,0x402530,T.wood,12,6);
  }
  p.box(0,y,0,1.35,.045,1.33,dye,T.cloth);
  p.box(0,y-.14,.68,1.34,.31,.026,dye,T.cloth);
  for (const x of [-.55,.55]) {
    p.box(x,y+.024,0,.034,.01,1.32,trim,0);
    p.box(x,y-.14,.695,.035,.3,.01,trim,0);
    p.rod([x,y-.29,.69],[x,y-.47,.69],.019,trim,0);
  }
  for (const x of [-.17,.17]) p.rod([0,y+.03,-.16],[x,y+.03,.03],.033,0xffdf97,0);
  return g.kit.add(p);
}

export async function marketRun(g) {
  const { ch, sound, fx, pip } = g;
  const cats = ['x','y','z'].map(n => ch.cast[n]);
  for (const c of cats) {
    c.visible = true;
    c.lead = null;
    c.actor.rest = false;
    c.actor.support = null;
  }
  const crates = course.map((_,i) => i > 0 && i < course.length - 1 ? cargo(g,i) : null);
  let index = 0, lane = 0, step = 0, phase = 'aim', threat = 0, landingSpot = null;
  let cameraS = course[0][0], cameraY = 0;
  const shot = () => ({
    eye: [cameraS - 3.28, 0, cameraY + 2.63],
    look: [cameraS + 1.3, 0, cameraY + .35], fov: 53, focus: 4.65
  });
  function steer(n) {
    if (phase === 'aim' && !g.ui.open) lane = Math.max(-1, Math.min(1,lane+n));
  }
  function jump() {
    if (phase !== 'aim' || g.ui.open) return;
    landingSpot = jumpTo(index+1,lane,g.t);
    phase = 'jump';
  }
  const play = playShot(g, shot, (code, down) => {
    if (!down) return;
    if (['KeyA','ArrowLeft'].includes(code)) steer(-1);
    if (['KeyD','ArrowRight'].includes(code)) steer(1);
    if (['Space','A'].includes(code)) jump();
  });
  const { panel } = play;
  panel.innerHTML = '<div class="pursuit"><b>Escape the alley cats</b><span></span><div><i></i></div></div><div class="leaps"><button aria-label="Aim left">â€¹</button><button>Jump</button><button aria-label="Aim right">â€º</button></div>';
  const [status, controls] = panel.children;
  const [label, counter, track] = status.children;
  const [left, launch, right] = controls.children;
  left.onclick = () => steer(-1);
  right.onclick = () => steer(1);
  launch.onclick = jump;
  launch.textContent = g.touch ? 'Jump' : g.padConnected ? 'A · Jump' : 'Space · Jump';
  if (!g.touch) {
    left.textContent = g.padConnected ? 'â€¹' : 'A  â€¹';
    right.textContent = g.padConnected ? 'â€º' : 'â€º  D';
  }
  const pad = i => landing(i, g.t);
  function place(i) {
    const p = pad(i);
    g.s = p.s; g.u = p.u; g.fy = p.y; g.yaw = 0; g.air = false;
    g.act(null);
  }
  place(0);
  g.cut = true;
  g.pipAt = t => {
    const p = pad(Math.min(course.length-1,index+1));
    return { s:p.s+.5, u:p.u, y:p.y+1.09+.13*Math.sin(5*t), near:2, soft:0, look:'cat' };
  };
  function follow(c, s, u, y, dt) {
    const pos = ch.place(s,u,y), a = c.actor;
    const dx = pos.x - a.pos.x, dz = pos.z - a.pos.z;
    const d = Math.min(.16, Math.hypot(dx,dz));
    a.pos.set(pos.x, y, pos.z);
    a.yaw = Math.PI - Math.max(-.74, Math.min(.74, dx * 7));
    a.speed = d / dt;
    a.stride += d / .92;
  }
  g.activity.update = dt => {
    for (let i = 1; i < crates.length-1; i++) {
      const p = pad(i), pos = ch.place(p.s, p.u);
      crates[i].position.set(pos.x, 0, pos.z);
    }
    const here = pad(index);
    if (phase === 'aim') {
      const next = jumpTo(index+1,lane,g.t);
      if (index > 0) threat += dt / (g.prefs.calm ? 10 : 6.8);
      if (threat >= 1) phase = 'caught';
      g.u = here.u;
      g.yaw = Math.atan2(g.u-next.aim, next.s-g.s);
      g.act({ dip:.16, pitch:.06, rise:-.02 });
      const aim = next.moving && lane === 0 ? 'Wait for the cart' : next.u > next.aim ? 'Aim right ›' : '‹ Aim left';
      const title = !next.good ? aim : !index ? 'Jump to Ember' : threat > .76 ? 'They’re catching up!' : next.moving ? 'Jump to the cart!' : 'Escape the alley cats';
      if (label.textContent !== title) label.textContent = title;
      const count = index + ' / ' + (course.length-1);
      if (counter.textContent !== count) counter.textContent = count;
      launch.classList.toggle('clear', next.good);
      const color = next.good ? 0x96fff0 : 0xff9271;
      const at = ch.place(next.s, next.aim);
      for (let j = 0; j < 32; j++) {
        const a = 2*Math.PI*j/32;
        fx.dot(at.x+.27*Math.cos(a),next.y+.095,at.z+.27*Math.sin(a),.062,color,1,0);
      }
      for (let j = 2; j < 14; j++) {
        const k = j/14;
        const p = ch.place(mix(g.s,next.s,k),mix(g.u,next.aim,k));
        fx.dot(p.x,mix(g.fy,next.y,k)+.18+2.9*k*(1-k),p.z,.044,color,.87,0);
      }
    }
    track.firstChild.style.width = Math.min(100,threat*100) + '%';
    controls.hidden = phase !== 'aim';
    const blend = 1-Math.exp(-dt*8);
    cameraS += (g.s-cameraS)*blend;
    cameraY += (here.y-cameraY)*blend;
    const behind = pad(Math.max(0,index-1));
    const k = Math.max(0, Math.min(1, (threat-.6)*2.5));
    const gap = phase === 'jump' ? step : 0;
    const backS = index ? behind.s : course[0][0]-1.82;
    const chase = mix(backS, here.s-.45, Math.max(k,gap));
    follow(cats[0],chase,mix(behind.u,here.u,Math.max(k,gap)),mix(behind.y,here.y,Math.max(k,gap))+2.2*gap*(1-gap),dt);
    for (const i of [1,2]) {
      const side = i===1 ? -1 : 1;
      follow(cats[i], g.s-1.48+threat-.4*(i-1), side*(1.53+.14*Math.cos(g.t*3)),0,dt);
    }
  };
  try {
    while (index < course.length-1) {
      await g.until(() => phase !== 'aim');
      if (phase === 'jump') {
        const goal = landingSpot;
        const s = g.s, y = g.fy, u = g.u;
        g.air = true;
        g.act({ dip:0, rise:0, out:[1.2,1.2], up:[.55,.55] });
        sound.whoosh(.07,.28);
        await g.tween(.64, k => {
          step = k;
          g.s = mix(s,goal.s,k);
          g.u = mix(u,goal.good ? goal.u : goal.aim,k);
          g.fy = mix(y,goal.good ? goal.y : 0,k)+2.95*k*(1-k);
          if (k > .7) g.act(null);
        });
        g.air = false;
        step = 0;
        if (goal.good) {
          index++;
          threat = Math.max(0, threat-.29);
          pip.sparkle = 2;
          sound.step_(1);
          sound.tap(0,.33);
          place(index);
          if (index === course.length-1) break;
          phase = 'aim';
          continue;
        }
        phase = 'fell';
      }
      label.textContent = phase === 'fell' ? 'Slipped! Aim for mint' : 'Caught! Keep moving';
      g.kick(g.hero.pos,8);
      sound.thump();
      await g.wait(1.1);
      index = index >= 4 ? 4 : 0;
      lane = course[index][1];
      threat = 0;
      place(index);
      cameraS = g.s; cameraY = g.fy;
      g.cut = true;
      phase = 'aim';
    }
    label.textContent = 'Safe in the crowd';
    counter.textContent = '8 / 8';
    phase = 'safe';
    sound.sparkle();
    await g.wait(.9);
  } finally {
    for (const c of cats) c.visible = false;
    for (const crate of crates) if (crate) crate.visible = false;
    play.end();
  }
}
