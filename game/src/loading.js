// Count decoded bytes against the sizes of this build, even when the server
// compresses the script. The last portion is local scene and GPU preparation.
const files = __GAME_BYTES__;
export function loading(screen, first) {
  const stage = screen.querySelector('#progress'), bar = screen.querySelector('progress');
  const percent = screen.querySelector('strong'), time = screen.querySelector('small');
  const start = performance.now(), total = Object.values(files).reduce((sum, n) => sum + n, 0);
  const key = 'bellweather.prepare.' + (first ? 'start' : 'chapter');
  let received = 0, prepStart = first ? null : start, estimate = first ? 11 : 6, finished = false;
  try { estimate = +localStorage.getItem(key) || estimate; } catch { /* private browsing */ }

  function mark(value, message) {
    if (finished) return;
    if (message) stage.textContent = message;
    bar.value = value;
    percent.textContent = Math.floor(value) + '%';
  }
  function tick() {
    const now = performance.now(), elapsed = (now - start) / 1000;
    const remaining = prepStart === null ? (total - received) / received * elapsed + estimate
      : estimate - (now - prepStart) / 1000;
    const waiting = prepStart === null && (elapsed < .7 || received < total * .02);
    const left = waiting ? 'Estimating time' : remaining < 1 ? 'Finishing up' :
      'About ' + (remaining < 60 ? Math.ceil(remaining) + 's' : Math.ceil(remaining / 60) + ' min') + ' left';
    time.textContent = left + '  ·  ' + Math.floor(elapsed) + 's elapsed';
  }
  screen.hidden = false;
  mark(0, first ? 'Loading game files' : 'Preparing the next chapter');
  tick();
  const timer = setInterval(tick, 250);

  async function download(name) {
    const response = await fetch(name === 'engine.js' ? name + '?v=' + files[name] : name);
    if (!response.ok) throw new Error('Could not load ' + name);
    const reader = response.body?.getReader();
    if (!reader) return response.blob();
    const chunks = [];
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      mark(Math.min(66, 66 * received / total));
    }
    return new Blob(chunks, { type: name.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  }
  async function scene() {
    prepStart = performance.now();
    mark(first ? 67 : 5, 'Building the scene');
    tick();
    await paint();
  }
  // Let the browser paint before the next synchronous build or render.
  function paint() { return new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0))); }
  async function finish() {
    clearInterval(timer);
    const seconds = (performance.now() - prepStart) / 1000;
    try { localStorage.setItem(key, Math.min(120, Math.max(1, seconds)).toFixed(1)); } catch { /* optional */ }
    mark(100, 'Ready');
    time.textContent = 'Loaded in ' + Math.ceil((performance.now() - start) / 1000) + 's';
    finished = true;
    await paint();
    screen.hidden = true;
  }
  function fail(error) {
    clearInterval(timer);
    finished = true;
    stage.textContent = error instanceof TypeError ? 'Could not load the game files' : error.message || 'The game could not load';
    time.textContent = 'Check your connection and reload to try again.';
    screen.querySelector('button').hidden = false;
    screen.querySelector('button').onclick = () => location.reload();
  }
  return { download, scene, finish, fail, mark, paint };
}
