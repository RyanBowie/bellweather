// Lanes run left to right. X blocks, ^ jumps, v slides. D and H begin a
// cart deck or an upper tier. The fourth column is its far edge in metres.
export const WIDTH = 1.29, LENGTH = 216, END = 20.6, START = END - LENGTH;
export const checkpoints = [0, 72, 144];
export const route = [
  [13, '.X.', -1], [23, 'DX.', -1, 31.7], [33, 'D^^', -1, 46],
  [44, '.X.', -1], [54, 'vvv', 0], [64, 'X.X', 0],
  [81, '.DX', 0, 89], [89, '.HX', 0, 101], [97, '^^.', 0], [106, 'X.v', 0],
  [114, 'X.D', 1, 125], [122, 'vv.', 1], [130, 'X^X', 0], [137, '.X.', -1],
  [153, 'X.D', 1, 166.6], [161, 'vD.', 1, 174.7], [169, '..X', 0],
  [176, '.DX', 0, 187], [183, '^..', 0], [190, 'X.X', 0], [197, 'vvX', 0],
  [204, '.X.', 1], [211, '^^^', 1]
].map(([at, lanes, guide, end]) => {
  const lane = lanes.search(/[DH]/) - 1;
  const deck = end ? { start: at, end, lane, height: lanes[lane+1] === 'H' ? 1.44 : .72 } : null;
  return { at, lanes, guide, deck };
});

export const decks = route.flatMap(row => row.deck ? [row.deck] : []);
export function deckAt(distance, lane) {
  return decks.find(d => lane === d.lane && distance >= d.start && distance < d.end);
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
// Keep the original jump's .82 s flight and 1.175 m apex on level ground.
const gravity = 9.4 / (.82 ** 2), launch = 4.7 / .82;
const laneAt = x => Math.round(x / WIDTH);

export function makeRun(calm = false) {
  const r = {
    x: 0, lane: 0, y: 0, vy: 0, distance: 0, speed: 0, index: 0,
    phase: 'ready', timer: 1.65, checkpoint: 0, streak: 0, best: 0,
    duck: 0, danger: 0, stumble: 0, air: 0, deck: null
  };
  let buffered = 0, grace = 0;
  function action(move) {
    if (r.index === route.length || (r.phase !== 'running' && r.phase !== 'ready')) return;
    if (move === 'left' || move === 'right') {
      r.lane = clamp(r.lane + (move === 'left' ? -1 : 1), -1, 1);
    } else if (r.phase === 'running' && move === 'jump') {
      buffered = .15;
    } else if (r.phase === 'running' && move === 'duck') {
      buffered = 0;
      r.duck = .85;
      if (r.air) r.vy = Math.min(-5.8, r.vy);
    }
  }
  function reset() {
    Object.assign(r, { distance: r.checkpoint, index: route.findIndex(row => row.at > r.checkpoint),
      x: 0, y: 0, lane: 0, vy: 0, air: 0, deck: null, duck: 0, speed: 0, danger: 0,
      phase: 'ready', timer: 1.05, stumble: 0, streak: 0 });
    buffered = grace = 0;
  }
  function move(dt, event) {
    if (buffered > 0 && (!r.air || grace > 0)) {
      r.vy = launch;
      r.air = dt;
      r.deck = null;
      grace = r.duck = buffered = 0;
      event('jump');
    }
    buffered = Math.max(0, buffered - dt);
    grace = Math.max(0, grace - dt);
    r.duck = Math.max(0, r.duck - dt);

    // Stay in the lower lane if a cart side is too high. A simultaneous
    // jump and lane change carries across as soon as the paws clear it.
    const x = r.x + clamp(r.lane * WIDTH - r.x, -dt * 8.9, dt * 8.9);
    const lane = laneAt(x);
    const side = lane !== laneAt(r.x) && (deckAt(r.distance, lane) ?? deckAt(r.distance + .23, lane));
    if (!side || side.height <= r.y + .045) r.x = x;
    else if (r.vy <= 0) r.lane = laneAt(r.x);

    const deck = deckAt(r.distance, laneAt(r.x));
    const floor = deck?.height ?? 0;
    if (!r.air && r.y > floor + .001) {
      // A short grace period lets a jump pressed just off the edge count.
      grace = .155;
      r.air = dt;
      r.deck = null;
    }
    if (r.air) {
      r.y += (r.vy - gravity * dt / 2) * dt;
      r.vy -= gravity * dt;
      r.air += dt;
      if (r.vy > 0 || r.y > floor) return;
      event('land', deck);
    }
    r.deck = deck ?? null;
    r.y = floor;
    r.air = r.vy = grace = 0;
  }
  function advance(dt, event) {
    if (r.phase === 'finished') return;
    if (r.phase !== 'running') {
      r.timer -= dt;
      if (r.timer > 0) return;
      if (r.phase === 'caught') {
        reset();
        event('restart');
        return;
      }
      r.phase = 'running';
      event('go');
    }
    r.stumble = Math.max(0, r.stumble - dt);
    r.danger = Math.max(0, r.danger - dt);
    // Build speed most steeply in the final third. Retries resume at the
    // pace of that checkpoint. Still camera keeps the gentler original ramp.
    const progress = r.distance / LENGTH;
    const speed = calm ? (4.4 + 2.4 * progress) * .82 : 5 + 3.4 * progress + 2.4 * progress ** 2;
    r.speed += (speed * (r.stumble ? .58 : 1) - r.speed) * (1 - Math.exp(-dt * 7));
    // Brake only after the last basket, leaving time for a late jump to land.
    if (r.index === route.length) r.speed = Math.min(r.speed, Math.sqrt(22 * (LENGTH - r.distance)));
    r.distance = Math.min(LENGTH, r.distance + r.speed * dt);
    move(dt, event);
    for (const mark of checkpoints) if (r.distance >= mark && mark > r.checkpoint) {
      r.checkpoint = mark;
      event('checkpoint');
    }
    const row = route[r.index];
    if (row && r.distance >= row.at - .23) {
      const lane = laneAt(r.x);
      const type = row.lanes[1 + lane];
      const boarding = row.deck?.lane === lane;
      const height = deckAt(row.at, lane)?.height ?? 0;
      const clearance = r.y - height;
      // Test the leading paws just before the edge. Leave a little room
      // for a late rising jump to finish clearing the lip of the deck.
      const clear = type === '.' || (boarding && clearance + Math.max(0,r.vy) * .045 >= -.025)
        || (type === '^' && clearance > .38) || (type === 'v' && r.duck > 0 && clearance < .17);
      if (clear) {
        r.best = Math.max(r.best, ++r.streak);
        event('clear', type);
      } else {
        r.streak = 0;
        if (r.danger > 0) {
          r.phase = 'caught';
          r.timer = 1.05;
          r.speed = r.air = r.vy = 0;
          r.y = r.deck?.height ?? 0;
          event('caught', lane);
          return;
        }
        r.danger = 6.5;
        r.stumble = .52;
        if (boarding) {
          // A missed lip costs a strike. Scramble up instead of running
          // through a solid cart or losing the entire elevated route.
          r.vy = Math.sqrt(2 * gravity * (height + .08 - r.y));
          r.air = dt;
          r.deck = null;
          r.duck = grace = buffered = 0;
        }
        event('hit', lane);
      }
      r.index++;
      if (r.index === route.length) buffered = 0;
    }
    if (r.distance >= LENGTH) {
      r.phase = 'finished';
      r.speed = 0;
      event('finish');
    }
  }
  function step(dt, event = () => {}) {
    while (dt > 0) {
      const elapsed = Math.min(dt, 1/120);
      advance(elapsed, event);
      dt -= elapsed;
    }
  }
  return { r, action, step };
}
