// The stone cats of the realistic look, carved beforehand by tools/world/carve.mjs: three of them, each one unbroken skin, then the first two again with a quarter of the corners.
export function readCarved(bin) {
  const v = new DataView(bin), list = []; let o = 0;
  while (o < bin.byteLength) { const n = v.getUint32(o, true), m = v.getUint32(o + 4, true); o += 8; list.push({ P: Float32Array.from({ length: n * 3 }, (_, i) => v.getInt16(o + i * 2, true) / 28000), N: Float32Array.from({ length: n * 3 }, (_, i) => v.getInt8(o + n * 6 + i) / 127), A: Float32Array.from({ length: n }, (_, i) => v.getUint8(o + n * 9 + i) / 255 * 1.6), U: Float32Array.from({ length: n }, (_, i) => v.getUint8(o + n * 10 + i) / 255), I: Uint16Array.from({ length: m }, (_, i) => v.getUint16(o + n * 11 + i * 2, true)) }); o += n * 11 + m * 2; }
  return list;
}
// The frog and the snail for the shadow game: as above, with a colour at every corner.
export function readDyed(bin) {
  const v = new DataView(bin), list = []; let o = 0;
  while (o < bin.byteLength) { const n = v.getUint32(o, true), m = v.getUint32(o + 4, true); o += 8; const c = o + n * 10; list.push({ P: Float32Array.from({ length: n * 3 }, (_, i) => v.getInt16(o + i * 2, true) / 28000), N: Float32Array.from({ length: n * 3 }, (_, i) => v.getInt8(o + n * 6 + i) / 127), A: Float32Array.from({ length: n }, (_, i) => v.getUint8(o + n * 9 + i) / 255 * 1.1), C: Uint32Array.from({ length: n }, (_, i) => v.getUint8(c + i * 3) << 16 | v.getUint8(c + i * 3 + 1) << 8 | v.getUint8(c + i * 3 + 2)), I: Uint16Array.from({ length: m }, (_, i) => v.getUint16(c + n * 3 + i * 2, true)) }); o = c + n * 3 + m * 2; }
  return list;
}
export function setDyed(pen, { P, N, I, A, C }, k, tex) { const r = pen.chunk(0, 0), c = r.count; for (let i = 0; i < P.length; i += 3) r.vertex(pen.m, P[i] * k, P[i + 1] * k, P[i + 2] * k, N[i], N[i + 1], N[i + 2], P[i] * k, P[i + 1] * k, C[i / 3], tex, 0, A[i / 3]); for (const q of I) r.indices.push(c + q); }
// Set one into the building pen, k times life size. way: 0 looks ahead, 1 lifts its chin and has lost the tip of an ear, 2 looks aside.
export function carvedCat(E, pen, k, way, colour, tex) {
  const r = pen.chunk(0, 0), c = r.count, n = r.indices.length, { P, N, I, A, U } = E.carved[way];
  for (let i = 0; i < P.length; i += 3) r.vertex(pen.m, P[i] * k, P[i + 1] * k, P[i + 2] * k, N[i], N[i + 1], N[i + 2], -100 - U[i / 3], 0, colour, tex, 0, A[i / 3]); // stone is laid on from all sides and needs no u, so u carries how far the broad shape faces the sky, for snow
  for (const q of I) r.indices.push(c + q); r.silhouette(c, n, .05);
}
