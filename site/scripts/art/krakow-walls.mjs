// St. Florian's Gate in Kraków and what is left of the city walls beside it: two stretches of wall with a wooden gallery, the Haberdashers', Joiners' and Carpenters' Towers, and the City Arsenal.
// Plans, eaves, ridges and roof tops are measured in GUGiK's laser surface model (NMPT). Openings, corbels, bands, reliefs and the gallery are measured against them in openly licensed photos, so their heights are estimates. Colors are drawn by eye.
// Each part is a model of its own, in meters along and across its own wall. Heights are above the sea until the end.
//   node site/scripts/art/krakow-walls.mjs gate|west-pier|east-pier|west|east|haberdashers|joiners|carpenters|arsenal out.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { gothic, ngon, sides } from "./gothic.mjs";
import { groundAt } from "./lod2.mjs";
import { box, grow } from "./masonry.mjs";

const { PI, cos, sin, max, min, round, abs, hypot } = Math, args = process.argv.slice(2), part = args.find((a) => PARTS()[a]);
/** Where each part stands, as meters east and north in Poland's grid, and how far its own axis turns from east. */
function PARTS() { return { gate: [567352.62, 244604.08, -13], "west-pier": [567352.62, 244604.08, -13], "east-pier": [567352.62, 244604.08, -13], west: [567307.2, 244615.9, -15.5], east: [567364.05, 244600.66, -13.4], haberdashers: [567415.45, 244590.6, -12.5], joiners: [567301.7, 244619.4, -16], carpenters: [567255.5, 244633, -14.4], arsenal: [567280, 244629.5, -14.4] }; }
if (!part) throw new Error(`Name one of ${Object.keys(PARTS()).join(", ")}.`);
const [EAST, NORTH, TURN] = PARTS()[part], G = groundAt("pl/krakow")(EAST, NORTH);
if (args.includes("--at")) { const [lon, lat] = fromGrid(EAST, NORTH); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }

const BRICK = "brick #96594a", RED = "brick #a2634f", DEEP = "brick #5f3b30", RUBBLE = "ashlar #c8c1b0", STONE = "stone #d3ccbb", CARVED = "stone #b3a588", TILE = "tile #b25a3a", RIDGE = "tile #9a4a33", OLD = "tile #8a5140", COPPER = "copper #6fa08c", GREEN = "copper #5b8c79", GOLD = "gold #cfa545", NIGHT = "paint #1d1a19", WOOD = "paint #54382a", BEAM = "paint #6b4735", IRON = "metal #2b2a29", LEAD = "lead #8d9088", GLASS = "glass #39444c", FOOT = 209;
const g = gothic(), { s, xyz } = g;
const pane = (m) => (f, d) => (o, e) => g.pane(m, f, o.u0, o.u1, o.y0, o.y1, e ?? d);
/** An opening that is dark, or glazed, at the back. */
const hole = (f, u, w, y0, y1, { arch = false, deep = 0.45, back = NIGHT, side = DEEP, rise = w * 0.5 } = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch, rise, side, fill: pane(back)(f) });
/** Stone brackets in three steps with a dark gap between them, under something that stands `out` meters. */
const brackets = (f, u0, u1, pitch, top, tall, out, wide = 0.36) => { const n = max(1, round((u1 - u0) / pitch)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; for (const [e, a, b] of [[0.35, 0, 0.4], [0.68, 0.36, 0.72], [1, 0.68, 1]]) g.block(STONE, f, u - wide / 2, u + wide / 2, top - tall + a * tall, top - tall + b * tall, -0.05, out * e); } };
/** Two sloping planes with a small thickness, as [across, height] from the south eave over the ridge to the north one, between two spots along a wall. */
const saddle = (m, a, b, [[t0, y0], [t1, y1], [t2, y2]]) => {
  const P = (u, t, y) => xyz([u, t], y), L = 0.14;
  s.quad(m, P(a, t0, y0), P(b, t0, y0), P(b, t1, y1), P(a, t1, y1)); s.quad(m, P(a, t1, y1), P(b, t1, y1), P(b, t2, y2), P(a, t2, y2));
  s.quad(WOOD, P(a, t1, y1 - L), P(b, t1, y1 - L), P(b, t0, y0 - L), P(a, t0, y0 - L)); s.quad(WOOD, P(a, t2, y2 - L), P(b, t2, y2 - L), P(b, t1, y1 - L), P(a, t1, y1 - L));
  s.quad(m, P(a, t0, y0 - L), P(b, t0, y0 - L), P(b, t0, y0), P(a, t0, y0)); s.quad(m, P(b, t2, y2 - L), P(a, t2, y2 - L), P(a, t2, y2), P(b, t2, y2));
  for (const [u, e] of [[a, -1], [b, 1]]) for (const [p, q, y, z] of [[t0, t1, y0, y1], [t1, t2, y1, y2]]) { const c = [P(u, p, y - L), P(u, q, z - L), P(u, q, z), P(u, p, y)]; s.quad(m, ...(e > 0 ? c : c.reverse())); }
  s.bar(RIDGE, P(a, t1, y1 + 0.03), P(b, t1, y1 + 0.03), 0.22, 0.14);
};
/** Merlons along the top of a side, with sloping stone caps. */
const crenels = (m, f, u0, u1, y0, y1, thick = 0.45, pitch = 1.05) => { const n = max(1, round((u1 - u0) / pitch)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w + w * 0.18, b = u0 + (i + 1) * w - w * 0.18; g.block(m, f, a, b, y0, y1, -thick, 0); g.block(STONE, f, a - 0.04, b + 0.04, y1, y1 + 0.09, -thick - 0.04, 0.05); } };
/** The brick side that lies along y = t, facing north or south, from `a` to `b`. */
const face = (a, b, t, north) => (north ? sides([[b, t], [a, t], [a, t - 1], [b, t - 1]])[0] : sides([[a, t], [b, t], [b, t + 1], [a, t + 1]])[0]);
const wall = (m, f, y0, y1, holes = [], d = 0) => g.wall(m, f, -f.long / 2, f.long / 2, y0, y1, d, holes);

// ---------------------------------------------------------------- the gate
/** St. Florian's Gate: a square tower of white limestone with a brick crown on stone brackets, a tiled roof and a copper helmet. */
function gate() {
  const SOUTH = 0, EASTERN = 1, NORTHERN = 2, WESTERN = 3, low = box(-4.75, 4.75, -4.25, 4.4), mid = grow(low, -0.2), top = grow(low, 0.45), P = 0.1;
  // The passage runs through the whole tower. A deeper porch with a flat brick arch carries the balcony over Floriańska Street.
  const back = sides(low), porch = sides(box(-4.75, 4.75, -5.9, -4.25)), tunnel = (u, deep) => ({ u0: u - 1.5, u1: u + 1.5, y0: FOOT, y1: 218.05, rise: 1.9, deep, arch: true, open: true, side: RUBBLE });
  for (const [i, f] of back.entries()) {
    if (i === SOUTH) { wall(RUBBLE, f, FOOT, 220, [tunnel(P, 8.65)]); wall(RUBBLE, f, 220, 223.2, [{ ...hole(f, 0.05, 1.3, 220, 224), y1: 223.2, fill: null, deep: 0.01, open: true }]); }
    else if (i === NORTHERN) wall(RUBBLE, f, FOOT, 223.2, [tunnel(-P, 0.01), hole(f, 0.1, 0.42, 222, 223, { arch: true })]);
    else wall(RUBBLE, f, FOOT, 223.2, i === EASTERN ? [hole(f, -2.6, 0.36, 221.6, 222.5)] : []);
  }
  for (const [i, f] of porch.entries()) if (i !== NORTHERN) {
    const l = f.long / 2;
    if (i === SOUTH) { const arch = { u0: P - 2.2, u1: P + 2.2, y0: FOOT, y1: 218.95, rise: 1.15, deep: 1.65, arch: true, open: true, side: RUBBLE }; for (const e of [-1, 1]) { const q = P + e * 2.2; g.pane(RUBBLE, f, min(q, e * l), max(q, e * l), FOOT, 217.6, 0); const r = [f.at(q, FOOT, 0), f.at(q, FOOT, -1.65), f.at(q, 217.6, -1.65), f.at(q, 217.6, 0)]; s.quad(RUBBLE, ...(e < 0 ? r : r.reverse())); } wall(BRICK, f, 217.6, 219.75, [{ ...arch, y0: 217.6 }]);
      // The bricks of the arch stand on edge.
      for (let k = 0; k < 24; k++) { const at = (t, r) => { const a = PI * (0.17 + 0.66 * t), q = 2.86 + r; return [P - q * cos(a), 216.1 + q * sin(a)]; }, [a, b, c, d] = [at(k / 24, 0), at((k + 0.8) / 24, 0), at((k + 0.8) / 24, 0.5), at(k / 24, 0.5)]; s.quad(k % 2 ? RED : BRICK, f.at(...b, 0.04), f.at(...a, 0.04), f.at(...d, 0.04), f.at(...c, 0.04)); }
      for (const e of [-1, 1]) g.quoins(STONE, f, e, 214, 217.6, 0.04, [0.6, 0.35], 0.42); }
    else { wall(RUBBLE, f, FOOT, 217.6); wall(BRICK, f, 217.6, 219.75); }
  }
  // The street in the passage, and a dark wooden gate folded back on each side.
  s.quad("stone #9d978b", xyz([P - 1.5, -5.9], 214.42), xyz([P + 1.5, -5.9], 214.42), xyz([P + 1.5, 4.4], 214.42), xyz([P - 1.5, 4.4], 214.42));
  { const f = back[NORTHERN]; g.frame(CARVED, f, { u: -P, w: 3, y0: 213.6, y1: 218.05, rise: 1.9 }, 0.32, 0.08, { teeth: 0.18, sill: 0 }); for (const u of [-2.15, 2.15]) { g.block(CARVED, f, u - 0.22, u + 0.22, FOOT, 222, 0, 0.4); s.quad(CARVED, f.at(u - 0.26, 222, 0.46), f.at(u + 0.26, 222, 0.46), f.at(u + 0.26, 222.55, 0), f.at(u - 0.26, 222.55, 0)); } g.pane("stone #a89f8c", f, -1.93, 1.93, 218.6, 221.6, 0.05); }
  // The balcony: a stone floor, and a railing of pierced wheels with the city's arms in the middle.
  const yard = [[-5.75, -5], [-4.95, -6.05], [5.05, -6.05], [5.05, -4.3], [8.3, -4.3], [8.3, -1.3], [4.7, -1.3], [4.7, -4.2], [-4.7, -4.2], [-4.7, -2.6], [-5.75, -2.6]];
  g.lid(CARVED, yard, 220); g.lid(CARVED, yard, 219.72, true); for (const f of sides(yard)) g.pane(CARVED, f, -f.long / 2, f.long / 2, 219.72, 220, 0);
  for (const [i, f] of sides(yard).entries()) if ([0, 1, 2, 3, 10].includes(i)) {
    const l = f.long / 2, n = max(1, round(f.long / 1.15)), w = f.long / n;
    g.block(CARVED, f, -l, l, 220, 220.16, -0.24, 0.05); g.block(CARVED, f, -l, l, 220.95, 221.1, -0.26, 0.07);
    for (let j = 0; j <= n; j++) g.block(CARVED, f, max(-l, -l + j * w - 0.08), min(l, -l + j * w + 0.08), 220.16, 220.95, -0.2, 0.02);
    for (let j = 0; j < n; j++) { const c = -l + (j + 0.5) * w, y = 220.555; for (const d of [0, -0.16]) { const F = d ? { ...f, at: (u, h, v = 0) => f.at(-u, h, d - v) } : f, q = d ? -c : c; g.hoop(CARVED, F, [q, y], [[0.4, 0], [0.31, 0]], 20); for (let k = 0; k < 3; k++) for (let t = 0; t < 5; t++) { const p = (v) => { const a = (k / 3) * 2 * PI + v * 1.5, r = 0.34 * v; return [q + r * cos(a), y + r * sin(a), 0]; }; const [a, b] = [p(t / 5), p((t + 1) / 5)]; s.bar(CARVED, F.at(...a), F.at(...b), 0.075); } }
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.tri(CARVED, ...(a * b > 0 ? [f.at(c + a * (w / 2 - 0.06), y + b * 0.4), f.at(c + a * 0.2, y + b * 0.4), f.at(c + a * (w / 2 - 0.06), y + b * 0.12)].reverse() : [f.at(c + a * (w / 2 - 0.06), y + b * 0.4), f.at(c + a * 0.2, y + b * 0.4), f.at(c + a * (w / 2 - 0.06), y + b * 0.12)])); }
    if (i === 1) { g.slab(CARVED, f, [[-0.55, 219.95], [0.55, 219.95], [0.55, 221.2], [0, 221.35], [-0.55, 221.2]], 0.02, 0.16); g.slab(STONE, f, [[-0.32, 220.25], [0.32, 220.25], [0.32, 220.7], [0.4, 220.7], [0.4, 220.95], [0.2, 220.95], [0.2, 220.8], [0.1, 220.8], [0.1, 221.05], [-0.1, 221.05], [-0.1, 220.8], [-0.2, 220.8], [-0.2, 220.95], [-0.4, 220.95], [-0.4, 220.7], [-0.32, 220.7]], 0.16, 0.22); }
  }
  for (const u of [-3.4, 4.6]) for (const [h, a, b] of [[0.35, 218.6, 219.1], [0.8, 219.05, 219.5], [1.15, 219.45, 219.75]]) if (u < 0) g.block(CARVED, sides(box(-4.75, -4.7, -5.9, -2.6))[3], -0.5, 0.5, a, b, -0.05, h);
  // The chapel's pointed door on the balcony, under a stone course that steps up around it.
  { const f = back[SOUTH], u = 0.05, door = { u, w: 1.3, y0: 220, y1: 224, rise: 1.15 }; g.face(NIGHT, f, g.arched(u, 1.3, 220, 224, 1.15), -0.35); g.pane("paint #3a2a22", f, u - 0.65, u + 0.65, 220, 222.1, -0.3); g.block(CARVED, f, u - 0.7, u + 0.7, 222.1, 222.32, -0.3, 0.05); for (const a of [0, PI / 2]) s.bar(CARVED, f.at(u - 0.5 * cos(a), 223 - 0.5 * sin(a), -0.1), f.at(u + 0.5 * cos(a), 223 + 0.5 * sin(a), -0.1), 0.09);
    for (const [w, d] of [[0.2, 0.12], [0.42, 0.06]]) g.frame(w < 0.3 ? STONE : CARVED, f, door, w, d, { teeth: 0, sill: 0 });
    for (const [a, b, y] of [[-4.75, -1.95, 223.2], [-1.95, -1.05, 224.3], [-1.05, 1.15, 225.1], [1.15, 2.05, 224.3], [2.05, 4.75, 223.2]]) g.block(CARVED, f, a, b, y - 0.16, y + 0.06, -0.1, 0.2);
    for (const [a, y0, y1] of [[-1.95, 223.2, 224.3], [-1.05, 224.3, 225.1], [1.15, 224.3, 225.1], [2.05, 223.2, 224.3]]) g.block(CARVED, f, a - 0.1, a + 0.1, y0 - 0.16, y1 + 0.06, -0.1, 0.2); g.pane(RUBBLE, f, -1.95, 2.05, 223.2, 224.25, 0.02); g.pane(RUBBLE, f, -1.05, 1.15, 224.2, 225, 0.02); }
  for (const i of [EASTERN, NORTHERN, WESTERN]) { const f = back[i], l = f.long / 2; g.mould(CARVED, f, -l, l, [[0, 223], [0.12, 223.05], [0.12, 223.15], [-0.2, 223.35]]); }
  // The white shaft, then brick, then the crown on brackets.
  for (const [i, f] of sides(mid).entries()) {
    const l = f.long / 2, slit = (u) => hole(f, u, 0.34, 232, 233.05, { side: STONE }), holes = [slit(-1.35), slit(1.45)];
    if (i === SOUTH) holes.push(hole(f, 0.05, 0.36, 226.4, 227.15, { side: STONE, arch: true })); if (i === EASTERN) holes.push(hole(f, 0.2, 0.75, 226, 227.8, { arch: true })); if (i === WESTERN) holes.push(hole(f, -0.3, 0.42, 225.6, 226.7, { arch: true }));
    wall(RUBBLE, f, 223.2, 233.1, holes); wall(BRICK, f, 233.1, 236.3);
    for (const u of [-1.35, 1.45]) { for (const e of [-1, 1]) g.block(STONE, f, u + e * 0.27 - 0.1, u + e * 0.27 + 0.1, 231.85, 233.15, 0, 0.04); g.block(STONE, f, u - 0.37, u + 0.37, 233.05, 233.35, 0, 0.05); for (let k = 0; k < 8; k++) { const a = PI * (0.12 + 0.76 * (k / 8)), b = PI * (0.12 + 0.76 * ((k + 0.7) / 8)), q = (v, r) => f.at(u - r * cos(v), 233.05 + r * 0.85 * sin(v), 0.04); s.quad(RED, q(b, 0.5), q(a, 0.5), q(a, 0.85), q(b, 0.85)); } }
    for (const e of [-1, 1]) g.quoins(STONE, f, e, 223.4, 233.1, 0.035, [0.75, 0.45], 0.5);
    brackets(f, -l + 0.55, l - 0.55, 1.12, 236.15, 1.55, 0.6, 0.4);
    // Between the brackets one looks up into the dark openings of the machicolation.
    s.quad(NIGHT, f.at(-l - 0.6, 236.1, 0.62), f.at(-l, 236.1, 0), f.at(l, 236.1, 0), f.at(l + 0.6, 236.1, 0.62));
  }
  for (const c of mid) { const d = [Math.sign(c[0]), Math.sign(c[1])], f = sides(ngon(c, 0.3, 4, (Math.atan2(d[1], d[0]) * 180) / PI))[0]; for (const [e, a, b] of [[0.3, 234.6, 235.2], [0.6, 235.15, 235.7], [0.88, 235.65, 236.15]]) g.block(STONE, f, -0.25, 0.25, a, b, -0.4, e); }
  for (const f of sides(top)) { const l = f.long / 2; g.block(STONE, f, -l, l, 236.05, 236.32, -0.25, 0.04); wall(BRICK, f, 236.3, 237.6, [-2.45, 0, 2.45].map((u) => hole(f, u, 0.52, 236.78, 237.35, { deep: 0.4 }))); g.block(CARVED, f, -l, l, 237.45, 237.6, -0.2, 0.08); }
  // The tiled roof, and the helmet: a wide bulge, a waist, a smaller one, and a needle with a gold ball and a flag.
  const ring = (h, y, k = 1.045) => box(-h * k, h * k, -h + 0.07, h + 0.07).map((p) => xyz(p, y));
  s.skin(OLD, [ring(5.02, 237.52), ring(5.02, 237.62), ring(3.5, 238.75), ring(1.95, 239.95)], { base: true });
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.bar(RIDGE, xyz([x * 5.2, y * 5 + 0.07], 237.68), xyz([x * 2, y * 1.92 + 0.07], 239.95), 0.24, 0.14);
  // Rounded corners, as on the real sheet copper.
  const soft = (h, y) => Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * 2 * PI, q = h / Math.pow(Math.pow(abs(cos(a)), 6) + Math.pow(abs(sin(a)), 6), 1 / 6); return xyz([q * cos(a), q * sin(a) + 0.07], y); });
  s.skin(COPPER, [[2, 239.85], [2.05, 240.05], [1.85, 240.2], [1.98, 240.5], [2.1, 240.85], [2.08, 241.2], [1.9, 241.55], [1.55, 241.8], [1.3, 241.95], [1.3, 242.1], [1.38, 242.3], [1.36, 242.6], [1.15, 243], [0.85, 243.35], [0.6, 243.6], [0.62, 243.75], [0.36, 243.9], [0.27, 244.3], [0.18, 245.1]].map(([h, y]) => soft(h, y)));
  for (const y of [240.1, 241.98]) s.skin(GREEN, [[y < 241 ? 2.1 : 1.36, y], [y < 241 ? 2.1 : 1.36, y + 0.1]].map(([h, z]) => soft(h, z)));
  g.turned(COPPER, 0, 0.07, [[0.18, 245], [0.34, 245.1], [0.34, 245.2], [0.15, 245.32], [0.07, 246.9]], 8); g.turned(GOLD, 0, 0.07, [[0.05, 246.8], [0.24, 246.95], [0.34, 247.2], [0.24, 247.45], [0.05, 247.6]], 12); g.turned(IRON, 0, 0.07, [[0.04, 247.5], [0.02, 248.9]], 5);
  { const F = { at: (u, y, d = 0) => xyz([u, 0.07 + d], y) }; g.slab(GOLD, F, [[0, 248.35], [0.7, 248.4], [0.52, 248.55], [0.7, 248.72], [0, 248.78]], -0.015, 0.015); }
  saint(sides(mid)[SOUTH]); eagle(sides(mid)[NORTHERN]);
  // East of the tower a second, smaller passage for people on foot runs under the end of the balcony.
  const link = box(4.75, 8.3, -4.3, 0.1), a = { u0: -0.15 - 1.05, u1: -0.15 + 1.05, y0: FOOT, y1: 217.6, rise: 1.5, arch: true, open: true, side: BRICK };
  for (const [i, f] of sides(link).entries()) if (i === SOUTH) { wall(BRICK, f, FOOT, 219.72, [{ ...a, deep: 4.4 }]); g.frame(RED, f, { u: -0.15, w: 2.1, y0: 214, y1: 217.6, rise: 1.5 }, 0.3, 0.06, { teeth: 0, sill: 0 }); } else if (i === NORTHERN) { wall(BRICK, f, FOOT, 222.6, [{ ...a, u0: 0.15 - 1.05, u1: 0.15 + 1.05, deep: 0.01 }, hole(f, 0.8, 0.45, 221, 221.8)]); g.frame(RED, f, { u: 0.15, w: 2.1, y0: 213.4, y1: 217.6, rise: 1.5 }, 0.3, 0.06, { teeth: 0, sill: 0 }); }
  g.pane(BRICK, face(4.75, 8.3, -0.5, false), -1.775, 1.775, 220, 222.6, 0); saddle(TILE, 4.72, 8.35, [[-0.85, 222.5], [-0.2, 222.95], [0.35, 222.55]]); s.quad("stone #9d978b", xyz([5.4, -4.3], 214.42), xyz([7.6, -4.3], 214.42), xyz([7.6, 0.1], 214.42), xyz([5.4, 0.1], 214.42));
}
/** The baroque relief of St. Florian pouring water on a burning town, in a carved and painted frame. */
function saint(f) {
  const u = 0.05, y = 230, A = "paint #a85f3c", B = "paint #8b7a5c", SKY = "paint #75818b", ARMOR = "paint #8d7850", SKIN = "paint #c39a7a", CLOAK = "paint #a93a2c";
  const arch = (w, h, top) => [[-w, -h], [w, -h], [w, top], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return [w * cos(a), top + 0.28 * sin(a)]; }), [-w, top]], put = (m, list, a, b) => g.slab(m, f, list.map(([p, q]) => [u + p, y + q]), a, b);
  put(A, arch(1.08, 1.75, 1.5), 0, 0.14); put(SKY, arch(0.88, 1.56, 1.36), 0.14, 0.16);
  for (const e of [-1, 1]) { g.block(A, f, u + e * 0.98 - 0.1, u + e * 0.98 + 0.1, y - 1.75, y + 1.5, 0.1, 0.32); for (let k = 0; k < 6; k++) g.hoop(B, f, [u + e * 1.12, y - 1.5 + k * 0.6], [[0.17, 0.12], [0.06, 0.3]], 8); }
  g.block(A, f, u - 1.08, u + 1.08, y - 1.8, y - 1.6, 0.1, 0.34);
  put(B, [[-1.25, 1.55], [-0.8, 1.65], [0, 1.6], [0.8, 1.65], [1.25, 1.55], [1.1, 1.9], [0.7, 1.95], [0.45, 2.3], [0.18, 2.35], [0, 2.6], [-0.18, 2.35], [-0.45, 2.3], [-0.7, 1.95], [-1.1, 1.9]], 0.04, 0.3); put(B, [[-0.8, -1.8], [-0.45, -2.1], [-0.15, -2.05], [0, -2.3], [0.15, -2.05], [0.45, -2.1], [0.8, -1.8]], 0.04, 0.28);
  // The saint in armor and a red cloak, with a flag in one hand and a pail over a burning house in the other.
  put(CLOAK, [[0.05, -0.9], [0.55, -0.95], [0.6, 0.2], [0.35, 0.75], [0.05, 0.6]], 0.16, 0.24); put(ARMOR, [[-0.3, -1.05], [-0.08, -1.05], [0, -0.35], [0.1, -1.05], [0.32, -1.05], [0.3, 0], [0.32, 0.6], [0.05, 0.72], [-0.25, 0.6], [-0.22, 0]], 0.2, 0.36); put("paint #b39a62", [[-0.32, -0.35], [0.36, -0.35], [0.28, 0.05], [-0.22, 0.05]], 0.3, 0.42); put(SKIN, [[-0.08, 0.7], [0.1, 0.7], [0.14, 0.95], [-0.08, 0.95]], 0.28, 0.42); put(ARMOR, [[-0.15, 0.9], [0.2, 0.9], [0.14, 1.12], [0.02, 1.25], [-0.12, 1.1]], 0.26, 0.42);
  put(ARMOR, [[-0.2, 0.55], [-0.62, 0.12], [-0.55, 0.02], [-0.15, 0.32]], 0.28, 0.4); put(B, [[-0.78, -0.18], [-0.56, -0.12], [-0.52, 0.1], [-0.76, 0.06]], 0.28, 0.42); put("paint #b9c4c6", [[-0.72, -0.15], [-0.62, -0.13], [-0.55, -0.85], [-0.72, -0.85]], 0.2, 0.26); put(CLOAK, [[0.42, -0.1], [0.5, -0.1], [0.82, 1.3], [0.4, 1.42], [0.62, 1.05], [0.3, 0.85], [0.5, 0.55]], 0.24, 0.32); s.bar(B, f.at(u + 0.4, y - 0.9, 0.34), f.at(u + 0.62, y + 1.5, 0.34), 0.05);
  put(B, [[-0.8, -1.55], [-0.35, -1.55], [-0.35, -1.1], [-0.58, -0.85], [-0.8, -1.1]], 0.2, 0.34); put("paint #c8622c", [[-0.72, -0.98], [-0.45, -0.98], [-0.5, -0.7], [-0.58, -0.8], [-0.66, -0.62]], 0.22, 0.3); put("paint #6f6450", [[-0.88, -1.6], [0.88, -1.6], [0.8, -1.2], [0.3, -1.02], [-0.3, -1.05], [-0.8, -1.3]], 0.16, 0.26);
}
/** The stone eagle on the side of the Barbican. */
function eagle(f) {
  const u = 0.1, y = 226.9, put = (m, list, a, b) => { g.slab(m, f, list.map(([p, q]) => [u + p, y + q]), a, b); };
  put("stone #8d8473", [[0, -1.25], [0.75, -0.75], [0.95, 0.2], [0.95, 1], [-0.95, 1], [-0.95, 0.2], [-0.75, -0.75]], 0, 0.08);
  const wing = [[0.1, 0.35], [0.45, 0.72], [0.8, 0.85], [0.86, 0.4], [0.7, 0.45], [0.74, 0.02], [0.55, 0.12], [0.55, -0.3], [0.38, -0.12], [0.32, -0.45], [0.12, -0.25]];
  put("stone #c6bda9", wing, 0.08, 0.2); put("stone #c6bda9", wing.map(([a, b]) => [-a, b]).reverse(), 0.08, 0.2); put("stone #c6bda9", [[-0.16, -0.5], [0.16, -0.5], [0.2, 0.3], [0.08, 0.6], [-0.08, 0.6], [-0.2, 0.3]], 0.08, 0.27); put("stone #c6bda9", [[-0.12, 0.55], [0.1, 0.55], [0.14, 0.78], [0, 0.88], [-0.12, 0.8], [-0.27, 0.7]], 0.08, 0.24); put("stone #c6bda9", [[-0.12, 0.86], [0.12, 0.86], [0.2, 1.02], [0, 0.95], [-0.2, 1.02]], 0.08, 0.2); put("stone #c6bda9", [[-0.1, -0.5], [-0.3, -0.95], [0, -1.08], [0.3, -0.95], [0.1, -0.5]], 0.08, 0.2); for (const e of [-1, 1]) s.bar("stone #c6bda9", f.at(u + e * 0.1, y - 0.4, 0.15), f.at(u + e * 0.42, y - 0.72, 0.15), 0.09);
}
/** What stops people beside the passage. It lies inside the walls of the gate, a hand's width under their surface, and is never seen. */
const pier = (...boxes) => boxes.forEach(([a, b, c, d]) => s.skin(RUBBLE, [FOOT + 1, 217].map((y) => box(a, b, c, d).map((p) => xyz(p, y))), { base: true }));

// ---------------------------------------------------------------- the walls
/** A stretch of wall from `a` to `b`, with its ridge along the axis: rubble, then brick with loopholes, and a wooden gallery under the roof on the town's side. */
function stretch(a, b, { street, park, from = a, to = b }) {
  const S = -1.45, up = -0.65, N = 0.5, FLOOR = 218.85, inner = face(a, b, up, false), north = face(a, b, N, true), stone = face(a, b, S, false), slits = (f, y, skip) => { const n = round(f.long / 2.75), w = f.long / n; return Array.from({ length: n }, (_, i) => hole(f, -f.long / 2 + (i + 0.5) * w, 0.38, y, y + 0.75, { deep: 0.4 })).filter((_, i) => !skip?.(i)); };
  wall(RUBBLE, stone, FOOT, FLOOR); wall(BRICK, inner, FLOOR, 223, slits(inner, 220.1)); wall(RUBBLE, north, FOOT, 219.6); wall(BRICK, north, 219.6, 222.95, slits(north, 220.4));
  // The line between the stone and the brick runs up and down, so patches of each reach into the other.
  let seed = 5; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let f = north, u = -f.long / 2 + 0.3; u < f.long / 2 - 2; u += 1.2 + dice() * 2) { const w = 0.7 + dice() * 1.5; g.pane(dice() < 0.5 ? RUBBLE : BRICK, f, u, u + w, ...(dice() < 0.5 ? [219.6, 219.6 + dice() * 0.7] : [219.1 - dice() * 0.5, 219.6]), 0.025); }
  for (const [x, e] of [[a, 3], [b, 1]]) { const f = sides(box(min(x, x + 1), max(x, x + 1), S, N)); if (e === 1) { const q = sides(box(x - 1, x, S, N))[1]; wall(RUBBLE, q, FOOT, 219.6); wall(BRICK, sides(box(x - 1, x, up, N))[1], 219.6, 222.9); } else { wall(RUBBLE, f[3], FOOT, 219.6); wall(BRICK, sides(box(x, x + 1, up, N))[3], 219.6, 222.9); } }
  saddle(TILE, a, b, [[-3.3, 221.5], [-0.3, 223.42], [0.75, 222.95]]);
  // The gallery: beams through the wall, a floor of planks, posts with braces, and railings.
  const P = (u, t, y) => xyz([u, t], y), out = -2.75; s.quad(BEAM, P(from, out, FLOOR), P(to, out, FLOOR), P(to, up, FLOOR), P(from, up, FLOOR)); s.quad(WOOD, P(from, S, FLOOR - 0.12), P(to, S, FLOOR - 0.12), P(to, out, FLOOR - 0.12), P(from, out, FLOOR - 0.12)); s.bar(BEAM, P(from, out, FLOOR - 0.08), P(to, out, FLOOR - 0.08), 0.16, 0.26); s.bar(BEAM, P(from, out + 0.05, 221.45), P(to, out + 0.05, 221.45), 0.18, 0.2);
  const n = round((to - from) / 3.3), w = (to - from) / n; for (let i = 0; i <= n; i++) { const u = min(to - 0.12, max(from + 0.12, from + i * w)); s.bar(BEAM, P(u, out + 0.05, FLOOR - 0.45), P(u, out + 0.05, 221.4), 0.2); s.bar(WOOD, P(u, S + 0.1, FLOOR - 0.3), P(u, out - 0.18, FLOOR - 0.3), 0.26, 0.3); s.bar(WOOD, P(u, S, FLOOR - 0.95), P(u, out + 0.25, FLOOR - 0.35), 0.17); s.bar(WOOD, P(u, up, 222.6), P(u, out + 0.05, 221.35), 0.14); for (const e of [-1, 1]) { const q = u + e * 0.62; if (q < from || q > to) continue; s.bar(BEAM, P(u, out + 0.05, 220.75), P(q, out + 0.05, 221.4), 0.13); s.bar(BEAM, P(q, out + 0.05, FLOOR), P(u, out + 0.05, FLOOR + 0.62), 0.12); } }
  s.bar(BEAM, P(from, out + 0.02, FLOOR + 1.05), P(to, out + 0.02, FLOOR + 1.05), 0.14, 0.12); for (const h of [0.35, 0.7, 1.22]) s.bar(IRON, P(from, out, FLOOR + h), P(to, out, FLOOR + h), 0.03);
}
function west() {
  stretch(-1.2, 41.6, { from: 0.8, to: 35.6 });
  const P = (u, t, y) => xyz([u, t], y);
  // Stone steps along the wall lead up to the gate's balcony, with an arch under their landing.
  const a = 34.2, b = 38.6, end = 42.1, t0 = -3.45, n = 15, f = face(a, end, t0, false), top = 219.6, mid = (a + end) / 2; for (let i = 0; i < n; i++) { const u0 = a + ((b - a) * i) / n, u1 = a + ((b - a) * (i + 1)) / n, y0 = 214.3 + ((top - 214.3) * i) / n, y1 = 214.3 + ((top - 214.3) * (i + 1)) / n; s.quad(RUBBLE, P(u0, t0, y1), P(u1, t0, y1), P(u1, -1.45, y1), P(u0, -1.45, y1)); s.quad(RUBBLE, P(u0, -1.45, y0), P(u0, t0, y0), P(u0, t0, y1), P(u0, -1.45, y1)); if (u1 <= b - 1.1) g.pane(RUBBLE, f, u0 - mid, u1 - mid, FOOT, y1, 0); else g.pane(RUBBLE, f, u0 - mid, u1 - mid, 218.1, y1, 0); }
  { const u0 = a + ((b - a) * 11) / n; g.wall(RUBBLE, f, u0 - mid, end - mid, FOOT, 218.1, 0, [{ u0: u0 - mid + 0.15, u1: end - mid - 0.5, y0: FOOT, y1: 217.6, rise: 1.5, deep: 1.6, arch: true, open: true, side: RUBBLE, fill: pane(RUBBLE)(f) }]); g.pane(RUBBLE, f, b - mid, end - mid, 218.1, top, 0); s.quad(STONE, P(b, t0, top), P(end, t0, top), P(end, -1.45, top), P(b, -1.45, top)); }
  for (const h of [0.5, 1]) { s.bar(IRON, P(a, t0 + 0.08, 214.5 + h), P(b, t0 + 0.08, top + h), 0.045); s.bar(IRON, P(b, t0 + 0.08, top + h), P(end, t0 + 0.08, top + h), 0.045); } for (let i = 0; i <= 5; i++) { const u = a + ((b - a) * i) / 5, y = 214.4 + ((top - 214.4) * i) / 5; s.bar(IRON, P(u, t0 + 0.08, y), P(u, t0 + 0.08, y + 1.05), 0.045); }
  // At the Joiners' Tower the roof comes down over a wider landing, and wooden stairs lead up to it.
  const c = -3.6, d = 1.4; s.quad(TILE, P(c, -4.7, 221.3), P(d, -4.7, 221.3), P(d, -0.9, 223.1), P(c, -0.9, 223.1)); s.quad(WOOD, P(d, -4.7, 221.18), P(c, -4.7, 221.18), P(c, -0.9, 222.98), P(d, -0.9, 222.98)); s.quad(TILE, P(c, -4.7, 221.18), P(d, -4.7, 221.18), P(d, -4.7, 221.3), P(c, -4.7, 221.3)); s.bar(BEAM, P(c, -4.4, 218.75), P(d, -4.4, 218.75), 0.2, 0.28); s.quad(BEAM, P(c, -4.5, 218.87), P(d, -4.5, 218.87), P(d, -1.4, 218.87), P(c, -1.4, 218.87)); s.quad(WOOD, P(d, -4.5, 218.7), P(c, -4.5, 218.7), P(c, -1.4, 218.7), P(d, -1.4, 218.7));
  for (const u of [c + 0.15, (c + d) / 2, d - 0.15]) { s.bar(BEAM, P(u, -4.4, 218.6), P(u, -4.4, 221.3), 0.2); s.bar(BEAM, P(u, -4.4, 220.6), P(u + 0.55, -4.4, 221.25), 0.12); } for (const h of [0.55, 1.05]) s.bar(BEAM, P(c, -4.42, 218.85 + h), P(d, -4.42, 218.85 + h), 0.1); wall(BRICK, face(c, d, -4.05, false), FOOT, 218.6, [{ ...hole(face(c, d, -4.05, false), -0.6, 2.1, FOOT, 216.9, { arch: true, rise: 1.05, back: "paint #3a2a22", deep: 0.4 }), open: true }]); wall(BRICK, sides(box(c, d, -4.05, -1.4))[1], FOOT, 218.6); wall(BRICK, sides(box(c, d, -4.05, -1.4))[3], FOOT, 218.6);
  for (let i = 0; i < 14; i++) { const y = 214.9 + i * 0.285, u = d + 4.1 - i * 0.29; s.box(BEAM, u, 3.6, 0.32, 1, y, y + 0.06); } for (const t of [-4.1, -3.1]) { s.bar(BEAM, P(d + 4.3, t, 214.6), P(d, t, 218.8), 0.1, 0.26); s.bar(IRON, P(d + 4.3, t, 215.6), P(d, t, 219.85), 0.05); }
}
function east() {
  stretch(-3.6, 47.6, { from: -0.2 });
  // A brick buttress with a stepped top reaches into the street.
  const b = box(-2, 0.4, -4.9, -1.45); for (const f of sides(b)) wall(BRICK, f, FOOT, 219.9); for (const [x, y, h] of [[-4.9, -3.9, 220.4], [-3.9, -2.7, 221.1]]) s.skin(BRICK, [219.8, h].map((z) => box(-2, 0.4, x, y).map((p) => xyz(p, z)))); g.lid(BRICK, b, 219.9); for (const f of sides(b)) g.ledge(STONE, b, [[0, 219.75], [0.08, 219.8], [0.08, 219.9], [0, 219.95]]);
}

// ---------------------------------------------------------------- the towers
/** A tower that is flat toward the town and round toward the enemy. `eave` and `tip` are where the roof starts and ends. */
function round8({ r, south, eave, tip, ball, foot, base = 218.5, windows }) {
  const N = 14, body = [[-r, -south], [r, -south], ...Array.from({ length: N + 1 }, (_, i) => [r * cos((PI * i) / N), r * sin((PI * i) / N)])], crown = eave - 2.15, faces = sides(body), out = grow(body, 0.42).map((p, i) => (i < 2 ? [p[0] + (i ? -0.42 : 0.42), p[1] + 0.42] : i === 2 || i === N + 2 ? [p[0], p[1]] : p));
  const ringed = out.map((p, i) => (i === 0 ? [-r - 0.02, -south - 0.02] : i === 1 ? [r + 0.02, -south - 0.02] : [p[0], p[1]]));
  for (const [i, f] of faces.entries()) {
    const l = f.long / 2, flat = i === 0 || i === 1 || i === faces.length - 1; let holes = [];
    for (const w of windows) if (w.side === i) holes.push(hole(f, w.u ?? 0, w.w ?? 0.5, w.y, w.y + (w.h ?? 1.1), { side: STONE, back: w.back ?? NIGHT, arch: w.arch }));
    wall(RUBBLE, f, FOOT, foot); wall(BRICK, f, foot, crown, holes);
    for (const w of windows) if (w.side === i && w.stone !== false) { const c = w.u ?? 0, a = (w.w ?? 0.5) / 2, h = w.h ?? 1.1; for (const e of [-1, 1]) g.block(STONE, f, min(c + e * a, c + e * (a + 0.24)), max(c + e * a, c + e * (a + 0.24)), w.y - 0.15, w.y + h + 0.15, 0, 0.04); g.block(STONE, f, c - a - 0.24, c + a + 0.24, w.y + h, w.y + h + 0.26, 0, 0.04); g.block(STONE, f, c - a - 0.24, c + a + 0.24, w.y - 0.22, w.y, 0, 0.05); if (w.cross) g.block(NIGHT, f, c - 0.32, c + 0.32, w.y + h * 0.5, w.y + h * 0.5 + 0.18, 0.03, 0.05); }
    for (const y of [crown - 3.7, crown - 8.6]) if (!flat) for (const e of [0, 0.22]) g.block(DEEP, f, -l, l, y + e, y + e + 0.09, -0.05, 0.06);
  }
  for (const [i, e] of [[0, -1], [0, 1], [1, -1], [faces.length - 1, 1]]) g.quoins(STONE, faces[i], e, foot + 0.3, i ? eave - 0.3 : eave - 0.3, 0.04, [0.75, 0.42], 0.62);
  // The crown: straight brick on the flat sides, and on the round one a wall on brackets with blind arches.
  for (const [i, f] of sides(ringed).entries()) {
    const l = f.long / 2, flat = i === 0;
    if (flat) { wall(BRICK, f, crown, eave, [hole(f, 0, 0.62, eave - 1.6, eave - 0.95)]); continue; }
    if (f.long < 0.1) continue;
    const small = i > 1 && i < faces.length - 1; wall(BRICK, f, crown, eave, small ? (i % 3 === 0 ? [hole(f, 0, 0.42, eave - 1, eave - 0.45, { deep: 0.3 })] : [{ ...hole(f, 0, l * 1.35, crown + 0.35, eave - 0.3, { arch: true, deep: 0.12, back: RED, side: BRICK }) }]) : [hole(f, 0, 0.4, eave - 1.2, eave - 0.6, { deep: 0.3 })]);
    if (small) { const q = faces[i]; brackets(q, 0, 0.001, 1, crown + 0.12, 1.15, 0.42, 0.34); } g.block(STONE, f, -l, l, crown - 0.02, crown + 0.2, -0.45, 0.04);
  }
  g.lid(DEEP, ringed, crown, true);
  // The tall tiled roof flares at its foot and ends in a mast with a ball.
  const ring = (k, y, spin = 0) => grow(body, 0.62).map(([x, t]) => { const d = hypot(x, t), even = r + 0.62, q = d + (even - d) * spin; return xyz([(x / d) * q * k, (t / d) * q * k], y); }), H = tip - eave;
  s.skin(TILE, [ring(1, eave - 0.05), ring(0.98, eave + 0.08), ring(0.84, eave + H * 0.085, 0.1), ring(0.7, eave + H * 0.2, 0.35), ring(0.55, eave + H * 0.37, 0.7), ring(0.36, eave + H * 0.6, 1), ring(0.18, eave + H * 0.81, 1), ring(0.05, tip, 1)], { base: true });
  g.turned(GREEN, 0, 0, [[0.3, tip - 0.5], [0.2, tip + 0.15], [0.07, tip + 0.9], [0.05, ball - 0.3]], 8); g.turned("copper #5a4a3c", 0, 0, [[0.05, ball - 0.4], [0.2, ball - 0.25], [0.27, ball], [0.2, ball + 0.22], [0.03, ball + 0.35]], 10);
  return faces;
}
function joiners() {
  round8({ r: 4.05, south: 4.05, eave: 234.55, tip: 245.1, ball: 248.1, foot: 215, windows: [{ side: 0, y: 227.3, w: 0.5, h: 0.75, u: 0.6 }, { side: 0, y: 231.2, w: 0.5, h: 0.6, u: 0.7, stone: false }, { side: 1, y: 226.8, w: 0.4, h: 1.2, cross: true }, { side: 4, y: 228.6, w: 0.32, h: 1.5, cross: true }, { side: 8, y: 228.6, w: 0.32, h: 1.5, cross: true }, { side: 7, y: 225.6, w: 0.55, h: 1.3 }, { side: 5, y: 222.2, w: 0.5, h: 1 }, { side: 12, y: 228.6, w: 0.32, h: 1.5, cross: true }] });
}
function haberdashers() {
  const f = round8({ r: 4.05, south: 3.75, eave: 232.95, tip: 244.4, ball: 247.1, foot: 218.4, windows: [{ side: 0, y: 225.6, w: 0.45, h: 1.1, u: -0.6 }, { side: 1, y: 226.2, w: 0.4, h: 1.3, cross: true }, { side: 5, y: 226.4, w: 0.34, h: 1.5, cross: true }, { side: 9, y: 226.4, w: 0.34, h: 1.5, cross: true }, { side: 13, y: 226.4, w: 0.34, h: 1.5, cross: true }, { side: 3, y: 221.6, w: 0.5, h: 1.2 }] });
  // What is left where the wall once went on: a little brick house with an arched window on a stone foot, and a low stone block under a tiled roof.
  const a = box(4.05, 6.6, -4.9, -2.3); for (const [i, q] of sides(a).entries()) { wall(RUBBLE, q, FOOT, 218); wall(BRICK, q, 218, 220.4, i === 1 || !i ? [hole(q, 0, 0.95, 218.2, 220, { arch: true, back: GLASS })] : []); } s.quad(TILE, xyz([6.8, -5.1], 220.3), xyz([6.8, -2.1], 220.3), xyz([4.05, -2.1], 221.1), xyz([4.05, -5.1], 221.1)); s.tri(BRICK, xyz([4.05, -4.9], 220.4), xyz([6.6, -4.9], 220.4), xyz([4.05, -4.9], 221.05)); s.tri(BRICK, xyz([6.6, -2.3], 220.4), xyz([4.05, -2.3], 220.4), xyz([4.05, -2.3], 221.05));
}
/** The Carpenters' Tower: a stone foot and seven brick sides with blind arches, under a white band and a tiled tent roof. */
function carpenters() {
  const plan = ngon([0, 0], 4.15, 8, 90), body = grow(plan, 0), eave = 231.9; for (const [i, f] of sides(body).entries()) {
    const l = f.long / 2; wall(RUBBLE, f, FOOT, 222.4); wall(BRICK, f, 222.4, 231.1, [hole(f, 0, 0.42, 224.2, 224.9), hole(f, 0, 0.4, 230, 230.6)].concat(i % 2 ? [] : [])); const n = [[-l * 0.45, 0.8], [l * 0.45, 0.8]]; if (l > 1.5) { g.slab(DEEP, f, g.arched(0, 1, 226.6, 229.3, 0.5, 8), 0, 0.02); g.pane(NIGHT, f, -0.2, 0.2, 227, 227.7, 0.04); g.frame(RED, f, { u: 0, w: 1, y0: 226.6, y1: 229.3, rise: 0.5 }, 0.2, 0.06, { teeth: 0, sill: 0 }); }
    g.block("stone #ded8ca", f, -l, l, 231.1, eave, -0.3, 0.08); for (const e of [-1, 1]) g.quoins(STONE, f, e, 222.4, 224.2, 0.04, [0.5, 0.3], 0.45);
    if (i === 1 || i === 7) { const [p, q, c] = [f.at(-l, 224.6, 0.5), f.at(l, 224.6, 0.5), f.at(0, 226, 0)]; s.tri(TILE, p, q, c); }
  }
  s.skin(TILE, [[4.65, eave - 0.06], [4.62, eave + 0.05], [3.6, 233.3], [2.3, 235.2], [1, 237.3], [0.14, 238.7]].map(([r, y]) => ngon([0, 0], r, 8, 90).map((p) => xyz(p, y))), { base: true });
  g.turned(GREEN, 0, 0, [[0.24, 238.4], [0.12, 239], [0.05, 241]], 8); g.turned(GOLD, 0, 0, [[0.05, 240.9], [0.22, 241.1], [0.22, 241.25], [0.04, 241.45]], 8);
  // A low brick wing with a tiled roof stands before it, at the corner of the monastery.
  const low = box(-6.6, -3.6, -4.2, 3); for (const [i, f] of sides(low).entries()) { wall(BRICK, f, FOOT, 219.6); if (i === 3) for (const e of [-1, 1]) g.quoins(STONE, f, e, 213.2, 216.5, 0.05, [0.9, 0.5], 0.5); } s.quad(TILE, xyz([-6.9, 3.2], 219.4), xyz([-6.9, -4.4], 219.4), xyz([-3.6, -4.4], 220.7), xyz([-3.6, 3.2], 220.7));
}
/** The City Arsenal, rebuilt for the Czartoryski Museum: a long brick house whose lower half is the old city wall. */
function arsenal() {
  const main = box(-20.9, 20, -7.1, 7.6), N = 2, y1 = 227.05;
  const lancet = (f, u) => ({ u0: u - 0.6, u1: u + 0.6, y0: 221.2, y1: 223.9, rise: 0.6, deep: 0.35, arch: true, side: DEEP, fill: (_, e) => g.glazing(f, { u, w: 1.2, y0: 221.2, y1: 223.9, rise: 0.6 }, e, { ring: false, cross: 0.9, glass: "glass #3b3f3c", bar: "paint #3f3a34" }) });
  for (const [i, f] of sides(main).entries()) {
    const l = f.long / 2, n = i % 2 ? 0 : 10, at = Array.from({ length: n }, (_, j) => -l + ((j + 0.5) * f.long) / n), foot = (row, y) => Array.from({ length: i % 2 ? 2 : 16 }, (_, j) => hole(f, -l + ((j + 0.5 + row * 0.25) * f.long) / (i % 2 ? 2 : 16), 0.32, y, y + 0.5, { deep: 0.3 })).filter((h) => h.u1 < l - 0.2);
    g.pane("ashlar #8f8879", f, -l, l, FOOT, 213.75, 0.1);
    wall(BRICK, f, FOOT, 220, i === 0 ? [] : [...foot(0, 214.9), ...foot(1, 218.2)], 0.12); s.quad(BRICK, f.at(-l, 220, 0.12), f.at(l, 220, 0.12), f.at(l, 220.05, 0), f.at(-l, 220.05, 0)); g.block(CARVED, f, -l, l, 219.95, 220.12, 0, 0.18);
    wall(BRICK, f, 220, y1 - 1.6, at.map((u) => lancet(f, u))); for (const u of at) { g.frame(RED, f, { u, w: 1.2, y0: 221.2, y1: 223.9, rise: 0.6 }, 0.26, 0.09, { teeth: 0, sill: 0.1 }); if (u + f.long / n / 2 < l - 0.5) { const c = u + f.long / n / 2; g.hoop(STONE, f, [c, 224], [[0.32, 0.03], [0.02, 0.05]], 16); } }
    // Little arches on brackets carry the parapet.
    const q = round(f.long / 0.78), w = f.long / q; for (let j = 0; j < q; j++) { const c = -l + (j + 0.5) * w; g.block(BRICK, f, c - w / 2, c - w / 2 + 0.2, 225, 225.75, 0, 0.3); g.slab(BRICK, f, [[c - w / 2, 226], [c - w / 2, 225.55], [c - w * 0.24, 225.82], [c + w * 0.24, 225.82], [c + w / 2, 225.55], [c + w / 2, 226]].reverse(), 0, 0.3); } g.pane(NIGHT, f, -l, l, 225.35, 225.8, 0.02); wall(BRICK, f, 226, y1, [], 0.32); g.block(BRICK, f, -l - 0.32, l + 0.32, 226.4, 226.55, 0, 0.42); s.quad(BRICK, f.at(-l, 226, 0), f.at(l, 226, 0), f.at(l, 226, 0.32), f.at(-l, 226, 0.32)); crenels(BRICK, { ...f, at: (u, y, d = 0) => f.at(u, y, d + 0.32) }, -l - 0.3, l + 0.3, y1, 227.75, 0.4, 0.95);
  }
  const R = [[-15.6, 0.7], [13.4, 0.7]], E = main, z = 227.35, top = 230.4, p = (c, y) => xyz(c, y); s.quad(LEAD, p(E[0], z), p(E[1], z), p(R[1], top), p(R[0], top)); s.quad(LEAD, p(E[2], z), p(E[3], z), p(R[0], top), p(R[1], top)); s.tri(LEAD, p(E[1], z), p(E[2], z), p(R[1], top)); s.tri(LEAD, p(E[3], z), p(E[0], z), p(R[0], top));
  for (const [x, y] of [[-14.6, -0.6], [-3.8, -1.5]]) { s.skin("copper #7a8f80", [[0.9, 229.8], [0.9, 231]].map(([h, q]) => box(x - h, x + h, y - 0.7, y + 0.7).map((c) => xyz(c, q)))); }
  // A low wing with battlements at each end, one with a stone cross window.
  for (const [a, b, c, d, y, w] of [[-28, -21, 1.5, 7.4, 219.6, true], [20, 26.9, 0.6, 7.3, 219.9, false]]) {
    const plan = box(a, b, c, d); g.lid(LEAD, plan, y - 0.4); for (const [i, f] of sides(plan).entries()) { if ((w && i === 1) || (!w && i === 3)) continue; const l = f.long / 2, win = (w && i === 3) || (!w && i === N) ? [{ ...hole(f, 0.3, 1.5, 215.1, 217.3, { deep: 0.3, back: GLASS, side: CARVED }) }] : []; wall(BRICK, f, FOOT, y, win); g.block(BRICK, f, -l, l, y - 1.1, y - 0.98, 0, 0.09); crenels(BRICK, f, -l, l, y, y + 0.75, 0.4, 1.05); if (win.length) { g.block(CARVED, f, 0.3 - 0.95, 0.3 + 0.95, 217.3, 217.6, 0, 0.12); g.block(CARVED, f, 0.3 - 0.95, 0.3 + 0.95, 214.85, 215.1, 0, 0.14); g.block(CARVED, f, 0.22, 0.38, 215.1, 217.3, -0.28, 0.03); g.block(CARVED, f, -0.45, 1.05, 216.2, 216.36, -0.28, 0.03); for (const e of [-1, 1]) g.block(CARVED, f, 0.3 + e * 0.85 - 0.1, 0.3 + e * 0.85 + 0.1, 215.1, 217.3, 0, 0.08); } for (const e of [-1, 1]) if (i >= 2 || !w) g.quoins(STONE, f, e, 213.3, 216.2, 0.05, [0.85, 0.45], 0.5); }
  }
}

({ gate, west, east, haberdashers, joiners, carpenters, arsenal, "west-pier": () => pier([-4.65, -2.2, -5.8, -4.3], [-4.65, -1.5, -4.2, 4.3]), "east-pier": () => pier([2.4, 4.65, -5.8, -4.3], [1.7, 4.65, -4.2, 4.3], [4.7, 5, -4.2, 0]) })[part]();
// The map's street lies about a hand's width lower than the laser's.
g.lower(G + 0.2); g.place(0, 0, TURN);
let n = 0, high = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 0; i < p.length; i++) { if (!Number.isFinite(p[i])) bad++; if (i % 3 === 1) high = max(high, p[i]); } }
writeFileSync(args.find((a) => a.endsWith(".glb")) ?? `${part}.glb`, g.save()); console.log(`${part}: ${n} triangles, ${high.toFixed(1)} m above the ground (${G.toFixed(1)} m)${bad ? `, ${bad} bad numbers` : ""}`);
