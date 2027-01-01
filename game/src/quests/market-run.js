// Each row is read left to right. Carts block a lane, baskets can be
// jumped and hanging cloth can be ducked. Spaces between sets are retries.
export const WIDTH = 1.29, LENGTH = 216, END = 20.6, START = END - LENGTH;
export const checkpoints = [0, 72, 144];
export const route = [
  [13, '.X.', -1], [23, 'XX.', 1], [33, '^^^', 0], [44, '.XX', -1],
  [54, 'vvv', 0], [64, 'X.X', 0],
  [81, 'X.^', 0], [89, '.XX', -1], [97, '^X^', -1], [106, 'X.v', 0],
  [114, 'XX.', 1], [122, 'vvv', 1], [130, 'X^X', 0], [137, '.X.', -1],
  [153, 'XX.', 1], [161, 'vXv', 1], [169, 'X.^', 0], [176, '.XX', -1],
  [183, '^^^', -1], [190, 'X.X', 0], [197, 'vvX', 0], [204, '.X.', 1],
  [211, '^^^', 1]
].map(([at, lanes, guide]) => ({ at, lanes, guide }));

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const flight = .82;

export function makeRun(calm = false) {
  const r = {
    x: 0, lane: 0, y: 0, vy: 0, distance: 0, speed: 0, index: 0,
    phase: 'ready', timer: 1.65, checkpoint: 0, streak: 0, best: 0,
    duck: 0, danger: 0, stumble: 0, air: 0
  };
  let buffered = 0;
  function action(move) {
    if (r.index === route.length || (r.phase !== 'running' && r.phase !== 'ready')) return;
    if (move === 'left' || move === 'right') {
      r.lane = clamp(r.lane + (move === 'left' ? -1 : 1), -1, 1);
    } else if (r.phase === 'running' && move === 'jump') {
      if (r.air <= .13) buffered = .15;
    } else if (r.phase === 'running' && move === 'duck') {
      buffered = 0;
      r.duck = .85;
      if (r.air > flight/2) r.air = flight - r.air;
    }
  }
  function reset() {
    Object.assign(r, { distance: r.checkpoint, index: route.findIndex(row => row.at > r.checkpoint),
      x: 0, y: 0, lane: 0, vy: 0, air: 0, duck: 0, speed: 0, danger: 0,
      phase: 'ready', timer: 1.05, stumble: 0, streak: 0 });
    buffered = 0;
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
    // Crossing the middle lane takes two deliberate inputs, even in midair.
    const dx = r.lane * WIDTH - r.x;
    r.x += clamp(dx, -dt * 8.9, dt * 8.9);
    r.duck = Math.max(0, r.duck - dt);
    if (buffered > 0 && !r.air) {
      r.air = flight;
      r.duck = buffered = 0;
      event('jump');
    }
    buffered = Math.max(0, buffered - dt);
    if (r.air > 0) {
      r.air = Math.max(0, r.air - dt * (r.duck ? 3.5 : 1));
      const k = 1 - r.air / flight;
      r.y = 4.7 * k * (1-k);
      r.vy = r.air ? (1 - 2*k) * 4.7 / flight : 0;
      if (!r.air) event('land');
    }
    for (const mark of checkpoints) if (r.distance >= mark && mark > r.checkpoint) {
      r.checkpoint = mark;
      event('checkpoint');
    }
    const row = route[r.index];
    if (row && r.distance >= row.at - .23) {
      const lane = Math.round(r.x / WIDTH);
      const type = row.lanes[1 + lane];
      if (type === '.' || type === '^' && r.y > .38 || type === 'v' && r.duck > 0 && r.y < .17) {
        r.best = Math.max(r.best, ++r.streak);
        event('clear', type);
      } else {
        r.streak = 0;
        if (r.danger > 0) {
          r.phase = 'caught';
          r.timer = 1.05;
          r.speed = r.air = r.vy = r.y = 0;
          event('caught', lane);
          return;
        }
        r.danger = 6.5;
        r.stumble = .52;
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
