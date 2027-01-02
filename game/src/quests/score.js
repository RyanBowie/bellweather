// Every game in the story is worth up to three stars. The best result is kept
// apart from the bookmark, so playing one again never moves your place.
import { starMark } from './hud.js';
const KEY = 'bellweather.best';

// at: the checkpoint a replay starts from.
export const GAMES = {
  pounce: { chapter: 0, at: 1, name: 'Pounce', tag: 'Spring for the lights before they drift away' },
  gate: { chapter: 0, at: 1, name: 'The Rain Gate', tag: 'Two clues overhead. One buried in the leaves.' },
  chase: { chapter: 1, at: 3, name: 'Market Run', tag: 'Leap onto the turquoise carts and race across the market' },
  bells: { chapter: 1, at: 4, name: 'The Fish Bells', tag: 'Listen for three taps at the paper fish stall' },
  boat: { chapter: 2, at: 7, name: 'Two Captains', tag: 'Steer for the lights, duck under the washing, and let Ember pull' },
  shadows: { chapter: 3, at: 9, name: 'Big Shadows', tag: 'Move Ember until you see what the monster really is' },
  dark: { chapter: 3, at: 10, name: 'Don’t Wake the Dark', tag: 'Creep while the eyes are shut. Get down when they open.' },
  steam: { chapter: 4, at: 14, name: 'The Painted Wall', tag: 'Look where you want Ember to go, and he’ll clear the steam' },
  wind: { chapter: 5, at: 16, name: 'Into the Wind', tag: 'Get down low when it blows, and keep the wind off him' },
  knocks: { chapter: 6, at: 20, name: 'Somebody’s In', tag: 'Knock back in the same rhythm' }
};

let kept = {};
try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing */ }
// The woods had a different game once. Its stars don't count for this one.
if (/%/.test(kept.dark?.note || '')) delete kept.dark;
export const best = id => kept[id] || null;

export function starsFor(value, three, two) { return value >= three ? 3 : value >= two ? 2 : 1; }

// The result comes down at the top of the picture and leaves by itself. Nothing waits for it.
// note: a sentence, or a few numbers to show: [[41, 'lights'], ['3 / 7', 'ducked']].
export function result(g, id, stars, note) {
  const list = Array.isArray(note) ? note : null, line = list ? list.map(([n, what]) => n + ' ' + what).join(' · ') : note;
  const old = kept[id], better = !old || stars > old.stars;
  if (better) {
    kept[id] = { stars, note: line };
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* nothing to keep it in */ }
  }
  document.getElementById('result')?.remove();
  const el = document.createElement('div');
  el.id = 'result';
  el.setAttribute('role', 'status');
  const spark = '<u></u>'.repeat(8);
  el.innerHTML = '<svg class="brush" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path d="M14 52C80 18 170 34 262 22S470 8 586 40c-18 14-8 30 2 44-16 20-4 46-12 74C470 182 372 168 268 182S70 190 16 164c12-20-6-34 2-56-14-16 6-36-4-56Z"/></svg><div class="stars" aria-label="' + stars + ' of 3 stars">' + [0, 1, 2].map(i => '<i class="' + (i < stars ? 'on' : '') + '">' + starMark + (i < stars ? spark : '') + '</i>').join('') + '</div><b></b><p></p>';
  el.querySelector('b').textContent = GAMES[id].name;
  const p = el.querySelector('p');
  if (list) for (const [n, what] of list) { const s = document.createElement('span'), q = document.createElement('strong'); q.textContent = n; s.append(q, what); p.append(s); }
  else p.textContent = note;
  document.body.append(el);
  for (let i = 0; i < stars; i++) {
    const hz = 523 * 2 ** ([0, 4, 7][i] / 12);
    g.sound.tone(hz, { t: .5 + i * .34, d: 1.3, g: .034, wet: 1.1 });
    g.sound.tone(hz * 2, { t: .52 + i * .34, d: .9, g: .014, wet: 1.4 });
  }
  g.wait(6.2).then(() => { el.classList.add('leave'); setTimeout(() => el.remove(), 900); });
  return better;
}

// The quieter kind, for games seen through her own eyes: a star with a ring round it that fills, and what to do.
export function tally(g, label, total = 0) {
  const hud = document.getElementById('hud');
  hud.className = 'tally';
  hud.setAttribute('role', 'status');
  hud.innerHTML = '<div class="ring" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><circle class="fill" cx="30" cy="30" r="26"/></svg>' + starMark + '</div><div><span></span><b></b></div><small hidden></small>';
  const ring = hud.querySelector('.ring'), fill = hud.querySelector('.fill'), name = hud.querySelector('span'), count = hud.querySelector('b'), note = hud.querySelector('small');
  const text = (el, s) => { if (el.textContent !== s) { el.textContent = s; return true; } };
  let until = 0;
  text(name, label);
  hud.hidden = false;
  const T = {
    label(s) { text(name, s); },
    count(n) { const turned = text(count, total ? n + ' / ' + total : ''); fill.style.strokeDashoffset = total ? 163.4 * (1 - n / total) : 163.4; if (turned && n && !matchMedia('(prefers-reduced-motion: reduce)').matches) ring.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-14deg)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.2,1.6,.4,1)' }); },
    // Said for a moment, then gone. Without a time it stays.
    note(s, seconds = 0) {
      note.classList.toggle('beats', /[✦✧]/.test(s || ''));
      if (text(note, s || '') && s) { note.classList.remove('fresh'); void note.offsetWidth; note.classList.add('fresh'); }
      note.hidden = !s;
      until = s && seconds ? g.t + seconds : 0;
    },
    update() { if (until && g.t > until) T.note(''); },
    hush(on) { if (hud.hidden !== on) hud.hidden = on; },
    end() { hud.hidden = true; hud.className = ''; hud.innerHTML = ''; }
  };
  T.count(0);
  return T;
}

// What the storybook shows for a chapter.
export function gamesIn(chapter, reached) {
  return Object.entries(GAMES).filter(([, o]) => o.chapter === chapter).map(([id, o]) => {
    const b = kept[id];
    return { id, name: o.name, stars: b?.stars || 0, note: b?.note || '', open: !!b || reached > o.at };
  });
}
