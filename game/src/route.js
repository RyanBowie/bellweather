// A walk through several points at an even pace, with rounded corners. Points are [s, u]: metres along the street, metres right of centre.
export function route(points) {
  const line = []; for (let i = 0; i < points.length - 1; i++) { const a = points[i], b = points[i + 1]; for (let k = 0; k < 24; k++) line.push([a[0] + (b[0] - a[0]) * k / 24, a[1] + (b[1] - a[1]) * k / 24]); } line.push(points.at(-1));
  for (let n = 0; n < 60; n++) for (let i = 1; i < line.length - 1; i++) for (const j of [0, 1]) line[i][j] += ((line[i - 1][j] + line[i + 1][j]) / 2 - line[i][j]) * .5;
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return { length: at.at(-1), at(d) { d = Math.max(0, Math.min(at.at(-1), d)); let i = 1; while (i < at.length - 1 && at[i] < d) i++; const k = (d - at[i - 1]) / (at[i] - at[i - 1] || 1), a = line[i - 1], b = line[i]; return { s: a[0] + (b[0] - a[0]) * k, u: a[1] + (b[1] - a[1]) * k, ds: b[0] - a[0], du: b[1] - a[1] }; } };
}
