"""Assemble an offline preview without editing the original release."""
from pathlib import Path
import base64
import json

root = Path(__file__).resolve().parent
game = (root.parent / 'play/index.html').read_text(encoding='utf8')


def patch(old, new):
    global game
    if game.count(old) != 1:
        raise ValueError(f'Expected one integration point for {old!r}')
    game = game.replace(old, new)


patch('async function I6(){', (root / 'story.js').read_text(encoding='utf8') + '\nasync function I6(){')
recordings = {}
for cue in ('hello', 'walk', 'listen', 'promise'):
    wav = root / 'voice' / f'{cue}.wav'
    if wav.exists():
        recordings[cue] = 'data:audio/wav;base64,' + base64.b64encode(wav.read_bytes()).decode('ascii')
patch('__PIP_RECORDINGS__', json.dumps(recordings))
patch('</body>', (root / 'panel.html').read_text(encoding='utf8').replace(
    '<!-- chart -->', (root / 'route.svg').read_text(encoding='utf8')) + '</body>')
patch('localStorage.getItem(Xm)??localStorage.getItem("bellweather.rain.journey.1")??localStorage.getItem("bellweather.journey.1")',
      'localStorage.getItem("bellweather.wind.1")')
patch('localStorage.setItem(Xm,JSON.stringify({...h.save()', 'localStorage.setItem("bellweather.wind.1",JSON.stringify({wind:story.checkpoint,found:[...h.found],errand:h.active?.id,opened:story.opened')
patch('Your collection and best times save in this browser.', 'Your story saves separately from the original harbour.')
patch('${bt.owner} says thanks!  ${r.found.size} of ${r.errands.length} side quests complete', 'Return to ${bt.owner}')
patch('l=pm(i,e,o)', 'l=()=>{}')
patch('h.step(y,yt)', 'h.elapsed+=y,!story.filming&&h.recover()')
patch('function I(X){if(b==="scene")', 'function I(X){if(b==="play"&&story?.command(X))return;if(b==="scene")')
patch('function P(z){if(Nm)return;', '''story = startWindBell({
    view:a, hero:r, life:x, audio:p, ui:g, save:v, stage:t.wind, opened:t.opened,
    Group:wn, Shapes:Ye, follow:c,
    Fish:Po, fishShape:t6, Shader:ge, vertex:e6, fragment:n6, both:sn, sparks:p6
});
function P(z){if(Nm)return;
if(story.paused){_=0;requestAnimationFrame(P);return}''')
patch('r.step(y,O.x,O.z,O.run,c.yaw)', 'story.step(y,O)')
patch('run:P,moving:Cn(E,M)>.04', 'run:P,forward:M,moving:Cn(E,M)>.04')
patch('t.errand==null&&t.track==null&&r.reset(Zh)', 'r.reset(Zh)')
patch('if(b==="play"&&story?.command(X))return;', '''if(b==="pause"&&X==="map"){At("play");story.command("map");return}
if(b==="play"&&story?.command(X))return;''')
patch('function yt(X){let L=b==="map";', '''function yt(X){
    if(b==="play"){
        story.meet(X,um(e,n,X),()=>V(X.errand),X.errand&&!r.found.has(X.errand.id));
        return;
    }
    let L=b==="map";''')
patch('f.step(y,W?.partner)', 'f.step(y,story.partner||W?.partner)')
patch('l.update(A,yt,At,!!U,k?.lead)', 'l.update(A,yt,At||story.closeUp,!!U,k?.lead)')
patch('x.update(A,yt,g.clean,k),a.render', 'x.update(A,yt,g.clean,k),story.update(A,yt),a.render')
(root / 'preview.html').write_text(game, encoding='utf8')
