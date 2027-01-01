// What every game puts on the picture: a paper lantern that fills as you do well, three stars to reach for, a little map
// of how far there is to go, and short words that come and go. Drawn, not boxed. The look is in game-ui.css.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;
const STAR = '<svg viewBox="0 0 40 40"><path d="M20 2.5C21.6 13 26.6 18.3 37.5 20 26.6 21.7 21.6 27 20 37.5 18.4 27 13.4 21.7 2.5 20 13.4 18.3 18.4 13 20 2.5Z"/></svg>';
const lantern = id => `<svg viewBox="0 0 100 118" aria-hidden="true"><defs><clipPath id="${id}"><rect class="level" x="0" y="0" width="100" height="118"/></clipPath><radialGradient id="${id}g" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd477"/><stop offset="1" stop-color="#f08a2c"/></radialGradient></defs>
<path class="hang" d="M50 4v14M38 17h24"/><path class="paper" id="${id}p" d="M30 20h40c13 9 20 20 20 36S83 84 70 92H30C17 84 10 72 10 56s7-27 20-36Z"/><g clip-path="url(#${id})"><path class="lit" fill="url(#${id}g)" d="M30 20h40c13 9 20 20 20 36S83 84 70 92H30C17 84 10 72 10 56s7-27 20-36Z"/></g>
<path class="rib" d="M19 34c20 5 42 5 62 0M11 49c25 6 53 6 78 0M11 64c25 6 53 6 78 0M19 79c20 5 42 5 62 0"/><path class="cap_" d="M29 18h42l3 6H26ZM26 89h48l-3 7H29Z"/><path class="tassel" d="M50 96v9M46 105h8l-1.500 11h-5Z"/></svg>`;
// Ember, side on. The gold runs up him from tail to nose.
const ember = id => `<svg viewBox="0 0 190 74" aria-hidden="true"><defs><clipPath id="${id}"><rect class="level" width="190" height="74"/></clipPath><linearGradient id="${id}g"><stop offset="0" stop-color="#ff7a1f"/><stop offset=".6" stop-color="#ffb13d"/><stop offset="1" stop-color="#fff0ae"/></linearGradient></defs>
<path class="body" d="M184 38c-4-15-22-25-44-25-8-9-19-12-31-11 3 5 4 9 4 13C92 18 74 26 58 33 44 20 26 10 6 9c9 10 14 19 15 28C20 46 15 55 6 65c20-1 38-11 52-24 14 7 30 14 47 17-1 5-4 9-8 13 13 1 24-3 32-11 30 1 51-8 55-22Z"/><g clip-path="url(#${id})"><path fill="url(#${id}g)" d="M184 38c-4-15-22-25-44-25-8-9-19-12-31-11 3 5 4 9 4 13C92 18 74 26 58 33 44 20 26 10 6 9c9 10 14 19 15 28C20 46 15 55 6 65c20-1 38-11 52-24 14 7 30 14 47 17-1 5-4 9-8 13 13 1 24-3 32-11 30 1 51-8 55-22Z"/></g><circle class="eye" cx="160" cy="33" r="5.500"/><path class="fin" d="M128 42c-6 8-15 12-25 12 4-5 6-10 7-16"/></svg>`;
const keycap = k => '<kbd>' + k + '</kbd>';

// keys: [[['A', 'D'], 'Lean'], ...]. goals: the counts that earn the second and third stars.
export function gameHud(g, { name, total = 0, goals = null, keys = [], marks = null, me: who = 'boat', power = null, parent = document.body }) {
  const n = ++uid, root = document.createElement('div'); root.className = 'game-ui'; if (g.touch) root.classList.add('touch');
  root.innerHTML = `<div class="g-count" role="status"><div class="g-lamp">${lantern('gl' + n)}</div><div><b><span>0</span><small>${total > 1 ? '/ ' + total : ''}</small></b><div class="g-stars">${(goals ? [0, ...goals] : []).map(() => '<i>' + STAR + '</i>').join('')}</div></div><em hidden></em><div class="g-task"></div></div>
  <div class="g-map" ${marks ? '' : 'hidden'}><svg viewBox="0 0 420 60" aria-hidden="true"><path class="bed" d="M10 34C60 10 95 54 145 34S225 12 272 32s88 20 138-4"/><path class="run" d="M10 34C60 10 95 54 145 34S225 12 272 32s88 20 138-4"/><g class="marks"></g><g class="me">${who === 'boat' ? '<path d="M-15-3C-9 9 9 9 15-3Z"/><path class="sail" d="M0-5V-17M0-17c5 1 7 5 6 9L0-7Z"/>' : '<path class="cat" d="M-11-16-8-6C-12 4-6 9 0 9S12 4 8-6l3-10-7 5h-8Z"/>'}</g></svg></div>
  <div class="g-power" ${power ? '' : 'hidden'}><div class="fish">${ember('ge' + n)}</div><span>${power && !g.touch ? keycap(power.key) : ''}${power?.name || ''}</span></div>
  <div class="g-call" aria-live="polite"></div><div class="g-cue" hidden><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="ring" cx="40" cy="40" r="35"/><path d="M40 20v32M26 40l14 15 14-15"/></svg><span></span></div>`;
  parent.append(root); const $ = s => root.querySelector(s), num = $('.g-count b span'), lamp = $('.g-lamp'), stars = [...root.querySelectorAll('.g-stars i')], chain = $('.g-count em'), me = $('.me'), run = $('.run'), call = $('.g-call'), cue = $('.g-cue'), powerEl = $('.g-power'), v = g.cam.position.clone();
  const level = lamp.querySelector('.level'), gold = powerEl.querySelector('.level'), LEN = run.getTotalLength(); run.style.strokeDasharray = LEN; let had = 0, shown = 0, full = false, cued = null;
  if (marks) for (const k of marks) { const p = run.getPointAtLength(LEN * k), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 4.5); c.dataset.k = k; $('.marks').append(c); }
  const pop = (el, frames, o) => calm() ? null : el.animate(frames, { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)', ...o });
  // Where something in the world is on the picture.
  const at = p => { v.set(p.x, p.y, p.z).project(g.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, out: v.z > 1 }; };
  const H = {
    root, at,
    count(k) {
      had = k; num.textContent = k; const f = total ? clamp(k / total) : clamp(k); level.setAttribute('y', 92 - 72 * f); lamp.style.setProperty('--k', f.toFixed(3)); pop(lamp, [{ transform: 'scale(1)' }, { transform: 'scale(1.16) rotate(-4deg)' }, { transform: 'scale(1)' }]); pop(num, [{ transform: 'translateY(0)' }, { transform: 'translateY(-.16em) scale(1.14)' }, { transform: 'none' }]);
      const won = goals ? (k > 0 ? 1 : 0) + goals.filter(q => k >= q).length : 0; if (won > shown) for (let i = shown; i < won; i++) { stars[i].classList.add('on'); if (i) { pop(stars[i], [{ transform: 'scale(3.4) rotate(50deg)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 620 }); g.sound.tone(784 * (i > 1 ? 1.5 : 1), { d: 1.4, g: .022, wet: 1.5 }); } } shown = Math.max(shown, won);
    },
    gaze(share, now) { level.setAttribute('y', 92 - 72 * clamp(share)); lamp.style.setProperty('--k', now.toFixed(2)); num.textContent = Math.round(share * 100) + '%'; stars.forEach((s, i) => s.classList.toggle('on', !i || share >= goals[i - 1])); },
    // One light, off the water and into the lantern.
    fly(p, big) {
      if (calm()) return; const a = at(p), b = lamp.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height * .5, el = document.createElement('i'); el.className = 'g-fly' + (big ? ' big' : ''); el.innerHTML = STAR; root.append(el);
      const mx = (a.x + x) / 2 - 60, my = Math.min(a.y, y) - 50, step = k => `translate(${((1 - k) ** 2 * a.x + 2 * k * (1 - k) * mx + k * k * x).toFixed(1)}px,${((1 - k) ** 2 * a.y + 2 * k * (1 - k) * my + k * k * y).toFixed(1)}px) scale(${(big ? 1.5 : 1) * (1.15 - .75 * k)}) rotate(${k * 200}deg)`;
      el.animate([0, .2, .4, .6, .8, 1].map(k => ({ transform: step(k), opacity: k < 1 ? 1 : .2 })), { duration: 560, easing: 'cubic-bezier(.4,0,.8,.6)' }).finished.catch(() => {}).then(() => el.remove());
    },
    streak(k) { chain.hidden = k < 3; if (k >= 3) { chain.textContent = k + ' in a row'; chain.style.setProperty('--h', Math.min(1, (k - 3) / 12).toFixed(2)); pop(chain, [{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }]); } },
    along(k) { k = clamp(k); run.style.strokeDashoffset = LEN * (1 - k); const p = run.getPointAtLength(LEN * k), q = run.getPointAtLength(LEN * Math.min(1, k + .01)); me.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y - 4).toFixed(1)}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 57.3 * .5).toFixed(1)})`); for (const c of $('.marks').children) c.classList.toggle('on', k >= +c.dataset.k); },
    power(k, on) { gold.setAttribute('width', (190 * clamp(k)).toFixed(1)); const f = k >= 1 && !on; powerEl.classList.toggle('ready', f); powerEl.classList.toggle('going', !!on); if (f && !full) pop(powerEl.firstElementChild, [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }]); full = f; },
    // A word or two, big, and gone. tone: good, bad or nothing.
    say(text, tone = '') { const el = document.createElement('span'); el.textContent = text; el.className = tone; call.replaceChildren(el); if (!calm()) el.animate([{ transform: 'scale(.4) rotate(-7deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(-2deg)', opacity: 1, offset: .14 }, { transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: .24 }, { transform: 'translateY(-8px) rotate(-2deg)', opacity: 1, offset: .78 }, { transform: 'translateY(-34px) rotate(-2deg)', opacity: 0 }], { duration: 1500, fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove()); else setTimeout(() => el.remove(), 1500); },
    // Something to do right now. k runs from 0 to 1 as the moment arrives.
    cue(text, key, k = 0, p = null, done = false) {
      if (!text) { if (cued) { cued = null; cue.hidden = true; } return; } if (cued !== text) { cued = text; cue.hidden = false; cue.lastElementChild.innerHTML = (key && !g.touch ? keycap(key) : '') + text; pop(cue, [{ scale: .3, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 300 }); }
      cue.classList.toggle('done', done); cue.querySelector('.ring').style.strokeDashoffset = (220 * clamp(k)).toFixed(1); if (p) { const q = at(p); cue.style.left = clamp(q.x, 90, innerWidth - 90) + 'px'; cue.style.top = clamp(q.y, 110, innerHeight - 150) + 'px'; }
    },
    // The name of it, and what the keys do. Over in a few seconds, and nothing waits for it.
    intro(sub = '') {
      const el = document.createElement('div'); el.className = 'g-intro'; el.innerHTML = '<svg viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M8 74C60 34 130 48 210 40S420 18 590 42C560 54 575 66 592 78 470 74 380 96 262 94S70 110 20 98c14-8 8-16-12-24Z"/></svg><h2></h2><p></p><ul>' + (g.touch ? '' : keys.map(([ks, what]) => '<li>' + ks.map(keycap).join('') + '<span>' + what + '</span></li>').join('')) + '</ul>'; el.children[1].textContent = name; el.children[2].textContent = sub; root.append(el); setTimeout(() => el.classList.add('leave'), 3900); setTimeout(() => el.remove(), 4700);
    },
    // One line under the lantern that stays: what you are looking for.
    task(s) { const e = root.querySelector('.g-task'); if (e.textContent === s) return; e.textContent = s; if (s) pop(e, [{ opacity: 0, transform: 'translateX(-1em)' }, { opacity: 1, transform: 'none' }]); },
    hush(on) { root.classList.toggle('hushed', on); },
    end() { root.classList.add('hushed'); setTimeout(() => root.remove(), 700); }
  };
  void had; level.setAttribute('y', 92); H.power(0); if (marks) H.along(0); requestAnimationFrame(() => root.classList.add('in')); return H;
}
// The stars at the end, for any game.
export const starMark = STAR;
