"""Writes game/src/voices.js: which recording goes with which line, and where in it each subtitle begins.
   python tools/sound/voices.py deck.json [more.json ...]   (each maps a line of dialogue to {f: file, who: ...})"""
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
from math import log as ln
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; CLIPS = ROOT / 'game/public/voices'
lines = {}
PRUNE = '--prune' in sys.argv  # only then is a recording nobody says any more deleted; otherwise it is kept and listed
for p in [a for a in sys.argv[1:] if a != '--prune']:
    for t, v in json.loads(Path(p).read_text(encoding='utf8')).items(): lines[f"{Path(p).stem}|{t}" if t in lines else t] = v
bare = lambda key: key.split('|')[-1]
game = ' '.join(f.read_text(encoding='utf8') for f in (ROOT / 'game/src').rglob('*.js') if f.name != 'voices.js')
for t in [t for t in lines if bare(t) not in game and not (CLIPS / (lines[t]['f'] + '.mp3')).exists()]: del lines[t]  # cut long ago
for t in [t for t in lines if bare(t) not in game]: print('NOT SAID ANYWHERE:', lines[t]['f'], t, '(deleted)' if PRUNE else '(kept: someone may be editing that chapter)'); PRUNE and (CLIPS / (lines[t]['f'] + '.mp3')).unlink(missing_ok=True); PRUNE and lines.pop(t)
js = "import('" + (ROOT / 'game/src/captions.js').as_uri() + "').then(({phrases})=>{let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(JSON.stringify(JSON.parse(s).map(t=>phrases(t)))))})"
parts = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], input=json.dumps([bare(t) for t in lines]), capture_output=True, text=True, encoding='utf8', check=True).stdout)
out = []
scan = lambda v: subprocess.run(['ffmpeg', '-hide_banner', '-i', str(CLIPS / (v['f'] + '.mp3')), '-af', 'silencedetect=n=-40dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
with ThreadPoolExecutor(6) as pool: logs = list(pool.map(scan, lines.values()))
for (text, v), P, log in zip(lines.items(), parts, logs):
    key, text = text, bare(text)
    h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log).groups(); D = int(h) * 3600 + int(m) * 60 + float(s)
    gaps = [(float(a) + float(b), float(b)) for a, b in re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)', log)]; at = []
    # Match sentences to pauses: of all the ways to break the line up, the one whose pieces best fit how long each sentence takes to say.
    S = [x for x in re.split(r'(?<=[.!?…])\s+(?=[^a-z])', text) if x]; full = [g for g in gaps if .25 < g[0] < D - .25]; want = [len(x) / 13 + .3 for x in S]
    fit = lambda c: 1.2 * sum(g[1] for g in c) - sum(abs(ln(max(.05, y - x) / e)) for x, y, e in zip([0] + [g[0] for g in c], [g[0] - g[1] for g in c] + [D], want))
    stops = max(combinations(full, len(S) - 1), key=fit, default=None); k, said, total = 0, 0, sum(map(len, P))
    for p in P[:-1]:
        said += len(p); k = next((i for i in range(1, len(S)) if len(' '.join(S[:i])) >= len(' '.join(P[:P.index(p) + 1]))), 0) if p[-1] in '.!?…' else 0
        at.append(round(stops[k - 1][0] - .06 if k and stops else D * said / total, 2))
    out.append((key, v['f'], round(D, 2), at)); 
    if at: print(f"{v['f']}  {D:.2f}s  {at}  {' | '.join(P)}")
body = '\n'.join(f"  {json.dumps(t, ensure_ascii=False)}: [{json.dumps(f)}, {d}{''.join(f', {a}' for a in at)}]," for t, f, d, at in out)
(ROOT / 'game/src/voices.js').write_text("// Written by tools/sound/voices.py. The line: [recording, how long, where each further subtitle begins].\nexport const VOICED = {\n" + body + "\n};\n", encoding='utf8')
