import './style.css';
import { loadEngine, props, makePip } from './engine.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { lane } from './chapters/firefly-lane.js';
const $ = id => document.getElementById(id), KEY = 'bellweather.story.1', Q = new URLSearchParams(location.search), dev = Q.has('dev');
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing */ }
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turnTo = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));
class Game {
  constructor(ch) {
    this.ch = ch; this.prefs = { sound: .8, music: .6, text: '1', quality: 'auto', calm: matchMedia('(prefers-reduced-motion: reduce)').matches, ...saved.prefs }; this.reached = saved.reached || 0; this.sound = new Sound(); this.touch = matchMedia('(pointer: coarse)').matches; this.t = 0; this.s = 0; this.u = .12; this.yaw = 0; this.cap = 0; this.low = 0; this.speed = 0; this.control = false; this.waits = []; this.keys = new Set(); this.look = { x: 0, y: 0 }; this.push = 0; this.shot = null; this.idle = 0; this.running = false; this.rate = 1;
    this.ui = new UI(this); this.eye = v3(); this.aim = v3(); this.fov = 50; this.pv = v3(); this.pose = null; this.lead = null; this.input();
  }
  async load(say) {
    const E = this.E = await loadEngine(), B = this.B = await E.open({ say }); this.hero = B.hero; this.view = B.view; this.cam = B.view.camera; this.fx = E.sparks(B.view); this.kit = props(E, B.view); this.ch.build(E, B.view, this.kit, this.fx); this.pip = makePip(E, B.view, this.fx); this.view.weather = this.ch.weather; this.sound.town = B.audio; B.hero.assist = () => null;
    // Everyone else is indoors tonight.
    for (const p of B.people.all) { p.rig.root.visible = p.shade.visible = false; } B.view.u.peek.value = 0; B.view.u.chase.value = 1; this.prefsChanged(); addEventListener('resize', () => this.view.resize?.());
  }
  input() {
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (!this.running) return; if (c === 'Escape' || c === 'KeyM') { if (!this.ui.open && !this.finished) { e.preventDefault(); this.ui.book(); } return; } if (this.ui.open) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault(); if (!e.repeat) { if (this.ui.speaking) { if (['Space', 'Enter', 'KeyE', 'ArrowRight'].includes(c)) { e.preventDefault(); this.ui.next(); } } else if (c === 'KeyE') this.meow(); } this.keys.add(c); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); document.addEventListener('visibilitychange', () => { this.keys.clear(); if (document.hidden) this.sound.ctx?.suspend(); else if (this.running) this.sound.ctx?.resume(); });
    const v = $('harbour'); let id = null, x, y, moved; v.onpointerdown = e => { id = e.pointerId; v.setPointerCapture(id); x = e.clientX; y = e.clientY; moved = 0; if (e.pointerType !== 'mouse') this.push = 1; }; v.onpointermove = e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!this.control) return; this.look.x = Math.max(-1.25, Math.min(1.25, this.look.x - dx * .0042)); this.look.y = Math.max(-.32, Math.min(.45, this.look.y + dy * .003)); this.lookHeld = 1.6; }; const up = e => { if (e.pointerId === id) { id = null; this.push = 0; if (moved < 6 && this.ui.speaking) this.ui.next(); } }; v.onpointerup = up; v.onpointercancel = up;
  }
  axis() { let a = 0; const k = this.keys; if (k.has('KeyW') || k.has('ArrowUp')) a += 1; if (k.has('KeyS') || k.has('ArrowDown')) a -= 1; a += this.push; for (const p of navigator.getGamepads?.() || []) if (p?.connected) { const y = p.axes[1]; if (Math.abs(y) > .2) a -= y; const rx = p.axes[2] || 0; if (Math.abs(rx) > .2 && this.control) { this.look.x = Math.max(-1.25, Math.min(1.25, this.look.x - rx * .03)); this.lookHeld = 1; } const b = p.buttons[0]?.pressed, m = p.buttons[9]?.pressed; if (b && !this.pad) { if (this.ui.speaking) this.ui.next(); else this.meow(); } if (m && !this.padM && !this.ui.open) this.ui.book(); this.pad = b; this.padM = m; } return Math.max(-1, Math.min(1, a)); }
  // Story clock: these all stop while the storybook is open.
  wait(sec) { return new Promise(r => this.waits.push({ at: this.t + sec, r })); }
  until(f) { return new Promise(r => this.waits.push({ f, r })); }
  tween(sec, f) { const t0 = this.t; return new Promise(r => this.waits.push({ r, step: () => { const k = Math.min(1, (this.t - t0) / sec); f(k); return k >= 1; } })); }
  meowed(sec) { return new Promise(r => { const end = this.t + sec; this.heard = false; this.waits.push({ step: () => this.heard || this.t > end, r: () => r(this.heard) }); }); }
  moveCat(s, u, yaw, sec) { const s0 = this.s, u0 = this.u, y0 = this.yaw; return this.tween(sec, k => { const e = k * k * (3 - 2 * k); this.s = s0 + (s - s0) * e; this.u = u0 + (u - u0) * e; this.yaw = y0 + (yaw - y0) * e; }); }
  meow() { if (!this.running || this.filming || this.ui.speaking || this.ui.open || this.t < (this.meowAt || 0)) return; this.meowAt = this.t + .8; this.sound.meow(this.t % 3 | 0); this.B.life.event('meow'); this.heard = true; if (this.free) { this.idle = 0; this.joy = 1; this.wait(.35).then(() => this.sound.sparkle()); this.ui.prompt(false); } }
  bark(text, sec) { this.ui.bark(text); [...text].forEach((c, i) => { if (i % 3 === 0) this.wait(i * .034).then(() => this.sound.babble(c)); }); const id = this.barkId = (this.barkId || 0) + 1; return this.wait(sec).then(() => { if (this.barkId === id) this.ui.bark(null); }); }
  async film(run) { this.filming = true; this.under = false; this.control = false; $('open').hidden = true; $('black').style.opacity = 0; await run(); this.filming = this.under = false; $('open').hidden = false; }
  fade(on) { $('black').style.opacity = on ? 1 : 0; return new Promise(r => setTimeout(r, 1100)); }
  save(n) { this.reached = Math.max(this.reached, n); this.at = n; this.store(); }
  store() { try { localStorage.setItem(KEY, JSON.stringify({ at: this.at ?? saved.at ?? 0, reached: this.reached, prefs: this.prefs })); } catch { /* nothing to keep it in */ } }
  prefsChanged() { this.sound.vol = { sound: this.prefs.sound, music: this.prefs.music }; this.sound.volumes(); if (this.view) this.view.setQuality(this.prefs.quality); this.store(); }
  restart() { this.at = 0; this.store(); location.reload(); }
  resume() { this.keys.clear(); if (this.finished) { location.reload(); } }
  finish() { this.finished = true; $('black').style.opacity = 1; this.at = 0; this.store(); this.ui.book(1); }
  catPos() { return this.ch.place(this.s, this.u); }
  // How Bramble holds his head in a scene. null hands him back to the engine.
  act(p) { if (!p) { this.goal = null; return; } this.goal = { pitch: 0, yaw: 0, dip: 0, blink: 0, ...(this.goal || {}), ...p }; this.lead ||= { actor: this.hero, pitch: 0, yaw: 0, dip: 0, blink: 0, tilt: 0, curl: 0 }; }
  // Pip swims ahead, stops and waits.
  follow() { this.free = true; this.idle = 0; this.gap = 2; this.pipAt = t => { const moving = this.speed > .2; this.gap = ease(this.gap, moving ? 2.7 + .9 * Math.sin(t * .8) : this.idle > 7 ? .95 : 1.9, moving ? 1.2 : 1.8, this.dt); const j = this.joy > 0 ? this.joy : 0; return { s: Math.min(this.s + this.gap, this.ch.end + 3), u: .3 + .4 * Math.sin(t * .63) * (this.idle > 7 ? .1 : 1), y: (this.idle > 7 ? .72 : 1.0) + .15 * Math.sin(t * 1.1) + .35 * Math.sin(j * Math.PI), look: moving ? 'ahead' : 'cat', spin: j }; }; }
  go(from) { this.s = this.ch.spawn[from]; this.running = true; $('title').hidden = true; $('open').hidden = false; this.sound.start(); this.at = from; this.u = 0; if (from) { $('black').style.opacity = 0; Object.assign(this.pip.pos, xyz(this.ch.place(this.s + 1.9, .2, 1))); } this.cut = true; this.ch.story(Object.assign(this, { act: this.act.bind(this) }), from).catch(e => { console.error(e); throw e; }); $('harbour').focus(); }
  update(dt) {
    this.dt = dt; this.t += dt; const t = this.t, h = this.hero, B = this.B, now = this.waits; this.waits = []; for (const w of now) { if (w.step ? w.step() : w.f ? w.f() : t >= w.at) w.r(); else this.waits.push(w); }
    const a = this.control ? this.axis() : 0, want = a * (a < 0 ? 1.1 : 1.72); this.speed = this.control ? ease(this.speed, want, 7, dt) : 0;
    if (this.control) { this.s = Math.max(this.low, Math.min(this.cap, this.s + this.speed * dt)); if (this.s >= this.cap && this.speed > 0) this.speed = 0; this.u = ease(this.u, .12 * Math.sin(this.s * .3) * Math.min(1, this.s / 5), .9 * Math.min(1, Math.abs(this.speed)), dt); this.yaw = ease(this.yaw, 0, 4, dt); }
    // Bramble follows the path; the engine still moves every leg, plants his paws and shakes his fur.
    const p = this.ch.place(this.s, this.u), dx = p.x - (this.px ?? p.x), dz = p.z - (this.pz ?? p.z), d = Math.min(.2, Math.hypot(dx, dz)), back = this.speed < -.05; this.px = p.x; this.pz = p.z; h.pos.set(p.x, 0, p.z); h.yaw = Math.PI + p.a + this.yaw; h.v.set(dx / dt, 0, dz / dt); h.speed = ease(h.speed, d / dt, 11, dt); h.grounded = true; h.rest = false; const st = h.stride; h.stride += (back ? -1 : 1) * d / .92; if (Math.floor(h.stride * 4) !== Math.floor(st * 4) && d / dt > .2) this.sound.step_(.8);
    this.idle = this.control && d / dt < .05 ? this.idle + dt : 0; if (this.free && this.control && this.idle > 8.5 && !this.asked) { this.asked = true; this.sound.taps(); this.ui.prompt(true); this.wait(6).then(() => { this.ui.prompt(false); this.wait(14).then(() => { this.asked = false; }); }); } this.joy = Math.max(0, (this.joy || 0) - dt / 1.1);
    this.swim(t, dt);
    // Between scenes he watches Pip.
    if (this.lead) { const L = this.lead, G = this.goal; let q = G; if (!q) { q = { pitch: .05, yaw: 0, dip: 0, blink: 0 }; } for (const k of ['pitch', 'yaw', 'dip']) L[k] = ease(L[k], q[k] + (k === 'pitch' ? .02 * Math.sin(t * 1.9) : k === 'yaw' ? .03 * Math.sin(t * .8) : 0), 5.5, dt); L.blink = q.blink || (Math.sin(t * 1.31) > .995 ? 1 : 0); if (!G && Math.abs(L.yaw) < .04 && L.dip < .03) this.lead = null; }
    this.camera(dt);
    const v = this.view, U = v.u; B.life.advance(t, dt); B.cat.update(t, dt, false, false, this.lead || undefined); for (const c of B.people.all) c.rig.root.visible = c.shade.visible = false; U.catAt.value.copy(h.pos); U.catAngle.value = h.yaw; U.chase.value = this.shot ? 0 : 1; U.peek.value = 0; v.brush([{ actor: h }], dt); this.ch.update(t, dt, this.s, this); this.pip.update(t, dt); this.fx.flush(); B.life.update(t, dt, false, undefined); this.ui.update(dt);
  }
  swim(t, dt) {
    const f = this.pip, h = this.hero.pos; f.sparkle = f.sparkle > 1 ? ease(f.sparkle, 1, .8, dt) : f.sparkle;
    if (this.pipAt) { const g = this.pipAt(t, dt), q = this.ch.place(g.s, g.u, g.y), k = g.slow ? 5 : g.near ? 22 : 13, P = f.pos, V = this.pv; for (const c of 'xyz') { V[c] += ((q[c] - P[c]) * k - V[c] * 2 * Math.sqrt(k) * .92) * dt; P[c] += V[c] * dt; } let yaw = g.look === 'cat' ? Math.atan2(h.x - P.x, h.z - P.z) : q.a + Math.PI; if (g.look !== 'cat' && Math.hypot(V.x, V.z) > .6) yaw = Math.atan2(V.x, V.z); this.turn = turnTo(this.turn ?? yaw, yaw, 6, dt); f.yaw = this.turn + (g.spin ? (1 - g.spin) * 6.283 : 0); f.pitch = ease(f.pitch, g.look === 'up' ? .9 : Math.max(-.6, Math.min(.6, V.y * .3)), 6, dt); this.lastPip = null; }
    else { const P = f.pos, L = this.lastPip; if (L && Math.hypot(P.x - L.x, P.z - L.z) > 1e-4) f.yaw = this.turn = turnTo(this.turn ?? f.yaw, Math.atan2(P.x - L.x, P.z - L.z), 14, dt); this.lastPip = xyz(P); this.pv = v3(); }
  }
  camera(dt) {
    let eye, look, fov = 50, k = 3.4; const P = (s, u, y) => xyz(this.ch.place(s, u, y)), O = this.ch.place(0), line = (s, u, y) => ({ x: O.x + u, y, z: O.z - s });
    if (this.shot) { const f = this.shot(); const at = f.straight ? line : P; eye = at(...f.eye); look = at(...f.look); fov = f.fov; k = 2.3; if (this.cam.aspect < 1) fov = Math.min(78, fov * (1.12 / Math.sqrt(this.cam.aspect))); } else {
      if (this.lookHeld > 0) this.lookHeld -= dt * (this.speed > .2 ? 1 : .15); else { this.look.x = ease(this.look.x, 0, 1.6, dt); this.look.y = ease(this.look.y, 0, 1.6, dt); }
      const c = P(this.s, this.u * .4, 0), h = this.ch.place(this.s - .8).a * .4 + this.ch.place(this.s + 2.4).a * .6 + this.look.x, fx = -Math.sin(h), fz = -Math.cos(h), back = this.cam.aspect < .8 ? 3.1 : 2.75; eye = v3(c.x - fx * back, 1.28 + this.look.y * 2, c.z - fz * back); look = v3(c.x + fx * 2.6, .74 - this.look.y * 1.5, c.z + fz * 2.6); if (this.cam.aspect < .8) fov = 62;
      // Stay between the housefronts.
      const n = this.ch.place(this.s), rx = Math.cos(n.a), rz = -Math.sin(n.a), o = P(this.s), side = (eye.x - o.x) * rx + (eye.z - o.z) * rz, m = Math.max(-1.35, Math.min(1.35, side)) - side; eye.x += rx * m; eye.z += rz * m;
    }
    if (this.cut) { this.eye = eye; this.aim = look; this.fov = fov; this.cut = false; } const q = 1 - Math.exp(-k * dt); for (const c of 'xyz') { this.eye[c] += (eye[c] - this.eye[c]) * q; this.aim[c] += (look[c] - this.aim[c]) * q; } this.fov += (fov - this.fov) * q;
    const c = this.cam, w = this.prefs.calm ? 0 : .006; c.position.set(this.eye.x + Math.sin(this.t * .63) * w, this.eye.y + Math.sin(this.t * .9) * w, this.eye.z); c.up.set(0, 1, 0); c.lookAt(this.aim.x, this.aim.y, this.aim.z); c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  frame(now) {
    const raw = (now - (this.last || now)) / 1000; this.last = now; let dt = Math.min(.05, raw) * this.rate; if (!this.running || this.ui.open || document.hidden) return;
    const hidden = this.filming && !this.under; for (; dt > 0; dt -= .034) this.update(Math.max(.001, Math.min(.034, dt))); this.sound.update(raw, this.t, this); this.view.adapt(raw); if (!this.finished && !hidden) this.view.render(this.t, false, null, Math.min(.05, raw), false);
  }
}
const xyz = p => ({ x: p.x, y: p.y, z: p.z });
const game = new Game(lane), nav = document.querySelector('#title nav'); if (dev) window.game = game; let at = saved.at === 3 ? 0 : Math.min(2, saved.at || 0); $('begin').textContent = at ? 'Carry on' : 'Begin the story'; $('again').hidden = !at; $('begin').onclick = () => game.go(at); $('again').onclick = () => game.go(0); $('settingsT').onclick = () => game.ui.book(); $('title').hidden = false; $('black').style.opacity = 0;
document.fonts.ready.then(() => game.load(t => { $('progress').textContent = t; })).then(() => { game.cut = true; game.s = 0; game.pip.visible = false; game.update(.016); game.view.render(.016, false, null, .016, false); game.t = 0; $('boot').hidden = true; nav.hidden = false; $('begin').focus({ focusVisible: false }); if (dev && Q.has('at')) game.go(+Q.get('at')); const loop = n => { requestAnimationFrame(loop); game.frame(n); }; requestAnimationFrame(loop); }).catch(e => { console.error(e); $('boot').hidden = false; $('progress').textContent = `${e.message}. Try a recent version of Chrome, Edge, Firefox or Safari.`; });
$('harbour').addEventListener('webglcontextlost', () => { game.running = false; $('black').style.opacity = 1; alert('The picture was lost. Reload the page to carry on from your last page.'); });
