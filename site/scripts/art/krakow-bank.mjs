// The Vistula boulevard below Wawel Castle in Kraków (Bulwar Czerwieński): the limestone wall between its two walks, lawns, paths, steps, railings, lamps and benches, and the brick bastions above it.
// The ground is the `pits` entry in place.json, which krakow-bank-ground.mjs makes from GUGiK's terrain grid. Everything here lies on it. Walks come from OpenStreetMap. Lamps, benches, embrasures, turrets and colors are drawn by eye from openly licensed photos.
//   node site/scripts/art/krakow-bank.mjs krakow-bank.glb
import { readFileSync, writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt } from "./lod2.mjs";
import { E0, N0, RETAINING, SQUARE, STEPS, WALKS, WALL, nearest } from "./krakow-bank-lines.mjs";
import { cross, glb, plus, round, shape, sub, unit } from "./tools.mjs";

const { hypot, max, min, ceil, floor, abs, PI, cos, sin } = Math, mix = (a, b, t) => a + (b - a) * t;
const BRICK = "brick #a4583d", CORD = "brick #8d4a35", CAP = "stone #b6a48c", COPING = "stone #8f7a68", LIME = "ashlar #cfc3a4", PATCH = "brick #b4654c", GRASS = "paint #56702c", ASPHALT = "concrete #7f7c76", PAVING = "stone #9d917c", DIRT = "stone #a08c6c", EDGE = "stone #857e70", STEP = "stone #aaa396", ROCK = "stone #a59c88", IRON = "metal #3f4a44", LAMP = "lamp #ffe3b0", GREEN = "paint #3d6b48", DARK = "paint #2c2320", HOOD = "metal #4a4640";
// The map stores a model's own height in steps of 10 cm.
const round10 = (v) => Math.round(v * 10) / 10;
// The model's own spot, at the foot of the limestone wall. Flat distances are counted as the map counts them, so the model and the ground agree along the whole bank.
const SPOT = fromGrid(E0 - 40, N0 + 30), coarse = groundAt("pl/krakow"), LEVEL = JSON.parse(readFileSync(new URL("../../../places/pl/krakow/scene.json", import.meta.url), "utf8")).hills.low, LOW = LEVEL + round10(coarse(E0 - 40, N0 + 30) - LEVEL), K = 111320 * cos((JSON.parse(readFileSync(new URL("../../../places/pl/krakow/place.json", import.meta.url), "utf8")).center[0] * PI) / 180);
if (process.argv[2] === "--at") { console.log(`${SPOT[1].toFixed(6)}, ${SPOT[0].toFixed(6)}`); process.exit(); }
const [pit] = JSON.parse(readFileSync(new URL("../../../places/pl/krakow/place.json", import.meta.url), "utf8")).pits;
const flat = ([lat, lon]) => [(lon - SPOT[0]) * K, (lat - SPOT[1]) * 111320], to = ([x, y]) => { const [lon, lat] = fromGrid(x + E0, y + N0); return flat([lat, lon]); };
const s = shape(), P = ([x, y], z) => [x, z - LOW, -y];
/** A flat face that is seen from both sides of its own plane only once: `out` says roughly where it looks. */
const face = (m, out, ...p) => { const n = cross(sub(p[1], p[0]), sub(p[2], p[0])), d = n[0] * out[0] + n[1] * out[1] + n[2] * out[2], q = d < 0 ? [...p].reverse() : p; for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]); };

// ---------------------------------------------------------------- the ground
const pieces = pit.floor.map((f) => f.map((c) => [...flat(c), c[2]])), CELL = 8, cells = new Map(), key = (x, y) => `${floor(x / CELL)},${floor(y / CELL)}`;
pieces.forEach((t) => { const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]); for (let i = floor(min(...xs) / CELL); i <= floor(max(...xs) / CELL); i++) for (let j = floor(min(...ys) / CELL); j <= floor(max(...ys) / CELL); j++) { const k = `${i},${j}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); } });
/** The height of the floor at a spot, or null outside it. */
const level = ([x, y]) => { for (const [a, b, c] of cells.get(key(x, y)) ?? []) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v; } return null; };
const under = (x, y) => level(to([x, y])) ?? coarse(x + E0, y + N0);

// Lawns, smooth from piece to piece, down to a stone edge at the water.
const WATER = 199.35, SHORE = 199.42, soft = new Map(), id = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)},${p[2].toFixed(1)}`, up = (t) => { const n = cross(sub(P(t[1], t[1][2]), P(t[0], t[0][2])), sub(P(t[2], t[2][2]), P(t[0], t[0][2]))); return n[1] < 0 ? n.map((v) => -v) : n; };
const steep = (n) => n[1] / hypot(...n) < 0.2;
for (const t of pieces) { const n = up(t); if (n[1] / hypot(...n) > 0.45) for (const p of t) soft.set(id(p), plus(soft.get(id(p)) ?? [0, 0, 0], n)); }
/** The part of a piece between two heights. */
const between = (t, low, high) => { let q = t; for (const [z, e] of [[low, 1], [high, -1]]) { const r = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], p = (a[2] - z) * e, o = (b[2] - z) * e; if (p >= 0) r.push(a); if (p >= 0 !== o >= 0) r.push(a.map((v, k) => mix(v, b[k], p / (p - o)))); }); q = r; if (q.length < 3) return []; } return q; };
/** A steep piece belongs to one of the walls, or else it's a steep bit of lawn. */
const WALLS = [RETAINING, WALL.map(([x, y]) => [x, y])].map((l) => l.map(to)), walled = (t) => { const c = [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3); return WALLS.some((l) => nearest(l, ...c).d < 1.3); };
// How far the lawn lies above the pit's floor. Packing a model may move a corner by a few centimeters, and the floor must never show through.
const LIFT = 0.17, normals = new Map([[GRASS, []]]);
for (const t of pieces) {
  const n = up(t); if (steep(n) && walled(t)) { const c = [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3), m = nearest(WALLS[0], ...c).d < 1.3 ? LIME : BRICK; face(m, [n[0], 0.01, n[2]], ...t.map((p) => P(p, p[2] + LIFT))); continue; }
  const lawn = between(t, SHORE, 999), shore = between(t, WATER - 0.35, SHORE), own = t.map((p) => unit(soft.get(id(p)) ?? up(t))), d = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
  const smooth = ([x, y]) => { const u = ((x - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (y - t[0][1])) / d, v = ((t[1][0] - t[0][0]) * (y - t[0][1]) - (x - t[0][0]) * (t[1][1] - t[0][1])) / d; return unit([0, 1, 2].map((k) => own[0][k] * (1 - u - v) + own[1][k] * u + own[2][k] * v)); };
  for (let i = 1; i + 1 < lawn.length; i++) { const c = [lawn[0], lawn[i], lawn[i + 1]], turn = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1]); if (abs(turn) < 1e-6) continue; if (turn < 0) c.reverse(); // Each piece reaches a little under the next, so packing the model opens no cracks. A steep sliver may not grow up into a spike.
    const m = [0, 1, 2].map((k) => (c[0][k] + c[1][k] + c[2][k]) / 3), wide = c.map((p) => { const l = hypot(p[0] - m[0], p[1] - m[1]) || 1; return p.map((v, k) => v + max(-0.25, min(0.25, ((v - m[k]) / l) * 0.12))); });
    s.tri(GRASS, ...wide.map((p) => P(p, p[2] + LIFT))); for (const p of c) normals.get(GRASS).push(...smooth(p)); }
  if (shore.length) face(EDGE, [0, 1, 0], ...shore.map((p) => P(p, p[2] + LIFT - 0.02)));
}

// ---------------------------------------------------------------- walks
/** Spots along a line, about `gap` meters apart, with the way across at each. */
const paced = (line, gap) => {
  const out = [];
  line.forEach((a, i) => { const b = line[i + 1]; if (!b) return out.push([...a]); const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / gap)); for (let k = 0; k < n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); });
  return out.map((p, i) => { const a = out[max(0, i - 1)], b = out[min(out.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return { p, side: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; });
};
const beside = ({ p, side }, d) => [p[0] + side[0] * d, p[1] + side[1] * d];
/** Rounds off the corners of a line. */
const bent = (line) => line.flatMap((p, i) => { const a = line[i - 1], b = line[i + 1]; return a && b ? [a, b].map((q) => { const k = min(0.3, 5 / hypot(q[0] - p[0], q[1] - p[1])); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; }) : [p]; });
const cut = (q, a, b, sign) => { const far = (p) => sign * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), out = []; q.forEach((p, k) => { const o = q[(k + 1) % q.length], u = far(p), v = far(o); if (u >= 0) out.push(p); if (u >= 0 !== v >= 0) out.push(p.map((w, n) => mix(w, o[n], u / (u - v)))); }); return out; };
/** Lays a convex outline on the ground, piece by piece, so that nothing under it shows through. */
const drape = (m, outline, lift) => {
  const q = outline.map(to), area = q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), near = new Set();
  for (let i = floor(min(...xs) / CELL); i <= floor(max(...xs) / CELL); i++) for (let j = floor(min(...ys) / CELL); j <= floor(max(...ys) / CELL); j++) for (const t of cells.get(`${i},${j}`) ?? []) near.add(t);
  for (const t of near) { const part = q.reduce((r, a, i) => (r.length ? cut(r, a, q[(i + 1) % q.length], area > 0 ? 1 : -1) : r), t); if (part.length > 2) face(m, [0, 1, 0], ...part.map((p) => P(p, p[2] + lift))); }
};
const LINES = WALKS.map(([, , ...line]) => bent(line));
WALKS.forEach(([wide, kind], w) => {
  const rows = paced(LINES[w], 6);
  for (let i = 0; i + 1 < rows.length; i++) drape(kind === "asphalt" ? ASPHALT : kind === "dirt" ? DIRT : PAVING, [beside(rows[i], -wide / 2), beside(rows[i + 1], -wide / 2), beside(rows[i + 1], wide / 2), beside(rows[i], wide / 2)], LIFT + 0.06 + w * 0.005);
});
drape(PAVING, SQUARE, LIFT + 0.04);
{ // Steps to the landing stage.
  const [a, b, n] = STEPS, { side } = paced([a, b], 99)[0], high = under(...a) + 0.1, low = under(...b) + 0.1;
  for (let i = 0; i < n; i++) { const z = [i, i + 1].map((k) => mix(high, low, k / n)), e = (k, d) => to([mix(a[0], b[0], k / n) + side[0] * d, mix(a[1], b[1], k / n) + side[1] * d]), top = max(z[0], ...[-1.5, 1.5].map((d) => (level(e(i + 0.5, d)) ?? 0) + 0.06)), out = sub(P(e(i + 1, 0), 0), P(e(i, 0), 0)); face(STEP, [0, 1, 0], ...[[i, -1.5], [i + 1, -1.5], [i + 1, 1.5], [i, 1.5]].map(([k, d]) => P(e(k, d), top))); face(STEP, out, P(e(i + 1, -1.5), top - 0.45), P(e(i + 1, 1.5), top - 0.45), P(e(i + 1, 1.5), top), P(e(i + 1, -1.5), top)); }
}

// ---------------------------------------------------------------- walls
/** Moves a line to its left by `d`, with sharp corners. */
const shifted = (line, d) => line.map((p, i) => { const way = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, u = i ? way(line[i - 1], p) : way(p, line[1]), v = i + 1 < line.length ? way(p, line[i + 1]) : u, k = d / max(0.3, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
/** A wall along a line. `top` and `foot` give heights at a spot, `lean` how much wider it gets each meter down. */
const wall = (m, line, { top, foot, thick, lean = 0, cap = m, over = 0.08, back }) => {
  const cache = new Map(), moved = (d) => { const k = d.toFixed(3); if (!cache.has(k)) cache.set(k, shifted(line, d)); return cache.get(k); };
  const spot = (i, t, d) => { const [a, b] = [moved(d)[i], moved(d)[i + 1]]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  for (let i = 0; i + 1 < line.length; i++) {
    const n = max(1, ceil(hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) / 2.5)), a = to(line[i]), b = to(line[i + 1]), out = [-(b[1] - a[1]), 0, -(b[0] - a[0])], inward = out.map((v) => -v);
    for (let k = 0; k < n; k++) {
      const e = [k / n, (k + 1) / n].map((t) => { const T = top(i, t), F = min(T - 0.3, foot(spot(i, t, 0.6))), B = min(T - 0.3, back(spot(i, t, -thick - 0.3))); return { T, F, B, up: to(spot(i, t, 0)), down: to(spot(i, t, (T - F) * lean)), in: to(spot(i, t, -thick)), lip: to(spot(i, t, over)), lin: to(spot(i, t, -thick - over)) }; }), [p, q] = e;
      face(m, out, P(p.down, p.F), P(q.down, q.F), P(q.up, q.T), P(p.up, p.T));
      face(m, inward, P(p.in, p.B), P(q.in, q.B), P(q.in, q.T), P(p.in, p.T));
      const h = 0.16; face(cap, [0, 1, 0], P(p.lip, p.T + h), P(q.lip, q.T + h), P(q.lin, q.T + h), P(p.lin, p.T + h)); face(cap, out, P(p.lip, p.T), P(q.lip, q.T), P(q.lip, q.T + h), P(p.lip, p.T + h)); face(cap, inward, P(p.lin, p.T), P(q.lin, q.T), P(q.lin, q.T + h), P(p.lin, p.T + h));
      for (const [r, end, w] of [[p, i === 0 && k === 0, -1], [q, i + 2 === line.length && k === n - 1, 1]]) if (end) face(m, [(b[0] - a[0]) * w, 0, -(b[1] - a[1]) * w], P(r.down, r.F), P(r.in, r.B), P(r.in, r.T + h), P(r.up, r.T + h));
    }
  }
  return spot;
};
// The brick bastions lean back a little and carry a cord of brick below the parapet.
const LEAN = 0.08, topOf = (i, t) => mix(WALL[i][2], WALL[i + 1][2], t), line = shifted(WALL.map(([x, y]) => [x, y]), 0.4);
const spot = wall(BRICK, line, { top: topOf, foot: ([x, y]) => under(x, y) - 0.7, back: ([x, y]) => min(coarse(x + E0, y + N0), under(x, y)) - 0.7, thick: 0.9, lean: LEAN, cap: COPING });
for (let i = 0; i + 1 < WALL.length; i++) {
  const a = to(line[i]), b = to(line[i + 1]), long = hypot(b[0] - a[0], b[1] - a[1]), out = unit([-(b[1] - a[1]), 0, -(b[0] - a[0])]), n = max(1, ceil(long / 8));
  for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map((t) => ({ t, z: topOf(i, t) - 1.5 })), at = (r, d, dz) => P(to(spot(i, r.t, 1.5 * LEAN + d)), r.z + dz); face(CORD, out, at(p, 0.14, 0), at(q, 0.14, 0), at(q, 0.14, 0.22), at(p, 0.14, 0.22)); face(CORD, [0, 1, 0], at(p, 0.14, 0.22), at(q, 0.14, 0.22), at(q, -0.1, 0.22), at(p, -0.1, 0.22)); face(CORD, [0, -1, 0], at(p, 0.14, 0), at(q, 0.14, 0), at(q, -0.1, 0), at(p, -0.1, 0)); }
  // Small dark embrasures in the longer sides, high up, and more near the foot where the ground leaves room.
  const m = long > 14 ? floor(long / 9) : 0;
  for (let k = 0; k < m; k++) for (const [down, w, h] of [[2.9, 0.9, 0.6], [5.6, 1.3, 0.5]]) {
    const t = (k + 0.5 + (down > 4 ? 0.2 : 0)) / m, z = topOf(i, t) - down, e = (w / 2) / long; if (z - 0.8 < under(...spot(i, t, 1)) + 0.4 || (down > 4 && k % 2)) continue;
    const at = (u, dz, d) => P(to(spot(i, t + u * e, (down - dz) * LEAN + d)), z + dz); face(CORD, out, at(-1.5, -0.2, 0.03), at(1.5, -0.2, 0.03), at(1.5, h + 0.2, 0.03), at(-1.5, h + 0.2, 0.03)); face(DARK, out, at(-1, 0, 0.05), at(1, 0, 0.05), at(1, h, 0.05), at(-1, h, 0.05));
  }
}
/** A round turret: rings of [radius, height above the sea]. */
const turret = (m, [x, y], rings, n = 14, cap = true) => { const [e, u] = to([x, y]); s.skin(m, rings.map(([r, z]) => round(r, z - LOW, n, e, -u)), { cap, base: true }); };
// Two watch turrets on the corners, and the taller one with the stairs down to the Dragon's Den.
for (const i of [9, 14]) {
  const [x, y, T] = WALL[i], c = [x - 0.2, y + (i === 9 ? 0.1 : 0.3)];
  turret(BRICK, c, [[0.25, T - 5.6], [0.7, T - 4.6], [1.15, T - 3.6], [1.25, T - 3.5], [1.25, T - 3.3], [1.1, T - 3.2], [1.1, T + 0.3]]); turret(CORD, c, [[1.3, T + 0.3], [1.3, T + 0.5], [1, T + 0.95], [0.4, T + 1.25], [0.1, T + 1.35]]);
  const [e, u] = to(c); for (const a of [100, 170, 240]) { const v = [cos((a * PI) / 180), sin((a * PI) / 180)], w = [-v[1] * 0.12, v[0] * 0.12], o = [e + v[0] * 1.1, u + v[1] * 1.1]; face(DARK, [v[0], 0, -v[1]], P([o[0] - w[0], o[1] - w[1]], T - 1.6), P([o[0] + w[0], o[1] + w[1]], T - 1.6), P([o[0] + w[0], o[1] + w[1]], T - 0.7), P([o[0] - w[0], o[1] - w[1]], T - 0.7)); }
}
{ const [x, y, T] = WALL[10], c = [x - 0.3, y + 0.4], F = under(x - 3, y) - 1; turret(BRICK, c, [[2.35, F], [2.1, T], [2.1, T + 2.3]], 8); turret(CORD, c, [[2.15, T + 2.1], [2.4, T + 2.4], [2.4, T + 3.1]], 8); turret(HOOD, c, [[2.45, T + 3.1], [1.9, T + 3.7], [1, T + 4.3], [0.35, T + 4.7], [0.12, T + 5.6]], 8); }
// The limestone wall holds up the upper walk. Its ends run out where the bank slopes again.
{
  const sideOf = (d) => ([x, y]) => { let best = 99, q; RETAINING.forEach((a, i) => { const b = RETAINING[i + 1]; if (!b) return; const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = max(0, min(l, (x - a[0]) * u[0] + (y - a[1]) * u[1])), p = [a[0] + u[0] * t, a[1] + u[1] * t], e = hypot(x - p[0], y - p[1]); if (e < best) [best, q] = [e, [p[0] - u[1] * d, p[1] + u[0] * d]]; }); return under(...q); };
  const behind = sideOf(-1.2), front = sideOf(0.7), top = (i, t) => behind([mix(RETAINING[i][0], RETAINING[i + 1][0], t), mix(RETAINING[i][1], RETAINING[i + 1][1], t)]) + 0.35;
  const at = wall(LIME, shifted(RETAINING, 0.35), { top, foot: (p) => front(p) - 0.6, back: (p) => behind(p) - 0.4, thick: 0.8, lean: 0.05, cap: CAP });
  // A patch mended with red brick, as in the photos.
  const o = [-1, 0, 0.35], q = (t, down, d = 0.05) => { const T = top(3, t); return P(to(at(3, t, down * 0.05 + d)), T - down); }; for (const [a, b, c, d] of [[0.02, 0.98, 0.9, 2.6], [0.12, 0.9, 2.6, 4.6]]) face(PATCH, o, q(a, d), q(b, d), q(b, c), q(a, c));
}
// Where the floor behind the bastions stands higher than the map's own ground, brick closes the gap below it.
{ const heights = new Map(pit.floor.flat().map((c) => [`${c[0]},${c[1]}`, c[2]])); pit.edge.forEach((c, i) => { const d = pit.edge[(i + 1) % pit.edge.length], [za, zb] = [c, d].map((p) => heights.get(`${p[0]},${p[1]}`)); if (max(za, zb) < 216) return; const [a, b] = [flat(c), flat(d)], w = [b[1] - a[1], 0, b[0] - a[0]]; for (const e of [1, -1]) face(BRICK, w.map((v) => v * e), P(a, za - 9), P(b, zb - 9), P(b, zb), P(a, za)); }); }

// Boulders lie on the slope at the north end of the limestone wall.
for (let i = 0, seed = 7; i < 60; i++) {
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647, at = [mix(-45.5, -39.5, any()), mix(56, 84, any())], r = mix(0.35, 0.9, any()), z = under(...at), [x, y] = to(at), turn = any() * 6, ring = (k, h) => Array.from({ length: 6 }, (_, j) => { const a = turn + (j * PI) / 3, q = r * k * mix(0.75, 1.1, ((i * 7 + j * 5) % 11) / 10); return [x + cos(a) * q, z + h * r - LOW, -y - sin(a) * q]; });
  if (z > 201.2 && z < 206) s.skin(ROCK, [ring(1, -0.7), ring(1.05, 0.15), ring(0.5, 0.65)], { cap: true });
}

{ // A low stone edge along the water.
  const heights = new Map(pit.floor.flat().map((c) => [`${c[0]},${c[1]}`, c[2]])), high = (c) => heights.get(`${c[0]},${c[1]}`), ring = pit.edge.map((c) => [...flat(c), high(c)]), turn = ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1, river = LINES[0].map(to);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { d, side } = nearest(river, ...mid), l = hypot(b[0] - a[0], b[1] - a[1]), out = [(turn * (b[1] - a[1])) / l, (-turn * (b[0] - a[0])) / l], along = nearest(river, a[0] - out[0] * 30, a[1] - out[1] * 30);
    if (side !== -1 || d > 25 || max(a[2], b[2]) > 202 || abs(along.out[0] * out[0] + along.out[1] * out[1]) < 0.7) return;
    const n = ceil(l / 2), at = (k, o, z) => { const x = mix(a[0], b[0], k / n) + out[0] * o, y = mix(a[1], b[1], k / n) + out[1] * o; return P([x, y], (o < 0 ? max(level([x, y]) ?? 0, mix(a[2], b[2], k / n)) : mix(a[2], b[2], k / n)) + z); }, w = [out[0], 0, -out[1]];
    for (let k = 0; k < n; k++) { face(EDGE, [0, 1, 0], at(k, 0.08, 0.22), at(k + 1, 0.08, 0.22), at(k + 1, -0.8, 0.22), at(k, -0.8, 0.22)); face(EDGE, w, at(k, 0.08, -1.2), at(k + 1, 0.08, -1.2), at(k + 1, 0.08, 0.22), at(k, 0.08, 0.22)); face(EDGE, w.map((v) => -v), at(k, -0.8, -0.1), at(k + 1, -0.8, -0.1), at(k + 1, -0.8, 0.22), at(k, -0.8, 0.22)); }
  });
}

// ---------------------------------------------------------------- railings, lamps and benches
const post = (m, at, w, a, b) => s.bar(m, P(at, a), P(at, b), w);
const railing = (line) => { let last = null; for (const q of paced(line, 2)) { const at = to(q.p), z = level(at); if (z === null) { last = null; continue; } post(IRON, at, 0.06, z, z + 1.1); if (last) for (const h of [0.6, 1.1]) s.bar(IRON, P(last.at, last.z + h), P(at, z + h), 0.05); last = { at, z }; } };
const [lower, upper] = LINES, off = (line, d, gap) => paced(line, gap).map((q) => beside(q, d));
railing(off(lower, 2.3, 3).filter(([, y]) => y > -70 && y < 78));
railing(off(upper, 2.4, 3).filter(([, y]) => y > 62 && y < 98));
/** A lantern on a dark pole, 4.5 m tall, as along both walks. */
const lantern = ([x, y]) => { const at = to([x, y]), z = level(at); if (z === null || z < 199.9) return; post(IRON, at, 0.2, z - 0.1, z + 0.7); post(IRON, at, 0.1, z + 0.7, z + 4.1); s.skin(LAMP, [[0.12, 4.05], [0.24, 4.35]].map(([r, h]) => round(r, z + h - LOW, 8, at[0], -at[1])), { base: true, cap: false }); s.skin(HOOD, [[0.42, 4.35], [0.3, 4.5], [0.06, 4.66]].map(([r, h]) => round(r, z + h - LOW, 8, at[0], -at[1])), { base: true }); };
/** A bench with green slats that looks at the river. */
const bench = ({ p, side }, d) => { const c = beside({ p, side }, d), z = level(to(c)); if (z === null || z < 200) return; const e = (k, o) => to([c[0] + side[1] * k + side[0] * o, c[1] - side[0] * k + side[1] * o]); for (const o of [-0.2, 0, 0.2]) s.bar(GREEN, P(e(-0.9, o), z + 0.45), P(e(0.9, o), z + 0.45), 0.14, 0.05); for (const h of [0.66, 0.84]) s.bar(GREEN, P(e(-0.9, -0.32), z + h), P(e(0.9, -0.32), z + h), 0.04, 0.12); for (const k of [-0.7, 0.7]) { s.bar(IRON, P(e(k, 0.18), z - 0.1), P(e(k, 0.18), z + 0.42), 0.07); s.bar(IRON, P(e(k, -0.27), z - 0.1), P(e(k, -0.32), z + 0.9), 0.07); } };
/** Spots on a line that lie `gap` meters apart, from `start` meters on. */
const every = (line, gap, start) => { const fine = paced(line, 1), out = []; let long = -start; fine.forEach((q, i) => { if (i) long += hypot(q.p[0] - fine[i - 1].p[0], q.p[1] - fine[i - 1].p[1]); if (long >= 0) { out.push(q); long -= gap; } }); return out; };
const clear = (p, wide) => LINES.every((l, w) => nearest(l, ...p).d > WALKS[w][0] / 2 + wide);
for (const [l, start] of [[lower, 10], [upper, 14]]) every(l, 32, start).map((q) => beside(q, -2.7)).filter((p) => clear(p, 0.4)).forEach(lantern);
every(upper, 32, 22).filter((q) => clear(beside(q, -3), 0.4)).forEach((q) => bench(q, -3));
for (const p of [[17, -44], [38, -66], [64, -95], [89, -83]]) lantern(p);

s.normals = normals;
const file = process.argv[2] ?? "krakow-bank.glb"; writeFileSync(file, glb(s));
let n = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (const v of p) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers; ${[...s.sets].map(([m, p]) => `${m.split(" ")[0]} ${p.length / 9}`).join(", ")}`);
