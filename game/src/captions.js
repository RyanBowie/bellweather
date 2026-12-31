// Words on the picture. No box and nothing to press: a line appears beside whoever says it, keeps clear of them,
// stays about as long as it takes to say, and goes. What you say yourself sits at the bottom, in the middle.
const $ = id => document.getElementById(id), GAP = 16, EDGE = 26;
// A long speech is said a sentence or two at a time.
export function phrases(text, max = 62) {
  const out = []; for (const s of text.match(/[^.!?]+[.!?…]*[’”]?\s*|[.…]+[^.!?]*[.!?]*\s*/g) || [text]) { const p = out.at(-1); if (p && (p + s).trim().length <= max) out[out.length - 1] = p + s; else out.push(s); }
  // A sentence with no end to it breaks at the comma nearest the middle.
  const cut = s => { if (s.length <= 88) return [s]; const at = [...s.matchAll(/, /g)].map(m => m.index + 1); if (!at.length) return [s]; const m = at.reduce((x, y) => Math.abs(y - s.length / 2) < Math.abs(x - s.length / 2) ? y : x); return [...cut(s.slice(0, m)), ...cut(s.slice(m).trim())]; };
  return out.map(s => s.trim()).filter(Boolean).flatMap(cut);
}
export class Caption {
  constructor(id, seat, faces) { this.el = $(id); this.seat = seat; this.faces = faces; this.x = this.y = 0; this.met = new Set(); }
  show(text, who, all) {
    const e = this.el; this.who = who; e.className = 'cap ' + (who ? who.toLowerCase().replace(/\W+/g, '-') : 'tale'); e.replaceChildren();
    const seat = who && this.seat(who); if (who && (!this.met.has(who) || who !== 'Bramble' && who !== 'Ember' && !seat)) { const b = document.createElement('b'); b.textContent = who; e.append(b); this.met.add(who); }
    const p = document.createElement('p'); let n = 0; this.words = text.split(' ').map((w, i) => { const s = document.createElement('span'); s.textContent = w; if (i) p.append(' '); p.append(s); const at = n; n += w.length + 1; return { s, at }; }); e.append(p); e.hidden = false; this.say(all ? 1e9 : 0);
    this.w = e.offsetWidth; this.h = e.offsetHeight; this.still = 0; this.k = 0; this.place(0, true);
  }
  // Everything up to letter n has been said.
  say(n) { for (const w of this.words) if (w.at <= n && !w.on) { w.on = true; w.s.className = 'on'; } }
  // For words nobody is waiting on: they come out at a talking pace by themselves.
  run(dt) { if (!this.el.hidden) this.say(this.k += dt * 24); }
  hide() { this.el.hidden = true; this.who = null; }
  spot(side, q) { const { w, h } = this; return side === 'below' ? [q.x, q.y + q.r + GAP + h / 2] : side === 'above' ? [q.x, q.y - q.r - GAP - h / 2] : [q.x + (side === 'right' ? 1 : -1) * (q.r + GAP * 1.6 + w / 2), q.y]; }
  hits(x, y, q) { const dx = Math.max(0, Math.abs(x - q.x) - this.w / 2), dy = Math.max(0, Math.abs(y - q.y) - this.h / 2); return Math.hypot(dx, dy) < q.r + 4; }
  place(dt, fresh) {
    if (this.el.hidden) return; const W = innerWidth, H = innerHeight, { w, h } = this, q = this.who && this.who !== 'Bramble' ? this.seat(this.who) : null, inside = (x, y) => [Math.max(EDGE + w / 2, Math.min(W - EDGE - w / 2, x)), Math.max(EDGE + h / 2, Math.min(H - EDGE - h / 2, y))];
    // It holds still to be read, and moves only when the speaker swims into it.
    this.still += dt; if (fresh || q && this.still > 1.5 && this.hits(this.tx, this.ty, q)) { this.still = 0;
      let best = null; const others = q ? this.faces(this.who) : []; if (q) for (const [i, side] of ['below', q.x < W / 2 ? 'right' : 'left', q.x < W / 2 ? 'left' : 'right', 'above'].entries()) { const [x0, y0] = this.spot(side, this.who === 'Ember' ? { ...q, r: Math.min(q.r * 1.9, q.r + H * .10) } : q) /* he swims while he talks */, [x, y] = inside(x0, y0), cost = Math.hypot(x - x0, y - y0) + i * 26 + (this.hits(x, y, q) ? 9999 : 0) + (others.some(o => this.hits(x, y, o)) ? 900 : 0) + (y - h / 2 < 82 && x + w / 2 > W - 84 ? 400 : 0) + (fresh ? 0 : Math.hypot(x - this.tx, y - this.ty) * .4); if (!best || cost < best[2]) best = [x, y, cost]; }
      if (!best || best[2] > 9000) best = inside(W / 2, H - Math.max(54, H * .085) - h / 2); [this.tx, this.ty] = best; if (fresh) { this.x = this.tx; this.y = this.ty; }
    }
    const k = 1 - Math.exp(-dt * 5); this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; this.el.style.transform = `translate(${(this.x - w / 2).toFixed(1)}px,${(this.y - h / 2).toFixed(1)}px)`;
  }
}
// Recordings that begin with a sniff or a breath: the words wait this many seconds.
export const LEAD = { 'bye-39': 1.35, 'bye-43': 1.15 };
