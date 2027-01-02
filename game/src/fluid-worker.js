// The moving water's own thread: it is told what has happened, works on a little, and sends the picture back.
import { Fluid } from './fluid.js';
let F; onmessage = ({ data: m }) => { if (m.make) { F = new Fluid(m.make); return; } if (m.land) F.land(m.land); for (const p of m.pokes) F.poke(...p); for (const s of m.stirs) F.stir(...s); F.boat = m.boat; if (F.step(m.dt)) F.pack(m.back); postMessage({ back: m.back, x0: F.x0, z0: F.z0, wet: F.wetCells }, [m.back.buffer]); };
