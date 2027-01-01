// Every game in the story is worth up to three stars. The best result is kept
// apart from the bookmark, so playing one again never moves your place.
const KEY = 'bellweather.best';

// at: the checkpoint a replay starts from.
export const GAMES = {
  pounce: { chapter: 0, at: 1, name: 'Pounce', tag: 'Spring for the lights before they drift away' },
  gate: { chapter: 0, at: 1, name: 'The Rain Gate', tag: 'Two clues overhead. One buried in the leaves.' },
  chase: { chapter: 1, at: 3, name: 'Market Run', tag: 'Leap onto the turquoise carts and race across the market' },
  bells: { chapter: 1, at: 4, name: 'The Fish Bells', tag: 'Listen for three taps at the paper fish stall' },
  boat: { chapter: 2, at: 7, name: 'Two Captains', tag: 'Lean to steer. Gather the lights and miss the rocks.' },
  dark: { chapter: 3, at: 10, name: 'Just Look at Me', tag: 'Don’t look at the woods. Keep your eyes on Ember.' },
  steam: { chapter: 4, at: 14, name: 'The Painted Wall', tag: 'Look where you want Ember to go, and he’ll clear the steam' },
  wind: { chapter: 5, at: 16, name: 'Into the Wind', tag: 'Get down low when it blows, and keep the wind off him' },
  knocks: { chapter: 6, at: 20, name: 'Somebody’s In', tag: 'Knock back in the same rhythm' }
};

let kept = {};
try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing */ }
export const best = id => kept[id] || null;

export function starsFor(value, three, two) { return value >= three ? 3 : value >= two ? 2 : 1; }

const row = n => '<i class="on">✦</i>'.repeat(n) + '<i>✦</i>'.repeat(3 - n);

// The result comes up at the top of the picture and leaves by itself. Nothing waits for it.
export function result(g, id, stars, note) {
  const old = kept[id], better = !old || stars > old.stars;
  if (better) {
    kept[id] = { stars, note };
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* nothing to keep it in */ }
  }
  document.getElementById('result')?.remove();
  const el = document.createElement('div');
  el.id = 'result';
  el.setAttribute('role', 'status');
  el.innerHTML = '<div aria-label="' + stars + ' of 3 stars">' + row(stars) + '</div><b></b><span></span>';
  el.children[1].textContent = GAMES[id].name;
  el.children[2].textContent = note;
  document.body.append(el);
  for (let i = 0; i < stars; i++) {
    const hz = 523 * 2 ** ([0, 4, 7][i] / 12);
    g.sound.tone(hz, { t: .25 + i * .22, d: 1.1, g: .034, wet: 1.1 });
    g.sound.tone(hz * 2, { t: .27 + i * .22, d: .8, g: .014, wet: 1.4 });
  }
  g.wait(4.6).then(() => { el.classList.add('leave'); setTimeout(() => el.remove(), 900); });
  return better;
}

// A quiet line at the top left: what you are doing, and how it is going.
export function tally(g, label, total = 0) {
  const hud = document.getElementById('hud');
  hud.className = 'tally';
  hud.setAttribute('role', 'status');
  hud.innerHTML = '<i class="found" aria-hidden="true">✦</i><span></span><b></b><small hidden></small>';
  const [, name, count, note] = hud.children;
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  let until = 0;
  text(name, label);
  hud.hidden = false;
  const T = {
    label(s) { text(name, s); },
    count(n) { text(count, total ? n + ' / ' + total : ''); },
    // Said for a moment, then gone. Without a time it stays.
    note(s, seconds = 0) {
      note.classList.toggle('beats', /[✦✧]/.test(s || ''));
      text(note, s || '');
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
