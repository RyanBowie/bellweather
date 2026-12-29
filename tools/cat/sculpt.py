"""The realistic cat, sculpted and groomed in Blender over the game's own rest shapes.

blender -b -P sculpt.py -- rest.json cat.bin cat.blend

Every vertex keeps its number, so the rig, the clothes and the walk are unchanged. What comes out, per vertex:
where it is, which way it faces (smoothed right across the joins), how much sky it sees, and how its fur lies.
"""
import bpy, bmesh, json, struct, sys, time
import numpy as np
from mathutils.bvhtree import BVHTree
src, out, blend = sys.argv[sys.argv.index('--') + 1:][:3]
T0 = time.time(); R = json.load(open(src)); rng = np.random.default_rng(3)
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bell(*q): return np.exp(-sum(np.asarray(a) ** 2 for a in q))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
HEAD = np.array([0, 2.382, 1.38]); EAR = lambda s: HEAD + np.array([s * .445, .308, -.073])

# ---- the sculpt, as fields over each part's own space
def body(P):
    x, y, z = P.T.copy(); s = np.sign(x); a = np.abs(x)
    neck = ss(.80, 1.10, z) * ss(1.70, 1.95, y); k = 1 - neck                                   # the scarf's fit is left alone
    tuck = np.exp(-((z + .42) / .42) ** 2) * ss(1.75, 1.05, y); y = y + .16 * tuck * k           # belly drawn up to the flanks
    waist = np.exp(-((z + .36) / .36) ** 2) * ss(2.35, 1.7, y); x = x * (1 - .13 * waist * k)
    ribs = np.exp(-((z - .30) / .40) ** 2) * ss(1.1, 1.6, y) * ss(2.3, 1.9, y); x = x * (1 + .05 * ribs * k)
    y = y + .060 * bell((a - .20) / .11, (z - .60) / .24) * ss(2.0, 2.2, y) * k                  # shoulder blades
    y = y - .040 * bell(a / .09, (z - .60) / .30) * ss(2.0, 2.2, y) * k
    y = y - .055 * np.exp(-((z - .06) / .32) ** 2) * ss(1.9, 2.2, y) * k                        # a dip behind them
    y = y + .045 * np.exp(-((z + .72) / .30) ** 2) * ss(1.9, 2.2, y)                            # hips
    haunch = bell((z + .86) / .30, (y - 1.72) / .36); x = x + s * .055 * haunch * ss(.1, .35, a)
    x = x - s * .030 * bell((z - .22) / .16, (y - 1.75) / .30) * ss(.2, .4, a) * k               # hollow behind the shoulder
    keel = bell(a / .16, (y - 1.55) / .34) * ss(.9, 1.3, z); z = z + .045 * keel * k
    return np.stack([x, y, z], 1)
def leg(P, rear, bind):
    x, y, z = P.T.copy(); s = np.sign(x.mean()); b = np.array(bind); cy = b[:, 1]; cx = np.interp(y, cy, b[:, 0]); cz = np.interp(y, cy, b[:, 2]); dx, dz = x - cx, z - cz
    if rear:
        slim = np.exp(-((y - .52) / .20) ** 2); hock = bell((y - .86) / .11) * ss(.02, -.10, dz)
        dx = dx * (1 - .24 * slim); dz = dz * (1 - .20 * slim) - .075 * hock
        thigh = bell((y - 1.55) / .34); dx = dx * (1 + .12 * thigh); dz = dz * (1 + .08 * thigh); dz = dz + .05 * bell((y - 1.22) / .16) * ss(0, .2, dz)
    else:
        slim = np.exp(-((y - .48) / .20) ** 2); dx = dx * (1 - .20 * slim); dz = dz * (1 - .16 * slim)
        dz = dz - .040 * bell((y - 1.10) / .10) * ss(0, -.12, dz)                               # elbow
        arm = bell((y - 1.42) / .26); dx = dx * (1 + .07 * arm)
        dz = dz - .022 * bell((y - .40) / .06) * ss(0, -.08, dz)                                # wrist pad
    # Paws: four toes, with the pads tucked beneath.
    w = ss(.30, .12, y); ang = np.arctan2(dx, dz + .02); front = ss(1.75, 1.15, np.abs(ang)); dx = dx * (1 - .10 * w)
    toe = np.abs(np.sin(np.clip(ang, -1.24, 1.24) * np.pi / .62))
    grow = (toe ** .55 - .62) * .30 * w * front * ss(-.03, .03, y); dx = dx * (1 + grow); dz = dz * (1 + grow)
    dz = dz + .030 * w * front * bell((y - .07) / .07); y = y - .030 * w * front * (1 - toe ** .6) * ss(.08, .18, y)
    return np.stack([cx + dx, y, cz + dz], 1)
def tail(P):
    x, y, z = P.T.copy(); u = z / 3.07; k = 1.16 - .52 * ss(0, .95, u) + .20 * ss(.10, 0, u); return np.stack([x * k, y * k, z], 1)
def head(P):
    x, y, z = P.T.copy(); s = np.sign(x); a = np.abs(x)
    eye = np.hypot((a - .271) / .205, (y - .038) / .150); keep = ss(1.0, 1.55, eye)              # eyes, nose and mouth sit on this surface
    keep = keep * (1 - bell(a / .13, (y + .22) / .13) * ss(.3, .5, z)); mouth = 1 - bell(a / .30, (y + .37) / .05) * ss(.3, .5, z); f = keep * mouth
    x = x + s * .045 * bell((a - .50) / .16, (y + .16) / .16) * ss(-.35, .10, z) * f            # cheeks
    x = x - s * .055 * bell((y + .42) / .13) * ss(.2, .45, a) * f                               # a finer jaw
    x = x - s * .040 * bell((y - .30) / .16, (z - .22) / .30) * ss(.25, .5, a) * f              # temples
    z = z - .028 * bell(a / .11, (y - .10) / .085) * ss(.3, .5, z) * f                          # the stop between brow and nose
    z = z + .030 * bell((a - .21) / .15, (y - .245) / .060) * ss(.2, .4, z) * f                 # brows
    y = y + .030 * bell(a / .30, (z - .05) / .34) * ss(.35, .5, y)                              # crown
    z = z + .022 * bell((a - .135) / .085, (y + .275) / .060) * ss(.4, .55, z) * mouth          # whisker pads
    return np.stack([x, y, z], 1)
def ear(P, s):
    q = P.copy(); h = ss(-.05, .62, q[:, 1]); k = .93 - .07 * h; q[:, 0] *= k; q[:, 1] = -.21 + (q[:, 1] + .21) * .94; q[:, 2] *= .92; q[:, 0] += s * .035 * h; q[:, 2] -= .018 * h; return q

parts = {}
for name, q in R.items():
    P = np.array(q['P'], float).reshape(-1, 3); I = np.array(q['I']).reshape(-1, 3); low = name.endswith('-low'); n = name.replace('-low', ''); s = -1 if '-1' in n else 1; k = n.rstrip('1').rstrip('-')
    P2 = {'body': lambda: body(P), 'tail': lambda: tail(P), 'head': lambda: head(P), 'ear': lambda: ear(P, s), 'front': lambda: leg(P, False, q['bind']), 'back': lambda: leg(P, True, q['bind'])}[k]()
    off = HEAD if k == 'head' else EAR(s) if k == 'ear' else np.array([0, 0, .878 if k == 'front' else -.878 if k == 'back' else 0.])
    parts[name] = dict(P=P2, P0=P, I=I, kind=k, s=s, low=low, off=off)
def normals(P, I):
    _, first, inv = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros((len(first), 3))
    for c in range(3): np.add.at(N, inv[I[:, c]], f)
    return unit(N[inv])
for name, p in parts.items():
    N0 = np.array(R[name]['N'], float).reshape(-1, 3); N = normals(p['P'], p['I']); p['N'] = N * (np.sign((normals(p['P0'], p['I']) * N0).sum(1).mean()) or 1)

# ---- one skin over all of it, standing, to smooth across the joins
def world(p):
    if p['kind'] == 'tail': P = p['P']; a = .55; return np.stack([P[:, 0], 1.743 + P[:, 2] * np.sin(a) + P[:, 1] * np.cos(a), -1.051 - P[:, 2] * np.cos(a) + P[:, 1] * np.sin(a)], 1)
    return p['P'] + p['off']
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
V, F, o = [], [], 0
for name, p in parts.items():
    if p['low']: continue
    p['W'] = world(p); V.append(p['W']); F.append(p['I'] + o); o += len(p['W'])
me = bpy.data.meshes.new('Cat'); me.from_pydata([(a, -c, b) for a, b, c in np.concatenate(V).tolist()], [], np.concatenate(F).tolist()); ob = bpy.data.objects.new('Cat', me); S.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0006); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
m = ob.modifiers.new('skin', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .026; m.use_smooth_shade = True
m = ob.modifiers.new('soft', 'SMOOTH'); m.iterations = 5; m.factor = .5; bpy.ops.object.convert(target='MESH'); me = ob.data; print('skin', len(me.vertices), round(time.time() - T0, 1))
nv = len(me.vertices); C = np.empty(nv * 3); me.vertices.foreach_get('co', C); C = C.reshape(-1, 3); C = np.stack([C[:, 0], C[:, 2], -C[:, 1]], 1); NN = np.empty(nv * 3); me.vertices.foreach_get('normal', NN); NN = NN.reshape(-1, 3); NN = unit(np.stack([NN[:, 0], NN[:, 2], -NN[:, 1]], 1))
E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); deg = np.bincount(E.ravel(), minlength=nv)[:, None]
def spread(X, n):
    for _ in range(n): Y = X.copy(); np.add.at(Y, E[:, 0], X[E[:, 1]]); np.add.at(Y, E[:, 1], X[E[:, 0]]); X = Y / (deg + 1)
    return X
tree = BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())

# ---- how much sky each point sees. A coarse set of points is enough; the skin spreads it.
pick = rng.choice(nv, min(nv, 15000), replace=False); g = (np.arange(40) + .5) / 40; ph = np.pi * (1 + 5 ** .5) * np.arange(40); rays = np.stack([np.sqrt(g) * np.cos(ph), np.sqrt(g) * np.sin(ph), np.sqrt(1 - g)], 1)
val, wt = np.zeros((nv, 1)), np.zeros((nv, 1)); B = lambda a: (a[0], -a[2], a[1])
for i in pick:
    n = NN[i]; t = unit(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0])); D = rays @ np.stack([t, np.cross(n, t), n]); at = B(C[i] + n * .02); s = 0.
    for d in D:
        hit = tree.ray_cast(at, B(d), 1.3)[3]; s += 1 if hit is None else min(1, hit / 1.3) ** 1.2
    val[i] = s / len(D) * (1 - .18 * max(0, -n[1])); wt[i] = 1
val, wt = spread(val, 14), spread(wt, 14); AO = spread(val / np.maximum(wt, 1e-6), 4)[:, 0]; print('sky', AO.min().round(2), AO.max().round(2), round(time.time() - T0, 1))

# ---- the groom, over the same skin so it runs unbroken from cheek to shoulder to paw
x, y, z = C.T; a = np.abs(x); sg = np.sign(x)
owner = np.zeros(nv, int); names = [n for n in parts if not parts[n]['low']]; best = np.full(nv, 9.)
from mathutils.kdtree import KDTree
for j, n in enumerate(names):
    W = parts[n]['W']; t = KDTree(len(W)); [t.insert(w, i) for i, w in enumerate(W)]; t.balance(); d = np.array([t.find(c)[2] for c in C]); hit = d < best; best[hit] = d[hit]; owner[hit] = j
kind = np.array([parts[names[j]]['kind'] for j in owner]); is_ = lambda k: kind == k
flow = np.zeros((nv, 3)); L = np.zeros(nv); lift = np.full(nv, .30)
b = is_('body'); top = ss(1.5, 2.3, y); chest = ss(.75, 1.2, z) * ss(2.3, 1.9, y)
flow[b] = np.stack([sg * .28 * (1 - top), -.55 * (1 - top) - .10, -1.0 + 0 * x], 1)[b]; flow[b] += (chest[:, None] * np.stack([sg * .18 * ss(.05, .3, a), -1.05 + 0 * x, .85 + 0 * x], 1))[b]
L[b] = (.150 + .035 * ss(1.45, 1.05, y) + .060 * chest + .030 * ss(-.7, -1.2, z))[b]; lift[b] = (.27 + .10 * chest)[b]
for k in ('front', 'back'):
    q = is_(k); dz = z - (.878 if k == 'front' else -.878); up = ss(.75, 1.7, y); flow[q] = np.stack([sg * .10, -1 + .35 * up, -.18 - .75 * up], 1)[q]; paw = ss(.34, .20, y); flow[q] += (paw[:, None] * np.stack([0 * x, .45 + 0 * x, .95 + 0 * x], 1))[q]
    L[q] = (.052 + .085 * up - .022 * paw + .035 * ss(-.02, -.16, dz) * ss(.45, .9, y))[q]; lift[q] = (.24 - .06 * paw)[q]
h = C - HEAD; hx, hy, hz = h.T; q = is_('head'); r = unit(np.stack([hx * .9, hy + .22, 0 * hx], 1)); face = ss(.15, .50, hz); flow[q] = (r * (.35 + .65 * face)[:, None] + np.stack([0 * x, -.05 * face, -.95 + .35 * face], 1))[q]
under = ss(-.28, -.44, hy); flow[q] += (under[:, None] * np.stack([sg * .1, -.35 + 0 * x, -.4 + 0 * x], 1))[q]; muz = bell(hx / .27, (hy + .27) / .16) * ss(.35, .55, hz)
cheek = ss(.38, .58, np.abs(hx)) * ss(.10, -.15, hy); L[q] = (.100 - .052 * face - .020 * muz + .080 * cheek + .045 * under * ss(.55, .2, hz))[q]; lift[q] = (.24 + .12 * cheek)[q]
e = is_('ear'); flow[e] = np.stack([0 * x + sg * .12, 1 + 0 * x, -.15 + 0 * x], 1)[e]; L[e] = .034; lift[e] = .22
t = is_('tail'); flow[t] = (0, .15, -1); L[t] = .15; lift[t] = .34
flow = unit(spread(flow, 9)); flow = flow - (flow * NN).sum(1)[:, None] * NN; flow = unit(spread(flow, 5)); X = spread(np.stack([L, lift], 1), 8); L, lift = X.T

# ---- back onto every part, near and far versions alike
kd = KDTree(nv); [kd.insert(c, i) for i, c in enumerate(C)]; kd.balance(); blob, head_ = bytearray(), []
AT = [('ao', AO[:, None]), ('len', L[:, None]), ('lift', lift[:, None]), ('flow', flow), ('nor', NN)]
for name, p in parts.items():
    W = world(p); n = len(W); got = {k: np.zeros((n, v.shape[1])) for k, v in AT}; dist = np.zeros(n)
    for i, w in enumerate(W):
        near = kd.find_n(w, 4); k = np.array([1 / (d + .004) for _, _, d in near]); k /= k.sum(); ids = [j for _, j, _ in near]; dist[i] = (np.dot(k, C[ids]) - w) @ unit(NN[ids[0]])
        for key, v in AT: got[key][i] = k @ v[ids]
    N = p['N']; ao = got['ao'][:, 0]; ln = got['len'][:, 0]; lf = got['lift'][:, 0]; fl = got['flow']; deep = dist > .02            # under the shared skin, near a join
    if p['kind'] == 'tail':
        u = p['P'][:, 2] / 3.07; fl = np.tile([0., 0, 1], (n, 1)); ln = .175 - .055 * ss(.15, .85, u) - .03 * ss(.9, 1, u); lf = np.full(n, .33); ao = .97 - .30 * ss(.16, 0, u)
    elif p['kind'] == 'ear': fl = np.tile([p['s'] * .15, 1, -.1], (n, 1))
    else:
        k = ss(.004, .035, dist)[:, None] if p['kind'] != 'head' else ss(.01, .05, dist)[:, None] * ss(.10, -.2, p['P'][:, 2])[:, None]; deepest = ss(.05, .11, dist)[:, None]; own = N; N = unit(N * (1 - k) + unit(got['nor']) * k); N = unit(N * (1 - deepest) + own * deepest)
        # Skin buried under another part shows when a cat lies down, so it keeps its own nap.
        fl = unit(fl * (1 - deepest) + np.array([0., -.9, -.5]) * deepest)
    bare = (dist > .13) & (p['kind'] in ('front', 'back')) & (p['P'][:, 1] > 1.2); fl = unit(fl - (fl * N).sum(1)[:, None] * N); p.update(ao=ao, ln=ln)
    head_.append(dict(name=name, verts=n, tris=len(p['I']) if p['kind'] == 'body' else 0)); i8 = lambda v: np.clip(np.round(v * 127), -127, 127).astype('i1').tobytes(); u8 = lambda v: np.clip(np.round(v * 255), 0, 255).astype('u1')
    blob += np.clip(np.round(p['P'] * 9000), -32767, 32767).astype('<i2').tobytes() + i8(N) + i8(fl) + np.stack([u8(ao), u8(ln * 4), u8(lf), u8(np.where(bare, 0., 1.))], 1).tobytes()
    while len(blob) % 2: blob += b'\0'
    if p['kind'] == 'body': blob += p['I'].astype('<u2').tobytes()
H = json.dumps(head_, separators=(',', ':')).encode(); H += b' ' * ((-len(H) - 4) % 4); open(out, 'wb').write(struct.pack('<I', len(H)) + H + bytes(blob)); print('wrote', len(blob) // 1024, 'KB', round(time.time() - T0, 1))
c = me.color_attributes.new('sky', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([np.repeat(AO[:, None], 3, 1), np.ones((nv, 1))], 1).ravel()); bpy.ops.wm.save_as_mainfile(filepath=blend)
