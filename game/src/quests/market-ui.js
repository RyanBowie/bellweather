// One action at a time. The button follows the object, including when it
// moves off screen. Looking around doesn't turn Bramble away from the path.
export function marketGuide(g) {
  const hud = document.getElementById('hud');
  const button = document.createElement('button');
  button.id = 'market-action';
  button.hidden = true;
  button.innerHTML = '<i aria-hidden="true">✦</i><span></span><b aria-hidden="true"></b>';
  const [star, label, key] = button.children;
  document.body.append(button);
  const point = g.cam.position.clone();
  let action = null;
  function activate() {
    if (!action || !g.control || g.ui.open || g.ui.speaking) return false;
    const trigger = action;
    hide();
    trigger();
    return true;
  }
  button.onclick = activate;
  function hide() {
    action = null;
    if (!button.hidden) button.hidden = true;
  }
  function show(at, text, onPress, optional = false) {
    const w = innerWidth, h = innerHeight;
    point.copy(at).project(g.cam);
    // Use camera-right to choose a side even for a point behind the player.
    const c = g.cam.matrixWorld.elements;
    const dx = (at.x - g.eye.x) * c[0] + (at.z - g.eye.z) * c[2];
    const behind = point.z > 1 || point.z < -1;
    const x = behind ? (dx < 0 ? -1 : 1) : point.x;
    const y = behind ? 0 : point.y;
    const edge = Math.abs(x) > .92 || behind;
    action = onPress;
    if (button.hidden) button.hidden = false;
    button.classList.toggle('optional', optional);
    button.classList.toggle('away', edge);
    if (button.disabled !== !onPress) button.disabled = !onPress;
    const symbol = edge ? (dx < 0 ? '‹' : '›') : '✦';
    const shortcut = !onPress ? '' : g.touch ? 'Tap' : g.padConnected ? 'A' : 'F';
    if (star.textContent !== symbol) star.textContent = symbol;
    if (key.textContent !== shortcut) key.textContent = shortcut;
    if (label.textContent !== text) label.textContent = text;
    const margin = button.offsetWidth / 2 + 12;
    const left = Math.min(w - margin, Math.max(margin, w * (.5 + x * .5)));
    const top = Math.min(h - 68, Math.max(Math.min(124, h * .33), h * (.5 - y * .5) - (edge ? 0 : 64)));
    button.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px) translate(-50%,-50%)';
  }
  function objective(title, instruction, count, total) {
    hud.className = 'market';
    hud.setAttribute('role', 'status');
    hud.replaceChildren();
    const titleRow = document.createElement('span');
    titleRow.textContent = title;
    hud.append(titleRow);
    if (total) {
      for (let i = 0; i < total; i++) {
        const icon = document.createElement('i');
        icon.textContent = '✦';
        icon.setAttribute('aria-hidden', 'true');
        icon.className = i < count ? 'found' : i === count ? 'next' : '';
        hud.append(icon);
      }
      const number = document.createElement('b');
      number.textContent = count + ' / ' + total;
      hud.append(number);
    }
    const hint = document.createElement('small');
    hint.textContent = instruction;
    hud.append(hint);
    hud.hidden = false;
  }
  function clear() {
    hide();
    hud.hidden = true;
    hud.className = '';
  }
  return { activate, show, hide, objective, clear, dispose() { clear(); button.remove(); } };
}
