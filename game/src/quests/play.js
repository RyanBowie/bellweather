// A short, directed shot with its own controls. Keep the chapter in first-person
// mode so that the companion, story and checkpoint logic continue as usual.
// let go: called when the window loses the keyboard, so nothing stays held down.
export function playShot(g, shot, input, more = [], letGo = () => {}) {
  const { shot: previous, pipAt, free, control } = g;
  const panel = document.createElement('div');
  panel.id = 'play-shot';
  document.body.append(panel);
  if (document.pointerLockElement) document.exitPointerLock();
  g.control = g.free = false;
  g.shot = shot;
  g.cut = true;
  g.swing = 0;
  g.vel = null;
  g.walk.ready = false;
  g.showPaws(false, false);
  if (g.lead) g.lead.foreleg = null;
  g.headed = false;
  g.act(null);
  let showCat = true;
  if (g.view.pawFocus) g.view.pawFocus.value = 0;
  const held = new Set();
  function press(code, down) {
    if (held.has(code) === down) return;
    if (g.ui.open || document.hidden) { held.delete(code); return; }
    if (down) held.add(code);
    else held.delete(code);
    input(code, down);
  }
  const bind = new AbortController();
  const listen = (el, type, cb) => el.addEventListener(type, cb, { capture: true, signal: bind.signal });
  const keys = new Set(['Space', 'KeyR', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'Enter', 'ArrowUp', 'ArrowDown']);
  for (const k of more) keys.add(k);
  function key(e) {
    if (g.ui.open || e.ctrlKey || e.metaKey || e.altKey || (!/^Digit[0-9]$/.test(e.code) && !keys.has(e.code))) return;
    e.preventDefault();
    e.stopPropagation();
    g.keys.delete(e.code);
    if (!e.repeat) press(e.code, e.type === 'keydown');
  }
  listen(window, 'keydown', key);
  listen(window, 'keyup', key);
  const drop = () => { held.clear(); letGo(); };
  listen(document.getElementById('book'), 'close', drop);
  listen(window, 'blur', drop);
  listen(document, 'visibilitychange', drop);
  let padReady = false;
  g.activity = {
    step(dt) {
      // While the picture is still pulling back out of her head, glide decides when she is there to see.
      if (showCat && !g.glide) {
        g.B.cat.root.traverse(o => o.layers.enable(1));
        showCat = false;
      }
      const pad = [...(navigator.getGamepads?.() || [])].find(p => p?.connected);
      if (pad) {
        g.padConnected = true;
        const buttons = [[0, 'A'], [14, 'ArrowLeft'], [15, 'ArrowRight'], [3, 'KeyR']];
        if (this.course) buttons.push([1,'B'], [12,'ArrowUp'], [13,'ArrowDown']);
        if (!padReady) padReady = buttons.every(([i]) => !pad.buttons[i]?.pressed);
        if (padReady) for (const [i, code] of buttons) {
          const stick = this.course && ((i===14 && pad.axes[0]<-.55) || (i===15 && pad.axes[0]>.55) ||
            (i===12 && pad.axes[1]<-.55) || (i===13 && pad.axes[1]>.55));
          press(code, !!(pad.buttons[i]?.pressed || stick));
        }
      }
      this.update?.(dt);
    }
  };
  return {
    panel,
    end() {
      bind.abort();
      panel.remove();
      g.activity = null;
      g.B.cat.root.traverse(o => o.layers.disable(1));
      g.shot = previous;
      g.free = free;
      g.control = control;
      g.pipAt = pipAt;
      g.cut = true;
      g.vel = null;
      g.air = false;
      g.vy = g.fy = g.yaw = g.look.x = g.look.y = 0;
      g.act(null);
    }
  };
}
