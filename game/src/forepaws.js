// World-space contacts for Bramble's two visible feet. One paw carries the
// weight while the other rolls off its toes and reaches for the next spot.
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => x * x * (3 - 2 * x);
const point = () => ({ x: 0, y: 0, z: 0, pitch: 0 });
const halfWidth = .105, shoulder = .356;

export class Forepaws {
  constructor(game) {
    this.game = game;
    this.feet = [point(), point()];
    this.from = point();
    this.to = point();
    this.target = point();
    this.phase = this.index = this.speed = 0;
    this.x = this.z = this.sin = this.cos = 0;
    this.pose = this.pose.bind(this);
  }

  // Reject tall obstacles and drop-offs beyond a foreleg's reach.
  ground(p) {
    const g = this.game, { s, u } = g.whereabouts(p.x, p.z);
    const height = g.footing_(p.x, p.z, g.fy, s, u);
    p.y = Math.abs(height - g.fy) < .27 ? height : g.fy;
  }

  place(p, side, dx = 0, dz = 0) {
    const width = side ? halfWidth : -halfWidth;
    p.x = this.x + this.sin * shoulder + this.cos * width + dx;
    p.z = this.z + this.cos * shoulder - this.sin * width + dz;
    this.ground(p);
  }

  // Carry both contacts with the deck. Only walking relative to it counts.
  ride() {
    const g = this.game;
    const p = g.ch.place(this.s + g.ch.ride(g.s, this.s), this.u);
    const yaw = p.a - this.deckYaw, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const foot of [...this.feet, this.from, this.to]) {
      const x = foot.x - this.x, z = foot.z - this.z;
      foot.x = p.x + c * x + s * z;
      foot.z = p.z + c * z - s * x;
      foot.y += g.fy - this.y;
    }
    this.x = p.x; this.z = p.z;
    const sin = this.sin;
    this.sin = c * sin + s * this.cos;
    this.cos = c * this.cos - s * sin;
  }

  update(dt) {
    const g = this.game, h = g.hero;
    const x = h.pos.x, z = h.pos.z, sin = Math.sin(h.yaw), cos = Math.cos(h.yaw);
    if (g.ch.ride) {
      if (this.ready && !g.cut) this.ride();
      this.s = g.s; this.u = g.u; this.deckYaw = g.ch.place(g.s, g.u).a;
    }
    // Include turns about the body, even when the player is only turning the mouse.
    const dx = x - this.x + shoulder * (sin - this.sin);
    const dz = z - this.z + shoulder * (cos - this.cos);
    const d = Math.hypot(dx, dz);
    this.x = x; this.z = z; this.sin = sin; this.cos = cos;
    const reset = !this.ready || g.cut || g.air || d > .24 || Math.abs(g.fy - this.y) > .3;
    this.y = g.fy;
    if (reset) {
      this.ready = !g.air;
      this.active = false;
      this.phase = this.index = this.speed = 0;
      this.feet.forEach((p, i) => {
        this.place(p, i);
        if (g.air) p.y = g.fy + .08;
        p.pitch = 0;
      });
      return;
    }

    const speed = Math.min(3.7, d / dt);
    const moving = speed > .055;
    const forward = moving ? (dx * sin + dz * cos) / d : 0;
    const lateral = moving ? (dx * cos - dz * sin) / d : 0;
    const stride = mix(.275, clamp(.20 + speed * .115, .24, .54), forward * forward);
    this.speed = moving ? speed : 0;
    if (!this.active) {
      if (!moving) {
        // Fine mouse turns below the walking threshold still need a catch-up step.
        this.place(this.target, this.index);
        const p = this.feet[this.index];
        if (Math.hypot(p.x - this.target.x, p.z - this.target.z) < .065) return;
      }
      this.active = true;
      this.starting = true;
      if (Math.abs(lateral) > .5) this.index = lateral > 0 ? 1 : 0;
      this.phase = 0;
      Object.assign(this.from, this.feet[this.index]);
    }

    // Accelerate through the swing but arrive at ground speed zero. A short
    // minimum cadence lets a raised paw land even if motion stops abruptly.
    this.phase += Math.max(dt * 3.2, Math.min(.45, d / stride * (this.starting ? 1.4 : 1)));
    const i = this.index, paw = this.feet[i];
    const t = clamp(this.phase), k = smooth(t);
    // Aim for the middle of the next stance, then commit the landing.
    // Stagger the tracks in depth when sidestepping to keep the toes apart.
    const reach = moving ? Math.min(stride, speed * .32) * (1.5 - this.phase) / d : 0;
    const sideStep = (i ? 1 : -1) * lateral * .098 * smooth(clamp((Math.abs(lateral) - .68) / .27));
    const target = this.target;
    this.place(target, i, dx * reach + sin * sideStep, dz * reach + cos * sideStep);
    const steer = 1 - smooth(clamp((t - .57) / .35));
    for (const axis of ['x', 'y', 'z']) this.to[axis] = mix(this.to[axis], target[axis], steer);
    const span = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z);
    const arc = 4 * t * (1 - t);
    const lift = Math.min(.108, .026 + .075 * span) * arc * arc;
    const out = (i ? 1 : -1) * .015 * arc * arc;
    paw.x = mix(this.from.x, this.to.x, k) + out * cos;
    paw.z = mix(this.from.z, this.to.z, k) - out * sin;
    paw.y = mix(this.from.y, this.to.y, k) + lift;
    paw.pitch = lift * (7.8 - 11 * t);
    // Step around the planted paw when changing direction mid-stride.
    const support = this.feet[1 - i];
    const across = (paw.x - support.x) * cos - (paw.z - support.z) * sin;
    const along = (paw.x - support.x) * sin + (paw.z - support.z) * cos;
    const room = Math.hypot(across, along);
    if (room < .15) {
      const push = (.15 - room) * smooth(clamp(t * 4));
      const side = (i ? 1 : -1) * Math.max(.015, (i ? 1 : -1) * across);
      const scale = push / Math.hypot(side, along);
      paw.x += (cos * side + sin * along) * scale;
      paw.z += (cos * along - sin * side) * scale;
    }
    if (t === 1) {
      this.ground(paw);
      if (speed > .25) g.trot(paw, speed > 2.3);
      this.index = 1 - i;
      this.phase -= 1;
      this.starting = false;
      const next = this.feet[this.index];
      Object.assign(this.from, next);
      this.place(this.to, this.index);
      this.active = moving || Math.hypot(this.to.x - next.x, this.to.z - next.z) > .035;
      if (!this.active) this.phase = 0;
    }
  }

  // Reuse the skinned foreleg and its groom. Put the sole at the world-space
  // contact, bend the wrist, then blend back into the shoulder above the elbow.
  pose(i, leg, root, contact) {
    const g = this.game, paw = this.feet[i], lead = g.lead;
    const down = clamp(g.look.y / 1.28);
    const reach = (lead.reach?.[i] || 0) * (1 - .44 * down);
    const up = (lead.paws?.[i] || 0) * (1 - .78 * down);
    const { x: sx, y: sy, z: sz } = root.scale;
    contact.set(paw.x + this.sin * reach * sz, paw.y + sy * up, paw.z + this.cos * reach * sz);
    const local = this.local ||= contact.clone();
    const inverse = this.inverse ||= root.quaternion.clone();
    local.copy(contact).sub(root.position).applyQuaternion(inverse.copy(root.quaternion).invert());
    const x = local.x / sx - leg.bind[0].x, y = local.y / sy, z = local.z / sz - .116;
    const pitch = paw.pitch - root.rotation.x - .19 * up;
    const fold = clamp((paw.y - g.fy) / .11);
    for (let j = 0; j < leg.joints.length; j++) {
      const height = leg.bind[j].y;
      const wrist = smooth(clamp((height - .16) / .36));
      const arm = smooth(clamp((height - .24) / 1.23));
      const angle = pitch * (1 - wrist);
      const bend = Math.sin(Math.PI * arm);
      leg.joints[j].makeRotationX(angle).setPosition(
        x * (1 - arm), y * (1 - arm) - .116 * Math.sin(angle),
        mix(z, .22, arm) + .116 * (1 - Math.cos(angle)) - (.12 + .22 * fold) * bend
      );
    }
  }
}
