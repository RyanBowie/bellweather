// Dialogue, passing remarks, prompts and the storybook.
const $ = id => document.getElementById(id);
export const CHAPTERS = [
  { name: 'Firefly Lane', plates: [['F1-09', 'Three taps in the rain', 0], ['F1-10', 'The fallen lantern', 0], ['F2-01', 'Two of us now', 2], ['F2-02', 'Over the bridge', 3]] },
  { name: 'Lantern Market', plates: [['F2-06', 'The far bank', 3], 0, 0, 0] },
  ...['Sleeping Canal', 'Whispering Woods', 'Mountain Bathhouse', 'Silent Peaks', 'Shrine Above the Clouds'].map(name => ({ name, plates: [0, 0, 0, 0] }))];
export class UI {
  constructor(game) {
    this.g = game; this.speaking = null; $('talk').onclick = () => this.next(); $('meow').onclick = () => game.meow(); $('open').onclick = () => this.book(); $('close').onclick = () => $('book').close(); $('book').onclose = () => { game.sound.page(); game.resume(); };
    $('book').addEventListener('click', e => { if (e.target === $('book')) $('book').close(); }); $('restart').onclick = () => { if (confirm('Go back to the start of Firefly Lane?')) game.restart(); };
    const p = game.prefs; $('prefs').innerHTML = `<label>Sound <input type="range" name="sound" min="0" max="1" step=".05"></label><label>Music <input type="range" name="music" min="0" max="1" step=".05"></label><label>Text <select name="text"><option value="1">Written out</option><option value="0">All at once</option></select></label><label>Picture <select name="quality"><option value="auto">Automatic</option><option value="high">Finest</option><option value="medium">Balanced</option><option value="low">Fastest</option></select></label><label>Still camera <input type="checkbox" name="calm"></label>`;
    for (const el of $('prefs').elements) { if (el.type === 'checkbox') el.checked = p[el.name]; else el.value = p[el.name]; el.oninput = () => { p[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; game.prefsChanged(); }; } $('prefs').onsubmit = e => e.preventDefault();
  }
  get open() { return $('book').open; }
  book(page = 0) { if (this.open) return; this.g.sound.page(); this.page(page); $('book').showModal(); $('close').textContent = this.g.finished ? 'Back to the title' : 'Back to the story'; }
  page(i) {
    const reach = this.g.reached, c = CHAPTERS[i]; $('bnum').textContent = `Chapter ${i + 1}`; $('bname').textContent = c.name;
    $('plates').innerHTML = c.plates.map(p => p && reach >= p[2] ? `<figure class="plate"><div style="background-image:url(panels/${p[0]}.webp)"></div><figcaption>${p[1]}</figcaption></figure>` : `<figure class="plate blank"><div></div><figcaption>${i < 1 || (i === 1 && p) ? 'Further along' : 'Not painted yet'}</figcaption></figure>`).join('');
    $('toc').innerHTML = CHAPTERS.map((k, j) => j < 1 || (j === 1 && reach >= 3) ? `<button type="button" data-p="${j}" aria-current="${i === j}"><b>${j + 1}</b>${k.name}</button>` : `<span><b>${j + 1}</b>${k.name}</span>`).join(''); $('toc').querySelectorAll('button').forEach(b => { b.onclick = () => { this.g.sound.page(); this.page(+b.dataset.p); }; });
  }
  hint(t) { $('hint').hidden = !t; if (t) $('hint').textContent = t; }
  prompt(on) { $('meow').hidden = !on; }
  bark(text) { const b = $('bark'); b.hidden = !text; if (text) { b.innerHTML = '<b>Pip</b>'; b.append(text); } }
  // One line of dialogue. Resolves when the player moves on.
  say(text, { who = 'Pip', face = 'pip' } = {}) {
    return new Promise(done => { const t = $('talk'); t.className = who ? '' : 'tale'; $('face').hidden = $('who').hidden = !who; if (who) { $('face').src = `portraits/${face}.webp`; $('who').textContent = who; } $('line').innerHTML = [...text].map(c => `<i>${c === '<' ? '&lt;' : c}</i>`).join(''); $('more').className = ''; t.hidden = false; this.speaking = { done, n: 0, at: 0, text, el: [...$('line').children], pip: who === 'Pip' }; if (this.g.prefs.text === '0') this.reveal(); });
  }
  reveal() { const s = this.speaking; s.el.forEach(e => { e.style.opacity = 1; }); s.n = s.text.length; $('more').className = 'on'; }
  next() { const s = this.speaking; if (!s || this.open) return; if (s.n < s.text.length) return this.reveal(); this.speaking = null; $('talk').hidden = true; s.done(); }
  update(dt) { const s = this.speaking; if (!s || s.n >= s.text.length) return; s.at -= dt; while (s.at <= 0 && s.n < s.text.length) { const c = s.text[s.n]; s.el[s.n++].style.opacity = 1; if (s.pip && s.n % 2) this.g.sound.babble(c); s.at += '.!?'.includes(c) ? .26 : c === ',' ? .13 : .032; } if (s.n >= s.text.length) $('more').className = 'on'; }
}
