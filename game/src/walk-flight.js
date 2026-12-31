// Small performances for conversations on the move. Directions are relative
// to Bramble's gaze. Positive depth is away, positive side is screen right.
const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const angle = (a, b, k) => a + Math.atan2(sin(b - a), cos(b - a)) * k;

function reaction(who, text) {
  if (who !== 'Ember') return 'listen';
  if (/lost|cold|sorry|scared|quiet|can.t see|pale|close together|what if|heavy|fade|forget|gone|leave|came off|eyes\./i.test(text)) return 'close';
  if (/other foot|all over you|tickles|cousins|lot of cats|turns|look how bright/i.test(text)) return 'eight';
  if (/warm|sun|fly|light|bright|sky|snow|winter|melting/i.test(text)) return 'spiral';
  if (/look|there|come on|this way|hurry|gold|follow|!/i.test(text)) return 'tug';
  return text.includes('?') ? 'question' : 'share';
}

export function walkingFlight(game) {
  const g = game, fish = g.pip;
  const flight = { r: 0, h: 0, f: 0, roll: 0, nose: 0, side: 0, along: 0, joy: 0, blend: 0 };
  let cue, next = 0, turn = -1, index = 0;
  const play = (name, seconds, line, side) => {
    cue = { name, seconds, line, start: g.t, sign: side || turn };
    turn = -cue.sign;
    if (['tug','spiral','eight'].includes(name)) fish.sparkle = Math.max(fish.sparkle, 2.2);
  };
  flight.hear = (text, who, sec) => {
    const line = g.ui.rest;
    if (!line) return;
    const name = reaction(who, text), seconds = line.rec?.long || sec;
    // A quick exclamation leaves time for a bounce, not a full aerial turn.
    const quick = seconds < 2.2 && ['eight', 'spiral', 'tug'].includes(name);
    play(quick ? 'share' : name, Math.max(1.35, seconds), line);
  };

  flight.update = (t, dt, goal, q) => {
    const C = g.companion, R = g.ch.ribbon;
    // Scripted camera marks, tasks and the ride inside the scarf have priority.
    if (!g.control || !fish.visible || g.filming || g.ch.carried || g.ch.lost ||
        goal.still || goal.near === 2 || goal.soft || g.quest?.busy || g.astray > 7 ||
        !['cat','ahead','side'].includes(goal.look) || C.fright || C.mood !== 'lead' ||
        fish.ail > .34 || (g.ch.sail && g.ch.held)) {
      cue = null;
      flight.blend = 0;
      next = t + 1.25;
      return null;
    }
    const line = g.ui.rest;
    if (cue && ((cue.line && cue.line !== line) || t - cue.start >= cue.seconds)) {
      next = t + (cue.line ? 1.6 : 3.3);
      cue = null;
    }
    if (!cue && !line && t > next && g.speed > .3 && g.free && fish.ail < .16) {
      const sight = g.ch.roam.sights?.find(o => {
        const dx = o.x - g.hero.pos.x, dz = o.z - g.hero.pos.z;
        const ahead = dx * sin(g.hero.yaw) + dz * cos(g.hero.yaw);
        return ahead > 1 && ahead < 3.6 && Math.hypot(dx, dz) < 4;
      });
      const sign = sight && Math.sign((sight.z - g.hero.pos.z) * sin(g.hero.yaw) - (sight.x - g.hero.pos.x) * cos(g.hero.yaw));
      const name = ['tug', 'eight', 'spiral', 'share'][index++ % 4];
      play(name, name === 'tug' ? 3.6 : 4.1, null, sign);
    }
    if (!cue) { flight.blend = 0; return null; }

    const { name, sign, start, seconds } = cue;
    const age = t - start, rec = cue.line?.rec;
    const elapsed = rec && g.sound.take?.name === rec.name ? g.sound.said : age;
    const k = clamp(elapsed / seconds);
    const calm = g.prefs.calm ? .38 : 1;
    const energy = calm * (1 - clamp(fish.ail * 2));
    const beat = cue.line?.who === 'Ember' ? fish.talk : 0;
    const bob = .044 * sin(age * 4) + .035 * beat;
    const active = smooth(k / .13) * smooth((1 - k) / .24);
    let depth = 1.49, side = .36 * sign, height = .08 + bob;
    let face = 1, heading = 0, roll = .10 * sign * sin(age * 3), joy = 0;
    if (name === 'tug') {
      // Turn away, stretch the ribbon, then double back to see if she followed.
      const away = smooth((k - .04) / .29) * smooth((.82 - k) / .33);
      depth += 2.04 * away;
      side += sign * (.58 * away + .32 * sin(TAU * k)) * active;
      height += .36 * away + .15 * sin(k * TAU * 2) * active;
      face = 1 - smooth((k - .02) / .15) * smooth((.60 - k) / .14);
      heading = -sign * .4; roll = sign * .39 * sin(TAU * k);
      joy = .64 * active;
    } else if (name === 'eight' || name === 'spiral') {
      const eight = name === 'eight', w = TAU * (eight ? 1 : 1.65) * smooth((k - .03) / .80);
      depth += active * (eight ? .75 - .22 * cos(w * 2) : .73 - .40 * cos(w));
      side = sign * mix(.36, (eight ? .94 : .59) * sin(w), active);
      height += active * (eight ? .12 + .26 * sin(2 * w) : -.08 + .64 * smooth(k / .7));
      roll = -sign * .4 * cos(w) * active;
      heading = Math.atan2(-sign * cos(w), (eight ? .44 * sin(w * 2) : .68 * sin(w)));
      face = 1 - .91 * active;
      joy = .76 * active;
    } else if (name === 'listen' || name === 'question') {
      if (name === 'question') {
        const peek = sin(Math.PI * smooth(k / .60));
        side += sign * .44 * peek;
        height -= .12 * peek;
        face -= .48 * peek;
        heading = -sign * Math.PI / 2;
      }
      depth -= .23 * active;
      roll = sign * active * (name === 'question' ? .37 : .18);
      height += .07 * active * sin(k * TAU * 1.5);
    } else if (name === 'close') {
      depth -= .28 * active;
      height -= .14 * active;
      roll *= .5;
    } else {
      depth += .41 * active;
      side += .42 * sign * sin(k * TAU) * active;
      height += .16 * active;
      joy = .28 * active;
    }
    // Stay on the path and within the ribbon. A glance at the paws never
    // drags Ember down into the paving or takes the camera from the player.
    const h = g.hero, sn = sin(h.yaw), cs = cos(h.yaw);
    // Over the wet lane, skim far enough ahead to see the reflection on the
    // outward arc, then return to the same close talking distance.
    if (g.guided && g.ch.wet && (name === 'spiral' || name === 'eight')) depth += active * 1.15;
    depth = mix(1.55, depth, energy);
    side *= energy * Math.min(1, g.cam.aspect * 1.3);
    const tied = R?.a && R?.b && !g.ch.untied;
    if (tied) depth = Math.min(depth, Math.sqrt(Math.max(.8, R.length ** 2 - side ** 2)) + .28);
    // Give posts and the edges of stalls a berth on the approach.
    for (const [ox, oz, radius] of g.ch.roam.solid) {
      const dx = ox - h.pos.x, dz = oz - h.pos.z;
      const along = sn * dx + cs * dz, across = sn * dz - cs * dx;
      const padding = radius + .39;
      if (along < 0 || Math.abs(along - depth) > padding + .48 || Math.abs(side - across) > padding) continue;
      const avoid = smooth((padding + .48 - Math.abs(along - depth)) / .48);
      side = mix(side, across - Math.sign(across || 1) * padding, avoid);
    }
    side = Math.max(-depth * .48, Math.min(depth * .48, side));
    const x = h.pos.x + sn * depth - cs * side, z = h.pos.z + cs * depth + sn * side;
    const {s, u} = g.whereabouts(x, z), floor = g.ch.floor?.(s, u) ?? g.fy;
    const y = Math.max(floor + .29, g.fy + g.tall + height * energy);
    const blend = flight.blend = mix(flight.blend, 1, 1 - Math.exp(-dt * 7));
    q.x = mix(q.x, x, blend); q.y = mix(q.y, y, blend); q.z = mix(q.z, z, blend);
    const p = fish.pos, eye = g.eye;
    const toward = Math.atan2(eye.x - p.x, eye.z - p.z);
    flight.yaw = angle(h.yaw + heading, toward, 1 - energy * (1 - face));
    // Allow for the spring lag behind a moving player during the dash.
    if (tied && name === 'tug' && face < .5) {
      const lead = energy * Math.min(.42, g.speed * .16) * (1 - face * 2);
      q.x += sn * lead;
      q.z += cs * lead;
    }
    flight.nose = (face * Math.atan2(eye.y - p.y, Math.max(.55, Math.hypot(eye.x - p.x, eye.z - p.z))) + .06 * beat) * energy;
    flight.roll = roll * energy;
    flight.joy = joy * energy;
    flight.name = name;
    return flight;
  };
  // Stop at the end of the ribbon without pulling the camera or overriding
  // player input. Measure to the attachment on the tail.
  flight.tether = velocity => {
    const ribbon = g.ch.ribbon;
    if (!ribbon?.a || !ribbon.b || g.ch.untied) return;
    const h = g.hero, p = fish.pos, yaw = fish.yaw;
    const dx = p.x - .47 * fish.size * sin(yaw) - h.pos.x - .1 * sin(h.yaw);
    const dz = p.z - .47 * fish.size * cos(yaw) - h.pos.z - .1 * cos(h.yaw);
    const dy = p.y + .11 * fish.size - h.pos.y - .4;
    const length = Math.hypot(dx, dy, dz);
    if (length <= ribbon.length) return;
    const trim = (length - ribbon.length) / length;
    p.x -= trim * dx; p.y -= trim * dy; p.z -= trim * dz;
    const v = Math.max(0, velocity.x * dx + velocity.y * dy + velocity.z * dz) / (length * length);
    velocity.x -= dx * v; velocity.y -= dy * v; velocity.z -= dz * v;
  };
  return flight;
}
