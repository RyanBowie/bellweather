import { Forepaws } from './forepaws.js';

// Being Bramble. Everything here is seen from between his ears: how he walks, jumps, bats at things and looks about.
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), xyz = p => ({ x: p.x, y: p.y, z: p.z }), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), turnTo = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt)), smooth = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const TALL = .66, AHEAD = .25, STEP = .30, LEAP = 5.1, FALL = 16.5;

export const FirstPerson = {
  // look.x is measured from the way the path runs; look.y is how far down he looks.
  turnHead(x, y) { this.look.x -= x; this.look.y = clamp(this.look.y + y, -1.15, 1.28); this.stared = 0; },
  // He can't see himself, but the water and the ground still can. His front legs come back when he looks down or reaches out.
  unseen() {
    this.walk = new Forepaws(this);
    const legs = [], limbs = []; this.B.cat.root.traverse(o => { o.layers.disable(1); if (o.material?.defines?.LIMB) { const J = o.material.uniforms.joints.value; if (!legs.includes(J)) legs.push(J); limbs.push([o, J]); } });
    this.paws = [[], []]; this.pawOn = [false, false]; for (const [o, J] of limbs) { const i = legs.indexOf(J); if (i < 2) { this.paws[i].push(o); o.material.defines.PAW_VIEW = 1; } }
  },
  showPaws(a, b) { [a, b].forEach((on, i) => { if (on !== this.pawOn[i]) { this.pawOn[i] = on; for (const o of this.paws[i]) on ? o.layers.enable(1) : o.layers.disable(1); } }); },
  // From a place in the world back to metres along the path and metres to the side.
  whereabouts(x, z, s = this.s) { const P = this.ch.place; for (let i = 0; i < 4; i++) { const p = P(s, 0), ds = -(x - p.x) * Math.sin(p.a) - (z - p.z) * Math.cos(p.a); s += ds * .9; if (Math.abs(ds) < 1e-3) break; } const p = P(s, 0); return { s, u: (x - p.x) * Math.cos(p.a) - (z - p.z) * Math.sin(p.a) }; },
  // What is under his feet: the path or the land, or whatever he has jumped on to.
  footing_(x, z, y, s, u) { let f = this.ch.roam.ground ? this.ch.roam.ground(x, z, s, u) : this.ch.floor?.(s, u) || 0; const S = this.B.world.space; if (S.solids.length && this.ch.roam.space !== false) { const q = S.floor(x, z, y + STEP, .05); if (q.y > f) f = q.y; } for (const o of this.ch.roam.solid) if (o[4] !== undefined && y > o[4] - STEP * .6 && Math.hypot(x - o[0], z - o[1]) < o[2] - .16) f = Math.max(f, o[4]); return f; },
  leap() { if (this.air || !this.control) return; this.vy = LEAP; this.air = true; this.sound.hiss({ d: .10, f: 700, q: .6, g: .05 }); this.cool = 0; },
  stalk(dt) {
    const R = this.ch.roam, q = this.stick();
    // In town Bramble can look around while following the street.
    // A deliberate look lingers; walking then brings the turn ahead back into view.
    if (this.guided) {
      this.stared = (this.stared || 0) + dt;
      this.lookHeld = Math.max(0, (this.lookHeld || 0) - dt);
    }
    const focused = this.quest?.steer?.(this, q, dt);
    if (this.guided && !focused) {
      if (q.y > 0 && this.stared > .85 && !this.lookHeld) this.look.x = turnTo(this.look.x, 0, 2.6, dt);
    }
    if (this.quest?.sDown && q.y < 0) q.y = 0;
    const L = this.look.x, a0 = this.ch.place(this.s).a, head = a0 + (this.guided ? 0 : L), run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.sprint, low = this.low_ = this.keys.has('ControlLeft') || this.keys.has('KeyC') || !!this.quest?.sDown && (this.keys.has('KeyS') || this.keys.has('ArrowDown')) || this.padLow || !!(this.touch && this.quest?.getDown && !this.push), pace = 1.85 * (low ? .45 : run ? 1.75 : 1) * (this.ch.pace || 1) * (q.y < -.1 ? .68 : 1); this.crouch = ease(this.crouch || 0, low ? 1 : 0, 9, dt);
    const V = this.vel ||= { x: 0, z: 0 }, fx = -Math.sin(head), fz = -Math.cos(head), rx = Math.cos(head), rz = -Math.sin(head);
    // Sidesteps need a shorter reach than forward strides.
    let sideways = q.x * Math.min(1, (run ? 1.96 : 1.46) / pace);
    if (this.guided) {
      // Ease off the sidestep before the kerb, without slowing the forward stride.
      if (sideways * this.u > 0) sideways *= 1 - smooth(Math.abs(this.u), .35, .88);
      else if (!q.x && q.y > 0) sideways = -this.u * .65 * q.y;
    }
    const wx = (fx * q.y + rx * sideways) * pace, wz = (fz * q.y + rz * sideways) * pace; const grip = this.air ? 2.2 : Math.hypot(wx, wz) > .1 ? 9 : 12; V.x = ease(V.x, wx, grip, dt); V.z = ease(V.z, wz, grip, dt);
    const at = this.at_ ||= v3(); let n = this.ch.place(this.s, this.u), x = n.x + V.x * dt, z = n.z + V.z * dt, y = this.fy;
    // The thing he is pushing, then trees and rocks, then walls and boxes.
    if (this.quest?.push) { const p = this.quest.push(this, { x, y, z }, dt); if (p) { x = p.x; z = p.z; } }
    for (const [a, b, r0, bush, top] of R.solid) { if (top !== undefined && y > top - STEP * .6) continue; const r = r0 + (bush === 1 ? .30 : .16), dx = x - a, dz = z - b, d = Math.hypot(dx, dz) || 1e-4; if (d < r) { x = a + dx / d * r; z = b + dz / d * r; } }
    for (const c of this.B.people.all) { if (!c.visible || !c.rig.root.visible) continue; const P = c.actor.pos, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1e-4, r = .52; if (d < r && Math.abs(P.y - y) < .5) { x = P.x + dx / d * r; z = P.z + dz / d * r; } }
    const S = this.B.world.space; if (S.solids.length && R.space !== false) { const h = this.hero, p = at; p.x = x; p.y = y; p.z = z; h.v.set(V.x, this.vy, V.z); h.grounded = !this.air; for (let i = 0; i < 3 && !S.clear(p, head + Math.PI, h); i++); x = p.x; z = p.z; if (Math.hypot(h.v.x - V.x, h.v.z - V.z) > .01) { V.x = h.v.x; V.z = h.v.z; } }
    let w = this.whereabouts(x, z); const [lo, hi] = R.width(w.s); if (R.wet && !this.air && R.wet(w.s, w.u) && !R.wet(this.s, this.u)) { if (!R.wet(w.s, this.u)) w.u = this.u; else if (!R.wet(this.s, w.u)) w.s = this.s; else w = { s: this.s, u: this.u }; }
    const s = clamp(w.s, this.low, this.cap), u = clamp(w.u, lo, hi); this.s = s; this.u = u; n = this.ch.place(s, u); this.speed = Math.hypot(V.x, V.z); this.yaw = L; const facing = this.ch.place(s).a - a0; if (Math.abs(facing) < .5) this.look.x -= facing * (R.steer === false ? 1 : 0);
    // Up, and down again.
    const f = this.footing_(n.x, n.z, y, s, u); if (this.air) { this.vy -= FALL * dt; this.fy += this.vy * dt; if (this.fy <= f && this.vy <= 0) { this.land(-this.vy); this.fy = f; this.air = false; this.vy = 0; } } else if (y - f > .24) { this.air = true; this.vy = 0; } else this.fy = f > y ? ease(y, f, 22, dt) : ease(y, f, 16, dt);
    if (R.wet && !this.air && R.wet(s, u) && !this.soaked) { this.soaked = 1; this.ch.dip?.(this); this.wait(1.2).then(() => { this.soaked = 0; }); }
    this.astray = Math.abs(u) > (R.stray ?? 1.9) && !this.quest?.busy ? (this.astray || 0) + dt : 0;
  },
  // Where the ribbon is tied: just under his chin, out of the way until you look down.
  leash(R) { const h = this.hero, P = this.pip; R.a = { x: h.pos.x + Math.sin(h.yaw) * .10, y: h.pos.y + .40, z: h.pos.z + Math.cos(h.yaw) * .10 }; R.b = P.tail ? { x: P.tail.x, y: P.tail.y, z: P.tail.z } : { x: P.pos.x, y: P.pos.y, z: P.pos.z }; },
  // Who is talking, and where their face is.
  speaker(who) { if (!who || who === 'Ember') return null; const c = this.ch.voice?.(who) || this.B.people.all.find(c => c.visible && c.look?.name === who); if (!c) return null; const p = c.actor.pos, y = c.actor.yaw, k = c.look.size ?? .295; return { x: p.x + Math.sin(y) * k * 1.4, y: p.y + k * (c.actor.rest || c.look.lounge ? 1.5 : 2.5), z: p.z + Math.cos(y) * k * 1.4 }; },
  // For the games: step out of her head and follow along behind. How she moves and where she looks stay exactly the same.
  // back, up: where the lens sits. ahead: how far past her it looks. Any of them can be changed while it runs.
  follow3(o = {}) {
    if (this.behind) { Object.assign(this.behind, o); return; } const c = this.cam; this.behind = { back: 2.3, up: .62, ahead: 1.9, low: .10, fov: 52, ...o };
    this.glide = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, t: this.t, sec: this.behind.sec || 1.7, out: true }; this.showPaws(false, false); this.chaseEye = null; this.ui.hint(null);
  },
  unfollow() { if (!this.behind) return; const c = this.cam; this.behind = null; this.glide = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, t: this.t, sec: 1.5 }; },
  overShoulder(dt) {
    const B = this.behind, R = this.ch.roam, H = this.hero.pos, p = this.ch.place(this.s, this.u), h = p.a - (p.a - this.ch.place(this.s).a) + this.look.x, pitch = clamp(this.look.y, -.75, .55), fx = -Math.sin(h), fz = -Math.cos(h), tall = this.cam.aspect < .8, back = B.back * (tall ? 1.35 : 1) * (1 - .12 * Math.abs(pitch)), ground = (x, z) => { const w = this.whereabouts(x, z); return R.ground ? R.ground(x, z, w.s, w.u) : this.ch.floor?.(w.s, w.u) || 0; };
    const y = this.fy, want = v3(p.x - fx * back + Math.cos(h) * (B.side || 0), y + .42 + B.up + pitch * 1.5 - .10 * (this.crouch || 0), p.z - fz * back - Math.sin(h) * (B.side || 0)); want.y = Math.max(want.y, ground(want.x, want.z) + .34); for (const [x, z, r, low, top] of R.solid) { if (low && want.y > ground(x, z) + r * 1.3 || top !== undefined && want.y > top + .1) continue; const dx = want.x - x, dz = want.z - z, d = Math.hypot(dx, dz) || 1e-4; if (d < r + .22) { want.x = x + dx / d * (r + .22); want.z = z + dz / d * (r + .22); } } if (B.fit) B.fit(want);
    const E = this.chaseEye ||= { ...want, lx: 0 }, k = 1 - Math.exp(-dt * 9), ky = 1 - Math.exp(-dt * 5); E.x += (want.x - E.x) * k; E.y += (want.y - E.y) * ky; E.z += (want.z - E.z) * k;
    const c = this.cam, a = B.ahead, aim = v3(p.x + fx * a, y + .42 + B.low - pitch * (1.0 + a * .55), p.z + fz * a); this.fov3 = ease(this.fov3 || B.fov, B.fov + (tall ? 16 : 0) + (this.speed > 2.3 ? 5 : 0), 4, dt);
    const q = this.prefs.calm ? 0 : .006, shake = this.shiver ? this.shiver * .6 : 0; c.position.set(E.x + q * Math.sin(this.t * .7) + shake, E.y + q * Math.sin(this.t) , E.z); c.up.set(0, 1, 0); c.lookAt(aim.x, aim.y, aim.z); c.fov = this.fov3; const S = this.view.settings; if (S) { S.aperture.value = ease(S.aperture.value, B.aperture ?? .30, 3, dt); S.focal.value = ease(S.focal.value, Math.hypot(H.x - E.x, H.y + .4 - E.y, H.z - E.z) + .2, 6, dt); }
  },
  // Eyelids, from the inside.
  lids(k) { let e = this.lid_; if (!e) { e = this.lid_ = document.createElement('div'); e.id = 'lids'; e.innerHTML = '<i></i><i></i>'; document.body.append(e); } if (Math.abs(k - (this.lidK ?? -1)) < .002) return; this.lidK = k; e.hidden = k < .01; e.children[0].style.transform = `translateY(${(k - 1) * 100}%)`; e.children[1].style.transform = `translateY(${(1 - k) * 100}%)`; },
  // Under water, and the drops it leaves on your face afterwards.
  plunge(k) { const e = this.sea_ ||= Object.assign(document.body.appendChild(document.createElement('div')), { id: 'sea' }); e.hidden = k < .01; e.style.opacity = k; },
  drops(n = 16) { const e = this.wet_ ||= Object.assign(document.body.appendChild(document.createElement('div')), { id: 'drops' }); e.innerHTML = ''; for (let i = 0; i < n; i++) { const d = document.createElement('i'), k = 10 + Math.random() ** 2 * 58; Object.assign(d.style, { left: Math.random() * 100 + '%', top: Math.random() * 90 + '%', width: k + 'px', height: k * (1 + Math.random() * .4) + 'px', animationDelay: Math.random() * 1.6 + 's', animationDuration: 2.4 + Math.random() * 3 + 's' }); e.append(d); } setTimeout(() => { e.innerHTML = ''; }, 7500); },
  // A face full of leaves. It clears by itself.
  leaves_(n = 12) { const e = this.leaf_ ||= Object.assign(document.body.appendChild(document.createElement('div')), { id: 'leaves' }); e.innerHTML = ''; for (let i = 0; i < n; i++) { const d = document.createElement('i'), k = 60 + Math.random() * 130; Object.assign(d.style, { left: -5 + 105 * (i + Math.random()) / n + '%', top: 10 + Math.random() * 45 + '%', width: k * .34 + 'px', height: k * 1.5 + 'px', rotate: -25 + Math.random() * 70 + 'deg', animationDelay: Math.random() * .22 + 's', animationDuration: .9 + Math.random() * .8 + 's' }); e.append(d); } setTimeout(() => { e.innerHTML = ''; }, 2400); },
  // Nobody swims into your eye. Closer than this and he slides round to one side.
  room(q) { const e = this.eye, a = this.aim; if (!e || !a) return; let dx = q.x - e.x, dy = q.y - e.y, dz = q.z - e.z; const d = Math.hypot(dx, dy, dz) || 1e-4, fx = (a.x - e.x) / 4, fy = (a.y - e.y) / 4, fz = (a.z - e.z) / 4, talk = this.ui.speaking && this.ui.speaking.who && this.ui.speaking.who !== 'Ember', R = talk ? 1.0 : .66, front = (dx * fx + dy * fy + dz * fz) / d; if (front < -.2 || d > R + .6) return; if (d < R) { const k = R / d; q.x = e.x + dx * k; q.y = e.y + dy * k; q.z = e.z + dz * k; } if (talk && front > .9) { const s = (dx * -fz + dz * fx) > 0 ? 1 : -1; q.x += -fz * s * .45; q.z += fx * s * .45; } },
  land(v) { this.drop = Math.min(.16, v * .020); this.sound.step_?.(1.6); if (v > 3) this.sound.hiss({ d: .09, f: 380, q: .7, g: .05 }); if (v > 2) this.kick(this.hero.pos, 5); },
  // Soft pads: a different sound for whatever he is walking on.
  trot(paw, run) {
    const S = this.sound, on = this.ch.roam.surface?.(this.s, this.u, this.fy) || 'grass', g = (run ? 1.35 : 1) * (this.crouch > .5 ? .3 : 1) * (.8 + Math.random() * .4);
    if (on === 'snow') S.crunch(.8 * g); else if (on === 'wood') { S.tone(150 + Math.random() * 40, { d: .07, g: .045 * g, to: 95, wet: .15 }); S.hiss({ d: .03, f: 1500, q: .8, g: .014 * g }); } else if (on === 'stone') { S.hiss({ d: .035, f: 1300 + Math.random() * 500, q: .9, g: .026 * g, wet: .15 }); } else if (on === 'wet') { S.hiss({ d: .09, f: 1700 + Math.random() * 700, q: .7, g: .034 * g, wet: .2 }); S.tone(500 + Math.random() * 300, { t: .01, d: .05, g: .008 * g, to: 900 }); } else { S.hiss({ d: .11, f: 2600 + Math.random() * 1200, q: .5, g: .017 * g }); S.hiss({ d: .05, f: 700, q: .7, g: .014 * g }); }
    if (this.ch.roam.leaves?.(this.s, this.u) && Math.random() < (run ? .8 : .35)) this.kick(paw, run ? 4 : 2);
  },
  // Leaves, petals or snow, thrown up from around his feet.
  kick(p, n) { const c = this.ch.roam.litter || [0xc8752e, 0xa8522a, 0xd6a040]; this.puffs ||= []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = .3 + Math.random() * .7; this.puffs.push({ x: p.x + Math.cos(a) * .12, y: this.fy + .04, z: p.z + Math.sin(a) * .12, vx: Math.cos(a) * v, vy: .8 + Math.random() * 1.1, vz: Math.sin(a) * v, w: Math.random() * 9, k: c[i % c.length], a: 1 }); } if (this.puffs.length > 60) this.puffs.splice(0, this.puffs.length - 60); },
  // One paw, out and down. Whatever is within reach hears about it.
  swipe() { if (!this.control || this.swing > (this.quest?.quick ? .20 : 0) || this.ui.open || this.ch.guide?.activate()) return; this.side = 1 - (this.side || 0); this.swing = .42; this.hit = false; this.sound.whoosh(.035, .18); },
  batting(dt) {
    if (this.swing > 0) { this.swing -= dt; const k = 1 - Math.max(0, this.swing) / .42; if (k > .42 && !this.hit) { this.hit = true; const e = this.eye, h = this.ch.place(this.s).a + this.look.x, c = Math.cos(this.look.y), p = v3(e.x - Math.sin(h) * c * .62, e.y - Math.sin(this.look.y) * .62 - .10, e.z - Math.cos(h) * c * .62); let near = null, best = 9; for (const o of this.toys || []) { const q = o.at?.() || o, d = Math.hypot(q.x - p.x, (q.y - p.y) * .8, q.z - p.z) - (o.r || .3); if (d < .22 && d < best) { best = d; near = o; } } const cat = !near && this.B.people.all.find(c => c.visible && c.rig.root.visible && Math.hypot(c.actor.pos.x - p.x, c.actor.pos.z - p.z) < .42); if (cat) { const to = wrap(Math.atan2(e.x - cat.actor.pos.x, e.z - cat.actor.pos.z) - cat.actor.yaw); if (Math.abs(to) < 1.3) { this.lead_(cat, { yaw: to, pitch: .05 }); this.wait(2.2).then(() => { if (cat.lead) this.lead_(cat, { yaw: 0, pitch: 0 }); }); } this.sound.tone(340, { a: .03, d: .22, g: .03, to: 420, type: 'triangle', wet: .3 }); } else if (near) near.bat(this, { x: -Math.sin(h), z: -Math.cos(h) }, p); else this.ch.bat?.(this, p, { x: -Math.sin(h), z: -Math.cos(h) }); this.companion?.startled?.(p); } }
    const on = this.swing > 0, k = on ? 1 - this.swing / .42 : 0, up = on ? Math.sin(Math.min(1, k * 1.5) * Math.PI * .62) : 0; this.reach_ = ease(this.reach_ || 0, up, 30, dt); return { on, up: this.reach_, k };
  },
  // Between walks he looks at whoever is talking, or wherever the scene points him.
  gazing(eye, dt) {
    const n = this.ch.place(this.s), O = this.pip.pos, B = this.home, P = B && this.pipAt && this.pip.visible ? { x: B.x + (O.x - B.x) * .22, y: B.y + (O.y - B.y) * .22, z: B.z + (O.z - B.z) * .22 } : O, G = this.gazeAt?.(), who = this.ui.speaking && this.speaker?.(this.ui.speaking.who); let t = G ? (G.x !== undefined ? G : xyz(this.ch.place(G.s, G.u, G.y))) : who || P, d = Math.hypot(t.x - eye.x, t.z - eye.z); if (!G && !who && (d < .45 || !this.pip.visible)) { t = xyz(this.ch.place(this.s + 5, this.u * .5, eye.y)); d = 5; }
    this.sees = Math.hypot(t.x - eye.x, t.y - eye.y, t.z - eye.z); const yaw = Math.atan2(-(t.x - eye.x), -(t.z - eye.z)) - n.a, k = this.cut ? 99 : (G?.k ?? 3.0); this.look.x = turnTo(this.look.x, yaw, k, dt); this.clear_ = ease(this.clear_ || 0, this.ui.speaking && !G ? .03 : 0, 2.4, dt); this.look.y = ease(this.look.y, clamp(-Math.atan2(t.y - eye.y, d) * (G ? 1 : .85) + this.clear_, -1.1, 1.36), k, dt);
  },
  scatter(dt) {
    for (const f of this.puffs || []) { f.a -= dt * .9; f.vy -= 4.2 * dt; f.vx *= 1 - 2 * dt; f.vz *= 1 - 2 * dt; f.x += f.vx * dt + .1 * Math.sin(this.t * 7 + f.w) * dt; f.y = Math.max(this.fy + .02, f.y + f.vy * dt); f.z += f.vz * dt; if (f.a > 0) this.fx.dot(f.x, f.y, f.z, .026, f.k, .9 * Math.min(1, f.a * 2), 0); } if (this.puffs) this.puffs = this.puffs.filter(f => f.a > 0);
  },
  eyes(dt) {
    const s = this.s, u = this.u, p = this.ch.place(s, u), sit = this.goal?.sit ? 1 : 0, calm = this.prefs.calm ? 0 : 1; if (this.fy === undefined || this.cut) { this.fy = this.footing_(p.x, p.z, this.perched ?? (this.ch.floor?.(s, u) || 0), s, u); this.vy = 0; this.air = false; }
    if (this.floating) { this.fy = this.ch.floor(s, u); this.air = false; this.vy = 0; } else if (!this.control) { const f = this.perched ?? this.footing_(p.x, p.z, Math.min(this.fy, (this.ch.floor?.(s, u) || 0) + .4), s, u); this.air = false; this.vy = 0; this.fy = Math.abs(this.fy - f) > 2 ? f : ease(this.fy, f, 7, dt); }
    this.tall = this.cut ? TALL : ease(this.tall ?? TALL, (this.lying || this.goal?.curl > .5 ? .34 : sit ? .72 : TALL) - .26 * (this.crouch || 0) * (this.control ? 1 : 0), 4, dt); this.drop = ease(this.drop || 0, 0, 7, dt); this.sag = ease(this.sag || 0, this.drop, 20, dt);
    const walk = this.walk;
    if (this.control) walk.update(dt);
    else walk.ready = false;
    const focus = this.control ? smooth(this.look.y, .50, 1.07) : 0;
    if (this.view.pawFocus) this.view.pawFocus.value = focus;
    const m = this.control && !this.air ? Math.min(1.18, walk.speed / 1.6) * calm : 0;
    this.gait = ease(this.gait || 0, m, 10, dt);
    const b = (walk.index + walk.phase) * Math.PI, G = this.gait;
    const bob = -.009 * Math.cos(2 * b - .68) * G + .0035 * Math.sin(this.t * 1.6) * calm;
    const sway = -.012 * Math.sin(b) * G, W = this.batting(dt);
    const over = this.control && this.ch.roam.wet?.(s + .8 * Math.cos(this.look.x), u - .8 * Math.sin(this.look.x)) ? clamp((this.look.y - .55) / .35) : this.control ? 0 : this.over || 0; this.lean = ease(this.lean || 0, over, 3, dt);
    if (this.lean > .25 !== !!this.tucked) { this.tucked = this.lean > .25; for (const l of this.paws) for (const o of l) this.tucked ? o.layers.disable(5) : o.layers.enable(5); }
    const eye = v3(p.x, this.fy + this.tall + bob - this.sag * .8 - .16 * this.lean, p.z); if (!this.control) this.gazing(eye, dt); const h = p.a - (this.ch.place(s, u).a - this.ch.place(s).a) + this.look.x, y = -this.look.y - this.sag * .35 + .004 * Math.cos(b * 2) * G, fx = -Math.sin(h), fz = -Math.cos(h), c = Math.cos(y), out = AHEAD + .06 * this.lean + .035 * focus;
    eye.x += fx * out + Math.cos(h) * sway; eye.z += fz * out - Math.sin(h) * sway; this.eye = eye; this.aim = v3(eye.x + fx * c * 4, eye.y + Math.sin(y) * 4, eye.z + fz * c * 4); const V = this.vel || v3(), side = this.control ? V.x * Math.cos(h) - V.z * Math.sin(h) : 0; this.tip = ease(this.tip || 0, -side * .013 * calm + .006 * Math.sin(b) * G + (this.shiver || 0), this.shiver ? 40 : 7, dt); this.fov = ease(this.fov || 64, (this.cam.aspect < .8 ? 80 : 64) + (this.control && this.speed > 2.3 ? 7 : 0) - (this.quiet_ ? 6 : 0), 5, dt); this.cut = false;
    const S = this.view.settings, P = this.pip.pos, d = Math.hypot(P.x - eye.x, P.y - eye.y, P.z - eye.z), seen = this.pip.visible && d < 3.2 && ((P.x - eye.x) * fx + (P.z - eye.z) * fz) / d > .55; if (S) { S.aperture.value = ease(S.aperture.value, this.control ? (seen ? .10 : .30) * (1 - focus) : this.deep ?? .85, 2.4, dt); S.focal.value = ease(S.focal.value, !this.control ? Math.max(.45, this.sees || 6) : focus > .5 ? this.tall : seen ? Math.max(.4, d) : 6, 7, dt); }
    const down = this.control && this.look.y > .29 && this.lean < .3 && !this.behind;
    const L = W.on ? this.side : -1, scripted = !!(!this.control && this.pawing && this.goal?.out);
    if (this.behind) this.showPaws(false, false); else this.showPaws(down || L === 0 || scripted, down || L === 1 || scripted);
    if (this.control) {
      this.lead ||= { actor: this.hero, pitch: 0, yaw: 0, dip: 0, blink: 0, tilt: 0, curl: 0 };
      this.lead.foreleg = this.behind ? null : walk.pose;
      const out = [0, 0], up = [0, 0];
      if (L >= 0) { out[L] = this.behind ? .55 : 1.35 + .55 * Math.sin(W.k * Math.PI); up[L] = (this.behind ? 1.15 : 2.15) * W.up; }
      this.goal = { pitch: this.look.y * .75 + .55 * this.lean, yaw: 0, dip: Math.max(0, this.look.y) * .25 + .5 * this.lean, tilt: .30 * this.lean, blink: 0, out, up };
      if (this.behind) { const C = this.crouch || 0, b = this.behind; Object.assign(this.goal, { rise: -.74 * C, pitch: .05 + .06 * C, dip: .30 * C, tilt: .07 * C, yaw: 0, response: 11, ...(b.pose?.() || {}) }); if (L < 0) { out[0] = out[1] = .62 * C; out[2] = out[3] = .25 * C; } }
      this.headed = true;
    } else if (this.headed) {
      if (this.lead) this.lead.foreleg = null;
      this.headed = false;
      this.goal = null;
    }
    this.shutK = ease(this.shutK || 0, this.control ? 0 : (this.goal?.blink || 0) * .97, 6.5, dt); this.lids(this.shutK);
    if (this.control && !this.taught && !this.guided && !this.behind) { this.taught = this.t; this.ui.hint(this.touch ? 'Hold to walk, drag to look around' : 'Click, then move the mouse to look. W A S D to walk, Space to jump, click to use a paw'); this.wait(9).then(() => this.ui.hint(null)); }
    const cam = this.cam; if (this.behind) { this.overShoulder(dt); this.glided(cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return; } cam.position.set(eye.x, eye.y, eye.z); cam.up.set(Math.cos(h) * Math.sin(this.tip), Math.cos(this.tip), -Math.sin(h) * Math.sin(this.tip)); cam.lookAt(this.aim.x, this.aim.y, this.aim.z); cam.fov = this.fov; this.glided(cam); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  } };
