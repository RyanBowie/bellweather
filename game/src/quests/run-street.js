import { marketFinish, handcart, deliveryCart, produce, curtain } from './market-trim.js';
import { START, WIDTH, route, deckAt } from './market-run.js';

const BAY = 5, FIRST = 31, BAYS = 41;
const paints = [0x207e84, 0xbe4531, 0x324c92, 0xd58032, 0xaf3358, 0x288766];
const cream = 0xffe5b3, gold = 0xf9b544, wood = 0x965139, beam = 0x552532;

// The chase comes down a much longer street behind the entrance to the
// original market. Only its floor and lantern light sources are permanent.
export function extendStreet(pen, K) {
  K.ground(pen, -14, 14, 36, FIRST+BAY*BAYS, .2, 5);
  for (let i = 0; i < BAYS; i++) {
    const z = FIRST + BAY*(i+.5);
    for (const side of [-1,1]) {
      pen.light(side*2.55, 1.67, z, 1.85, 5.1, (i % 3) ? 1 : 0);
      pen.glow(side*2.68, 2, z+side*1.84, 1.4, 0xff9925, .25);
    }
  }
}

function booth(p, K, n, side) {
  const T = K.textures;
  const color = paints[(n*5 + (side === 1 ? 2 : 0)) % paints.length];
  const shop = p.at(3.9*side,0,0,-side*Math.PI/2);
  const high = 5.46 + .48 * (n%3);
  // Latticed windows and tiled eaves above a row of produce stands.
  shop.box(0,high/2,-2.24,5,high,2,0x73423b,T.boards);
  shop.box(0,high,-1.86,5,.24,3.14,0x31354b,T.tile);
  shop.box(0,3.04,-1.03,5,.16,.92,beam,T.wood);
  for (let x=-2; x<=2; x++) {
    shop.box(x,4.13,-1.18,.74,1.21,.15,(x+n)%3 ? 0xffbc68 : 0x583c41,0,(x+n)%3 ? 1.3 : 0);
    for (const y of [3.72,4.18,4.65]) shop.box(x,y,-1.08,.78,.043,.06,beam,T.wood);
    shop.box(x,4.13,-1.07,.042,1.21,.07,beam,T.wood);
  }
  shop.box(0,1.27,-.94,4.9,2.62,.1,wood,T.boards);
  for (const x of [-2.33,2.33]) {
    shop.box(x,1.35,.85,.12,2.7,.12,beam,T.wood);
    shop.box(x,1.99,.85,.155,.12,.155,gold,T.metal);
    shop.rod([x,2.1,.85],[x,2.61,1.45],.045,wood,T.wood);
  }
  shop.box(0,2.54,1.18,4.88,.13,.16,wood,T.wood);
  const count = n%2 ? 11 : 9;
  for (let j=0; j<count; j++) {
    const dye = j%2 ? cream : color, w = 4.97/count;
    shop.grid(4,5,(u,v)=>[-2.485+(j+u)*w,3.06-.54*v-.08*Math.sin(v*Math.PI)-.035*Math.sin(u*Math.PI),-1.14+2.61*v],dye,T.silk);
    shop.grid(4,1,(u,v)=>[-2.485+(j+u)*w,2.404-v*.029-.051*Math.sin(Math.PI*u),1.481],j%2 ? color : cream,0);
    shop.grid(4,2,(u,v)=>[-2.485+(j+u)*w,2.52-v*(.205+.085*Math.sin(Math.PI*u)),1.47],dye,T.silk);
  }
  shop.box(0,.48,.15,4.42,.96,1.38,color,T.silk);
  shop.box(0,.92,.17,4.58,.15,1.48,wood,T.wood);
  for (const y of [.77,.24]) shop.box(0,y,.873,4.47,.032,.04,cream,0);
  for (let i=-2;i<=2;i++) {
    shop.box(.88*i,.53,.872,.044,.4,.033,beam,T.wood);
    shop.ball(.88*i,.74,.901,.027,.027,.016,gold,T.metal,6,4);
  }
  // Deep shelves and labelled cloth panels beneath the awnings.
  for (let i=-1;i<=1;i++) {
    shop.box(i*1.37,1.84,-.76,1.32,.063,.47,beam,T.wood);
    for (let j=-2;j<=2;j++) {
      const x=i*1.37+j*.241, tint = (n+i+j)%2 ? 0xf8debd : 0x517a83;
      shop.lathe(x,1.875,-.7,[[0,.074],[.19,.10],[.29,.052],[.34,.053]],tint,T.lacquer,8);
      shop.post(x,2.215,-.7,.057,.04,wood,T.wood,.057,8);
    }
  }
  K.lantern(shop,-1.84,1.8,1.22,.86,n%2===1,.42,n%3 ? K.prints.moon : K.prints.round);
  const fruit = [0xef6f25,0xedc143,0x94b840,0xce4239];
  for (let j=0;j<3;j++) {
    const x = (j-1)*1.36;
    if ((n+j)%3) {
      shop.box(x,1.08,.2,1.24,.19,.89,0xae693c,T.wood);
      for (let m=0;m<8;m++) shop.ball(x+(m%4-1.5)*.286,1.22+.04*(m%2),.03+.33*Math.floor(m/4),.148,.142,.146,fruit[(j+n)%4],T.citrus,10,6);
    } else for (const off of [-.34,0,.34]) {
      shop.lathe(x+off,1,.14,[[0,.104],[.19,.178],[.32,.096],[.42,.08]],off ? 0xffdcb6 : 0x60a5aa,T.silk,10);
    }
  }
  if (n%3 === 1) {
    shop.post(2.11,1.8,1.48,.042,3.6,wood,T.wood);
    shop.box(2.11,2.6,1.48,.03,1.68,.64,color,T.silk);
    for (const y of [2.02,2.18,3.24]) shop.box(2.11,y,1.48,.04,.05,.65,cream,0);
  }
  if (n%3 === 2) K.barrel(shop,1.81,0,1.26,.79);
}

function section(g, n, finish) {
  const { kit, E: { kit: K } } = g;
  const p = kit.loose();
  booth(p,K,n,-1);
  booth(p,K,n+3,1);
  if (n%2===0) {
    const rope = K.rope(p,[-5.6,5.76,-.3],[5.6,5.61,.3],.7,.013,beam,18);
    for (let j=1;j<8;j++) {
      const [x,y,z] = rope(j/8);
      K.lantern(p,x,y-.44,z,.88,j%3===1,.18,n%4 ? K.prints.moon : K.prints.carp);
    }
  } else {
    for (let j=-5; j<=5; j++) {
      const y = 4.76+.036*j*j;
      p.rod([j*.78-.39,y+.23-.036*j,0],[j*.78+.39,y+.23+.036*j,0],.013,wood,0);
      p.grid(2,2,(u,v)=>[j*.78+(u-.5)*.56*(1-v),y+.23-.47*v,.06*v],paints[(j+n+6)%6],K.textures.silk);
    }
  }
  for (const side of [-1,1]) {
    p.box(side*2.09,.018,0,.126,.044,4.99,0xd5b889,K.textures.stone);
    for (let j=-2;j<=2;j++) p.box(side*WIDTH/2,.006,j,.036,.012,.64,0xb69e88,K.textures.stone);
  }
  return finish(p);
}

// Recycle the scenery behind the camera. World coordinates stay continuous
// from the start line to the handoff at the paper fish stall.
export function runStreet(g) {
  // The long approach crosses the distant hills drawn behind the original map.
  const hills = g.view.scene.getObjectByName('Outer islands');
  const horizon = hills?.visible;
  const finish = marketFinish(g);
  const blocks = Array.from({length:12},(_,i)=>section(g,i,finish));
  const templates = new Map(), hurdles = [], T = g.E.kit.textures;
  const props = { X: deliveryCart, '^': produce, v: curtain };
  for (const [index,row] of route.entries()) {
    for (let lane=-1; lane<=1; lane++) {
      const kind = row.lanes[lane+1];
      if (kind === '.') continue;
      const deck = row.deck?.lane === lane ? row.deck : null;
      let mesh;
      if (templates.has(kind)) {
        mesh = templates.get(kind).clone();
        g.view.scene.add(mesh);
      } else {
        const p = g.kit.loose();
        if (deck) handcart(p, T, deck);
        else props[kind](p, T);
        mesh = finish(p);
        if (!deck) templates.set(kind,mesh);
      }
      const s = START + row.at, at = g.ch.place(s,lane*WIDTH);
      const base = deck ? 0 : deckAt(row.at,lane)?.height ?? 0;
      mesh.position.set(at.x,g.ch.floor(s)+base,at.z);
      hurdles.push({ mesh, index, lane, deck, at:row.at });
    }
  }
  return {
    meshes: [...blocks, ...hurdles.map(o => o.mesh)],
    update(distance) {
      const z = g.ch.place(START+distance).z;
      if (hills) hills.visible = horizon && z < 35;
      const first = Math.floor((z - FIRST + 10)/BAY);
      blocks.forEach((mesh, i) => {
        const j = first - ((first-i)%blocks.length + blocks.length)%blocks.length;
        mesh.visible = j>=0 && j<BAYS;
        if (mesh.visible) mesh.position.set(0,.2,FIRST+BAY*(j+.5));
      });
      for (const o of hurdles) o.mesh.visible = !o.hit && (o.deck ? o.deck.end > distance-4 : o.at > distance-.75) && o.at < distance+39;
    },
    breakThrough(index, lane) {
      for (const o of hurdles) if (!o.deck && o.index === index && lane === o.lane) o.hit = true;
    },
    reset() { for (const o of hurdles) o.hit = false; },
    hide() {
      if (hills) hills.visible = horizon;
      for (const mesh of blocks) mesh.visible = false;
      for (const o of hurdles) o.mesh.visible = false;
    }
  };
}
