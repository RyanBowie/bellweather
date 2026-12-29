"""Turn the released Bellweather game into an engine the story can drive.

Reads engine/bellweather.html (the last roaming release, unchanged) and writes
game/public/engine.js. The renderer, world, lighting, cats and sounds are the
originals. Only the old game's own start-up, menus and quests are replaced.
"""
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
page = (root / 'engine/bellweather.html').read_text(encoding='utf8')
start = page.index('<script>(()=>{var ') + len('<script>')
code = page[start:page.rindex('</script>')]


def patch(old, new, count=1):
    global code
    if code.count(old) != count:
        raise SystemExit(f'Expected {count} of {old[:80]!r}, found {code.count(old)}')
    code = code.replace(old, new)


# The old start-up, from its opening line to the call that runs it.
a = code.index('async function I6(){')
b = code.index('requestAnimationFrame(()=>I6().catch(mu));')
code = code[:a] + r'''
window.Bellweather = {
  Shapes: Ye, Group: wn, Fish: Po, fishShape: t6, Shader: ge, fishVertex: e6, fishFragment: n6, bothSides: sn, sparks: p6, vec: nt, Hero: Bo, Cat: Bh,
  // The original building kit, for new maps: paper lantern, potted flowers, tree, crate, barrel, house, bush, bicycle.
  kit: { lantern: ln, pot: fi, tree: hi, crate: hn, barrel: lo, house: cb, bush: Gn, bicycle: U0, bridge: Dp, textures: Gt },
  // map: a function that builds a world with the original drawing tools. Leave it out for the harbour.
  async open({ say = () => {}, emit = () => {}, map } = {}) {
    const parts = { condenser: Zm, oni: jm, toro: Hm };
    let world;
    if (map) { world = { parts, space: new vh, lights: [], glows: [], petals: [], steam: [], piles: [], items: [], bake: null }; world.pen = new Ye(world); map(world.pen, world); }
    else { world = Ip(Om, parts); world.bake = j1(world.pen, await W6(Dm)); }
    say('Lighting the lanterns');
    const view = await tp(Wm, world); view.weather = 'rain';
    const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);
    const follow = new xh(view.camera, hero), cat = Bh(view, hero), journey = new Wh(world.items, hero, (...z) => event(...z), {}), people = hm(world.space, journey), poseCats = fm(view, people), audio = new Nh(true, false, z => console.warn(z)), life = _m(view, world, journey);
    let ready = false; function event(...z) { if (!ready) return; audio.event(...z); life.event(...z); emit(...z); }
    cat.equip({}); await view.prepare(); ready = true;
    return { world, view, hero, follow, cat, journey, people, poseCats, audio, life, actors: [{ actor: hero }, ...people.all] };
  }
};
window.dispatchEvent(new Event('bellweather'));
''' + code[b + len('requestAnimationFrame(()=>I6().catch(mu));'):]
patch('l=pm(i,e,o)', 'l=()=>{}')            # collectible fish
patch('Mm(Bm)', '0', code.count('Mm(Bm)')) if 'Mm(Bm)' in code else None
out = root / 'game/public/engine.js'
out.write_text(code, encoding='utf8')
print(f'{out.relative_to(root)}  {out.stat().st_size / 2**20:.1f} MB')
