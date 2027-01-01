// Dialogue, passing remarks, prompts and the storybook.
import { Caption, phrases, LEAD } from './captions.js';
import { gamesIn } from './quests/score.js';
const $ = id => document.getElementById(id), VOICE = { Ember: 880, Bramble: 294, Solaire: 330, Stanley: 215, Odin: 440, 'Alley cat': 180, Mabel: 250 };
export const CHAPTERS = [
  { name: 'Firefly Lane', plates: [['F1-09', 'One eye opens', 0], ['E1-guard', 'Somebody in the way', 1], ['F2-01', 'Two of us now', 2], ['F2-02', 'Over the bridge', 3]] },
  { name: 'Lantern Market', first: 3, plates: [['F2-06', 'The far bank', 3], ['C2-fish', 'A hundred paper fish', 4], ['C2-ribbon', 'A ribbon for two', 5], ['C2-stanley', 'Two hundred and eight', 6]] },
  { name: 'Sleeping Canal', first: 6, plates: [['F3-00', 'Mist on the water', 6], ['F3-B', 'Somebody down there', 8], ['F3-C', 'It goes away', 8], ['C3-two', 'Two of us in it', 9]] },
  { name: 'Whispering Woods', first: 9, plates: [['C4-title', 'Not scared', 9], ['C4-gap', 'Your turn', 10], ['C4-dark', 'Just look at me', 11], ['C4-row', 'The stone cats', 12]] },
  { name: 'Mountain Bathhouse', first: 12, plates: [['C5-title', 'The water’s hot', 12], ['C5-four', 'That’s four', 14], ['C5-bell', 'Lights for the fish', 15], ['C5-buzz', 'Don’t stop', 16]] },
  { name: 'Silent Peaks', first: 16, plates: [['C6-title', 'All over you', 16], ['C6-light', 'The smallest light', 18], ['C6-faces', 'It doesn’t have to be skyfish', 19], ['C6-gate', 'Second', 20]] },
{ name: 'Above the Clouds', first: 20, plates: [['C7-title', 'There they are', 20], ['C7-mum', 'She’s not that sort of cat', 22], ['F5-01', 'Thank you', 23], ['F5-04', 'All the way home', 23]] },
  { name: 'One Year Later', label: 'Epilogue', first: 23, plates: [['C8-asleep', 'The same place', 23], ['F6-01', 'Quite big for my age', 24], ['F6-02', 'It doesn’t fit', 24], ['F1-01', 'Every autumn', 24]] }];
export class UI {
  constructor(game) {
    this.g = game; this.speaking = null; const seat = who => game.seat(who), faces = who => game.faces(who); this.words = new Caption('talk', seat, faces); this.aside = new Caption('bark', seat, faces); this.aside.met = this.words.met; $('call').onclick = () => game.callEmber(); $('open').onclick = () => this.book(); $('close').onclick = () => $('book').close(); $('book').onclose = () => { game.sound.carryOn(); game.sound.page(); game.resume(); };
    $('book').addEventListener('click', e => { if (e.target === $('book')) $('book').close(); }); $('restart').onclick = () => { const i = this.shown; if (confirm(`Go back to the start of ${CHAPTERS[i].name}?`)) game.restart(i); };
    const p = game.prefs; $('prefs').innerHTML = `<label>Sound <input type="range" name="sound" min="0" max="1" step=".05"></label><label>Music <input type="range" name="music" min="0" max="1" step=".05"></label><label>Voices <input type="range" name="voice" min="0" max="1" step=".05"></label><label>Subtitles <select name="text"><option value="1">As they are said</option><option value="0">All at once</option></select></label><label>They stay <select name="linger"><option value="1">As long as it takes to say</option><option value="1.8">Longer</option></select></label><label>Picture <select name="quality"><option value="auto">Automatic</option><option value="high">Finest</option><option value="medium">Balanced</option><option value="low">Fastest</option></select></label><label>Still camera <input type="checkbox" name="calm"></label>`;
    for (const el of $('prefs').elements) { if (el.type === 'checkbox') el.checked = p[el.name]; else el.value = p[el.name]; el.oninput = () => { p[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; game.prefsChanged(); }; } $('prefs').onsubmit = e => e.preventDefault();
  }
  get open() { return $('book').open; }
  book(page = this.g.number || 0) { if (this.open) return; this.g.sound.hold(); this.g.sound.page(); this.page(page); $('book').showModal(); $('close').textContent = this.g.finished ? 'Back to the title' : 'Back to the story'; }
  page(i) {
    const reach = this.g.reached, c = CHAPTERS[i]; this.shown = i; $('restart').hidden = !this.g.preview && !(i === 0 || (c.first && reach >= c.first)); $('bnum').textContent = c.label || `Chapter ${i + 1}`; $('bname').textContent = c.name;
    $('plates').innerHTML = c.plates.map(p => p && reach >= p[2] ? `<figure class="plate"><div style="background-image:url(panels/${p[0]}.webp)"></div><figcaption>${p[1]}</figcaption></figure>` : `<figure class="plate blank"><div></div><figcaption>${p ? 'Further along' : 'Not painted yet'}</figcaption></figure>`).join('');
    const games = gamesIn(i, reach); $('games').hidden = !games.some(o => o.open);
    $('games').innerHTML = games.filter(o => o.open).map(o => `<a href="?try=${o.id}"><span class="stars" aria-label="${o.stars} of 3 stars">${[1, 2, 3].map(n => `<i${n <= o.stars ? ' class="on"' : ''}>✦</i>`).join('')}</span><b>${o.name}</b><small>${o.note || 'Play it again'}</small></a>`).join('');
    $('toc').innerHTML = CHAPTERS.map((k, j) => j < 1 || (k.first && reach >= k.first) || (reach >= 9 && j === 3) ? `<button type="button" data-p="${j}" aria-current="${i === j}"><b>${k.label ? '✦' : j + 1}</b>${k.name}</button>` : `<span><b>${k.label ? '✦' : j + 1}</b>${k.name}</span>`).join(''); $('toc').querySelectorAll('button').forEach(b => { b.onclick = () => { this.g.sound.page(); this.page(+b.dataset.p); }; });
  }
  hint(t) { $('hint').hidden = !t; if (t) $('hint').textContent = t; }
  prompt(on, text = 'Call Ember') {
    this.callPrompt = on;
    $('call').classList.remove('walking');
    $('call').hidden = !on; $('call').firstElementChild.textContent = this.g.touch ? 'Tap' : this.g.padConnected ? 'Y' : 'E'; $('call').lastElementChild.textContent = text; }
  end() { $('theend').hidden = false; $('black').style.opacity = 1; $('fromstart').onclick = () => location.reload(); $('look').onclick = () => { $('theend').hidden = true; this.book(CHAPTERS.length - 1); }; }
  bark(text, who = 'Ember') { const S = this.g.sound; if (!text) { if (this.rest?.rec && S.take?.name === this.rest.rec.name) S.quiet(); this.rest = null; this.aside.hide(); return 0; } this.hint(null); this.rest = { who, parts: phrases(text), left: 0 }; const v = !this.speaking && S.take_(text);
    if (v && S.speak(v[0])) { this.rest.rec = { name: v[0], long: v[1], from: [LEAD[v[0]] || 0, ...v.slice(2)], i: -1 }; this.passing(0); return v[1] + .35; } const long = this.rest.parts.reduce((a, p) => a + this.airtime(p), 0); this.passing(0); return long; }
  airtime(p) { return p.length / 24 + 1.0 * (+this.g.prefs.linger || 1); }
  passing(dt) {
    const r = this.rest, v = r?.rec; if (v) { const now = this.g.sound.take?.name === v.name ? this.g.sound.said : v.long; while (v.i + 1 < r.parts.length && now >= v.from[v.i + 1]) this.aside.show(r.parts[++v.i], r.who, this.g.prefs.text === '0'); const a = v.from[v.i], end = v.from[v.i + 1] ?? v.long; this.aside.say((now - a) / Math.max(.3, end - a - .25) * r.parts[v.i].length + 3); return; }
    if (!r || (r.left -= dt) > 0 || !r.parts.length) return; const p = r.parts.shift(); r.left = this.airtime(p); this.aside.show(p, r.who, this.g.prefs.text === '0'); }
  // One speech. It moves on by itself; a tap only hurries it. Resolves when it has been said.
  say(text, { who = 'Ember', face = 'pip' } = {}) {
    this.hint(null); this.bark(null); return new Promise(done => { this.speaking = { who, face, done, text, n: 0, i: -1, parts: phrases(text), voice: text === 'Ember?' ? 0 : VOICE[who] }; const v = this.g.sound.take_(text); if (v && this.g.sound.speak(v[0])) this.speaking.rec = { name: v[0], long: v[1], from: [LEAD[v[0]] || 0, ...v.slice(2)] }; this.part(); });
  }
  part() { const s = this.speaking; if (++s.i >= s.parts.length) { this.speaking = null; this.words.hide(); if (s.rec) this.g.sound.quiet(); s.done(); return; } s.line = s.parts[s.i]; s.k = s.at = 0; s.left = Math.max(1.15, .75 + s.line.length * .026) * (+this.g.prefs.linger || 1); this.words.show(s.line, s.who, this.g.prefs.text === '0'); if (this.g.prefs.text === '0') this.reveal(); }
  reveal() { const s = this.speaking; if (!s) return; s.k = s.line.length; this.words.say(1e9); }
  next() { const s = this.speaking; if (!s || this.open) return; if (s.rec) { const to = s.rec.from[s.i + 1]; if (to !== undefined) this.g.sound.speak(s.rec.name, to); this.part(); return; } if (s.k < s.line.length) this.reveal(); else this.part(); }
  // Still opening his mouth, rather than leaving a line up to be read.
  get talking() { const s = this.speaking; if (s?.rec) return this.g.sound.mouth > .06; return !!s && s.k < s.line.length; }
  update(dt) {
    if (this.g.touch && !this.callPrompt) {
      const g = this.g, button = $('call');
      const available = g.control && g.pip.visible && !this.speaking && !this.rest && !g.quest?.list && !g.mute && g.t >= (g.callAt || 0);
      if (button.hidden === available) {
        button.hidden = !available;
        button.classList.toggle('walking', available);
        button.lastElementChild.textContent = 'Call Ember';
      }
    }
    this.words.place(dt); this.aside.place(dt); if (!this.rest?.rec) this.aside.run(dt); this.passing(dt); const s = this.speaking; if (!s) return;
    // A recorded line keeps its own time: the words come out with it, and the subtitle changes where the voice pauses.
    if (s.rec) { const r = s.rec, a = r.from[s.i], b = r.from[s.i + 1], now = this.g.sound.said, end = b ?? r.long; s.k = Math.max(s.k, Math.min(s.line.length, (now - a) / Math.max(.3, end - a - .25) * s.line.length + 3)); this.words.say(s.k); if (!this.g.sound.take || now >= (b ?? r.long + .30 * (+this.g.prefs.linger || 1))) this.part(); return; }
    if (s.k < s.line.length) { s.at -= dt; while (s.at <= 0 && s.k < s.line.length) { const c = s.line[s.k++]; s.n++; if (s.voice && s.k % 2) this.g.sound.babble(c, s.voice); s.at += '.!?'.includes(c) ? .24 : c === ',' ? .15 : .042; } this.words.say(s.k); return; }
    if ((s.left -= dt) <= 0) this.part();
  }
}
