import './style.css';
import './game-ui.css';
import { FirstPerson } from './first.js';
import { companion } from './companion.js';
import { feelings } from './feelings.js';
import { makeEmber } from './ember.js';
import { loading } from './loading.js';
import { loadEngine, surfaces, props, makePip } from './engine.js';
import { Sound } from './audio.js';
import { UI } from './ui.js';
import { route } from './route.js';
import { GAMES } from './quests/score.js';
import { readyReel } from './film.js';
import { canal } from './chapters/sleeping-canal.js';
import { woods } from './chapters/whispering-woods.js';
import { lane } from './chapters/firefly-lane.js';
import { bathhouse } from './chapters/mountain-bathhouse.js';
import { later } from './chapters/one-year-later.js';
import { above } from './chapters/above-the-clouds.js';
import { peaks } from './chapters/silent-peaks.js';
import { market } from './chapters/lantern-market.js';
const BOOK = [{ ...lane, art: 'F1-10' }, { ...market, art: 'F2-06' }, { ...canal, art: 'F3-00' }, { ...woods, art: 'C4-title' }, { ...bathhouse, art: 'C5-title' }, { ...peaks, art: 'C6-title' }, { ...above, art: 'C7-title' }, { ...later, art: 'C8-asleep' }], chapterOf = n => BOOK.findLastIndex(c => n >= c.first);
const $ = id => document.getElementById(id), KEY = 'bellweather.story.1', Q = new URLSearchParams(location.search), dev = Q.has('dev');
const sample = Q.get('try');
const previews = GAMES;
const preview = Object.hasOwn(previews, sample) ? sample : null;
let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing */ }
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), turnTo = (a, b, k, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt));
class Game {
  constructor() {
    this.preview = preview; this.ch = BOOK[0]; this.prefs = { sound: .8, music: .6, voice: .8, text: '1', linger: '1', quality: 'auto', calm: matchMedia('(prefers-reduced-motion: reduce)').matches, ...saved.prefs }; this.reached = saved.reached || 0; this.sound = new Sound(); this.touch = matchMedia('(pointer: coarse)').matches; this.t = 0; this.s = 0; this.u = .12; this.yaw = 0; this.cap = 0; this.low = 0; this.speed = 0; this.control = false; this.waits = []; this.keys = new Set(); this.look = { x: 0, y: 0 }; this.push = 0; this.shot = null; this.idle = 0; this.running = false; this.rate = 1;
    this.ui = new UI(this); addEventListener('resize', () => this.view?.resize?.()); this.eye = v3(); this.aim = v3(); this.fov = 50; this.pv = v3(); this.lead = null; this.input();
  }
  // Build one chapter's map on a fresh canvas, then put the old one away.
  async load(i) {
    const first = !this.E, meter = loading($('boot'), first);
    try {
      const E = this.E ||= await loadEngine(meter);
      await meter.scene();
      let textures = 0;
      const say = () => meter.mark(first ? 70 : 15, 'Loading textures');
      E.surfaces = (image, size) => surfaces(image, size, () => {
        textures++;
        const stage = textures < 4 ? 'Loading textures · ' + textures + ' of 4' : 'Preparing graphics';
        meter.mark(first ? 70 + textures * 4 : 15 + textures * 13, stage);
      });
      await this.buildChapter(i, say, meter);
      await meter.finish();
    } catch (error) {
      meter.fail(error);
      throw error;
    }
  }
  async buildChapter(i, say, meter) {
    const E = this.E, ch = BOOK[i], old = this.view && { view: this.view, canvas: this.canvas, town: this.sound.town, sized: this.sized }, canvas = this.canvas = old ? Object.assign(document.createElement('canvas'), { id: 'harbour' }) : $('harbour'); if (old) $('view').prepend(canvas);
    canvas.addEventListener('webglcontextlost', () => { if (canvas !== this.canvas) return; this.running = false; $('black').style.opacity = 1; alert('The picture was lost. Reload the page to carry on from your last page.'); });
    E.look = Q.get('look') === 'painted' ? 'painted' : 'anime'; E.real = !['anime', 'painted'].includes(Q.get('look')); /* a realistic world round the same cats; ?look=anime is the one before it */ E.flat = undefined; this.first = !!ch.roam && Q.get('view') !== 'third'; this.roams = this.first || !!ch.roam && Q.get('walk') === 'free'; /* each world listens for resizes: note it, or the world can never be let go */ const sized = this.sized = [], listen = window.addEventListener; window.addEventListener = (k, f, o) => { if (k === 'resize') sized.push(f); listen.call(window, k, f, o); }; let B; try { B = this.B = await E.open({ say, canvas, weather: ch.weather, boats: ch.boats, birds: ch.birds, quiet: ch.quiet, map: ch.map?.(E, this.entry), more: ch.people && (w => ch.people(w, E)) }); } finally { window.addEventListener = listen; } meter.mark(91, 'Placing characters');
    await meter.paint();
    this.ch = ch; document.body.classList.toggle('bright', !!ch.crunch); this.number = i; this.hero = B.hero; this.view = B.view; this.cam = B.view.camera; this.fx = E.sparks(B.view); this.kit = props(E, B.view); ch.build(E, B.view, this.kit, this.fx); this.pip = (this.first || Q.get('fish') === 'film' ? makeEmber : makePip)(E, B.view, this.fx); await ch.prepare?.(this, meter); this.view.weather = ch.weather; if (dev && Q.get('time') === 'day') Object.defineProperty(this.view, 'weather', { get: () => 'day', set() {} }); this.sound.town = B.audio; B.hero.assist = () => null;
    B.view.u.peek.value = 0; B.view.u.chase.value = 1; this.prefsChanged(); Object.assign(this, { s: 0, u: 0, yaw: 0, speed: 0, low: 0, px: null, pz: null, ps: null, lying: false, high: false, lead: null, goal: null, shot: null, pipAt: null, free: false, look: { x: 0, y: 0 }, pv: v3() });
    if (old) { old.sized.forEach(f => removeEventListener('resize', f)); old.town?.ctx?.close(); old.view.scene.traverse(o => { o.geometry?.dispose(); }); old.view.renderer.dispose(); old.view.renderer.forceContextLoss(); old.canvas.remove(); if (this.sound.ctx) { B.audio.unlock(); this.sound.volumes(); } }
    meter.mark(96, 'Rendering the first frame');
    await meter.paint();
    // Draw it once out of sight, so nothing stutters when the page turns.
    this.cut = true; if (this.first) { this.unseen(); this.companion = companion(this); this.feel = feelings(this); this.home = null; this.toys = []; this.fy = undefined; this.quest = null; } this.pip.visible = false; const t = this.t; this.update(.016); this.view.render(.016, false, null, .016, false); this.t = t; this.cut = true; if (ch.warm) { await meter.paint(); ch.warm(this); }
  }
  async turnPage(i) {
    this.waits = []; // whatever the last chapter was still waiting for stays there
    const c = BOOK[i], card = $('card'); this.running = false; $('open').hidden = true; $('cardArt').style.backgroundImage = `url(panels/${c.art}.webp)`; const im = new Image(); im.src = `panels/${c.art}.webp`; await im.decode().catch(() => {}); card.querySelector('.over').textContent = c.label || `Chapter ${i + 1}`; card.querySelector('h2').textContent = c.title; card.className = ''; card.hidden = false; $('black').style.opacity = 0; this.sound.level.wind = 0; const shown = performance.now(); await new Promise(r => setTimeout(r, 1300));
    card.lastElementChild.append($('boot'));
    this.entry = c.first; await this.load(i); await new Promise(r => setTimeout(r, Math.max(0, 4200 - (performance.now() - shown)))); this.go(c.first); card.classList.add('leave'); setTimeout(() => { card.hidden = true; }, 1900);
  }
  input() {
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (!this.running) return; if (c === 'Escape' || c === 'KeyM') { if (!this.ui.open && !this.finished) { e.preventDefault(); this.ui.book(); } return; } if (this.ui.open) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault(); if (!e.repeat) { if (this.ui.speaking) { if (['Space', 'Enter'].includes(c)) { e.preventDefault(); this.ui.next(); } } else if (c === 'KeyE') this.callEmber(); else if (c === 'Space' && this.first) this.leap(); else if (c === 'KeyF' && this.first) this.swipe(); } this.keys.add(c); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); document.addEventListener('visibilitychange', () => { this.keys.clear(); if (document.hidden) this.sound.ctx?.suspend(); else if (this.running) this.sound.ctx?.resume(); });
    const v = $('view'); let id = null, x, y, moved; v.onpointerdown = e => { if (this.first && document.pointerLockElement === v && !this.ui.speaking) this.swipe(); if (this.first && !this.activity && e.pointerType === 'mouse' && !document.pointerLockElement && !this.ui.open) { try { v.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } } id = e.pointerId; if (!this.first || e.pointerType !== 'mouse') v.setPointerCapture(id); x = e.clientX; y = e.clientY; moved = 0; if (e.pointerType !== 'mouse') this.push = 1; }; v.onpointermove = e => { if (document.pointerLockElement === v) { if (this.control) this.turnHead(e.movementX * .0023, e.movementY * .0023); return; } if (e.pointerId !== id) return; if (this.first) { if (this.control) this.turnHead((e.clientX - x) * .0052, (e.clientY - y) * .0045); moved += Math.abs(e.clientX - x) + Math.abs(e.clientY - y); x = e.clientX; y = e.clientY; return; } const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!this.control) return; this.look.x = this.roams ? this.look.x - dx * .0052 : Math.max(-1.25, Math.min(1.25, this.look.x - dx * .0042)); this.look.y = Math.max(-.32, Math.min(.45, this.look.y + dy * .003)); this.lookHeld = 1.6; }; const up = e => { if (e.pointerId === id) { id = null; this.push = 0; if (moved < 6 && this.ui.speaking) this.ui.next(); } }; v.onpointerup = up; v.onpointercancel = up;
  }
  axis() { let a = 0; const k = this.keys; this.padConnected = false; if (k.has('KeyW') || k.has('ArrowUp')) a += 1; if (k.has('KeyS') || k.has('ArrowDown')) a -= 1; a += this.push; for (const p of navigator.getGamepads?.() || []) if (p?.connected) { this.padConnected = true; const y = p.axes[1]; if (Math.abs(y) > .2) a -= y; const rx = p.axes[2] || 0; if (Math.abs(rx) > .2 && this.control) { this.look.x = this.roams ? this.look.x - rx * .035 : Math.max(-1.25, Math.min(1.25, this.look.x - rx * .03)); this.lookHeld = 1; } const call = p.buttons[3]?.pressed; if (call && !this.padCall) this.callEmber(); this.padCall = call; const b = p.buttons[0]?.pressed, m = p.buttons[9]?.pressed; this.padLow = !!p.buttons[1]?.pressed; if (b && !this.pad) { if (this.ui.speaking) this.ui.next(); else if (!this.ch.guide?.activate()) this.callEmber(); } if (m && !this.padM && !this.ui.open) this.ui.book(); this.pad = b; this.padM = m; } return Math.max(-1, Math.min(1, a)); }
  // Free walking: both axes, turned to face the way you are looking.
  stick() { const k = this.keys; let x = 0, y = this.axis(); if (k.has('KeyD') || k.has('ArrowRight')) x += 1; if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; for (const p of navigator.getGamepads?.() || []) if (p?.connected && Math.abs(p.axes[0]) > .2) x += p.axes[0]; const n = Math.max(1, Math.hypot(x, y)); return { x: x / n, y: y / n }; }
  bump(s, u) {
    const R = this.ch.roam; if (this.quest) { const p = this.ch.place(s, u), q = this.quest.push(this, p, this.dt); if (q) { const a = p.a, wx = q.x - p.x, wz = q.z - p.z; u += wx * Math.cos(a) - wz * Math.sin(a); s += -wx * Math.sin(a) - wz * Math.cos(a); } }
    const pad = this.first ? .16 : 0, p = this.ch.place(s, u); for (const [x, z, r0, low] of R.solid) { const r = this.first && low ? (r0 - .16) * 1.36 + .37 : r0 + pad, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-4; if (d < r) { const k = (r - d) / d, a = p.a, wx = dx * k, wz = dz * k; u += wx * Math.cos(a) - wz * Math.sin(a); s += -wx * Math.sin(a) - wz * Math.cos(a); } }
    if (R.wet?.(s, u) && !R.wet(this.s, this.u)) { if (!R.wet(s, this.u)) u = this.u; else if (!R.wet(this.s, u)) s = this.s; else { s = this.s; u = this.u; } }
    this.s = Math.max(this.low, Math.min(this.cap, s)); this.u = u;
  }
  wander(dt) {
    const R = this.ch.roam, q = this.stick(), push = Math.hypot(q.x, q.y), L = this.look.x, run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    if (push > .1) { const f = q.y * Math.cos(L) + q.x * Math.sin(L), r = q.x * Math.cos(L) - q.y * Math.sin(L); this.yaw = turnTo(this.yaw, Math.atan2(-r, f), 6.5, dt); }
    // He slows where the undergrowth gets thick, and a step past that he won't go.
    const [lo, hi] = R.width(this.s), edge = this.u > 0 ? hi - this.u : this.u - lo, out = -Math.sin(this.yaw) * Math.sign(this.u) > 0, slow = out ? Math.max(.25, Math.min(1, edge / .9)) : 1;
    this.speed = ease(this.speed, push > .1 ? push * 1.72 * (run ? 1.55 : 1) * (this.ch.pace || 1) * slow : 0, 7, dt);
    let s = this.s + Math.cos(this.yaw) * this.speed * dt, u = this.u - Math.sin(this.yaw) * this.speed * dt; u = Math.max(lo, Math.min(hi, u));
    // Trees, rocks and water: he goes round.
    this.bump(s, u);
    // Left alone, the view comes gently round to where he is going, and so back to the trail.
    if (this.lookHeld > 0) this.lookHeld -= dt; else if (this.speed > .3) { const to = Math.cos(this.yaw) > -.3 ? Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * .55 : L; this.look.x = turnTo(L, to, .9, dt); this.look.y = ease(this.look.y, 0, .8, dt); }
    this.astray = Math.abs(this.u) > 1.7 ? (this.astray || 0) + dt : 0;
  }
  // Story clock: these all stop while the storybook is open.
  wait(sec) { return new Promise(r => this.waits.push({ at: this.t + sec, r })); }
  until(f) { return new Promise(r => this.waits.push({ f, r })); }
  tween(sec, f) { const t0 = this.t; return new Promise(r => this.waits.push({ r, step: () => { const k = Math.min(1, (this.t - t0) / sec); f(k); return k >= 1; } })); }
  waitForCall(sec) { this.awaitingCall = true; return new Promise(r => { const end = this.t + sec; this.heard = false; this.waits.push({ step: () => this.heard || this.t > end, r: () => { this.awaitingCall = false; r(this.heard); } }); }); }
  moveCat(s, u, yaw, sec) { const s0 = this.s, u0 = this.u, y0 = this.yaw; return this.tween(sec, k => { const e = k * k * (3 - 2 * k); this.s = s0 + (s - s0) * e; this.u = u0 + (u - u0) * e; this.yaw = y0 + (yaw - y0) * e; }); }
  // Where somebody is on the screen, and how much of it they take up. Nothing if they are out of the picture.
  seat(who) {
    if (!this.running || this.filming || !this.cam) return null; const c = this.cam, him = who === 'Ember'; if (him && !this.pip.visible) return null; const a = him ? this.pip.pos : this.speaker(who); if (!a) return null;
    const v = this.hero.pos.clone().set(a.x, a.y, a.z), d = v.distanceTo(c.position); v.project(c); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null; return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, r: Math.min(innerHeight * .34, (him ? .21 : .30) / Math.max(.2, d) / Math.tan(c.fov * Math.PI / 360) * innerHeight / 2) };
  }
  // Everybody else a line should not sit on.
  faces(but) { return ['Ember', ...new Set(this.B.people.all.filter(c => c.visible && c.look?.name).map(c => c.look.name))].filter(n => n !== but).map(n => this.seat(n)).filter(Boolean); }
  callEmber() {
    if (!this.running || this.ui.speaking || this.ui.open || (!this.awaitingCall && (!this.control || this.filming))) return;
    if (this.awaitingCall) this.heard = true;
    // The summit and farewell have their own scripted responses.
    if (this.mute || this.ui.rest || (!this.awaitingCall && this.t < (this.callAt || 0))) return;
    this.callAt = this.t + 3;
    this.bark('Ember?', 1.1, 'Bramble');
    if (this.quest?.answer) this.quest.answer(this);
    else if (this.free && this.pip.visible) { this.idle = 0; this.joy = 1; this.pip.sparkle = 2; }
  }
  bark(text, sec, who = 'Ember') { const long = this.ui.bark(text, who), rec = this.ui.rest?.rec; sec = rec ? long : Math.max(sec, long); if (this.first && this.control) this.companion.flight.hear(text, who, sec);
    if (who === 'Ember') { this.talkTill = rec ? 0 : this.t + text.length * .036 + .25; if (this.feel?.free && !this.control) this.feel.hear(text); } if (!rec && text !== 'Ember?') [...text].forEach((c, i) => { if (i % 3 === 0) this.wait(i * .034).then(() => this.sound.babble(c, { Odin: 440, Solaire: 330, Mabel: 250 }[who])); }); const id = this.barkId = (this.barkId || 0) + 1; return this.wait(sec).then(() => { if (this.barkId === id) this.ui.bark(null); }); }
  async film(run) { this.filming = true; this.under = false; this.control = false; $('open').hidden = true; $('black').style.opacity = 0; await run(); this.filming = this.under = false; $('open').hidden = false; }
  fade(on) { $('black').style.opacity = on ? 1 : 0; return new Promise(r => setTimeout(r, 1100)); }
  save(n) { this.reached = Math.max(this.reached, n); this.at = n; this.store(); }
  store() { if (this.preview) return; try { localStorage.setItem(KEY, JSON.stringify({ at: this.at ?? saved.at ?? 0, reached: this.reached, prefs: this.prefs })); } catch { /* nothing to keep it in */ } }
  prefsChanged() { this.sound.vol = { sound: this.prefs.sound, music: this.prefs.music, voice: this.prefs.voice }; this.sound.volumes(); if (this.view) this.view.setQuality(this.prefs.quality); this.store(); }
  restart(i = this.number) { this.at = BOOK[i].first; this.store(); location.reload(); }
  resume() { this.keys.clear(); if (this.finished) { location.reload(); } }
  finish() { if (BOOK[this.number + 1]) { this.turnPage(this.number + 1); return; } this.finished = true; $('black').style.opacity = 1; this.at = 0; this.store(); this.sound.musicOn = false; this.ui.end(); }
  catPos() { return this.ch.place(this.s, this.u); }
  // How Bramble holds his head in a scene. null hands him back to the engine.
  act(p) { if (!p) { this.goal = null; return; } this.goal = { pitch: 0, yaw: 0, dip: 0, blink: 0, ...(this.goal || {}), ...p }; this.lead ||= { actor: this.hero, pitch: 0, yaw: 0, dip: 0, blink: 0, tilt: 0, curl: 0 }; }
  // Ember swims ahead, stops and waits.
  follow() { this.free = true; this.idle = 0; this.gap = 2; if (this.first) { this.pipAt = this.companion.at; return; } this.pipAt = t => { const moving = this.speed > .2; this.gap = ease(this.gap, moving ? 2.7 + .9 * Math.sin(t * .8) : this.idle > 7 ? .95 : 1.9, moving ? 1.2 : 1.8, this.dt); const j = this.joy > 0 ? this.joy : 0; if (this.first) return this.companion.at(t, this.dt);
      if (this.astray > 3.5) { const c = t * 2.6; return { s: Math.min(this.s + 1.5 + .5 * Math.cos(c), this.ch.end + 3), u: .5 * Math.sin(c), y: .75 + .2 * Math.sin(t * 5), look: 'cat', spin: j }; } return { s: Math.min(this.s + this.gap, this.ch.end + 3), u: (this.roams ? this.u * .6 : 0) + .3 + .4 * Math.sin(t * .63) * (this.idle > 7 ? .1 : 1), y: (this.idle > 7 ? .72 : 1.0) + .15 * Math.sin(t * 1.1) + .35 * Math.sin(j * Math.PI), look: moving ? 'ahead' : 'cat', spin: j }; }; }
  // Other cats: a pose to ease into, and a walk across the street.
  pose(goal) { return { yaw: 0, pitch: 0, dip: 0, blink: 0, tilt: 0, curl: 0, goal: { yaw: 0, pitch: 0, dip: 0, ...goal } }; }
  lead_(c, goal) { c.lead ||= this.pose({}); Object.assign(c.lead.goal, goal); }
  stroll(c, points, pace, yaw) { const R = route(points), P = c.actor; c.lead = null; P.rest = false; P.support = null; /* or his paws stay where he was standing */ let last = 0, first = true; const step = d => { const q = R.at(d), a = this.ch.place(q.s, q.u), b = this.ch.place(q.s + q.ds, q.u + q.du); P.pos.set(a.x, this.ch.floor?.(q.s) || 0, a.z); const to = d >= R.length ? yaw : Math.atan2(b.x - a.x, b.z - a.z); P.yaw = first ? to : turnTo(P.yaw, to, d >= R.length ? 4 : 14, this.dt); first = false; }; return this.tween(R.length / pace, k => { const d = k * R.length; step(d); P.v.set(0, 0, 0); P.speed = k < 1 ? pace : 0; P.stride += (d - last) / .92; last = d; }).then(() => this.tween(1.2, () => { P.speed = 0; step(R.length); })); }
  go(from) { this.s = this.ch.spawn[from - this.ch.first]; this.running = true; $('title').hidden = true; $('open').hidden = false; this.sound.start(); this.at = from; this.u = 0; this.filming = false; if (from) { $('black').style.opacity = 0; Object.assign(this.pip.pos, xyz(this.ch.place(this.s + 1.9, .2, 1))); } this.cut = true; this.ch.story(Object.assign(this, { act: this.act.bind(this) }), from).catch(e => { console.error(e); throw e; }); $('view').focus(); }
  update(dt) {
    this.dt = dt; this.t += dt; const t = this.t, h = this.hero, B = this.B, now = this.waits; this.waits = []; for (const w of now) { if (w.step ? w.step() : w.f ? w.f() : t >= w.at) w.r(); else this.waits.push(w); }
    if (!this.control && this.awaitingCall) this.axis();
    this.activity?.step(dt);
    const free = this.roams && this.control && (this.first || !this.lying); if (free) this.first ? this.stalk(dt) : this.wander(dt);
    const a = this.control && !free ? this.axis() : 0, want = a * (a < 0 ? 1.1 : 1.72) * (this.ch.pace || 1); if (!free) this.speed = this.control ? ease(this.speed, want, 7, dt) : 0;
    if (this.control && !free) { this.s = Math.max(this.low, Math.min(this.cap, this.s + this.speed * dt)); if (this.s >= this.cap && this.speed > 0) this.speed = 0; this.u = ease(this.u, .12 * Math.sin(this.s * .3) * Math.min(1, this.s / 5), .9 * Math.min(1, Math.abs(this.speed)), dt); this.yaw = ease(this.yaw, 0, 4, dt); }
    // Bramble follows the path; the engine still moves every leg, plants his paws and shakes his fur.
    this.ch.before?.(t, dt, this.s, this); const p = this.ch.place(this.s, this.u), dx = p.x - (this.px ?? p.x), dz = p.z - (this.pz ?? p.z), ride = this.ch.ride?.(this.s, this.ps ?? this.s) || 0, d = Math.min(.2, Math.max(0, Math.hypot(dx, dz) - Math.abs(ride))) * (ride ? 1.5 : 1), back = this.speed < -.05; this.px = p.x; this.pz = p.z; this.ps = this.s; const up = this.ch.floor?.(this.s, this.u) || 0; h.pos.set(p.x, this.first && this.fy !== undefined ? this.fy : up, p.z); if (this.ch.slopes) { const c = free ? Math.cos(this.yaw) * .22 : .22, d = free ? -Math.sin(this.yaw) * .22 : 0, q = -Math.atan((this.ch.floor(this.s + c, this.u + d) - this.ch.floor(this.s - c, this.u - d)) / .44) * (free ? 1 : Math.cos(this.yaw)); h.slant = free ? ease(h.slant || 0, q, 9, dt) : q; } else h.slant = 0; h.yaw = Math.PI + p.a + this.yaw; if (this.first && this.lean > .01) { const q = .46 * this.lean; /* stretching out over the water, so his face is in it */ h.pos.x += Math.sin(h.yaw) * q; h.pos.z += Math.cos(h.yaw) * q; } h.v.set(dx / dt, this.activity?.course?.vy ?? this.activity?.vy ?? 0, dz / dt); h.speed = ease(h.speed, d / dt, 11, dt); h.grounded = !(this.first && this.air); h.rest = !!this.lying; const st = h.stride; h.stride += this.activity?.strideDelta ?? (back ? -1 : 1) * d / .92; const beat = this.ch.crunch ? 2 : 4; /* snow: slower, softer, two to a stride */ if (Math.floor(h.stride * beat) !== Math.floor(st * beat) && d / dt > .2) this.first ? 0 : this.ch.crunch ? this.sound.crunch(1) : this.sound.step_(.8);
    this.idle = this.control && d / dt < .05 ? this.idle + dt : 0; this.joy = Math.max(0, (this.joy || 0) - dt / 1.1);
    this.swim(t, dt);
    // Between scenes he watches Ember.
    if (this.lead) { const L = this.lead, G = this.goal; let q = G; if (!q) { q = { pitch: .05, yaw: 0, dip: 0, blink: 0 }; } for (const k of ['pitch', 'yaw', 'dip', 'tilt', 'rise', 'sit', 'curl', 'sleep']) L[k] = ease(L[k] || 0, (q[k] || 0) + (k === 'pitch' ? .02 * Math.sin(t * 1.9) : k === 'yaw' ? .03 * Math.sin(t * .8) : 0), q.response || 5.5, dt);
      L.reach ||= [0, 0, 0, 0]; L.paws ||= [0, 0, 0, 0]; const rate = q.response || 6;
      for (let i = 0; i < 4; i++) {
        L.reach[i] = ease(L.reach[i], q.out?.[i] || 0, rate, dt);
        L.paws[i] = ease(L.paws[i], q.up?.[i] || 0, rate, dt);
      }
      L.blink = q.blink || (Math.sin(t * 1.31) > .995 ? 1 : 0); if (!G && Math.abs(L.yaw) < .04 && L.dip < .03) this.lead = null; }
    this.camera(dt);
    if (this.first) this.scatter(dt);
    if (this.pip.film) { const sp = this.ui.speaking, rv = sp ? sp.rec : this.ui.rest?.rec, on = sp ? this.ui.talking && sp.who === 'Ember' : rv ? this.ui.rest.who === 'Ember' && this.sound.mouth > .06 : t < (this.talkTill || 0); this.pip.talk = on && rv ? .15 + .85 * this.sound.mouth : on ? .35 + .65 * Math.abs(Math.sin(t * 13.7) * Math.sin(t * 8.1 + 1)) : 0; }
    const v = this.view, U = v.u; B.life.advance(t, dt); B.cat.update(t, dt, false, false, this.lead || undefined); this.others(t, dt); U.catAt.value.copy(h.pos); U.catAngle.value = h.yaw; U.chase.value = this.shot && !this.first ? 0 : 1; U.peek.value = 0; v.brush([{ actor: h }], dt); if (this.E.real) { const p = this.pip, f = U.fish.value; f[0].set(p.pos.x, p.pos.y, p.pos.z, p.visible ? .30 * p.light * (1 - .8 * (p.ail || 0)) : 0); f[1].set(0, -99, 0, 0); } /* what he lights up as he goes; a chapter may add a lamp of its own */ this.ch.update(t, dt, this.s, this); this.pip.update(t, dt); this.fx.flush(); B.life.update(t, dt, false, undefined); this.ui.update(dt);
  }
  others(t, dt) {
    const e = this.eye, a = this.aim, fx = a.x - e.x, fz = a.z - e.z, l = Math.hypot(fx, fz) || 1; for (const c of this.B.people.all) {
      const P = c.actor.pos, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), on = !!this.ch.people && c.visible && d < 30 && (dx * fx + dz * fz) / l > -1 && (dx * fx + dz * fz) / l > d * .42 - 1.2; if (!on) { c.rig.root.visible = c.shade.visible = false; continue; }
      const L = c.lead; if (L) { for (const k of ['yaw', 'pitch', 'dip']) L[k] = ease(L[k], L.goal[k] + (k === 'yaw' ? .04 * Math.sin(t * .7 + c.phase) : 0), 5, dt); L.actor = c.actor; L.blink = Math.sin(t * 1.17 + c.phase) > .995 ? 1 : 0; }
      c.rig.update(t + c.phase, dt, false, false, L || undefined); c.shade.visible = true; c.shade.position.set(P.x, P.y + .021, P.z); c.shade.rotation.y = c.actor.yaw;
    }
  }
  swim(t, dt) {
    const f = this.pip, h = this.hero.pos; f.sparkle = f.sparkle > 1 ? ease(f.sparkle, 1, .8, dt) : f.sparkle;
    if (this.pipAt) { const g = this.pipAt(t, dt), q = this.ch.place(g.s, g.u, g.y); let M = null; if (this.first && this.feel) { const e = this.eye, a = this.aim, l = Math.hypot(a.x - e.x, a.z - e.z) || 1, fx = (a.x - e.x) / l, fz = (a.z - e.z) / l, H = this.home ||= { x: q.x, y: q.y, z: q.z }, b = 1 - Math.exp(-dt * 6); if (Math.hypot(H.x - q.x, H.z - q.z) > 4) Object.assign(H, { x: q.x, y: q.y, z: q.z }); for (const c of 'xyz') H[c] += (q[c] - H[c]) * b; const free = this.feel.free = f.visible && !this.filming && (g.near !== 2 || g.soft) && !g.still && (!g.look || g.look === 'cat' || g.look === 'ahead' || g.look === 'side') && !(this.control && this.companion?.mood !== 'lead' && this.pipAt === this.companion?.at);
      const flight = this.companion.flight.update(t, dt, g, q);
      M = flight || this.feel.update(t, dt, free, this.control && this.speed > 1.2);
      const w = g.soft ?? 1; /* soft: close to, so he moves less */ q.x += (-fz * M.r - fx * M.f) * w; q.z += (fx * M.r - fz * M.f) * w; q.y = Math.max(q.y + M.h * w, (this.fy ?? 0) + .20); if (free) { /* and never off the edge of the picture */ const dx = q.x - e.x, dz = q.z - e.z, out = dx * fx + dz * fz, side = -dx * fz + dz * fx, m = Math.max(.25, out * Math.tan(this.fov * Math.PI / 360) * Math.min(1.6, this.cam.aspect) * .72); if (!this.control && !g.soft && l > .5 && out > -.2) { /* in a scene: far enough off to see all of him, and inside the picture top and bottom */ const far = Math.max(out, .92), push = far - out; q.x += fx * push; q.z += fz * push; const mid = e.y + (a.y - e.y) / l * far, lim = far * Math.tan(this.fov * Math.PI / 360); q.y = Math.min(mid + lim * .55, Math.max(mid - lim * .55, q.y)); }
      if (out > .3 && Math.abs(side) > m) { const k = Math.sign(side) * m - side; q.x += -fz * k; q.z += fx * k; } } }
    if (this.first && !this.filming && g.near !== 2 && !(this.companion?.mood === 'greet' && this.control)) this.room(q);
    const performing = M?.yaw !== undefined;
    const k = performing ? 106 : g.slow ? 5 : (g.near ? 22 : 13) + (M && this.feel.move ? 26 : 0), P = f.pos, V = this.pv; for (const c of 'xyz') { V[c] += ((q[c] - P[c]) * k - V[c] * 2 * Math.sqrt(k) * .92) * dt; P[c] += V[c] * dt; }
    if (performing) M.tether(V);
    let yaw = g.look === 'cat' ? Math.atan2(h.x - P.x, h.z - P.z) : q.a + Math.PI; if (g.look === 'water') yaw = q.a - Math.PI / 2 + .5; if (g.look === 'point' && g.to) yaw = Math.atan2(g.to.x - P.x, g.to.z - P.z); if (g.look === 'side') yaw = q.a + (g.side > 0 ? Math.PI / 2 : -Math.PI / 2); if (g.look !== 'cat' && Math.hypot(V.x, V.z) > .6) yaw = Math.atan2(V.x, V.z); if (M) { const v = Math.hypot(V.x, V.z); if (M.along > .2 && v > .25) { const to = Math.atan2(V.x, V.z); yaw += Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) * M.along * Math.min(1, (v - .25) / .5); } yaw += (g.aside || 0) + M.side + (this.feel.free && !this.feel.move && g.look === 'cat' ? .62 * Math.sin(t * .47) + .16 * Math.sin(t * 1.1) : 0); }
    this.turn = turnTo(this.turn ?? yaw, M?.yaw ?? yaw, performing ? 9 : 6, dt); f.yaw = this.turn + (g.spin ? (1 - g.spin) * 6.283 : 0); f.pitch = ease(f.pitch, g.look === 'up' ? .9 : g.look === 'water' ? -.75 : Math.max(-.6, Math.min(.6, V.y * .3)) + (M?.nose || 0), 6, dt); f.sway = M ? M.roll : 0; f.flip = M?.flip || 0; f.dim = M?.dim || 0; { const F = this.feel, k = F?.move ? (t - F.t0) / F.move.sec : 0; f.glad = performing ? M.joy : F?.move?.bright && k > .28 && k < .80 && F.last !== 'darts' ? 1 : 0; } this.lastPip = null; }
    else { const P = f.pos, L = this.lastPip; if (L && Math.hypot(P.x - L.x, P.z - L.z) > 1e-4) f.yaw = this.turn = turnTo(this.turn ?? f.yaw, Math.atan2(P.x - L.x, P.z - L.z), 14, dt); this.lastPip = xyz(P); this.pv = v3(); }
  }
  camera(dt) {
    if (this.first && !this.activity) { this.eyes(dt); return; }
    let eye, look, fov = 50, k = 3.4; const P = (s, u, y) => xyz(this.ch.place(s, u, y)), O = this.ch.place(0), line = (s, u, y) => ({ x: O.x + u, y, z: O.z - s });
    if (this.shot) { const f = this.last_ = this.shot(); const at = f.straight ? line : P; eye = at(...f.eye); look = at(...f.look); fov = f.fov; k = f.tracking ? 1e4 : 2.3; if (this.cam.aspect < 1) fov = Math.min(78, fov * (1.12 / Math.sqrt(this.cam.aspect))); } else {
      if (this.roams && this.control) { /* wander() turns the view */ } else if (this.lookHeld > 0) this.lookHeld -= dt * (this.speed > .2 ? 1 : .15); else { this.look.x = ease(this.look.x, 0, 1.6, dt); this.look.y = ease(this.look.y, 0, 1.6, dt); }
      const roam = this.roams && this.control, c = P(this.s, this.u * (roam ? 1 : .4), 0), h = this.ch.place(this.s - .8).a * .4 + this.ch.place(this.s + 2.4).a * .6 + this.look.x, fx = -Math.sin(h), fz = -Math.cos(h), back = this.cam.aspect < .8 ? 3.1 : roam ? 3.25 : 2.75; const up = this.ch.floor?.(this.s, roam ? this.u : 0) || 0; eye = v3(c.x - fx * back, up + 1.28 + (this.ch.lift?.(this.s) || 0) + this.look.y * 2, c.z - fz * back); look = v3(c.x + fx * 2.6, .74 + (this.ch.gaze?.(this.s) || 0) - this.look.y * 1.5, c.z + fz * 2.6); if (this.cam.aspect < .8) fov = 62;
      if (roam) { const R = this.ch.roam, y = R.ground(eye.x, eye.z) + .55; look.y = up + .98 + (this.ch.gaze?.(this.s) || 0) - (this.ch.floor?.(this.s) || 0) - this.look.y * 1.5; if (eye.y < y) eye.y = y; for (const [x, z, r, low] of R.solid) { if (low && eye.y > R.ground(x, z) + r * 1.15) continue; const dx = eye.x - x, dz = eye.z - z, d = Math.hypot(dx, dz); if (d < r + .1) { eye.x = x + dx / d * (r + .1); eye.z = z + dz / d * (r + .1); } } } else {
      // Stay between the housefronts.
      const n = this.ch.place(this.s), rx = Math.cos(n.a), rz = -Math.sin(n.a), o = P(this.s), side = (eye.x - o.x) * rx + (eye.z - o.z) * rz, m = Math.max(-1.35, Math.min(1.35, side)) - side; eye.x += rx * m; eye.z += rz * m; }
    }
    if (this.cut) { this.eye = eye; this.aim = look; this.fov = fov; this.cut = false; } const q = 1 - Math.exp(-k * dt); for (const c of 'xyz') { this.eye[c] += (eye[c] - this.eye[c]) * q; this.aim[c] += (look[c] - this.aim[c]) * q; } this.fov += (fov - this.fov) * q;
    // Lens blur for staged shots: it pulls focus to whatever the shot is about.
    { const S = this.view.settings, f = this.shot && this.last_?.blur, d = Math.hypot(this.aim.x - this.eye.x, this.aim.y - this.eye.y, this.aim.z - this.eye.z); if (S) { const C = this.B.cat.root.position, e = this.eye, n = Math.hypot(C.x - e.x, C.y + .72 - e.y, C.z - e.z), seen = ((C.x - e.x) * (this.aim.x - e.x) + (C.z - e.z) * (this.aim.z - e.z)) / (d * n || 1) > .72, wide = this.shot ? Math.max(f || 0, seen && n < 4.5 ? 3.4 : 1.2) : .7; S.aperture.value = ease(S.aperture.value, (this.shot ? this.last_?.aperture : undefined) ?? wide, 2.4, dt); S.focal.value = ease(S.focal.value, this.shot ? this.last_?.focus ?? (seen && n < 6 ? n - .1 : d) : n + .4, 4, dt); } }
    const c = this.cam, w = this.prefs.calm ? 0 : .006; c.position.set(this.eye.x + Math.sin(this.t * .63) * w, this.eye.y + Math.sin(this.t * .9) * w, this.eye.z); c.up.set(0, 1, 0); c.lookAt(this.aim.x, this.aim.y, this.aim.z); c.fov = this.fov; this.glided(c); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  // From behind her eyes to behind her back, or the other way, in one move. She is only drawn once the lens is clear of her.
  glided(c) {
    const G = this.glide; if (!G) return; const k = (this.t - G.t) / G.sec, root = this.B.cat.root, seen = k > 0 && (G.out ? k > .34 : k < .62); G.p.z -= this.ch.dD || 0;
    if (seen !== G.seen) { G.seen = seen; root.traverse(o => seen ? o.layers.enable(1) : o.layers.disable(1)); }
    if (k >= 1) { this.glide = null; return; } const e = k * k * (3 - 2 * k), p = c.position.clone(), q = c.quaternion.clone(); c.position.lerpVectors(G.p, p, e); c.quaternion.copy(G.q).slerp(q, e); c.fov = G.fov + (c.fov - G.fov) * e;
  }
  frame(now) {
    const raw = (now - (this.last || now)) / 1000; this.last = now; let dt = Math.min(.05, raw) * this.rate; if (!this.running || this.ui.open || document.hidden) return;
    const hidden = this.filming && !this.under; for (; dt > 0; dt -= .034) this.update(Math.max(.001, Math.min(.034, dt))); this.sound.update(raw, this.t, this); this.view.adapt(raw); if (!this.finished && !hidden) this.view.render(this.t, false, this.ch.reflect && this.B.cat.root.visible && !(this.ch.hop < -.15) ? this.B.cat.root : null, Math.min(.05, raw), false);
  }
}
const xyz = p => ({ x: p.x, y: p.y, z: p.z });
Object.assign(Game.prototype, FirstPerson);
const game = new Game(), nav = document.querySelector('#title nav'), MAX = BOOK.at(-1).first + BOOK.at(-1).spawn.length; if (dev) window.game = game; let at = saved.at || 0; if (preview) at = previews[preview].at; if (!at) readyReel('fall'); if (dev && Q.has('at')) at = +Q.get('at'); if (at >= MAX) at = 0;
$('begin').textContent = at ? 'Carry on' : 'Begin the story'; $('again').hidden = !at; $('begin').onclick = () => game.go(at); $('again').onclick = async () => { if (chapterOf(at)) { game.restart(0); return; } game.go(0); }; $('settingsT').onclick = () => game.ui.book(chapterOf(at)); $('title').hidden = false; $('black').style.opacity = 0;
if (preview) {
  const { name, tag } = previews[preview];
  $('title').querySelector('h1').textContent = name;
  $('title').querySelector('.over').textContent = 'Bellweather · Play it again';
  $('title').querySelector('.tag').textContent = tag;
  $('begin').textContent = 'Play';
  $('again').hidden = true;
  const links = document.createElement('div');
  links.id = 'samples';
  for (const [id, { name: short }] of Object.entries(previews)) {
    if (id === preview) continue;
    const a = document.createElement('a');
    a.textContent = short;
    a.href = '?try=' + id;
    links.append(a);
  }
  nav.after(links);
  $('restart').textContent = 'Back to the whole story';
  $('restart').onclick = () => { location.href = location.pathname; };
}
game.entry = at; game.load(chapterOf(at)).then(() => { game.t = 0; $('boot').hidden = true; nav.hidden = false; $('begin').focus({ focusVisible: false }); if (dev && Q.has('at')) game.go(at); const loop = n => { requestAnimationFrame(loop); game.frame(n); }; requestAnimationFrame(loop); }).catch(console.error);
