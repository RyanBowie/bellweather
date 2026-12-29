// Writes the game's own cat, in its rest pose, for sculpt.py. Needs the dev server and puppeteer-core (see README).
import p from 'puppeteer-core'; import fs from 'fs';
const b = await p.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' }), pg = await b.newPage();
await pg.goto('http://127.0.0.1:5210/?dev=1'); await pg.waitForFunction('window.Bellweather', { timeout: 60000 });
const out = await pg.evaluate(() => {
  const S = Bellweather.shapes, parts = {}, add = (name, g, bind) => { const A = g.attributes, r = k => A[k] && [...A[k].array].map(x => +x.toFixed(5)); parts[name] = { P: r('position'), N: r('normal'), U: r('uv'), I: [...g.index.array], bind: bind?.map(b => [b.x, b.y, b.z]) }; };
  for (const low of [false, true]) { const L = low ? '-low' : ''; add('head' + L, S.head(low)); add('body' + L, S.body(low)); add('tail' + L, S.tail(low)); for (const s of [-1, 1]) { add('ear' + s + L, S.ear(s, low)); for (const rear of [false, true]) { const l = S.leg(s, rear, low); add((rear ? 'back' : 'front') + s + L, l.shape, l.bind); } } }
  return parts; });
fs.writeFileSync(process.argv[2], JSON.stringify(out)); for (const k in out) console.log(k, out[k].P.length / 3, out[k].I.length / 3, [0, 1, 2].map(i => { let a = 9, z = -9; for (let j = i; j < out[k].P.length; j += 3) { a = Math.min(a, out[k].P[j]); z = Math.max(z, out[k].P[j]); } return a.toFixed(2) + '..' + z.toFixed(2); }).join(' '));
await b.close();
