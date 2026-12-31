const turn = n => n - Math.floor(n);

export function timingAt(seconds, centre, difficulty, calm = false) {
  const cycle = (2.75 - difficulty * .26) * (calm ? 1.55 : 1);
  const position = turn(seconds / cycle);
  const half = .11 - difficulty * .018;
  const ready = Math.abs(turn(position - centre + .5) - .5) <= half;
  return { position, half, ready };
}

// The pointer and the hit test share the same game clock, including pauses.
export function timingWheel(g, panel, action, press) {
  const button = document.createElement('button');
  button.className = 'timing';
  button.innerHTML = '<span><i></i><b>✦</b></span><strong></strong><small>Hit the mint arc</small>';
  panel.append(button);
  const label = button.querySelector('strong'), note = button.querySelector('small');
  const instruction = g.touch ? 'Tap to ' : g.padConnected ? 'A to ' : 'Space to ';
  let start, centre, level, active = false, ready = false;
  function update() {
    if (!active) return;
    const state = timingAt(g.t - start, centre, level, g.prefs.calm);
    button.style.setProperty('--hand', state.position + 'turn');
    button.style.setProperty('--end', centre + state.half + 'turn');
    button.style.setProperty('--start', centre - state.half + 'turn');
    button.classList.toggle('on-target', state.ready);
    ready = state.ready;
  }
  function strike() {
    if (!active || g.ui.open || document.hidden) return;
    active = false;
    button.classList.add(ready ? 'hit' : 'miss');
    label.textContent = ready ? 'Just right!' : 'Missed!';
    note.textContent = ready ? '' : 'Try the mint arc';
    press(ready);
  }
  button.onpointerdown = e => { if (e.isPrimary && e.button === 0) strike(); };
  button.onclick = e => { if (e.detail === 0) strike(); };
  return {
    strike, update,
    start(target, difficulty) {
      start = g.t;
      centre = target;
      level = difficulty;
      active = true;
      button.hidden = false;
      button.className = 'timing';
      label.textContent = instruction + action;
      note.textContent = 'Hit the mint arc';
      update();
    },
    hide() { button.hidden = true; active = false; },
    remove() { button.remove(); }
  };
}