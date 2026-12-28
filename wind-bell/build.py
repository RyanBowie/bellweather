"""Assemble an offline preview without editing the original release."""
from pathlib import Path

root = Path(__file__).resolve().parent
game = (root.parent / 'play/index.html').read_text(encoding='utf8')


def patch(old, new):
    global game
    if game.count(old) != 1:
        raise ValueError(f'Expected one integration point for {old!r}')
    game = game.replace(old, new)


patch('async function I6(){', (root / 'story.js').read_text(encoding='utf8') + '\nasync function I6(){')
patch('</body>', (root / 'panel.html').read_text(encoding='utf8').replace(
    '<!-- chart -->', (root / 'route.svg').read_text(encoding='utf8')) + '</body>')
patch('localStorage.getItem(Xm)??localStorage.getItem("bellweather.rain.journey.1")??localStorage.getItem("bellweather.journey.1")',
      'localStorage.getItem("bellweather.wind.1")')
patch('localStorage.setItem(Xm,JSON.stringify({...h.save()', 'localStorage.setItem("bellweather.wind.1",JSON.stringify({wind:story.stage')
patch('Your collection and best times save in this browser.', 'Your story saves separately from the original harbour.')
patch('l=pm(i,e,o)', 'l=()=>{}')
patch('h.step(y,yt)', 'h.elapsed+=y')
patch('function I(X){if(b==="scene")', 'function I(X){if(b==="play"&&story?.command(X))return;if(b==="scene")')
patch('function P(z){if(Nm)return;', '''story = startWindBell({
    view:a, hero:r, cat:l, life:x, audio:p, ui:g, save:v, stage:t.wind,
    Group:wn, Shapes:Ye, follow:c,
    Fish:Po, fishShape:t6, Shader:ge, vertex:e6, fragment:n6, both:sn, sparks:p6
});
function P(z){if(Nm)return;
if(story.paused){_=0;requestAnimationFrame(P);return}''')
patch('r.step(y,O.x,O.z,O.run,c.yaw)', 'r.step(y,story.filming?0:O.x,story.filming?0:O.z,O.run,c.yaw)')
patch('x.update(A,yt,g.clean,k),a.render', 'x.update(A,yt,g.clean,k),story.update(A,yt),a.render')
(root / 'preview.html').write_text(game, encoding='utf8')
