import { playShot } from './play.js';
import { timingWheel } from './timing.js';

const symbols = ['◆', '✿', '★'];
const paint = [0x299d9a, 0xcd4854, 0x6858ac];

export function gateCode(random = Math.random) {
  const digits = [1,2,3,4,5,6,7,8,9];
  const clues = symbols.map(() => digits.splice(Math.floor(random() * digits.length), 1)[0]);
  const order = random() < .5 ? [2, 0, 1] : [1, 2, 0];
  return { clues, order, matches: entry => order.every((index, i) => entry[i] === clues[index]) };
}

const arrows = ['↑','↗','→','↘','↓','↙','←','↖'];
const wrap = angle => (angle % 8 + 8) % 8;

export function gateDials(random = Math.random) {
  const pick = items => items.splice(Math.floor(random() * items.length), 1)[0];
  const compass = [0,1,2,3,4,5,6,7];
  const target = symbols.map(() => pick(compass));
  const angle = target.slice();
  function turn(i, n = 1) {
    // The last gear meshes with the first one behind the plate.
    angle[i] += n;
    angle[(i+1)%3] -= n;
  }
  // Wind backwards using legal moves, so the paired gears can always line up.
  const offsets = [0, random() < .5 ? 1 : 2, 4];
  for (let i=0; i<3; i++) turn(i, -pick(offsets));
  const matched = i => wrap(angle[i]) === target[i];
  function hint() {
    // Fix the first dial's turn count and the other two follow from the
    // differences. Whole revolutions never shorten the solution.
    let best = Infinity, next = -1;
    for (let a=0; a<8; a++) {
      const b = wrap(target[1] - angle[1] + a);
      const c = wrap(target[2] - angle[2] + b);
      if (a+b+c < best) {
        best = a+b+c;
        next = [a,b,c].findIndex(n => n > 0);
      }
    }
    return next;
  }
  return { target, angle, turn, matched, hint, get solved() { return target.every((_,i) => matched(i)); } };
}

function dialPanel(g, panel, code, fly) {
  const gears = gateDials();
  const plate = document.createElement('div');
  plate.className = 'gate-dials';
  const buttons = code.order.map((id,i) => {
    const b = document.createElement('button');
    b.innerHTML = '<i>↑</i><b></b>';
    b.lastChild.textContent = (i+1) + '  ' + symbols[id];
    b.onclick = () => turn(i);
    plate.append(b);
    return b;
  });
  const help = document.createElement('button');
  help.className = 'ask-ember';
  help.textContent = 'Ask Ember' + (g.touch ? '' : g.padConnected ? ' · Y' : ' · E');
  help.onclick = advise;
  plate.append(help);
  panel.append(plate);
  let focus = 0, suggestion = -1;
  function paint() {
    buttons.forEach((b,i) => {
      b.firstChild.style.transform = 'rotate(' + gears.angle[i]*45 + 'deg)';
      b.classList.toggle('aligned', gears.matched(i));
      b.classList.toggle('selected', i === focus);
      b.classList.toggle('suggested', i === suggestion);
      b.setAttribute('aria-label', 'Dial ' + (i+1) + ' ' + symbols[code.order[i]] + ' ' +
        arrows[wrap(gears.angle[i])] + ' to ' + arrows[gears.target[i]]);
    });
  }
  function turn(i) {
    if (g.ui.open || gears.solved) return;
    focus = i;
    suggestion = -1;
    gears.turn(i);
    g.sound.tap(0,.52);
    if (gears.matched(i)) g.sound.chime(i,0,.036);
    paint();
  }
  function advise() {
    if (g.ui.open || gears.solved) return;
    focus = suggestion = gears.hint();
    fly(focus - 1);
    g.pip.sparkle = 2;
    g.sound.chime(focus,0,.044);
    paint();
  }
  function press(key, left, right, use) {
    if (key === 'KeyE' || key === 'KeyR') advise();
    else if (left || right) { focus = (focus + (left ? 2 : 1)) % 3; paint(); }
    else if (/^Digit[123]$/.test(key)) turn(Number(key.slice(-1)) - 1);
    else if (use) turn(focus);
  }
  paint();
  return { plate, gears, press };
}


export function buildGate(g, gate) {
  const { kit, ch } = g, T = g.E.kit.textures;
  const doors = [-1,1].map(sign => {
    const p = kit.loose();
    p.box(0, 1.13, 0, 1.75, 2.26, .08, 0x70302a, T.wood);
    for (let j = -4; j <= 4; j++) {
      p.box(j * .193, 1.15, .07, .175, 2.26, .07, j % 2 ? 0x9b4632 : 0x96392b, T.boards);
      for (const y of [.29, 1.93]) p.ball(j * .193, y, .16, .026,.026,.026,0xf3b748, T.metal, 8, 6);
    }
    for (const y of [.29, 1.93]) p.box(0,y,.1,1.77,.136,.11,0x45222a,T.wood);
    for (const x of [-.815,.815]) p.box(x,1.14,.117,.09,2.26,.076,0x522126,T.wood);
    p.box(-sign*.62,1.14,.155,.23,.5,.045,0x492236,T.metal);
    p.ball(-sign*.62,1.14,.19,.09,.09,.07,0xe1a04a,T.metal,16,10);
    const mesh = kit.add(p), pt = ch.place(gate - .63, sign * .88);
    mesh.position.set(pt.x,0,pt.z);
    return { mesh, sign, x: pt.x };
  });
  const heap = kit.loose();
  const floor = ch.place(gate - 2.04);
  for (let i = 0; i < 52; i++) {
    const r = .36 * Math.sqrt(i / 52), a = 2.4 * i;
    heap.ball(r * Math.cos(a), .16 - r * .4, r * Math.sin(a), .105,.027,.061,
      [0xa93225,0xe6712e,0xdb4331,0xffb64c][i%4],0,8,5);
  }
  const leaves = kit.add(heap);
  leaves.position.set(floor.x, 0, floor.z);
  const tags = paint.map((color, i) => {
    const p = kit.loose(), u = (i-1) * 1.34;
    p.box(0,0,0,.32,.42,.058,0xf4bc5e,T.metal);
    p.box(0,0,.03,.272,.374,.03,color,T.wood);
    p.ball(0,.14,.056,.027,.027,.02,0xffe7b0,0,10,6);
    const m = kit.add(p), pos = ch.place(gate - (i === 1 ? 2.04 : 1.19), u, i === 1 ? .04 : 1.62);
    m.position.set(pos.x, pos.y, pos.z);
    m.visible = i !== 1;
    return m;
  });
  return { doors, leaves, tags };
}

export async function openGate(g, gate, props) {
  const { sound, pip, ch } = g, { doors, leaves, tags } = props;
  const code = gateCode(), found = new Set();
  const hint = document.createElement('div');
  hint.className = 'gate-hint';
  hint.setAttribute('role', 'status');
  let dials, slips = 0;
  let phase = 'choose', pick = null, focus = 0, dug = null, entry = [], carry = null;
  const shot = () => ({
    eye: [gate - 6.02 - Math.max(0, 1 / g.cam.aspect - 1.3), 0, 1.58],
    look: [gate - 1, 0, 1.11], fov: 46, focus: 4.2
  });
  function select(i) {
    if (g.ui.open || phase !== 'choose' || found.has(i)) return;
    focus = pick = i;
    phase = 'busy';
  }
  const play = playShot(g, shot, (key, down) => {
    if (!down) return;
    const left = key === 'ArrowLeft' || key === 'KeyA', right = key === 'ArrowRight' || key === 'KeyD';
    const use = ['Space','Enter','KeyE','KeyF','A'].includes(key);
    if (phase === 'dials') return dials.press(key, left, right, use);
    if (phase === 'dig' && use) wheel.strike();
    if (phase === 'choose') {
      if (left || right) {
        do { focus = (focus + (right ? 1 : 2)) % 3; } while (found.has(focus));
      }
      if (use) select(focus);
      if (/^Digit[123]$/.test(key)) select(Number(key.slice(-1)) - 1);
    } else if (phase === 'code') {
      if (/^Digit[1-9]$/.test(key)) enter(Number(key.slice(-1)));
      if (left || right) cursor = (cursor + (left ? 8 : 1)) % 9;
      if (use) enter(cursor + 1);
    }
  });
  const { panel } = play;
  const wheel = timingWheel(g, panel, 'dig', success => { dug = success; });
  wheel.hide();
  panel.append(hint);
  const picks = symbols.map((s,i) => {
    const el = document.createElement('button');
    el.className = 'gate-pick';
    el.textContent = (i + 1) + '  ' + (i === 1 ? 'Dig' : 'Send Ember');
    el.onclick = () => select(i);
    panel.append(el);
    return el;
  });
  const lock = document.createElement('div');
  lock.className = 'gate-lock';
  lock.hidden = true;
  const slots = code.order.map(i => {
    const cell = document.createElement('span');
    cell.innerHTML = '<i>' + symbols[i] + '</i><b>·</b>';
    lock.append(cell);
    return cell.lastElementChild;
  });
  panel.append(lock);
  const keys = document.createElement('div');
  keys.className = 'gate-keys';
  keys.hidden = true;
  panel.append(keys);
  let cursor = 0;
  const numbers = Array.from({length:9}, (_, i) => {
    const b = document.createElement('button');
    b.textContent = i + 1;
    b.onclick = () => enter(i + 1);
    keys.append(b);
    return b;
  });
  function enter(n) {
    if (g.ui.open || phase !== 'code') return;
    sound.tap(0, .5);
    slots[entry.length].textContent = n;
    entry.push(n);
    if (entry.length === 3) phase = 'check';
  }
  const point = g.cam.position.clone();
  const places = tags.map(o => o.position.clone());
  function project(button, pos) {
    point.copy(pos).project(g.cam);
    button.style.left = (50 + point.x * 50) + '%';
    button.style.top = (50 - point.y * 50) + '%';
  }
  function suggest() {
    hint.textContent = g.touch ? 'Tap a clue to investigate' : 'Choose a clue with 1, 2 or 3';
  }
  g.activity.update = () => {
    wheel.update();
    if (carry) carry.position.set(pip.pos.x, pip.pos.y - .26, pip.pos.z);
    picks.forEach((b,i) => {
      b.hidden = phase === 'open' || (phase !== 'choose' && !found.has(i));
      b.classList.toggle('selected', phase === 'choose' && i === focus);
      project(b, places[i]);
      if (!found.has(i)) b.style.marginTop = (i === 1 ? 42 : -42) + 'px';
      else b.style.marginTop = '';
    });
    if (phase === 'code') numbers.forEach((b,i) => b.classList.toggle('selected', i === cursor));
  };
  function fly(s, u, y, look = 'cat') {
    g.pipAt = () => ({ s, u, y, look, near: 2, soft: 0 });
  }
  try {
    const hud = document.getElementById('hud');
    hud.hidden = true;
    g.ui.hint(null);
    g.s = gate - 3.38;
    g.u = -.51;
    fly(gate-2, .76, .92);
    suggest();
    while (found.size < 3) {
      await g.until(() => pick !== null);
      const i = pick, u = (i-1)*1.26, tag = tags[i];
      pick = null;
      hint.textContent = i === 1 ? 'Something under the leaves' : 'Point out the hanging tag';
      await g.moveCat(gate - 2.94, u * .78, -.22*(i-1), .75);
      if (i === 1) {
        fly(gate - 1.92, .82, .63);
        do {
          dug = null;
          phase = 'dig';
          hint.textContent = 'Uncover the buried tag';
          wheel.start(.53, 1);
          await g.until(() => dug !== null);
          if (!dug) slips++;
          phase = 'busy';
          g.act({ dip: .35, pitch: .39, out: [1.3, 0], up: [1.36, 0] });
          await g.wait(.21);
          g.kick(leaves.position, dug ? 30 : 5);
          sound.scoop(.56);
          g.act({ out: [0,1.25], up: [0,1.4] });
          await g.wait(.36);
          g.act(null);
          await g.wait(.28);
        } while (!dug);
        wheel.hide();
        leaves.visible = false;
        tag.visible = true;
        sound.sparkle();
        await g.tween(.7, k => { tag.position.y = .05 + 1.14 * k; });
      } else {
        g.act({ pitch: -.5, out: [1.35, 0], up: [2.1, 0] });
        await g.bark('Ember?', 1.1, 'Bramble');
        g.act(null);
        fly(gate - 1.43, u, 1.91, 'up');
        sound.whoosh(.05, .65);
        await g.wait(1.14);
        carry = tag;
        pip.sparkle = 3;
        sound.tap(0, .5);
        fly(gate - 2.24, u*.78, .96);
        await g.wait(1.22);
        carry = null;
      }
      const from = tag.position.clone(), to = ch.place(gate - 1, u * .79, 1.56);
      await g.tween(.42, k => tag.position.copy(from).lerp(to,k));
      places[i].copy(to);
      found.add(i);
      picks[i].classList.add('found');
      picks[i].disabled = true;
      picks[i].textContent = symbols[i] + ' ' + code.clues[i];
      sound.chime(i,0,.045);
      focus = picks.findIndex((b,j) => !found.has(j));
      phase = found.size === 3 ? 'busy' : 'choose';
      suggest();
    }
    await g.moveCat(gate-3, 0, 0, .55);
    fly(gate - 2.2, 1.38, .78);
    hint.textContent = 'Enter the numbers in symbol order';
    lock.hidden = keys.hidden = false;
    phase = 'code';
    while (true) {
      await g.until(() => phase === 'check');
      if (code.matches(entry)) break;
      slips++;
      sound.thump();
      hint.textContent = 'Still locked. Match each symbol above';
      lock.classList.add('wrong');
      await g.wait(1.1);
      lock.classList.remove('wrong');
      slots.forEach(b => { b.textContent = '·'; });
      entry = [];
      phase = 'code';
    }
    lock.hidden = keys.hidden = true;
    sound.sparkle();
    dials = dialPanel(g, panel, code, offset => fly(gate - 1.66, offset * .72, 1.16));
    code.order.forEach((id,i) => {
      picks[id].textContent += ' ' + arrows[dials.gears.target[i]];
    });
    phase = 'dials';
    const controls = g.touch ? 'Tap a dial' : g.padConnected ? 'Press A' : 'Press 1, 2 or 3';
    hint.textContent = 'Match the tag arrows. ' + controls + ' to turn two dials opposite ways.';
    await g.until(() => dials.gears.solved);
    phase = 'open';
    sound.sparkle();
    hint.textContent = 'The gate is open';
    await g.wait(.5);
    dials.plate.remove();
    tags.forEach(tag => { tag.visible = false; });
    sound.whoosh(.06, .88);
    await g.tween(1.35, k => {
      for (const d of doors) d.mesh.position.x = d.x + d.sign * 1.78 * k*k*(3-2*k);
    });
    await g.wait(.52);
    return slips;
  } finally { play.end(); }
}
