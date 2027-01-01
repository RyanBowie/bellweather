import { playShot } from './play.js';
import { makeRun, route, decks, deckAt, WIDTH, LENGTH, START } from './market-run.js';
import { runStreet } from './run-street.js';
import { gameHud } from './hud.js';

const clamp = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
const bindings = {
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
  ArrowUp:'jump', KeyW:'jump', Space:'jump', A:'jump',
  ArrowDown:'duck', KeyS:'duck', B:'duck'
};

function swipes(panel, action) {
  let touch;
  panel.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    panel.setPointerCapture(e.pointerId);
    touch = { id: e.pointerId, x:e.clientX, y:e.clientY };
  };
  panel.onpointermove = e => {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX-touch.x, dy = e.clientY-touch.y;
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 23) return;
    action(Math.abs(dx)>Math.abs(dy) ? dx>0 ? 'right' : 'left' : dy>0 ? 'duck' : 'jump');
    touch = null;
  };
  panel.onpointerup = e => {
    panel.onpointermove(e);
    if (touch?.id === e.pointerId) { action('jump'); touch = null; }
  };
  panel.onpointercancel = () => { touch = null; };
}

function dashboard(g, panel, r) {
  panel.className = 'running-market';
  panel.innerHTML = '<div class="run-tip" role="status"></div>';
  const tip = panel.firstElementChild;
  const H = gameHud(g, { name: 'Market Run', me: 'cat', marks: [1/3, 2/3, 1], keys: g.touch ? [] : g.padConnected ? [[['◄','►'],'Lanes'],[['A'],'Jump'],[['B'],'Slide']] : [[['A','D'],'Lanes'],[['Space'],'Jump'],[['S'],'Slide']] });
  H.root.classList.add('chase');
  g.wait(.3).then(() => H.intro('Three cats behind you. Don’t stop.'));
  const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  let notice = '', until = 0;
  function message(s, seconds) { notice=s; until=g.t+seconds; }
  function update() {
    const touch = g.touch, pad = g.padConnected;
    const side = touch ? 'Swipe left or right' : pad ? 'Steer with the D-pad' : 'Switch lanes with A / D or ← →';
    const jump = touch ? 'Swipe up or tap' : pad ? 'A' : 'Space or ↑';
    const duck = touch ? 'Swipe down' : pad ? 'B' : 'S or ↓';
    const next = route[r.index], gap = next ? next.at-r.distance : Infinity;
    const warning = r.danger > 0 && r.phase !== 'finished';
    H.along(r.distance/LENGTH);
    H.root.classList.toggle('danger',warning);
    let line = '';
    if (r.phase === 'caught') line = 'Caught! Try again';
    else if (r.phase === 'finished') line = 'Safe in the crowd';
    else if (r.phase === 'ready') line = r.checkpoint ? 'Ready…' : 'Follow Ember';
    else if (g.t < until && gap > r.speed * .6) line = notice;
    else if (!r.index) line = side;
    else if (gap < 10 && next) {
      const lane = next.lanes[r.lane+1];
      if (next.deck?.lane === r.lane && !r.air) {
        const cue = lane === 'H' ? ' to climb higher' : r.deck ? ' to jump the gap' : ' to jump onto the cart';
        if (gap < r.speed*.57+.23) line = 'Jump now!';
        else if (gap < r.speed*1.35) line = jump + cue;
      } else if (next.deck && r.index === 1 && r.lane !== next.guide) {
        line = 'Follow Ember onto the turquoise cart';
      } else if (lane === '^' && !r.air) line = jump + ' to jump';
      else if (r.deck && lane === 'X' && !r.air) line = side;
      else if (lane === 'v' && !r.duck) line = duck + ' to slide';
      else if (lane === 'X' && r.index < 6) line = side;
    }
    text(tip,line);
    tip.hidden = !line;
  }
  return { message, update, say: H.say, end: H.end };
}

export async function marketRun(g) {
  const { ch, sound, pip } = g;
  const { r, step, action } = makeRun(g.prefs.calm);
  const street = ch.street || runStreet(g);
  const cats = ['x','y','z'].map(n=>ch.cast[n]);
  for (const c of cats) {
    c.visible = true;
    c.lead = null;
    c.actor.rest = false;
    c.actor.support = null;
  }
  const score = { hits: 0, caught: 0 };
  let level=0, ledge=0, rim=0, rimAt=0;
  let sliding=false, camX=0, camY=.2, guide=0, slip=0, crouch=0, shake=0;
  const shot = () => ({
    eye: [g.s-3.55, camX, camY+2.12+ledge+shake],
    look: [g.s+3.4,camX*.68,camY+.42],
    fov: 53+(g.prefs.calm ? 0 : r.speed*.66), focus:6, aperture:.32, tracking:true
  });
  const play = playShot(g,shot,(key,down) => { if (down) action(bindings[key]); },['KeyS','KeyW']);
  swipes(play.panel,action);
  const hud = dashboard(g,play.panel,r);
  g.activity.course = r;
  const home = ch.place(START+3,0,1.24);
  pip.pos.set(home.x,home.y,home.z);
  pip.visible = true;
  pip.light = 1;
  pip.sparkle = 2;
  // Ember reaches each row before Bramble. Lead the next lane change by
  // that distance at sprint speed so there is still time to follow her.
  function guideRow() {
    const row = route[r.index];
    const lead = clamp((r.speed - 5) * .5, 0, 2.7);
    return row && row.at - r.distance < lead ? route[r.index + 1] : row;
  }
  g.pipAt = t => {
    const next = guideRow();
    const obstacle = next?.lanes[next.guide+1];
    // Account for Ember's spring motion and keep each swoop visible at speed.
    const reach = 3.1 + r.speed * .34;
    const gap = next ? next.at - r.distance - reach : Infinity;
    const width = Math.max(1.7, r.speed * .24);
    const near = Math.exp(-((gap / width) ** 2));
    const y = !next ? .96 : obstacle === '^' ? 1.05+.67*near : obstacle === 'v' ? 1.05-.65*near
      : next.deck?.lane === next.guide ? 1.02+.38*near : 1.02;
    const s = g.s + reach;
    const above = deckAt(r.distance + reach, Math.round(guide / WIDTH))?.height ?? 0;
    return { s,u:guide,y:ch.floor(s)+above+y+.07*Math.sin(t*5),
      look:r.phase==='ready' || r.phase==='caught' ? 'cat' : 'ahead',soft:0,near:2 };
  };
  function event(kind, value) {
    if (kind==='jump') sound.whoosh(.061,.25);
    if (kind==='land') {
      sound.step_(1.17);
      if (value) {
        sound.tap(0,.32);
        pip.sparkle=1.7;
      }
    }
    if (kind==='checkpoint') { sound.sparkle(); hud.say('Checkpoint!','good'); }
    if (kind==='clear' && value!=='.') { pip.sparkle=1.84; sound.tap(0,.17); }
    if (kind==='hit' || kind==='caught') {
      score[kind==='hit' ? 'hits' : 'caught']++;
      street.breakThrough(r.index,value);
      sound.thump();
      shake=g.prefs.calm ? 0 : .12;
      g.kick(g.hero.pos,15);
      if (kind==='hit') { hud.say('Ow!','bad'); hud.message('One more and they catch you',1.24); } else hud.say('Caught!','bad');
    }
    if (kind==='restart') {
      street.reset();
      level=ledge=rim=rimAt=camX=guide=slip=crouch=0;
      camY=ch.floor(START+r.distance);
      const p=ch.place(START+r.distance+3.34,0,1.18);
      pip.pos.set(p.x,p.y,p.z);
      g.pv.x=g.pv.y=g.pv.z=0;
      g.px=g.pz=null;
      g.puffs=[];
    }
    if (kind==='finish') { hud.say('Away!','good'); sound.sparkle(); pip.sparkle=3; }
  }
  function pursuit(dt) {
    const close = r.phase==='caught' ? 1.38 : r.danger>0 ? .95 : .12;
    slip += (close-slip)*(1-Math.exp(-dt*6));
    cats.forEach((c,i)=>{
      const a=c.actor;
      const back = (i===0 ? 2.52 : 2.14+.26*(i-1)) - slip*1.12;
      const s = g.s - back;
      const u = i===0 ? g.u*.64 : (i===1 ? -1 : 1)*(1.32-.42*slip) + .17*g.u;
      // The pursuers bound up and down the same stacks, a few steps behind.
      let lift = 0;
      for (const d of decks) {
        if (d.lane !== Math.round(u / WIDTH)) continue;
        const over = clamp(Math.min(r.distance-back-d.start+1.7,d.end-r.distance+back+1.7)/1.7,0,1);
        lift = Math.max(lift, d.height*over*(2-over));
      }
      const p = ch.place(s,u,ch.floor(s)+lift);
      a.speed=r.speed;
      a.stride+=g.activity.strideDelta*.95;
      a.yaw=Math.PI-Math.atan2(g.u-u,back)*.32;
      a.pos.set(p.x,p.y,p.z);
      a.v.set(0,0,-r.speed);
    });
  }
  g.activity.update = dt => {
    const oldX=r.x, oldDistance=r.distance;
    step(dt,event);
    if (!sliding && r.duck) sound.hiss({d:.32, f:850, q:.55, g:.047});
    street.update(r.distance);
    g.s=START+r.distance;
    g.u=r.x;
    g.air=!!r.air;
    g.fy=ch.floor(g.s)+r.y;
    g.yaw=clamp((oldX-r.x)/dt*.045,-.32,.32);
    const next=guideRow();
    const goal=next && next.at-r.distance < 12 ? next.guide*WIDTH : 0;
    guide+=(goal-guide)*(1-Math.exp(-dt*Math.max(6, r.speed)));
    camX+=(r.x*.30-camX)*(1-Math.exp(-dt*6));
    // Hold the horizon through a leap, then track the new running height.
    const below = deckAt(r.distance, Math.round(r.x / WIDTH))?.height ?? 0;
    level = g.air ? Math.min(Math.max(level,below),r.y) : r.y;
    camY+=(ch.floor(g.s)+level+.19*(r.y-level)-camY)*(1-Math.exp(-dt*9));
    // The lens passes the edge after Bramble does. Keep it high enough to
    // see his landing over the cats still on top, with the aim following him.
    if (level >= rim || r.distance > rimAt + 4.15) {
      rim = level;
      rimAt = r.distance;
    }
    const drop = rim - level;
    ledge += (drop * 1.38 - ledge) * (1 - Math.exp(-dt * (drop > 0 ? 12 : 7)));
    shake*=-Math.exp(-dt*14);
    sliding = r.duck>0;
    crouch+=((sliding ? 1 : 0)-crouch)*(1-Math.exp(-dt*22));
    const stretch = g.air ? Math.min(1, r.air*8, r.y*1.6) : 0;
    const thrust = .39*stretch + .6*crouch;
    g.act({ response:20, pitch:.1*crouch, rise:-.67*crouch, tilt:.08*crouch-.045*r.vy,
      dip:.36*crouch+.22*r.stumble, up:[stretch*.24,stretch*.24],
      out:[thrust,thrust,-.3*stretch,-.3*stretch] });
    // Lengthen the running stride so the sprint doesn't double the paw cadence.
    const stride = .92 + .14 * Math.max(0, r.speed - 5);
    g.activity.strideDelta = Math.max(0, r.distance - oldDistance) / stride;
    const beat = g.hero.stride + g.activity.strideDelta;
    if (Math.floor(beat) !== Math.floor(g.hero.stride) && !g.air && !sliding) sound.step_(.38);
    pursuit(dt);
    hud.update();
  };
  try {
    await g.until(()=>r.phase==='finished');
    await g.wait(.65);
    return score;
  } finally {
    for (const c of cats) c.visible=false;
    street.hide();
    hud.end();
    play.end();
  }
}
