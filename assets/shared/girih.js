/** Star patterns by Hankin's polygons-in-contact method on edge-to-edge tilings. Pure geometry. */
const S3 = Math.sqrt(3), D = Math.PI / 180;
const poly = (cx, cy, n, r, rot) => Array.from({length: n}, (_, i) => [cx + r * Math.cos(rot + i * 2 * Math.PI / n), cy + r * Math.sin(rot + i * 2 * Math.PI / n)]);
const R = (n, s = 1) => s / (2 * Math.sin(Math.PI / n)), A = (n, s = 1) => s / (2 * Math.tan(Math.PI / n));
const key = p => p.map(x => Math.round(x * 1000)).join(',');
/** Each tiling: lattice vectors a,b and polygons in one cell. Edge length 1. */
const T = {
  square: {a:[1,0], b:[0,1], p:[[.5,.5,4,45]]},
  hexagon: {a:[S3,0], b:[S3/2,1.5], p:[[0,0,6,30]]},
  octagon: (() => { const d = 1 + Math.SQRT2; return {a:[d,0], b:[0,d], p:[[0,0,8,22.5],[d/2,d/2,4,0]]}; })(),
  dodecagon: (() => { const d = 2 + S3; return {a:[d,0], b:[d/2,d*S3/2], p:[[0,0,12,15],[d/2,d/(2*S3),3,-90],[d,d/S3,3,90]]}; })(),
  trihexagon: {a:[2,0], b:[1,S3], p:[[0,0,6,0],[1,1/S3,3,-90],[1,-1/S3,3,90]]},
  rhombitrihexagon: (() => { const d = 1 + S3, q = d / 2; return {a:[d,0], b:[d/2,d*S3/2], p:[[0,0,6,30], ...[0,60,120].map(t => [q*Math.cos(t*D), q*Math.sin(t*D), 4, t+45]), [d/2,d/(2*S3),3,90],[d,d/S3,3,-90]]}; })(),
  greatrhombitrihexagon: (() => { const d = 3 + S3, q = d / 2; return {a:[d,0], b:[d/2,d*S3/2], p:[[0,0,12,15], ...[0,60,120].map(t => [q*Math.cos(t*D), q*Math.sin(t*D), 4, t+45]), [d/2,d/(2*S3),6,0],[d,d/S3,6,0]]}; })()
};
export const TILINGS = [['octagon','Octagons and squares'],['dodecagon','Dodecagons and triangles'],['greatrhombitrihexagon','Dodecagons, hexagons and squares'],['hexagon','Hexagons'],['trihexagon','Hexagons and triangles'],['rhombitrihexagon','Hexagons, squares and triangles'],['square','Squares']];
/** Tiles covering w x h (in edge units), centred on a tile centre. */
export function tiles(name, w, h) {
  const t = T[name], out = new Map(), N = Math.ceil((w + h) / Math.min(Math.hypot(...t.a), Math.hypot(...t.b))) + 3;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) for (const [px, py, n, rot] of t.p) {
    const x = px + i * t.a[0] + j * t.b[0], y = py + i * t.a[1] + j * t.b[1];
    if (Math.abs(x) > w / 2 + 2.2 || Math.abs(y) > h / 2 + 2.2) continue;
    out.set(key([x, y]), poly(x, y, n, R(n), rot * D));
  }
  return [...out.values()];
}
/** Rays leave each edge midpoint at `angle` to the edge and stop where they meet the neighbour's ray. */
export function strands(P, angle, split = 0) {
  const n = P.length, c = P.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), out = [], rays = [];
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    let nx = [-e[1], e[0]]; if ((c[0] - m[0]) * nx[0] + (c[1] - m[1]) * nx[1] < 0) nx = [e[1], -e[0]];
    const C = Math.cos(angle * D), S = Math.sin(angle * D), o = split / 2 * L;
    // With a split, each ray starts on the far side of the midpoint, so the pair crosses and closes a small diamond on the edge.
    rays.push({o:[m[0] - e[0] * o, m[1] - e[1] * o], d:[e[0] * C + nx[0] * S, e[1] * C + nx[1] * S]}, {o:[m[0] + e[0] * o, m[1] + e[1] * o], d:[-e[0] * C + nx[0] * S, -e[1] * C + nx[1] * S]});
  }
  // Ray heading toward corner i+1 from edge i meets the ray heading back from edge i+1.
  for (let i = 0; i < n; i++) {
    const r = rays[2 * i], s = rays[(2 * i + 3) % (2 * n)], det = r.d[0] * -s.d[1] + s.d[0] * r.d[1]; const dx = s.o[0] - r.o[0], dy = s.o[1] - r.o[1];
    if (Math.abs(det) < 1e-9) { // The two rays point straight at each other, so they form one line. With a split they run side by side and never meet.
      if (Math.abs(dx * r.d[1] - dy * r.d[0]) < 1e-9) out.push([r.o, [r.o[0] + dx / 2, r.o[1] + dy / 2], s.o]);
      continue;
    }
    const t = (dx * -s.d[1] + s.d[0] * dy) / det; if (t < 0) continue;
    out.push([r.o, [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t], s.o]);
  }
  return out;
}
export function pattern(name, w, h, angle, split = 0) { return tiles(name, w, h).flatMap(P => strands(P, angle, split)); }
export const path = (lines, k = 1, dx = 0, dy = 0) => lines.map(l => 'M' + l.map(p => `${+(p[0] * k + dx).toFixed(3)} ${+(p[1] * k + dy).toFixed(3)}`).join('L')).join('');
