// Oskar Schindler's Enamel Factory in Kraków: the administration building on Lipowa Street, now a museum, with its curved white front, the glass canopy and the gateway to the yard.
// The plan, eaves and roof boxes follow GUGiK's open LoD2 model. The camera of the photo "Krakow Fabryka Schindlera" was fitted to that plan, which gave the places and widths of the windows along the street, and the heights of the floors.
// The windows of the west end were counted in a photo. The yard side isn't in any photo used, so its windows are drawn by eye, and so are all colors.
// In meters east and north from the origin, and heights are above the sea until the end.
//   node site/scripts/art/schindler.mjs schindler-factory.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { gothic, sides } from "./gothic.mjs";
import { groundAt } from "./lod2.mjs";

const { hypot, max, min, round } = Math, args = process.argv.slice(2), O = [568840, 242680], SPOT = [-6, 6], G = groundAt("pl/krakow")(O[0] + SPOT[0], O[1] + SPOT[1]);
if (args.includes("--at")) { const [lon, lat] = fromGrid(O[0] + SPOT[0], O[1] + SPOT[1]); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const WHITE = "paint #dcd6c7", SHADE = "paint #b3b0a8", BASE = "concrete #b5b3ab", FRAME = "paint #eceae4", DARK = "metal #2f3536", GLASS = "glass #55636b", BLIND = "glass #a9a7a6", NIGHT = "glass #2f393d", POSTER = "glass #54465a", ROOF = "concrete #6a6b6b", STEEL = "metal #8d9492", GATE = "metal #35505c", FOOT = 197, EAVE = 214.35, LAND = 201.3;
const g = gothic(), { s, xyz } = g, side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0], spot = (f, u, d = 0) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; };

// The street front as a line, and a smooth curve through it.
const LINE = [[-43.43, -5.53], [-6.41, 1.66], [-4.01, 1.98], [5.81, 3.42], [10.54, 3.66], [33.21, 5.15]], LONG = 77.51;
const raw = (u) => { let i = 0, l; for (;; i++) { const [a, b] = [LINE[i], LINE[i + 1]]; l = hypot(b[0] - a[0], b[1] - a[1]); if (u <= l || i === LINE.length - 2) return [a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l]; u -= l; } };
const curve = (u) => { const r = min(4, u, LONG - u), n = 8, p = [0, 0]; for (let i = -n; i <= n; i++) { const q = raw(max(0, min(LONG, u + (r * i) / n))); p[0] += q[0] / (2 * n + 1); p[1] += q[1] / (2 * n + 1); } return p; };

/** A window set deep in the plaster: a frame, mullions, a low rail, and a dark sill. `cells` draws a steel grid instead. */
const hole = (u, w, y0, y1, { lights = 2, glass = GLASS, frame = FRAME, deep = 0.28, cells = false, sill = true, rail = 0.33 } = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep, side: SHADE, paint(f, e) {
  g.pane(glass, f, u - w / 2, u + w / 2, y0, y1, e); const b = 0.07, a = u - w / 2, c = u + w / 2; for (const q of [[a, a + b, y0, y1], [c - b, c, y0, y1], [a, c, y0, y0 + b], [a, c, y1 - b, y1]]) g.block(frame, f, ...q, e, e + 0.06);
  if (cells) { const n = max(3, round(w / 0.24)), m = round((y1 - y0) / 0.27); for (let i = 1; i < n; i++) g.block(frame, f, a + (w * i) / n - 0.02, a + (w * i) / n + 0.02, y0, y1, e, e + 0.05); for (let i = 1; i < m; i++) { const y = y0 + ((y1 - y0) * i) / m; g.block(frame, f, a, c, y - 0.02, y + 0.02, e, e + 0.05); } }
  else { for (let i = 1; i < lights; i++) g.block(frame, f, a + (w * i) / lights - 0.06, a + (w * i) / lights + 0.06, y0, y1, e, e + 0.08); if (rail) g.block(frame, f, a, c, y0 + (y1 - y0) * rail - 0.03, y0 + (y1 - y0) * rail + 0.03, e, e + 0.06); }
  if (sill) g.block(DARK, f, a - 0.06, c + 0.06, y0 - 0.07, y0, e, 0.07);
} });
const wall = (f, u0, u1, y0, y1, holes) => { g.wall(WHITE, f, u0, u1, y0, y1, 0, holes.map(({ paint, ...h }) => ({ ...h, fill: (_, e) => paint(f, e) }))); };

// Where windows stand along the street, from the west corner. The middle floor has two more than the top floor.
const TRIPLE = [1.66, 4.04, 6.67, 9.12], PAIR = Array.from({ length: 11 }, (_, i) => 12.74 + i * 2.226), SLIM = [36.65, 38, 39.35, 42, 43.76, 45.5, 47.35, 50.8, 52.2, 53.45], EAST = Array.from({ length: 10 }, (_, i) => 56.5 + i * 2), EXTRA = [40.7, 49.1];
const all = [...TRIPLE, ...PAIR, ...SLIM, ...EXTRA, ...EAST].sort((a, b) => a - b), joints = [0, ...all.slice(1).map((u, i) => (u + all[i]) / 2), LONG], TOP = [211.5, 213.05], MID = [207.85, 209.4], OPEN = [joints[all.indexOf(40.7)], joints[all.indexOf(49.1) + 1]];
all.forEach((u, i) => {
  const a = curve(joints[i]), b = curve(joints[i + 1]), f = side(a, b), l = f.long / 2, at = (v) => -l + (v - joints[i]) * (f.long / (joints[i + 1] - joints[i])), w = TRIPLE.includes(u) ? 1.5 : PAIR.includes(u) ? 0.92 : EAST.includes(u) ? 0.98 : 0.76, lights = w > 1.2 ? 3 : 2, holes = [], c = at(u), gate = u > OPEN[0] && u < OPEN[1];
  if (!EXTRA.includes(u)) holes.push(hole(c, w, ...TOP, { lights, glass: i % 5 === 2 || i > 30 ? BLIND : GLASS })); holes.push(hole(c, w, ...MID, { lights, glass: i % 3 === 1 || (i > 4 && i < 20) ? BLIND : GLASS }));
  if (TRIPLE.includes(u) && u < 9) holes.push(hole(c, 1.2, LAND, 203.5, { glass: "metal #4b5254", frame: DARK, lights: 1, rail: 0, sill: false })); else if (u === 9.12) holes.push(hole(c, 1.25, LAND + 0.1, 204.6, { glass: NIGHT, frame: DARK, rail: 0.75, sill: false }));
  else if (u === PAIR[0]) { holes.push(hole(at(12.95), 1.15, 203, 204.65, { glass: NIGHT, frame: DARK })); } else if (PAIR.includes(u) && u < 32) holes.push(hole(c, 1.05, 203, 204.65, { glass: NIGHT, frame: DARK }));
  else if (PAIR.includes(u)) holes.push(hole(c, 1.4, LAND + 0.05, 205, { glass: NIGHT, frame: STEEL, rail: 0.72, sill: false, deep: 0.35 })); else if (EAST.includes(u)) holes.push(hole(c, 1.02, 202.25, 204.7, { glass: POSTER, frame: DARK, cells: true, deep: 0.3 })); else if (!gate) holes.push(hole(c, 0.72, 203, 205, { glass: NIGHT, frame: DARK, cells: true }));
  wall(f, -l, l, gate ? 206.5 : FOOT, EAVE - 0.1, holes); if (!gate) g.block(BASE, f, -l, l, FOOT, LAND + 0.45, -0.05, 0.05);
  g.block(DARK, f, -l - 0.02, l + 0.02, EAVE - 0.15, EAVE + 0.1, -0.35, 0.2); g.block(DARK, f, -l - 0.02, l + 0.02, EAVE - 0.3, EAVE - 0.15, 0, 0.1);
  if (gate) { const p = [a, b, spot(side(a, b), l, -5), spot(side(a, b), -l, -5)]; s.quad(SHADE, ...[p[3], p[2], p[1], p[0]].map((q) => xyz(q, 206.5))); s.quad("stone #8f8c85", ...p.map((q) => xyz(q, LAND + 0.1))); const n = side(p[3], p[2]), k = n.long / 2; g.pane(u > 42 && u < 47 ? GATE : SHADE, n, -k, k, FOOT, 206.6, 0); if (u > 42 && u < 47) { for (let v = -k; v < k; v += 0.22) g.block("metal #27404b", n, v, v + 0.05, LAND + 0.1, 204.6, 0, 0.05); g.pane(NIGHT, n, -k, k, 204.9, 206.5, 0.03); g.block(STEEL, n, -k, k, 204.7, 204.85, 0, 0.1); } }
});
{ const cut = (u) => { const f = side(curve(u - 0.2), curve(u + 0.2)); return [curve(u), spot(f, 0, -5)]; }, [a, a2] = cut(OPEN[0]), [b, b2] = cut(OPEN[1]); for (const f of [side(a, a2), side(b2, b)]) { const l = f.long / 2; g.pane(WHITE, f, -l, l, FOOT, 206.5, 0); for (const u of [-1.2, 0.4]) { g.block(DARK, f, u - 0.4, u + 0.4, 203, 205, -0.05, 0.03); g.pane(NIGHT, f, u - 0.34, u + 0.34, 203.06, 204.94, 0.04); } }
  for (const u of [41.6, 47.6]) { const f = side(curve(u - 0.2), curve(u + 0.2)); g.turned(WHITE, ...spot(f, 0, -0.55), [[0.27, FOOT], [0.27, 206.5]], 14); } }

// The entrance: a glass canopy on steel arms, hung from three rods, a street number, and boards beside the doors.
{ const f = side(curve(31.3), curve(36.6)), W = f.long / 2 - 0.1; for (let u = -W; u < W - 0.1; u += W / 3) s.quad("glass #9fb0ae", f.at(u, 205.72, 1.75), f.at(u + W / 3 - 0.05, 205.72, 1.75), f.at(u + W / 3 - 0.05, 205.45, 0.1), f.at(u, 205.45, 0.1)); for (const u of [-W * 0.8, 0, W * 0.8]) { s.bar(STEEL, f.at(u, 205.38, 0), f.at(u, 205.66, 1.75), 0.1); s.bar(STEEL, f.at(u, 206.75, 0), f.at(u, 205.72, 1.5), 0.045); g.block(DARK, f, u - 0.12, u + 0.12, 206.65, 206.9, 0, 0.08); } for (const [y, d] of [[205.5, 0.6], [205.66, 1.7]]) g.block(STEEL, f, -W, W, y - 0.05, y + 0.02, d - 0.04, d + 0.04);
  for (const [u, w, y0, y1, m] of [[-2.45, 0.42, 204.35, 204.65, "paint #2d4a8a"], [-2.45, 0.42, 203.1, 203.9, "paint #b9bfc4"]]) g.block(m, f, u - w / 2, u + w / 2, y0, y1, 0, 0.05); const h = side(curve(27.2), curve(31)); for (const [u, w, m] of [[-0.85, 0.75, "paint #22211f"], [1.35, 0.5, "paint #4d6b5c"]]) g.block(m, h, u - w / 2, u + w / 2, 202.9, 204.5, 0, 0.05); }
// A concrete canopy at the west corner, rainwater pipes, and the poster column before the gateway.
{ const f = side(curve(0), curve(8.8)), l = f.long / 2; g.block(WHITE, f, -l - 0.4, l, 205.1, 205.35, -0.1, 1.55); g.block(DARK, f, -l - 0.42, l + 0.02, 205.35, 205.4, -0.1, 1.6); const p = side(curve(0), curve(1)); g.block(DARK, p, -0.2, -0.05, LAND, 214.1, 0, 0.15); const q = side(curve(76.8), curve(LONG)); g.block(DARK, q, 0.1, 0.25, LAND, 214.1, 0, 0.15);
  const n = side(curve(46), curve(47)), c = spot(n, 0, 3.6); g.lathe(BASE, c, 16, [[0.68, LAND - 1], [0.68, LAND + 0.35], [0.6, LAND + 0.4]]); g.lathe("paint #d8cf9a", c, 16, [[0.6, LAND + 0.35], [0.6, LAND + 2.85]]); g.lathe("copper #3f6b4c", c, 16, [[0.82, LAND + 2.8], [0.8, LAND + 2.92], [0.6, LAND + 3.15], [0.5, LAND + 3.6], [0.3, LAND + 3.85], [0.08, LAND + 3.95]]); }

// The west end: two floors of windows above a ledge, over a blank ground floor.
const YARD = [[33.21, 5.15], [34.12, 14.31], [9.45, 12.68], [4.19, 12.34], [-5.84, 11.38], [-15.14, 9.8], [-15.47, 11.72], [-19.44, 10.96], [-18.79, 13.76], [-47.86, 14.68], [-43.43, -5.53]];
{ const f = side(YARD[9], YARD[10]), l = f.long / 2, list = [[2.2, 1.5, 3], [5.5, 1.05, 2], [7.8, 1.05, 2], [10, 1.05, 2], [13.7, 1.5, 3], [16.7, 1.5, 3]], rows = list.flatMap(([d, w, n], i) => [hole(l - d, w, ...TOP, { lights: n, glass: i % 2 ? NIGHT : GLASS }), hole(l - d, w, ...MID, { lights: n })]); wall(f, -l, l, FOOT, EAVE - 0.1, rows); g.block(DARK, f, -l, l, 206.2, 206.35, 0, 0.14); g.block(BASE, f, -l, l, FOOT, LAND + 0.4, 0, 0.04); g.block("paint #2f4b46", f, l - 1.25, l - 0.35, 206.8, 213.9, 0.02, 0.07); g.block("paint #e4e2da", f, l - 1.1, l - 0.5, 212.9, 213.3, 0.07, 0.09); g.block("paint #8fa0a8", f, l - 2.9, l - 1.2, 202.6, 203.4, 0, 0.08); }
// The yard side, with plain rows of windows and two low annexes.
for (let i = 0; i < YARD.length - 1; i++) { const f = side(YARD[i], YARD[i + 1]), l = f.long / 2; if (i !== 9) { const n = f.long > 6 && i > 0 ? round(f.long / 2.6) : 0, holes = Array.from({ length: n }, (_, j) => -l + ((j + 0.5) * f.long) / n).flatMap((u, j) => [hole(u, 1.3, ...TOP, { lights: 2 }), hole(u, 1.3, ...MID, { lights: 2, glass: j % 3 ? GLASS : BLIND }), ...(i > 1 ? [hole(u, 1.3, 202.8, 204.6, { frame: DARK, glass: NIGHT })] : [])]); wall(f, -l, l, FOOT, EAVE - 0.1, holes); } g.block(DARK, f, -l - 0.02, l + 0.02, EAVE - 0.15, EAVE + 0.1, -0.35, 0.18); }
const box = (ring, top, m = WHITE) => { for (const f of sides(ring)) { g.pane(m, f, -f.long / 2, f.long / 2, FOOT + (top > 212 ? 16 : 0), top, 0); g.block(DARK, f, -f.long / 2, f.long / 2, top - 0.08, top + 0.05, -0.2, 0.1); } s.quad(ROOF, ...ring.map((p) => xyz(p, top))); };
box([[-15.14, 9.8], [-10.03, 10.67], [-10.38, 12.69], [-15.47, 11.72]], 210); box([[-10.03, 10.67], [-5.84, 11.38], [-6.24, 13.48], [-10.38, 12.69]], 206.95);

// The flat roof, with two low boxes, vents and a chimney.
{ const front = Array.from({ length: 27 }, (_, i) => curve((LONG * i) / 26)), plan = [...front, ...YARD.slice(1, -1)]; g.lid(ROOF, plan, EAVE); box([[-39.71, -0.22], [-37.38, 0.18], [-38.41, 6.24], [-40.74, 5.84]], 215.94, BASE); box([[-10.5, 4.16], [5.19, 6.08], [4.98, 7.6], [-10.71, 5.81]], 215.35, BASE); for (const [x, y, w] of [[-13.2, 1.4, 0.45], [30.6, 6.4, 0.4], [26, 11.4, 0.4], [-30, 9, 0.4], [-22, 3, 0.35], [14, 8, 0.35], [21, 7, 0.35]]) { box([[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]], 215.3, BASE); g.square(DARK, x, y, [[w + 0.12, 215.45], [w + 0.12, 215.55]]); } for (const [x, y] of [[-42.4, -3.6], [31, 12]]) s.bar(STEEL, xyz([x, y], EAVE), xyz([x, y], 218.5), 0.04); }

g.lower(G); g.place(-SPOT[0], -SPOT[1], 0);
let n = 0, high = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 0; i < p.length; i++) { if (!Number.isFinite(p[i])) bad++; if (i % 3 === 1) high = max(high, p[i]); } }
writeFileSync(args.find((a) => !a.startsWith("--")) ?? "schindler-factory.glb", g.save()); console.log(`${n} triangles, ${high.toFixed(1)} m above the ground (${G.toFixed(1)} m)${bad ? `, ${bad} bad numbers` : ""}`);
