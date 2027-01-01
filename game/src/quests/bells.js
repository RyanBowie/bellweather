import { playShot } from './play.js';

const centre = 21.72, rail = 2.22, spacing = .71;
const palettes = [
  ['Vermilion', 0xe53423, 0xff9753],
  ['Jade', 0x008886, 0x49dcb0],
  ['Indigo', 0x3251bd, 0xa487fd]
];
const lane = i => centre + (1 - i) * spacing;

// Lacquer fish with clappers, hung just in front of the paper ones.
export function fishBells(g) {
  const { kit, ch } = g;
  const bar = kit.loose(), middle = ch.place(centre, rail);
  bar.rod([0,2.12,-1.14], [0,2.12,1.14], .024, 0x6b3322, 0);
  for (const z of [-1.1, 1.1]) {
    bar.rod([0,2.12,z], [.96,2.12,z], .021, 0x6b3322, 0);
    bar.ball(0,2.12,z, .049,.049,.049, 0xeaa748, 0);
  }
  kit.add(bar).position.set(rail, 0, middle.z);
  return palettes.map(([, body, trim], i) => {
    const p = kit.loose(), brass = 0xf8b844, cream = 0xffedc2;
    const ball = (x, y, z, a, b, c, color) => p.ball(x, y - .97, z, a,b,c, color, 0, 20, 12);
    p.rod([0,0,0], [0,-.88,0], .006, cream, 0);
    for (const y of [.56, .66, .75]) ball(0,y,0,.024,.037,.024, y === .66 ? body : brass);
    ball(0,.16,0,.058,.06,.058,brass);
    ball(0,0,0,.124,.154,.227,body);
    ball(0,-.061,0,.119,.107,.196,cream);
    ball(0,.114,-.024,.044,.09,.104,trim);
    for (const side of [-1, 1]) {
      ball(.003,.075 * side,-.223, .048,.082,.072,trim);
      ball(.005,.12 * side,-.272,.021,.04,.041,brass);
      const x = side * .104;
      ball(x,.032,.098, .032,.062,.058,cream);
      ball(x*1.22,.036,.105, .026,.047,.042,0x211632);
      ball(x*1.41,.054,.117, .01,.014,.014,0xffffff);
      ball(x*1.2,-.032,.078,.01,.012,.027,0xf66d55);
      ball(x,-.022,-.074,.06,.05,.095,trim);
      for (let j = 0; j <= i; j++) ball(x*1.13,.06,(j-i*.5)*.039-.044,.01,.013,.014,cream);
    }
    ball(0,-.164,0,.043,.042,.043,brass);
    p.rod([0,-1.14,0], [0,-1.23,0], .008, brass, 0);
    ball(0,-.28,0,.047,.053,.047,brass);
    ball(0,-.373,0,.03,.074,.041,body);
    const mesh = kit.add(p), pos = ch.place(lane(i), rail, 1.15);
    mesh.position.set(pos.x, 2.12, pos.z);
    return { pos, mesh, angle: 0, velocity: 0, flash: 0 };
  });
}

// A reply always keeps its correct prefix. With each mistake, the next
// helpful flash comes sooner. Replaying never clears the player's progress.
export function echoPattern(random = Math.random) {
  const first = Math.floor(random() * 3);
  const second = (first + 1 + Math.floor(random() * 2)) % 3;
  const third = (second + 1 + Math.floor(random() * 2)) % 3;
  const sequence = [first, second, third];
  let index = 0;
  return {
    sequence,
    get index() { return index; },
    get done() { return index === sequence.length; },
    bat(i) {
      if (index === sequence.length || sequence[index] !== i) return false;
      index++;
      return true;
    }
  };
}

export async function echoBells(g, flutter) {
  const { ch, fx, sound } = g;
  const bells = ch.bells, pattern = echoPattern();
  const start = { s: g.s, u: g.u, yaw: g.yaw };
  const shot = () => ({
    eye: [centre, -.48 - Math.max(0, 1 / g.cam.aspect - 1.35), 1.13],
    look: [centre, rail, .94], fov: 41, focus: 2.8
  });
  let phase = 'listen', selected = 1, replay = false, hint = 0, misses = 0;
  const queue = [];
  const play = playShot(g, shot, (key, down) => {
    if (!down || phase !== 'reply') return;
    if (key === 'KeyR') replay = true;
    else if (key === 'ArrowLeft' || key === 'ArrowRight') selected = (selected + (key === 'ArrowLeft' ? 2 : 1)) % 3;
    else if (key === 'A' || key === 'Space') choose(selected);
    else if (/^Digit[123]$/.test(key)) choose(Number(key.slice(-1)) - 1);
  });
  const { panel } = play;
  const point = g.cam.position.clone();
  const spot = document.createElement('div');
  spot.className = 'echo';
  spot.innerHTML = '<b></b><span></span><button aria-label="Hear the taps again">↻ Replay</button>';
  const [heading, marks, again] = spot.children;
  again.onclick = () => { if (!g.ui.open) replay = true; };
  panel.append(spot);
  function choose(i) {
    if (phase !== 'reply' || queue.length >= 3 || g.ui.open) return;
    selected = i;
    queue.push(i);
  }
  const buttons = bells.map((b, i) => {
    const el = document.createElement('button');
    el.className = 'fish-bell';
    el.hidden = true;
    el.setAttribute('aria-label', palettes[i][0] + ' fish bell');
    el.innerHTML = '<span>' + (i + 1) + '</span>';
    el.onclick = () => choose(i);
    panel.append(el);
    return el;
  });
  function message(title) {
    heading.textContent = title;
    marks.textContent = '✦'.repeat(pattern.index) + '✧'.repeat(3 - pattern.index);
    again.hidden = phase !== 'reply';
    spot.classList.toggle('active', phase === 'reply');
  }
  function ring(i, volume) {
    const b = bells[i];
    b.flash = 1;
    b.velocity = (i === 2 ? -1 : 1) * (g.prefs.calm ? .42 : 1.55);
    sound.chime(i, 0, volume);
    sound.tap(0, .23);
    flutter(.55);
  }
  const prompt = g.touch ? 'Tap the fish in order' : g.padConnected ? 'Choose with ← → and press A' : 'Repeat the order · keys 1–3';
  const hud = document.getElementById('hud');
  hud.hidden = true;
  g.activity.update = dt => {
    for (const [i, b] of bells.entries()) {
      const el = buttons[i];
      b.velocity -= dt * (37 * b.angle + 3.4 * b.velocity);
      b.angle += dt * b.velocity;
      b.mesh.rotation.x = b.angle;
      b.mesh.rotation.y = .11 * Math.sin(2 * g.t + i) + b.angle * .7;
      b.flash = Math.max(0, b.flash - dt * 1.7);
      const x = b.pos.x, y = b.pos.y + .97 * (1 - Math.cos(b.angle)), z = b.pos.z - .97 * Math.sin(b.angle);
      if (b.flash > 0) {
        const r = .24 + (1 - b.flash) * .24;
        fx.dot(x - .05, y, z, 1.1, 0xffec74, b.flash * .19, 0);
        for (let j = 0; j < 30; j++) {
          const a = 2 * Math.PI * j / 30;
          fx.dot(x - .08, y + Math.sin(a)*r, z + Math.cos(a)*r, .047, 0x9affee, b.flash, 0);
        }
      }
      point.set(x, y, b.pos.z).project(g.cam);
      el.style.left = (1 + point.x) * 50 + '%';
      el.style.top = (1 - point.y) * 50 + '%';
      el.hidden = false;
      el.disabled = phase !== 'reply';
      el.classList.toggle('lit', b.flash > .27);
      el.classList.toggle('selected', phase === 'reply' && selected === i);
    }
    if (phase === 'reply' && g.t >= hint && !queue.length) {
      bells[pattern.sequence[pattern.index]].flash = .92;
      hint = g.t + 2.6;
    }
  };
  const ready = () => { hint = g.t + (misses ? 1.65 : 5); phase = 'reply'; message(prompt); };
  async function listen() {
    phase = 'listen';
    replay = false;
    queue.length = 0;
    message('Watch the three fish bells');
    await g.wait(.48);
    for (const i of pattern.sequence) {
      ring(i, .05);
      g.act({ pitch: -.34, yaw: (1 - i) * .55 });
      await g.wait(.8);
    }
    g.act({ yaw: 0 });
    ready();
  }
  try {
    g.s = centre;
    g.u = 1.22;
    g.yaw = -Math.PI / 2;
    message('Listen for three taps');
    await g.moveCat(centre, 1.44, -Math.PI / 2, .72);
    await listen();
    while (!pattern.done) {
      await g.until(() => replay || queue.length);
      if (replay) { await listen(); continue; }
      const i = queue.shift();
      const s = g.s, u = g.u;
      g.act({ pitch: -.36, out: [1.6, 0], up: [2.1, 0] });
      g.air = true;
      await g.tween(.23, k => {
        g.s = s + (lane(i) - s) * k;
        g.u = u + (rail - .44 - u) * k;
        g.fy = .42 * Math.sin(k * Math.PI * .5);
      });
      ring(i, .062);
      const correct = pattern.bat(i);
      if (!correct) {
        misses++;
        queue.length = 0;
        message('Listen for the next bell');
      } else {
        if (pattern.done) phase = 'done';
        message(pattern.done ? 'Three taps!' : 'That’s it. Keep going');
      }
      g.act({ pitch: -.18, out: [0,0], up: [0,0] });
      await g.tween(.25, k => {
        g.fy = .42 * (1 - k * k);
        g.u = rail - .44 - k * .33;
      });
      sound.step_(.45);
      g.air = false;
      if (!correct) ring(pattern.sequence[pattern.index], .038);
      hint = g.t + (misses ? 2.2 : 4.6);
    }
    sound.sparkle();
    flutter(1.4);
    await g.wait(.65);
    await g.moveCat(start.s, start.u, start.yaw, .57);
    return misses;
  } finally {
    for (const b of bells) b.mesh.rotation.set(0, 0, 0);
    play.end();
  }
}
