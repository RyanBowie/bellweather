// Painted story scenes. Each panel drifts a little; rain, lamps and Ember's glow move over it.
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
  other: [
    { id: 'F3-01', secs: 5, move: M([1.04, 1, 0], [1.13, -2, -2]), lights: [[.56, .64, .2, .35], [.28, .57, .09, .15]], cue: s => { s.tone(523, { t: 1.1, d: 2.4, g: .03, wet: 1.6 }); s.tone(784, { t: 1.6, d: 2.4, g: .025, wet: 1.6 }); } },
    { id: 'F3-02', secs: 5.5, move: M([1.03, 0, 0], [1.14, 0, 0]), lights: [[.52, .5, .2, .2]], cue: s => { s.sparkle(); setTimeout(() => s.sparkle(), 900); setTimeout(() => s.taps(.5), 3300); } },
    { id: 'F3-03', secs: 4.4, move: M([1.14, 0, 0], [1.03, 0, 0]), lights: [[.5, .55, .24, .8]], cut: 1, cue: s => { s.hiss({ d: .5, f: 900, g: .10, q: .6, wet: .8 }); s.tone(330, { d: 1.2, g: .06, to: 150, wet: 1.2 }); } },
    { id: 'F3-04', secs: 7, move: M([1.12, 0, 0], [1.02, 0, 0]), lights: [[.51, .5, .1, .2]], hush: true }] };
// The last bridge painting, F2-06, is the title page of chapter 2.
export function preload(name) { return Promise.all(FILMS[name].map(s => { const i = new Image(); i.src = `panels/${s.id}.webp`; s.img = i; i.alt = ''; return i.decode().catch(() => {}); })); }
export async function playFilm(name, { sound, calm, isPaused, onLast }) {
  const box = document.getElementById('film'), skip = document.getElementById('skip'); await preload(name); box.innerHTML = '<canvas></canvas><div id="tale"></div>'; box.className = ''; box.hidden = skip.hidden = false;
  const cv = box.firstChild, x = cv.getContext('2d'), tale = box.lastChild, shots = FILMS[name].map(s => { const d = document.createElement('div'); d.className = 'shot'; d.append(s.img); box.insertBefore(d, cv); return { ...s, el: d }; });
  const drops = [...Array(170)].map(() => ({ x: Math.random() * 1.1, y: Math.random(), v: .9 + Math.random() * .8, l: .02 + Math.random() * .045 })), sparks = [...Array(46)].map(() => ({ a: Math.random() * 6.28, v: .1 + Math.random() * .42, r: .8 + Math.random() * 2.4 }));
  return new Promise(done => {
    let i = -1, t = 0, last = performance.now(), over = false, word = -1;
    const start = k => { i = k; t = 0; word = -1; tale.className = ''; const s = shots[i]; shots.forEach((o, j) => { o.el.style.zIndex = j === i ? 2 : 1; if (j < i - 1) o.el.style.opacity = 0; }); s.el.style.opacity = 1; if (i) s.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: s.cut ? 90 : 900, easing: 'ease' }); sound.level.rain = s.wet || 0; sound.level.wind = s.wind || 0; sound.musicOn = !!s.music; s.cue?.(sound); if (i >= shots.length - 1) onLast?.(); };
    const finish = () => { if (over) return; onLast?.(); over = true; skip.hidden = true; removeEventListener('keydown', key, true); box.classList.add('leave'); done(); setTimeout(() => { if (box.classList.contains('leave')) { box.hidden = true; box.innerHTML = ''; } }, 1900); };
    const key = e => { if (isPaused()) return; if (['Space', 'Enter', 'ArrowRight', 'KeyE'].includes(e.code) && !e.repeat && e.target !== skip) { e.preventDefault(); e.stopPropagation(); next(); } }; const next = () => i < shots.length - 1 ? start(i + 1) : finish();
    skip.onclick = finish; box.onclick = next; addEventListener('keydown', key, true); start(0);
    const frame = now => {
      if (box.hidden || (over && !box.classList.contains('leave'))) return; const dt = Math.min(.05, (now - last) / 1000); last = now; const s = shots[i]; if (!s) return; if (!isPaused()) t += dt;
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
  light: { ready: true, src: 'films/F4.mp4', wind: [[0, .5], [9, .38], [13.5, .4], [22.4, .3], [30.5, .15], [32, .03]],
    cues: [[.3, paws(7)], [4.8, paws(6)], [13.8, dig], [11.4, s => s.tone(1180, { a: .02, d: 1.6, g: .010, to: 760, wet: 1.6 })], [18.1, s => s.hiss({ d: .35, f: 1500, q: .5, g: .030 })], [19.9, s => { s.hiss({ d: .55, f: 1050, q: .45, g: .055 }); s.hiss({ t: .28, d: .4, f: 1900, q: .5, g: .028 }); }], [23, s => s.scoop(.5)], [28, s => s.hiss({ d: 2.6, f: 520, q: .4, g: .030 })], [32.8, s => { /* the purr swells as the glow does: at 37.5, and every three seconds */ s.swell = s.clock + 4.3; s.purr(.8); }]] } };
export function playReel(name, { sound, isPaused, src }) {
  const reel = REELS[name], box = document.getElementById('film'), skip = document.getElementById('skip'), v = document.createElement('video'); v.src = src || reel.src; v.muted = v.playsInline = true; v.preload = 'auto'; Object.assign(v.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000' });
  return new Promise(done => { let next = 0, over = false; const release = () => { document.body.classList.remove('reel'); box.classList.add('leave'); setTimeout(() => { if (box.classList.contains('leave')) { box.hidden = true; box.innerHTML = ''; } }, 1900); };
    const end = ok => { if (over) return; over = true; skip.hidden = true; removeEventListener('keydown', key, true); if (ok) { sound.purr(.8); sound.level.wind = .03; if (Number.isFinite(v.duration)) v.currentTime = Math.max(0, v.duration - .05); v.pause(); } done({ ok, release }); };
    const key = e => { if (!isPaused() && e.code === 'Enter' && e.target !== skip) { e.preventDefault(); end(true); } }; skip.onclick = () => end(true); v.onended = () => end(true); v.onerror = () => { box.hidden = true; box.innerHTML = ''; end(false); };
    v.oncanplay = () => { v.oncanplay = null; box.innerHTML = ''; box.className = ''; box.append(v); document.body.classList.add('reel'); box.hidden = skip.hidden = false; addEventListener('keydown', key, true); v.play().catch(() => end(true)); const frame = () => { if (over) return; if (isPaused() !== v.paused) isPaused() ? v.pause() : v.play().catch(() => {}); const t = v.currentTime; for (const [a, l] of reel.wind) if (t >= a) sound.level.wind = l; while (next < reel.cues.length && t >= reel.cues[next][0]) reel.cues[next++][1](sound); requestAnimationFrame(frame); }; frame(); }; });
}
