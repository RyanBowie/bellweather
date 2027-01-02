import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
// Every world shader starts with the engine's shared code (E.common). If one of ours uses a name from it for
// something else, that shader fails to build and its chapter never opens. It happened on 2027-01-02: `show`, in chapter 7.
const root = new URL('../../', import.meta.url), bare = s => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const names = text => { const out = new Map(); for (const m of bare(text).matchAll(/\b(uniform|varying)\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([\w\s,\[\]]+?);/g)) for (const n of m[3].split(',')) out.set(n.trim().replace(/\[.*$/, ''), m[1] + ' ' + m[2]); return out; };
test('no shader of ours uses a shared name for something else', async () => {
  const py = await readFile(new URL('engine/real.py', root), 'utf8'), shared = names(py), files = (await readdir(new URL('game/src/', root), { recursive: true })).filter(f => f.endsWith('.js')), clash = [];
  assert.ok(shared.has('showOf') && shared.size > 5, 'the shared names were not found');
  for (const f of files) { const src = await readFile(new URL('game/src/' + f.replaceAll('\\', '/'), root), 'utf8'); if (!/E\.common|mesh\(E/.test(src)) continue; for (const [n, kind] of names(src)) if (shared.has(n) && shared.get(n) !== kind) clash.push(`${f}: ${n} is a ${kind} here and a ${shared.get(n)} in the shared code`); }
  assert.deepEqual(clash, []);
});
