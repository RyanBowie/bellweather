// Painted story scenes. Each panel drifts a little; rain, lamps and Ember's glow move over it.
import { phrases, LEAD } from './captions.js';
const M = (a, b) => [a, b];
export const FILMS = {
  fall: [
    { id: 'F1-01', secs: 9, move: M([1.12, 2, 1], [1.04, -2, 0]), lights: [[.64, .5, .3, .1]], wind: .8, cue: (s) => { [0, 4, 7, 12].forEach((n, i) => s.tone(784 * 2 ** (n / 12), { t: .6 + i * .5, d: 1.6, g: .02, wet: 1.4 })); }, words: ['Every autumn, the skyfish fly over on their way to somewhere warmer. They leave a little gold behind them, so nobody gets lost.'] },
    { id: 'F1-02', secs: 3.6, move: M([1.04, 1, 0], [1.12, -3, 1]), lights: [[.77, .52, .1, .1]], wind: 1, cue: s => { s.sparkle(); setTimeout(() => s.mum(), 1100); } },
    { id: 'F1-03', secs: 4.6, move: M([1.05, 0, 0], [1.05, 0, 0]), lights: [], wind: 0, hush: true },
    { id: 'F1-04', secs: 2.7, move: M([1.04, 0, -1], [1.24, 0, -4]), rain: .5, lights: [[.5, .7, .12, .2]], wind: 1.4 },
    { id: 'F1-05', secs: 2.7, move: M([1.03, 0, 0], [1.3, 0, 0]), rain: .5, lights: [], wind: 1.2, wet: .5 },
    { id: 'F1-06', secs: 1.8, move: M([1.1, 0, 2], [1.1, 0, -2]), rain: .8, lights: [], wind: .5, wet: .9 },
    { id: 'F1-07', secs: 2.5, move: M([1.16, 0, 0], [1.05, 0, 0]), rain: .8, sparks: [.58, .66], lights: [[.53, .6, .34, .6]], cut: 1, wet: 1, cue: s => s.thump() },
    { id: 'F1-08', secs: 6.5, move: M([1.03, 0, 0], [1.1, 2, 0]), rain: 1, lights: [[.42, .52, .26, .9]], wet: 1, words: ['This autumn, somebody did.'] },
    { id: 'F1-09', secs: 5, move: M([1.04, 1, 0], [1.16, -3, -2]), rain: .7, lights: [[.86, .62, .24, .7]], wet: .55 }],
  bridge: [
    { id: 'F2-01', secs: 4.2, move: M([1.1, 2.5, 0], [1.1, -2.5, 0]), rain: .2, lights: [[.59, .61, .12, .15]], wet: .25, music: 1 },
    { id: 'F2-02', secs: 6.5, move: M([1.02, 0, 0], [1.12, 0, 1]), lights: [[.51, .44, .035, .3]], wet: 0, music: 1 },
    { id: 'F2-03', secs: 4, move: M([1.08, -1.5, 0], [1.04, 1, 0]), lights: [[.69, .57, .17, .15]], music: 1 },
    { id: 'F2-04', secs: 6.2, move: M([1.02, 0, 0], [1.14, 2, 3]), lights: [[.5, .23, .11, .15]], music: 1, cue: s => setTimeout(() => s.sparkle(), 900) },
    { id: 'F2-05', secs: 5, move: M([1.08, 0, 1], [1.02, 0, 0]), lights: [[.09, .36, .13, .5], [.2, .38, .1, .4], [.9, .36, .13, .5], [.8, .38, .1, .4]], music: 1, cue: s => s.sparkle() }],
  // One camera throughout, so only Ember and Bramble change. It moves once, in at the end.
  other: [
    { id: 'F3-A', secs: 4, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.49, .585, .09, .5]], cue: s => { s.tone(523, { t: 1.1, d: 2.4, g: .03, wet: 1.6 }); s.tone(784, { t: 1.6, d: 2.4, g: .025, wet: 1.6 }); } },
    { id: 'F3-B', secs: 2.6, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.50, .54, .10, .3]] },
    { id: 'F3-C', secs: 4.4, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [], cut: 1, words: ['It goes away when I touch it.'], cue: s => { s.tap(0, 1); s.hiss({ d: .5, f: 900, g: .06, q: .6, wet: .8 }); s.tone(330, { d: 1.2, g: .04, to: 150, wet: 1.2 }); } },
    { id: 'F3-B', secs: 2.8, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.50, .54, .10, .3]], hush: true },
    { id: 'F3-D', secs: 6.4, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.50, .54, .10, .3]], words: ['That’s you.', 'Then that one’s me.'] },
    { id: 'F3-E', secs: 4.6, move: M([1.04, 0, 0], [1.42, 3, 1]), lights: [[.50, .53, .12, .5]], cue: s => s.sparkle() }],
  // The goodbye, in two halves. Between them the player has something to do.
  ribbon: [
    { id: 'F5-01', secs: 5.5, move: M([1.03, 0, 1], [1.05, 0, 1]), lights: [[.52, .22, .16, .7]], wind: .12, music: 1, words: ['Thank you for not eating me.'] },
    { id: 'F5-01b', secs: 4, move: M([1.05, 0, 1], [1.05, 0, 1]), lights: [[.67, .17, .13, .6]], wind: .12, music: 1 },
    { id: 'F5-02', secs: 6.5, move: M([1.03, 0, 0], [1.10, 2, 1]), lights: [[.95, .1, .3, .3]], wind: .12, music: 1 }],
  free: [
    { id: 'F5-03', secs: 5.5, move: M([1.10, 2, 1], [1.04, -1, 0]), lights: [[.95, .1, .3, .25]], cut: 1, wind: .10, cue: s => { s.hiss({ d: .05, f: 3600, q: 2, g: .030 }); s.sparkle(); } },
    { id: 'F5-04', secs: 11, move: M([1.12, 4, 0], [1.02, -1, 0]), lights: [[.52, .56, .22, .4], [.63, .67, .07, .6]], wind: .22, music: 1, cue: s => [0, 4, 7, 12].forEach((n, i) => s.tone(523 * 2 ** (n / 12), { t: 1 + i * .9, d: 2.6, g: .016, wet: 1.8 })) },
    { id: 'F5-05', secs: 8, move: M([1.02, -1, 0], [1.02, -1, 0]), lights: [[.86, .33, .2, .3]], wind: .25, music: 1 },
    { id: 'F5-06', secs: 8.5, move: M([1.04, 0, 0], [1.12, 0, 2]), lights: [], wind: .22, music: 1, cue: s => s.tone(1568, { t: 2.4, d: 1.8, g: .014, wet: 2 }) }],
  home: [
    { id: 'F6-01', secs: 9.5, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.68, .5, .3, .8]], music: 1, sparks: [.68, .55], words: ['You heard me! I tapped and you heard me!', 'I’m quite big for my age now.'], cue: s => { s.whoosh(.06, .6); s.sparkle(); } },
    { id: 'F6-01b', secs: 4, move: M([1.04, 0, 0], [1.04, 0, 0]), lights: [[.19, .63, .16, .9]], music: 1, cue: s => { s.whoosh(.05, .5); s.crunch(.4); setTimeout(() => s.crunch(.5), 420); } },
    { id: 'F6-02', secs: 14, move: M([1.14, -2, -2], [1.02, 0, 0]), lights: [[.57, .52, .2, .9]], music: 1, words: ['Every autumn, the skyfish fly over on their way to somewhere warmer.', 'And one of them always stops at the tea shop.'], cue: s => { s.crunch(.4); setTimeout(() => s.crunch(.5), 260); setTimeout(() => s.purr(.8), 1500); } }] };
// The last bridge painting, F2-06, is the title page of chapter 2.
export function preload(name) { return Promise.all(FILMS[name].map(s => { const i = new Image(); i.src = `panels/${s.id}.webp`; s.img = i; i.alt = ''; return i.decode().catch(() => {}); })); }
export async function playFilm(name, { sound, calm, isPaused, onLast, hold }) {
  const box = document.getElementById('film'), skip = document.getElementById('skip'); await preload(name); box.innerHTML = '<canvas></canvas><div id="tale"></div>'; box.className = ''; box.hidden = skip.hidden = false;
  const cv = box.firstChild, x = cv.getContext('2d'), tale = box.lastChild, shots = FILMS[name].map(s => { const d = document.createElement('div'); d.className = 'shot'; d.append(s.img); box.insertBefore(d, cv); return { ...s, el: d }; });
  const drops = [...Array(170)].map(() => ({ x: Math.random() * 1.1, y: Math.random(), v: .9 + Math.random() * .8, l: .02 + Math.random() * .045 })), sparks = [...Array(46)].map(() => ({ a: Math.random() * 6.28, v: .1 + Math.random() * .42, r: .8 + Math.random() * 2.4 }));
  return new Promise(done => {
    let i = -1, t = 0, last = performance.now(), over = false, word = -1;
    const start = k => { i = k; t = 0; word = -1; tale.className = ''; const s = shots[i]; shots.forEach((o, j) => { o.el.style.zIndex = j === i ? 2 : 1; if (j < i - 1) o.el.style.opacity = 0; }); s.el.style.opacity = 1; if (i) s.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: s.cut ? 90 : 900, easing: 'ease' }); sound.level.rain = (s.wet || 0) * .34; sound.level.wind = s.wind || 0; sound.musicOn = !!s.music; s.cue?.(sound); if (i >= shots.length - 1) onLast?.(); };
    const finish = () => { if (over) return; if (hold) { if (i < shots.length - 1) start(shots.length - 1); tale.className = ''; } onLast?.(); over = true; skip.hidden = true; removeEventListener('keydown', key, true); const go = () => { document.body.classList.remove('reel'); box.classList.add('leave'); setTimeout(() => { if (box.classList.contains('leave')) { box.hidden = true; box.innerHTML = ''; } }, 1900); }; if (hold) { document.body.classList.add('reel'); done(go); } else { go(); done(); } };
    const key = e => { if (isPaused()) return; if (['Space', 'Enter', 'ArrowRight', 'KeyE'].includes(e.code) && !e.repeat && e.target !== skip) { e.preventDefault(); e.stopPropagation(); next(); } }; const next = () => i < shots.length - 1 ? start(i + 1) : finish();
    skip.onclick = finish; box.onclick = next; addEventListener('keydown', key, true); start(0);
    const frame = now => {
      if (box.hidden || (over && !hold && !box.classList.contains('leave'))) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const s = shots[i]; if (!s) return; if (!isPaused()) t += dt;
      const W = innerWidth, H = innerHeight, k = Math.min(1, t / (s.secs + .9)), e = s.words || s.cut ? 1 - Math.pow(1 - k, 3) : k, m = calm() ? s.move[1] : s.move[0].map((a, j) => a + (s.move[1][j] - a) * e);
      const iw = Math.max(W, H * 1920 / 1084), ih = iw * 1084 / 1920, sc = m[0], ox = m[1] / 100 * iw * sc, oy = m[2] / 100 * ih * sc; Object.assign(s.img.style, { width: iw + 'px', height: ih + 'px', transform: `translate(-50%,-50%) translate(${ox}px,${oy}px) scale(${sc})` });
      const pr = Math.min(2, devicePixelRatio); if (cv.width !== (W * pr | 0) || cv.height !== (H * pr | 0)) { cv.width = W * pr; cv.height = H * pr; } cv.style.zIndex = 3; tale.style.zIndex = 4; x.setTransform(pr, 0, 0, pr, 0, 0); x.clearRect(0, 0, W, H); const T = now / 1000, pt = (a, b) => [W / 2 + (a - .5) * iw * sc + ox, H / 2 + (b - .5) * ih * sc + oy]; x.globalCompositeOperation = 'lighter';
      for (const [a, b, r, fl] of s.lights) { const [px, py] = pt(a, b), n = calm() ? .5 : .5 + .25 * Math.sin(T * 2.1 + a * 9) + .25 * Math.sin(T * 7.3 + b * 5) * Math.sin(T * 3.1), o = .1 + .24 * fl * n + .05 * Math.sin(T * 1.6), R = r * iw * sc, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, `rgba(255,176,74,${Math.max(0, o)})`); g.addColorStop(1, 'rgba(255,140,40,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, 2 * R, 2 * R); }
      if (s.sparks && !calm() && t < 1.5) { const u = t / 1.5; for (const p of sparks) { const [px, py] = pt(...s.sparks); x.globalAlpha = 1 - u; x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(px + Math.cos(p.a) * p.v * W * Math.sqrt(u), py + Math.sin(p.a) * p.v * W * .6 * Math.sqrt(u) + u * u * H * .14, p.r * W / 1100, 0, 7); x.fill(); } x.globalAlpha = 1; }
      x.globalCompositeOperation = 'source-over'; if (s.rain && !calm()) { x.strokeStyle = 'rgba(214,226,255,.3)'; x.lineWidth = Math.max(1, W / 1100); x.beginPath(); drops.slice(0, s.rain * 170).forEach(d => { if (!isPaused()) { d.y += d.v * dt; d.x -= d.v * dt * .07; if (d.y > 1.05) { d.y = -.06; d.x = Math.random() * 1.1; } } x.moveTo(d.x * W, d.y * H); x.lineTo((d.x - d.l * .07) * W, (d.y + d.l) * H); }); x.stroke(); }
      if (s.words && !over) { const w = Math.floor((t - .7) / (s.secs - .7) * s.words.length); if (w !== word && w >= 0 && w < s.words.length) { word = w; tale.className = ''; setTimeout(() => { if (shots[i] === s && !over) { tale.textContent = s.words[w]; tale.className = 'on'; } }, w ? 700 : 0); } }
      if (!over && t >= s.secs) next(); requestAnimationFrame(frame);
    }; requestAnimationFrame(frame);
  });
}

// Animated scenes. A finished clip goes in public/films; until `ready` is true the chapter plays its own staging instead.
// cues: [seconds, sound => ...]. wind: [seconds, level] steps. The last frame stays up until release() is called.
const dig = s => { for (let i = 0; i < 5; i++) setTimeout(() => s.scoop(.9), i * 620); }, paws = n => s => { for (let i = 0; i < n; i++) setTimeout(() => s.crunch(.7), i * 520); };
export const REELS = {
  // He goes too fast, is lost in the cloud, and spirals down into the light. The quiet at 17.75 is the point of it.
  fall: { ready: true, src: 'films/F1.mp4?2',
    // rush, then nothing at all inside the cloud, then the gust
    wind: [[0, .5], [9, .62], [12.9, .85], [15.5, .7], [17.75, .03], [21.15, .85], [26.3, .5], [28.4, .25], [30.2, .08]], wet: [[0, 0], [23.1, .10], [26.3, .17], [28.4, .27], [32.55, .34], [39.05, .22]],
    words: [[.8, 8.6, 'Every autumn, the skyfish fly over on their way to somewhere warmer. They leave a little gold behind them, so nobody gets lost.'], [33.45, 38.65, 'This autumn, somebody did.']],
    cues: [[.6, s => [0, 4, 7, 12].forEach((n, i) => s.tone(784 * 2 ** (n / 12), { t: i * .9, d: 2.2, g: .020, wet: 1.6 }))], [9.2, s => s.sparkle()], [10.4, s => s.mum()],
      [12.85, s => { s.whoosh(.10, 1.1); s.tone(523, { a: .25, d: 1.1, g: .020, to: 1047, wet: 1.2 }); }], [13.6, s => s.sparkle()], [14.6, s => s.whoosh(.05, .9)],
      [15.7, s => [0, 3, 0, 3, 5].forEach((n, i) => s.tone(1047 * 2 ** (n / 12), { t: i * .13, a: .01, d: .22, g: .016, wet: .9 }))], // laughing back at them
      [17.45, s => { s.hiss({ d: .5, f: 420, q: .5, g: .085, wet: .9 }); s.tone(196, { d: .5, g: .05, to: 98, wet: 1 }); }], // and into the cloud
      [19.5, s => s.tone(294, { a: .5, d: 1.6, g: .014, to: 262, wet: 1.8 })], [20.6, s => s.tone(440, { a: .08, d: .7, g: .014, to: 523, wet: 1.6 })],
      [21.15, s => s.whoosh(.13, 1.5)], [21.5, s => s.tone(659, { a: .02, d: .5, g: .022, to: 440, wet: 1.2 })],
      [23.1, s => { s.whoosh(.09, 2.8); [0, -2, -4, -5, -7, -9, -11, -12, -14, -16].forEach((n, i) => s.tone(1047 * 2 ** (n / 12), { t: 2.9 * (1 - (1 - i / 10) ** 1.5), a: .02, d: .42, g: .020 - i * .0011, to: 1047 * 2 ** ((n - 2) / 12), wet: 1.5 })); }], // round and round, and further away
      [26.3, s => { s.whoosh(.06, 1.8); [7, 5, 3, 0, -2].forEach((n, i) => s.tone(523 * 2 ** (n / 12), { t: .15 + i * .32, a: .02, d: .35, g: .012, to: 523 * 2 ** ((n - 2) / 12), wet: 1.5 })); }], [28.4, s => s.whoosh(.05, .9)],
      [29.36, s => { s.tone(392, { a: .02, d: 1.2, g: .035, to: 523, wet: 1.2 }); s.sparkle(); }], [30.14, s => s.thump()], [30.64, s => s.hiss({ d: .5, f: 2600, q: .6, g: .035 })], [40.95, s => s.tone(196, { a: .3, d: 2.4, g: .020, to: 185, wet: 1.4 })]] },
  bridge: { ready: true, src: 'films/F2.mp4', music: true, wind: [[0, .16], [4, .12], [25.5, .05]], wet: [[0, .22], [4, 0]], cues: [[15.6, s => s.sparkle()], [20.9, s => [0, 1, 2, 3, 4].forEach(i => s.tone(523 * [1, 1.25, 1.5, 2, 2.5][i], { t: i * .42, d: 1.5, g: .016, wet: 1.4 }))], [26.2, s => s.hiss({ d: 2.6, f: 480, q: .4, g: .025, wet: .5 })]] },
  // One touch at 6.2, it breaks at 8, and Bramble's face is in the water by 16.5.
  other: { ready: true, src: 'films/F3.mp4', music: false, wind: [[0, .10], [5.5, .06], [9, .05], [18, .09]],
    words: [[9.5, 12.2, 'It goes away when I touch it.'], [16.3, 18.3, 'That’s you.'], [18.9, 21.3, 'Then that one’s me.']],
    cues: [[.3, s => s.whoosh(.06, 1.6)], [.9, s => { s.tone(523, { a: .2, d: 2.4, g: .040, wet: 1.6 }); s.tone(784, { t: .5, a: .2, d: 2.4, g: .032, wet: 1.6 }); }], [6.2, s => { s.tone(620, { a: .004, d: .32, g: .090, to: 980, wet: 1.4 }); s.hiss({ d: .3, f: 1400, q: .8, g: .040, wet: .8 }); }], [8, s => { s.sparkle(); s.hiss({ d: .6, f: 900, q: .6, g: .090, wet: .9 }); s.tone(330, { t: .15, d: 1.4, g: .060, to: 165, wet: 1.4 }); }], [10, s => s.tone(392, { a: .5, d: 2.4, g: .028, to: 440, wet: 1.8 })], [11.2, s => s.tone(700, { a: .01, d: .4, g: .028, to: 860, wet: 1.4 })], [13.6, s => s.step_(1.4)], [14.3, s => s.hiss({ d: .5, f: 700, q: .5, g: .032 })], [16.4, s => s.tone(440, { a: .2, d: 2.4, g: .032, wet: 1.8 })], [18.9, s => s.tone(659, { a: .1, d: 2.4, g: .032, wet: 1.8 })], [19.6, s => [0, 4, 7, 12, 16].forEach((n, i) => s.tone(523 * 2 ** (n / 12), { t: i * .24, d: 1.8, g: .032, wet: 1.5 }))]] },
  // The goodbye. The first half stops on its last frame, ribbon whole, until he is let go; the second starts on that same picture.
  ribbon: { ready: true, src: 'films/F5a.mp4', music: true, wind: [[0, .10], [9.5, .07]], lines: [[1.6, 'Thank you for not eating me.'], [12.5, 'Go on. They’re waiting for you.']],
    cues: [[.1, s => { s.song = 'last'; s.step = s.nextNote = 0; }], [6.1, s => { s.tone(587, { a: .15, d: 1.8, g: .022, to: 698, wet: 1.6 }); s.whoosh(.03, .9); }], [9.5, s => s.hiss({ d: .3, f: 1700, q: .6, g: .022 })], [10.4, s => s.tone(1175, { a: .02, d: 1.8, g: .010, to: 988, wet: 1.8 })]] },
  free: { ready: true, src: 'films/F5b.mp4', music: false, lines: [[10.9, 'Bye, Bramble!', .7]], done: s => s.purr(0), wind: [[0, .07], [5.5, .16], [20, .12], [24.5, .08]],
    cues: [[.4, s => { s.hiss({ d: .05, f: 3600, q: 2, g: .040 }); s.tone(880, { a: .01, d: 2.2, g: .016, to: 784, wet: 1.8 }); }], [2.2, s => s.whoosh(.04, 1.2)], [5.6, s => { s.song = 'last'; s.step = s.nextNote = 0; s.musicOn = true; }], [9.3, s => { s.tone(659, { a: .1, d: 1.6, g: .018, to: 784, wet: 1.8 }); s.whoosh(.03, 1.4); }], [11.2, s => [0, 4, 7, 12].forEach((n, i) => s.tone(523 * 2 ** (n / 12), { t: i * 1.3, d: 2.8, g: .012, wet: 1.9 }))], [19.4, s => s.tone(1568, { a: .3, d: 3, g: .008, wet: 2 })], [26, s => { s.tone(1568, { d: 1.8, g: .020, wet: 2 }); s.tone(2093, { t: .09, d: 1.6, g: .010, wet: 2 }); }], [29.6, s => s.purr(.45)]] },
  // Home. The purr swells with the lantern's glow, every three seconds from 13.5, and he is asleep by 21.5.
  home: { ready: true, src: 'films/F6.mp4', music: true, wind: [[0, .06], [12, .03]],
    words: [[.7, 3.7, 'You heard me! I tapped and you heard me!'], [4.4, 7.4, 'I’m quite big for my age now.'], [13.2, 18.4, 'Every autumn, the skyfish fly over on their way to somewhere warmer.'], [19.3, 25.6, 'And one of them always stops at the tea shop.']],
    cues: [[.1, s => { s.whoosh(.05, .7); s.sparkle(); }], [7.7, s => s.whoosh(.05, 1.3)], [9.1, s => { s.hiss({ d: .5, f: 1500, q: .6, g: .035 }); s.hiss({ t: .35, d: .35, f: 2300, q: .7, g: .025 }); s.tone(260, { t: .2, d: .5, g: .018, to: 390, wet: .5 }); }], [10, s => { s.tone(523, { d: 1.6, g: .022, wet: 1.4 }); s.tone(784, { t: .12, d: 1.6, g: .016, wet: 1.4 }); }], [10.7, s => s.hiss({ d: .22, f: 1900, q: .7, g: .018 })], [11.3, s => s.hiss({ d: .22, f: 1700, q: .7, g: .016 })], [12, s => { s.swell = s.clock + 1.1; s.purr(.8); }], [21.6, s => s.tone(698, { a: .3, d: 2.6, g: .012, to: 523, wet: 1.8 })]] },
  // The night on the deck. Water and his purr, nothing else. The purr slows as his eyes close at 13.5, and the light comes at 15.
  night: { ready: true, src: 'films/F7.mp4', done: s => { s.purr(.28); s.pace = .62; }, wind: [[0, .05], [15, .03]], wet: [[0, .20], [15, .16]],
    cues: [[0, s => { s.pace = 1; s.purr(.8); }], [5, s => s.purr(.6)], [13.5, s => { s.pace = .82; s.purr(.5); }], [15.5, s => { s.pace = .70; s.purr(.38); }], [17.5, s => { s.pace = .62; s.purr(.28); }]] },
  // She whispers to him: finding him, wrapping him up, curled round him, and in the dark before his glow comes back.
  light: { ready: true, src: 'films/F4.mp4', lines: [[11, 'There you are.'], [19.8, 'You’re so cold. Come here.'], [25, 'I’ve got you.'], [33.4, 'The sun comes up brightest here. You told me. You only have to last till morning.']], done: s => { s.purr(.8); s.level.wind = .03; }, wind: [[0, .5], [9, .38], [13.5, .4], [22.4, .3], [30.5, .15], [32, .03]],
    cues: [[.3, paws(7)], [4.8, paws(6)], [13.8, dig], [11.4, s => s.tone(1180, { a: .02, d: 1.6, g: .010, to: 760, wet: 1.6 })], [18.1, s => s.hiss({ d: .35, f: 1500, q: .5, g: .030 })], [19.9, s => { s.hiss({ d: .55, f: 1050, q: .45, g: .055 }); s.hiss({ t: .28, d: .4, f: 1900, q: .5, g: .028 }); }], [23, s => s.scoop(.5)], [28, s => s.hiss({ d: 2.6, f: 520, q: .4, g: .030 })], [32.8, s => { /* the purr swells as the glow does: at 37.5, and every three seconds */ s.swell = s.clock + 4.3; s.purr(.8); }]] } };
// Fetch a clip ahead of time, so it starts at once.
const waiting = {};
export function readyReel(name) { const r = REELS[name]; if (!r?.ready || waiting[name]) return; const v = waiting[name] = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.src = r.src; v.load(); }
// The clip if there is one and it plays; the paintings if not. With `hold` the last frame stays up, and the caller gets the function that takes it down.
export async function showFilm(name, o) { if (REELS[name]?.ready) { const r = await playReel(name, o); if (r.ok) { o.onLast?.(); if (o.hold) return r.release; r.release(); return; } } return playFilm(name, o); }
export function playReel(name, { sound, isPaused, src }) {
  const reel = REELS[name], box = document.getElementById('film'), skip = document.getElementById('skip'), v = !src && waiting[name] || document.createElement('video'), tale = document.createElement('div'); tale.id = 'tale'; delete waiting[name]; if (!v.src) v.src = src || reel.src; v.muted = v.playsInline = true; v.preload = 'auto'; Object.assign(v.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000' });
  return new Promise(done => { let next = 0, over = false, told = 0, line_ = null; const release = () => { document.body.classList.remove('reel'); box.classList.add('leave'); setTimeout(() => { if (box.classList.contains('leave')) { box.hidden = true; box.innerHTML = ''; } }, 1900); };
    const end = ok => { if (over) return; over = true; if (line_ && sound.take?.name === line_.name) sound.quiet(); tale.className = ''; skip.hidden = true; removeEventListener('keydown', key, true); if (ok) { reel.done?.(sound); if (Number.isFinite(v.duration)) v.currentTime = Math.max(0, v.duration - .05); v.pause(); } done({ ok, release }); };
    const key = e => { if (!isPaused() && e.code === 'Enter' && e.target !== skip) { e.preventDefault(); end(true); } }; skip.onclick = () => end(true); v.onended = () => end(true); v.onerror = () => { box.hidden = true; box.innerHTML = ''; end(false); };
    const begin = () => { v.oncanplay = null; box.innerHTML = ''; box.className = ''; box.append(v, tale); if (reel.music !== undefined) sound.musicOn = reel.music; document.body.classList.add('reel'); box.hidden = skip.hidden = false; document.getElementById('black').style.opacity = 0; /* the curtain goes up on every film */ addEventListener('keydown', key, true); v.play().catch(() => end(true)); const frame = () => { if (over) return; if (isPaused() !== v.paused && !v.ended) isPaused() ? v.pause() : v.play().catch(() => {}); const t = v.currentTime; for (const [a, l] of reel.wind) if (t >= a) sound.level.wind = l; for (const [a, l] of reel.wet || []) if (t >= a) sound.level.rain = l; if (reel.lines && told < reel.lines.length && t >= reel.lines[told][0]) { const [a, text, far] = reel.lines[told++], v = sound.take_(text), P = phrases(text); if (v) sound.speak(v[0], 0, far); line_ = { a, name: v?.[0], P, from: [LEAD[v?.[0]] || 0, ...(v?.slice(2) || P.slice(1).map((_, i) => (i + 1) * 2.4))], end: a + (v?.[1] ?? P.length * 2.4) + .5 }; }
      const said = line_ && t < line_.end && line_.P[line_.from.findLastIndex(q => t - line_.a >= q)], line = said ? [0, 0, said] : reel.words?.find(q => t >= q[0] && t < q[1]); if (line) tale.textContent = line[2]; tale.className = line ? 'on' : ''; while (next < reel.cues.length && t >= reel.cues[next][0]) reel.cues[next++][1](sound); requestAnimationFrame(frame); }; frame(); }; if (v.readyState >= 3) begin(); else v.oncanplay = begin; });
}
