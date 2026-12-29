"""Cut the recorded snow steps and meows into small sprite files for the game.
python tools/sound/cut.py <folder with the five mp3s>   (needs ffmpeg and numpy)
Steps are made cat-sized: the human weight below 170 Hz goes, each is quickened and shortened, and all are levelled."""
import subprocess, sys, pathlib, numpy as np
R, SRC, OUT = 44100, pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parents[2] / 'game/public/sounds'
def load(name, af='anull'):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / name), '-af', af, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').copy()
def env(a, h=441): return np.array([np.sqrt((a[i:i + h] ** 2).mean()) for i in range(0, len(a) - h, h)])
def faded(a, i=.006, o=.09): n, m = int(i * R), int(o * R); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return a
def level(a, db): e = np.sort(env(a))[-10:].mean(); a = a * 10 ** (db / 20) / e; p = abs(a).max(); return a * min(1, .9 / p)
def quick(a, k): return np.interp(np.arange(0, len(a) - 1, k), np.arange(len(a)), a)
def sprite(parts, slot, name, rate):
    n = int(slot * R); out = np.concatenate([np.pad(p[:n - 2000], (0, n - len(p[:n - 2000]))) for p in parts])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-b:a', rate, str(OUT / name)], input=out.astype('<f4').tobytes(), check=True); print(name, len(parts), 'pieces of', slot, 's')
light = 'highpass=f=170:p=2,lowpass=f=7500:p=1'
a = load('dragon-studio-fast-footsteps-on-snow-335509.mp3', light); e = env(a); on, i = [], 0
while i < len(e) - 40:                                     # each step rises out of near silence
    if e[i] > .012 and e[max(0, i - 6):i].mean() < .006: on.append(i); i += 30
    else: i += 1
sprite([level(faded(quick(a[max(0, k * 441 - 700):k * 441 + int(.34 * R)], 1.22)), -20) for k in on[:16]], .4, 'paws.mp3', '96k')
b = load('dragon-studio-footsteps-in-snow-335510.mp3', light); e = np.convolve(env(b), np.ones(30) / 30, 'same'); pk = []
for k in np.argsort(-e):                                   # the long squeezes, for digging
    if 30 < k < len(e) - 45 and all(abs(k - q) > 55 for q in pk): pk.append(k)
sprite([level(faded(quick(b[(k - 22) * 441:(k + 34) * 441], 1.12), .05, .16), -20) for k in sorted(pk[:6])], .6, 'scoops.mp3', '96k')
M = [('u_3bq3o61h8u-meow-643762.mp3', 1.50, 2.55, 1.09), ('sound_garage-cat-meow-8-fx-306184.mp3', .10, .84, .93), ('dragon-studio-cute-cat-meow-472372.mp3', .12, 1.95, 1.0)]   # nudged to one pitch, so it is one cat
sprite([level(faded(quick(load(f, 'highpass=f=140')[int(s * R):int(t * R)], k), .012, .12), -17) for f, s, t, k in M], 2, 'meows.mp3', '112k')
