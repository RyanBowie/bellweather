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
  Geometry: gn, Attribute: an, Mesh: Be, Hero: Bo,
  // The original building kit, for new maps. Each takes a pen first; positions are metres.
  kit: { textures: Gt, prints: dt, seed: Zo, rand: pt, pick: tn, shade: Kt, lantern: ln, pot: fi, tree: hi, crate: hn, barrel: lo, house: cb, bush: Gn, bicycle: U0, bridge: Dp, ground: bi, steps: Ka,
    table: ec, bowl: Rh, parasol: L0, fruitCart: $0, basket: D8, fruit: xp, fishCrates: X8, cloth: Ho, flag: jr, window: ei, cushion: pp, rope: Un, steam: mp, vending: G0, plant: I0, blossom: is, maple: Wi, reeds: Gn,
    // Stanley's own seat, and where he lies on it.
    divan(pen, x, y, z, yaw) { const m = new we().makeRotationY(Ri.yaw).setPosition(Ri.x, Ri.y, Ri.z).invert(); const p = pen.at(x, y, z, yaw); zp(new Ye(p.world, p.matrix.clone().multiply(m), p.batches, p.batch)); const s = nt(.121, .398, -.064).applyMatrix4(p.matrix); return { x: s.x, y: s.y, z: s.z, yaw: yaw - 1.02 }; } },
  residents: Object.fromEntries([Oh, ...Vr, ...Xh].map(c => [c.name, c])),
  // map: a function that builds a world with the original drawing tools. Leave it out for the harbour.
  async open({ say = () => {}, emit = () => {}, map, more, canvas, weather = 'rain', boats, birds } = {}) {
    if (canvas) Wm = canvas; this.boats = map ? boats || [] : null; this.birds = map ? birds || [] : null;
    const parts = { condenser: Zm, oni: jm, toro: Hm };
    let world;
    if (map) { world = { parts, space: new vh, lights: [], glows: [], petals: [], steam: [], piles: [], items: [], bake: null }; world.pen = new Ye(world); map(world.pen, world); Wp(world.pen); }
    else { world = Ip(Om, parts); world.bake = j1(world.pen, await W6(Dm)); }
    say('Lighting the lanterns');
    const view = await tp(Wm, world); view.weather = weather;
    const hero = new Bo(world.space, (...z) => event(...z)); hero.reset(Zh);
    const follow = new xh(view.camera, hero), cat = Bh(view, hero), journey = map ? { hero, items: [], bells: [], errands: [], caught: new Set(), rung: new Set(), found: new Set() } : new Wh(world.items, hero, (...z) => event(...z), {}), people = map ? { all: [] } : hm(world.space, journey), poseCats = fm(view, people), audio = new Nh(true, false, z => console.warn(z)), life = _m(view, world, journey);
    let ready = false; function event(...z) { if (!ready) return; audio.event(...z); life.event(...z); emit(...z); }
    // A resident at a spot. look: one of residents, or a copy with changes.
    const cast = (look, at, more = {}) => { const actor = new Bo(world.space, () => {}); actor.reset({ x: at.x, y: at.y || 0, z: at.z, yaw: at.yaw || 0 }); const rig = Bh(view, actor, look), shade = shadow.clone(); view.scene.add(shade); const c = { actor, rig, shade, look, phase: people.all.length * 1.7, lead: null, visible: true, ...more }; people.all.push(c); return c; }, shadow = ru();
    cat.equip({}); await more?.({ cast, view, world }); await view.prepare(); ready = true;
    return { world, view, hero, follow, cat, journey, people, poseCats, audio, life, actors: [{ actor: hero }, ...people.all] };
  }
};

''' + code[b + len('requestAnimationFrame(()=>I6().catch(mu));'):]
patch('l=pm(i,e,o)', 'l=()=>{}')            # collectible fish
patch('s=[[-8.31,-2.131,1.52,0,.768,1.071]', 's=(window.Bellweather.boats||[[-8.31,-2.131,1.52,0,.768,1.071]')
patch('[-28.694,-16.388,-.261,0,1.314,4.54]].map(', '[-28.694,-16.388,-.261,0,1.314,4.54]]).map(')
patch('f=[[-2.021,0,6.613],[-2.447,0,6.092]', 'f=(window.Bellweather.birds||[[-2.021,0,6.613],[-2.447,0,6.092]')
patch('[.843,5.28,-23.161]].map(', '[.843,5.28,-23.161]]).map(')
patch('Mm(Bm)', '0', code.count('Mm(Bm)')) if 'Mm(Bm)' in code else None
out = root / 'game/public/engine.js'
out.write_text(code, encoding='utf8')
print(f'{out.relative_to(root)}  {out.stat().st_size / 2**20:.1f} MB')
