// Wawel Castle in Kraków: three wings around a courtyard with open galleries on two floors of arches and one of slender columns, its towers, and the plain west wing.
// Walls and roofs follow GUGiK's open LoD2 model. That model leaves out the galleries, so their line, the eaves and the tops of the towers come from GUGiK's laser grid (NMPT, 0.5 m).
// The number and rhythm of the arches, piers and windows were counted in openly licensed photos. Heights of the gallery floors are estimated from them, and small details and colors are drawn by eye.
// In meters: x and y are Poland's grid less 566900 and 243400, and heights are above the sea until the end.
//   node site/scripts/art/wawel-castle.mjs [--senators] wawel-castle.glb
import { readFileSync, writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { gothic, ngon, sides } from "./gothic.mjs";
import { groundAt, roofs } from "./lod2.mjs";

const { PI, cos, sin, hypot, max, min, round, floor, abs } = Math, args = process.argv.slice(2), TOWER = args.includes("--senators");
const data = JSON.parse(readFileSync(new URL("wawel.json", import.meta.url), "utf8")).castle, [E0, N0] = data.origin, SPOT = TOWER ? [137.4, -12.5] : [131, 42], ground = groundAt("pl/krakow"), Z = ground(E0 + SPOT[0], N0 + SPOT[1]);
if (args.includes("--at")) { const [lon, lat] = fromGrid(E0 + SPOT[0], N0 + SPOT[1]); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const CREAM = "paint #d9c6a0", PALE = "paint #ece1c9", STONE = "stone #cfc6b3", TRIM = "stone #a99f8c", WHITE = "ashlar #d6d0c2", TILE = "tile #a34a35", COPPER = "copper #6fa28f", GREEN = "copper #58857a", GREY = "lead #838a7e", BRICK = "brick #935a45", WOOD = "paint #3a2a20", GLASS = "glass #39444c", DARK = "paint #2a2c2e", GOLD = "gold #c29a45", FOOT = 216;
const g = gothic(), { s, xyz } = g;
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];

/** A window with stone bars, a frame and a small cornice. `y` is its sill. */
function win(f, u, y, w, h, { lights = 3, hood = true, d = 0, frame = TRIM } = {}) {
  const t = 0.2; g.pane(GLASS, f, u - w / 2, u + w / 2, y, y + h, d + 0.03);
  g.block(frame, f, u - w / 2 - t, u - w / 2, y, y + h, d, d + 0.12); g.block(frame, f, u + w / 2, u + w / 2 + t, y, y + h, d, d + 0.12); g.block(frame, f, u - w / 2 - t, u + w / 2 + t, y + h, y + h + t, d, d + 0.12); g.block(frame, f, u - w / 2 - t - 0.06, u + w / 2 + t + 0.06, y - 0.2, y, d, d + 0.2);
  if (hood) g.block(frame, f, u - w / 2 - t - 0.12, u + w / 2 + t + 0.12, y + h + t + 0.16, y + h + t + 0.36, d, d + 0.28);
  for (let i = 1; i < lights; i++) g.pane(frame, f, u - w / 2 + (w * i) / lights - 0.06, u - w / 2 + (w * i) / lights + 0.06, y, y + h, d + 0.08); if (lights > 1) g.pane(frame, f, u - w / 2, u + w / 2, y + h * 0.62 - 0.06, y + h * 0.62 + 0.06, d + 0.085);
}
/** A mast with a ball. */
const tip = (c, y0, y1, r = 0.3) => g.ball(c, y0, y1, r, y1 + r + 0.7, { flag: 0, foot: 0.12 });

if (TOWER) {
  // The Senators' Tower: a round brick shaft, a gallery that leans out on stone brackets, and a low cone of tiles.
  const c = SPOT, N = 32, R = 7.75; g.lathe("brick #8d5642", c, N, [[R + 0.35, 212], [R + 0.25, 232], [R, 240], [R - 0.05, 262.4]], 0, false); g.lathe(STONE, c, N, [[R + 0.2, 238.8], [R + 0.42, 239], [R + 0.05, 239.5]], 0, false);
  const out = ngon(c, 8.75, N); g.ledge("brick #9a5d47", out, [[0, 263], [0, 265.6], [0.3, 265.8], [0.3, 266.1]]); g.ledge(STONE, out, [[-0.95, 262.3], [0, 262.75], [0.08, 263]]);
  for (const f of sides(out)) { g.block(STONE, f, -0.24, 0.24, 261.2, 262.7, -1, -0.12); g.pane("paint #4b2e25", f, -0.6, -0.28, 262.75, 263.2, 0.03); g.pane(DARK, f, -0.22, 0.22, 264, 264.7, 0.03); }
  g.lathe(TILE, c, 16, [[9.35, 265.9], [9.2, 266.2], [0.35, 274.6]]); g.lathe("lead #6d7072", c, 8, [[0.5, 274.3], [0.2, 275.4]]); tip(c, 275.2, 276.4, 0.28);
  for (const [i, f] of sides(ngon(c, R + 0.03, N)).entries()) for (const [j, y] of [229.5, 235.2, 241.4, 247, 252.4, 257.6].entries()) if ((i + j * 2) % 4 === 0) { g.block(WHITE, f, -0.55, 0.55, y - 0.2, y + 1.75, -0.2, 0.1); g.pane(GLASS, f, -0.33, 0.33, y, y + 1.5, 0.11); g.pane("metal #2f3134", f, -0.03, 0.03, y, y + 1.5, 0.12); }
} else {
  // Roofs and walls. The three towers with copper helmets, the wedge at the northeast and the round tower are drawn apart.
  const mid = (r) => [0, 1].map((k) => r.reduce((t, p) => t + p[k], 0) / r.length), JORDAN = [177.6, 26.6], NW = [87.2, 96.5], NE = [175.2, 94.9], near = (p, c, d) => hypot(p[0] - c[0], p[1] - c[1]) < d;
  // The west wing's eight dormers are small planes with four corners. They are drawn apart too, so the roof under them closes.
  const same = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < 0.02, slope = (r) => (max(...r.map((q) => q[2])) - min(...r.map((q) => q[2]))) / 4.5, dormers = data.west.roofs.filter((r) => r.length < 6 && hypot(max(...r.map((q) => q[0])) - min(...r.map((q) => q[0])), max(...r.map((q) => q[1])) - min(...r.map((q) => q[1]))) < 6.6 && slope(r) < 0.8);
  const west = data.west.roofs.filter((r) => !dormers.includes(r)).map((r) => r.filter((p) => !dormers.some((d) => d.some((q) => same(p, q)))));
  const all = roofs([...data.main.roofs, ...west].filter((r) => { const m = mid(r); return !near(m, JORDAN, 5.6) && !(m[0] > 179 && m[1] > 84); })), court = ([x, y]) => x > 102 && x < 161.2 && y > 2.5 && y < 80.5 && !(y < 53 && x < 124 - (y - 7) * 0.47), hen = ([x, y]) => x > 173 && y > 61 && y < 90;
  const westWing = ([x, y]) => x < 128.5 && y < 53;
  all.draw(s, { foot: FOOT, roof: (p) => { const m = mid(p.r); return hen([m[0] - 2, m[1]]) || (m[0] > 174 && m[1] > 60) ? GREY : p.r.length && max(...p.r.map((q) => q[2])) - p.low < 0.15 && m[0] > 120 && m[1] < 8 && m[0] < 129 ? "lead #6a6f70" : TILE; }, trim: "stone #b8ad98", short: 2, wall: (m, p, out, drop) => (drop < 1.3 ? TILE : hen(m) ? WHITE : court([m[0] + out[0], m[1] + out[1]]) ? PALE : CREAM), eave: (m, p, out) => (court([m[0] + out[0], m[1] + out[1]]) && !westWing(m) ? 0 : 0.5) });
  const top = (x, y) => all.on(x, y);

  // The galleries. Each run goes clockwise around the courtyard, along the columns, and `back` is the wall behind it.
  const YARD = 228.3, ONE = 235, TWO = 240.9, BEAM = 249.3, col = [[107.9, 53.4], [108.7, 73.3], [151.8, 72], [156.2, 13.9], [128.4, 7.6]], back = [[104.4, 52.3], [102.8, 80.1], [155.7, 77.1], [160.7, 11], [128.3, 2.9]], eaves = [[106.9, 52.2], [109.7, 72.3], [150.7, 71], [155.1, 14.9], [128.3, 8.6]];
  const A = "arch", RUNS = [[["end", 3.6], ...Array(3).fill(A), ["pier", 0.9]], [["pier", 0.9], ...Array(6).fill(A), ["pier", 3.4], ...Array(4).fill(A), ["pier", 1.3]], [["pier", 1.9], ...Array(3).fill(A), ["pier", 3.4], ...Array(5).fill(A), ["pier", 3.4], ...Array(4).fill(A), ["pier", 2.2]], [["pier", 1], ...Array(3).fill(A), ["pier", 3.7], ...Array(3).fill(A), ["pier", 0.5]]];
  const column = (p, y0, y1, r, m = STONE) => { const h = y1 - y0; g.square(m, ...p, [[r * 1.5, y0], [r * 1.5, y0 + 0.22]]); g.turned(m, ...p, [[r * 1.35, y0 + 0.22], [r * 1.35, y0 + 0.32], [r, y0 + 0.45], [r * 0.9, y0 + h - 0.62], [r * 1.12, y0 + h - 0.55], [r * 0.95, y0 + h - 0.5], [r * 1.45, y0 + h - 0.2]], 10); g.square(m, ...p, [[r * 1.6, y0 + h - 0.2], [r * 1.6, y1]]); };
  const spot = (f, u, d = 0) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; };
  for (const [i, plan] of RUNS.entries()) {
    const f = side(col[i], col[i + 1]), b = side(back[i], back[i + 1]), solid = plan.reduce((t, q) => t + (q === A ? 0 : q[1]), 0), bays = plan.filter((q) => q === A).length, W = (f.long - solid) / bays, across = (u) => { const p = spot(f, u), o = b.mid, t = b.at(1, 0), v = b.at(0, 0); return (p[0] - o[0]) * (t[0] - v[0]) + (p[1] - o[1]) * -(t[2] - v[2]); };
    let u = -f.long / 2, n = 0; const posts = new Set();
    for (const q of plan) {
      const w = q === A ? W : q[1], v = u + w;
      if (q !== A) { g.wall(PALE, f, u, v, YARD - 1.5, TWO, 0, []); for (const [e, y0, y1] of w > 1.2 ? [[u, 0, 0], [v, 0, 0]] : []) { void [y0, y1]; const [a, c] = e === u ? [u, u + 0.7] : [v - 0.7, v]; for (let y = YARD, k = 0; y < TWO - 0.8; y += 0.62, k++) if ((k * 7 + n) % 5 < 3) g.block(WHITE, f, e === u ? a : a + (k % 2) * 0.25, e === u ? c - (k % 2) * 0.25 : c, y, y + 0.6, 0, 0.03); } if (w > 2) { posts.add(u + 0.12); posts.add(v - 0.12); } }
      else {
        const c = u + w / 2, r = (w - 0.46) / 2;
        for (const [spring, next] of [[ONE - 0.72 - r, ONE], [TWO - 0.62 - r, TWO]]) {
          g.wall(PALE, f, u, v, spring, next, 0, [{ u0: c - r, u1: c + r, y0: spring, y1: spring + r, deep: 0.55, arch: true, open: true, side: STONE }]); s.quad(STONE, f.at(u, spring, -0.55), f.at(u + 0.23, spring, -0.55), f.at(u + 0.23, spring, 0), f.at(u, spring, 0)); s.quad(STONE, f.at(v - 0.23, spring, -0.55), f.at(v, spring, -0.55), f.at(v, spring, 0), f.at(v - 0.23, spring, 0));
          // A molded stone ring around each arch.
          g.hoop(STONE, f, [c, spring], [[r + 0.17, 0.02], [r + 0.17, 0.07], [r, 0.07]], 20, 0, 0.5);
        }
        posts.add(u); posts.add(v);
        column(spot(f, u, -0.27), YARD - 0.1, ONE - 0.72 - r, 0.33, n % 3 === 1 ? "stone #c7b48e" : STONE); column(spot(f, v, -0.27), YARD - 0.1, ONE - 0.72 - r, 0.33, n % 3 === 0 ? "stone #c7b48e" : STONE);
        column(spot(f, u, -0.27), ONE + 1.2, TWO - 0.62 - r, 0.24); column(spot(f, v, -0.27), ONE + 1.2, TWO - 0.62 - r, 0.24);
        // Windows and doors behind the gallery. The top floor has the richest ones.
        const e = across(c), door = (y, h = 2.7) => { g.block(TRIM, b, e - 0.85, e + 0.85, y, y + h + 0.25, 0, 0.14); g.block(TRIM, b, e - 1.05, e + 1.05, y + h + 0.45, y + h + 0.68, 0, 0.3); g.pane("paint #40312a", b, e - 0.6, e + 0.6, y, y + h, 0.15); };
        if (n % 4 === 2) door(TWO); else win(b, e, TWO + 1.1, 1.7, 2.5); if (n % 4 === 1) door(ONE); else win(b, e, ONE + 1, n % 2 ? 1.5 : 2.3, 2.5, { lights: n % 2 ? 2 : 4 }); if (n % 5 === 3) door(YARD + 0.3, 2.6); else win(b, e, YARD + 1.5, 1.4, 1.9, { lights: 2 });
        if (n % 2 === 0) g.pane(DARK, b, e - W / 2 - 0.22, e - W / 2 + 0.22, 248.1, 248.65, 0.04);
        n++;
      }
      u = v;
    }
    // Upper columns, balustrades and moldings.
    for (const p of [...posts, -f.long / 2 + 0.3, f.long / 2 - 0.3].sort((a, c) => a - c)) {
      const at = spot(f, p, -0.27); if (abs(p) < f.long / 2 - 0.5) g.square(STONE, ...at, [[0.24, ONE], [0.24, ONE + 1.05], [0.3, ONE + 1.1], [0.3, ONE + 1.2]]);
      g.square(STONE, ...at, [[0.25, TWO], [0.25, TWO + 1.05], [0.31, TWO + 1.1], [0.31, TWO + 1.2]]);
      const y = TWO + 1.2, m = round(p * 3) % 3 ? STONE : "stone #c7b48e"; g.turned(m, ...at, [[0.27, y], [0.27, y + 0.12], [0.19, y + 0.24], [0.185, y + 2.55], [0.27, y + 2.62], [0.27, y + 2.76], [0.185, y + 2.85], [0.165, BEAM - 1.45], [0.2, BEAM - 1.4], [0.17, BEAM - 1.33], [0.27, BEAM - 1.12]], 9); g.square(m, ...at, [[0.29, BEAM - 1.12], [0.29, BEAM - 0.98]]); g.turned(m, ...at, [[0.14, BEAM - 0.98], [0.23, BEAM - 0.72], [0.23, BEAM - 0.55], [0.12, BEAM - 0.36], [0.2, BEAM - 0.2], [0.2, BEAM]], 9);
      if (p === posts.values().next().value) continue; s.bar("metal #3a3a3a", f.at(p, y + 2.7, -0.27), b.at(across(p), y + 2.7, 0), 0.06);
    }
    { let w = -f.long / 2; for (const q of plan) { const v = w + (q === A ? W : q[1]); if (q === A) for (let j = 1; j < 9; j++) g.turned(STONE, ...spot(f, w + ((v - w) * j) / 9, -0.27), [[0.07, ONE + 0.22], [0.13, ONE + 0.45], [0.06, ONE + 0.62], [0.12, ONE + 0.8], [0.06, ONE + 0.92]], 4); if (q === A) { g.block(STONE, f, w, v, ONE + 0.92, ONE + 1.1, -0.42, -0.12); g.block(STONE, f, w, v, ONE, ONE + 0.22, -0.42, -0.05); } w = v; } }
    const N = round(f.long / 0.44); for (let j = 0; j < N; j++) g.turned(STONE, ...spot(f, -f.long / 2 + ((j + 0.5) * f.long) / N, -0.27), [[0.07, TWO + 0.22], [0.13, TWO + 0.45], [0.06, TWO + 0.62], [0.12, TWO + 0.8], [0.06, TWO + 0.92]], 4);
    g.block(STONE, f, -f.long / 2, f.long / 2, TWO + 0.92, TWO + 1.1, -0.42, -0.12); g.block(STONE, f, -f.long / 2, f.long / 2, TWO, TWO + 0.22, -0.42, -0.05); g.mould(STONE, f, -f.long / 2, f.long / 2, [[0, TWO - 0.22], [0.16, TWO - 0.08], [0.16, TWO + 0.02], [-0.42, TWO + 0.02]]); g.mould(STONE, f, -f.long / 2, f.long / 2, [[0, ONE - 0.2], [0.13, ONE - 0.08], [0.13, ONE + 0.02], [-0.42, ONE + 0.02]]);
    // Floors, ceilings, the wooden eaves and the roof over it all.
    const quad = (m, p, q, y, down) => { const v = [p[i], p[i + 1], q[i + 1], q[i]].map((c) => xyz(c, y)); s.quad(m, ...(down ? v : [...v].reverse())); };
    for (const y of [ONE, TWO]) { quad(PALE, col, back, y - 0.35, true); quad("stone #b5ab98", col, back, y + 0.02, false); } quad(WOOD, eaves, back, BEAM + 0.32, true); g.block(WOOD, f, -f.long / 2 - 0.3, f.long / 2 + 0.3, BEAM, BEAM + 0.32, -0.45, -0.1);
    const h = side(eaves[i], eaves[i + 1]), K = 10, up = (t) => { const p = back[i].map((v, k) => v + (back[i + 1][k] - v) * t), o = b.out; return { e: eaves[i].map((v, k) => v + (eaves[i + 1][k] - v) * t), b: [p[0] - o[0] * 0.05, p[1] - o[1] * 0.05], h: top(p[0] - o[0] * 0.3, p[1] - o[1] * 0.3) ?? 254 }; }, tops = Array.from({ length: K + 1 }, (_, j) => up(max(0.004, min(0.996, j / K))));
    g.row(WOOD, h, -h.long / 2, h.long / 2, 0.8, 0.16, BEAM + 0.3, BEAM + 0.62, -1.1, -0.06); g.block("lead #6f7a76", h, -h.long / 2, h.long / 2, 250, 250.16, -0.1, 0.1);
    for (let j = 0; j < K; j++) { const p = tops[j], q = tops[j + 1]; s.quad(TILE, xyz(q.e, 250.12), xyz(p.e, 250.12), xyz(p.b, p.h), xyz(q.b, q.h)); s.quad(TILE, xyz(p.e, 249.62), xyz(q.e, 249.62), xyz(q.e, 250.12), xyz(p.e, 250.12)); }
    // The painted frieze of heads in round frames, on the east and south walls.
    if (i > 1) { const from = i === 2 ? -b.long * 0.12 : -b.long / 2 + 0.5, to = b.long / 2 - (i === 2 ? 5.6 : 0.4); g.pane("paint #b89a78", b, from, to, 246.5, 249.4, 0.02); for (const y of [246.5, 247.35, 249.2]) g.pane("paint #a0614a", b, from, to, y, y + 0.14, 0.03); const m = round((to - from) / 2); for (let j = 0; j < m; j++) { const e = from + ((j + 0.5) * (to - from)) / m; if (j % 2) g.pane("paint #6f8478", b, e - 0.7, e + 0.7, 247.6, 249.05, 0.035); else { g.hoop("paint #8d5a45", b, [e, 248.3], [[0.78, 0.04], [0.6, 0.04]], 14); g.hoop("paint #5d7f78", b, [e, 248.3], [[0.6, 0.04], [0.02, 0.04]], 14); g.hoop("paint #d9c3a0", b, [e, 248.3], [[0.27, 0.05], [0.02, 0.05]], 8); } g.pane(j % 2 ? "paint #c7a77e" : "paint #7d8f7f", b, e - 0.8, e + 0.8, 246.72, 247.28, 0.035); } }
    // A stair climbs along the wall behind the arches.
    if (i === 1 || i === 2) for (const [e, d] of i === 1 ? [[-7, 1], [13, -1]] : [[0, 1]]) { g.slab("stone #c3baa6", b, d > 0 ? [[e - 4, YARD - 0.5], [e + 4, YARD - 0.5], [e + 4, YARD + 0.8], [e - 2.6, 232.6], [e - 4, 232.6]] : [[e - 4, YARD - 0.5], [e + 4, YARD - 0.5], [e + 4, 232.6], [e + 2.6, 232.6], [e - 4, YARD + 0.8]], 1.5, 1.75); }
  }
  // The south end of the northwest gallery: an arch and balconies above the gate.
  { const f = side(back[0], [107.9, 53.4]); for (const [y0, y1] of [[YARD, ONE - 0.8], [ONE + 0.1, TWO - 0.8]]) { g.frame(STONE, f, { u: 0.2, w: 2, y0, y1, rise: 1 }, 0.18, 0.08, { teeth: 0, sill: 0 }); } g.wall(PALE, f, -f.long / 2, f.long / 2, YARD - 1.5, TWO, 0, [YARD, ONE].map((y) => ({ u0: -0.8, u1: 1.2, y0: y + 0.02, y1: (y === YARD ? ONE : TWO) - 0.8, deep: 0.5, arch: true, side: STONE }))); for (const y of [ONE, TWO]) { g.block(STONE, f, -1.5, 1.7, y - 0.2, y, 0, 0.9); g.block(STONE, f, -1.5, 1.7, y + 0.9, y + 1.05, 0.7, 0.9); for (let u = -1.4; u < 1.7; u += 0.42) g.turned(STONE, ...spot(f, u, 0.8), [[0.06, y], [0.12, y + 0.35], [0.05, y + 0.9]], 4); } }
  // The white crest on the wall behind the south gallery.
  { const f = side([129.6, 0.5], [160.4, 7.5]); g.block(PALE, f, -f.long / 2, f.long / 2, 255.6, 257.3, -0.55, 0.05); g.block(STONE, f, -f.long / 2, f.long / 2, 257.3, 257.5, -0.65, 0.15); for (let u = -f.long / 2 + 0.7; u < f.long / 2; u += 1.75) { g.block(STONE, f, u - 0.3, u + 0.3, 257.5, 258.1, -0.45, -0.05); const p = spot(f, u, -0.25); g.turned(STONE, ...p, [[0.12, 258.1], [0.24, 258.35], [0.1, 258.6], [0.02, 258.95]], 6); g.block(STONE, f, u + 0.45, u + 1.3, 257.5, 257.85, -0.4, -0.1); } }

  // Windows on the outer walls: [side from, to, [meters from the left end], rows, width, height].
  const row = (a, b, us, rows, w = 1.9, h = 2.9, more = {}) => { const f = side(a, b); for (const u of us) for (const y of rows) win(f, u - f.long / 2, y, w, h, more); return f; };
  const m = data.main.foot[0], t = data.west.foot[0], attic = (f, y, gap = 2.6) => { for (let u = -f.long / 2 + 1.6; u < f.long / 2 - 0.8; u += gap) g.pane(DARK, f, u - 0.25, u + 0.25, y, y + 0.5, 0.03); };
  { const f = row(m[3], m[4], [3.2, 6.9, 10.6, 16.5], [242, 235.2]), e = f.long; row(m[3], m[4], [22.2, 25.9], [242.1, 235, 229.4], 1.8, 2.2); row(m[3], m[4], [2.2, 9, 16.8], [229.2], 1.5, 1.8, { hood: false }); attic(f, 248.6); g.block("lead #6f7a76", f, -e / 2, -e / 2 + 0.16, FOOT, 251, 0, 0.16); row(m[4], m[5], [3, 6.4], [235.6, 229.3], 1.5, 2.4); }
  for (const [a, b] of [[m[1], m[2]], [m[2], m[3]]]) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / 5), f = row(a, b, Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n), [242, 235.2]); attic(f, 248.6); row(a, b, Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n), [228.6], 1.5, 1.9, { hood: false }); }
  { const f = row(m[86], m[89], [6.2, 14.2, 21.4, 27.6], [242.8, 235.4, 228]); attic(f, 249.3); row(m[86], m[89], [2.4, 10.4, 24.6], [238.7], 0.6, 0.8, { lights: 1, hood: false }); }
  { const f = row(m[68], m[69], [], []); void f; row([164.3, 3.4], [179.3, 4.5], [2.6, 7.4, 12.2], [243, 235.8, 228.8]); row(m[65], m[66], [1.6], [243, 235.8], 1.1, 2, { lights: 2 }); row(m[72], m[73], [2.6], [243, 235.8, 229]); }
  // The plain west wing: to the courtyard it has three rows in the rhythm of the photo.
  { const f = side(t[42], t[44]), x = [1.2, 3.5, 9.6, 15, 20.3, 26.6, 34, 40.2]; void f; const a = [124.3, 7], b = [104.8, 47]; for (const [i, u] of x.entries()) { const w = i === 2 ? 2.4 : i < 2 ? 0.9 : 1.6; row(a, b, [u], [239.2, 234.4], w, 2.1, { lights: i < 2 ? 2 : 3 }); if (i !== 3 && i !== 7) row(a, b, [u], [229.8], w, 1.8, { lights: 2 }); } const q = side(a, b); for (const [u, w] of [[-5.8, 1], [18.9, 1.3]]) { g.frame(TRIM, q, { u, w: w * 2, y0: YARD - 0.3, y1: 231.8, rise: w }, 0.3, 0.14, { teeth: 0.05, sill: 0 }); g.face("paint #37302b", q, g.arched(u, w * 2, YARD - 0.3, 231.8, w), 0.04); }
    // Ivy climbs on both sides of the middle windows.
    for (const [c, w, h] of [[-4.6, 1.5, 9.6], [2.3, 1.6, 9.2], [-1.2, 2.6, 2.6]]) for (let k = 0; k < 130; k++) { const u = c + sin(k * 2.4) * w * 0.62, y = YARD + ((k + 0.6) / 130) * h, r = 0.27 + 0.1 * sin(k * 5); g.hoop(k % 3 ? "paint #37552d" : "paint #44663a", q, [u, y], [[r, 0.04], [r * 0.55, 0.22 + 0.05 * (k % 3)], [0.02, 0.27 + 0.05 * (k % 3)]], 6); } }
  const auto = (a, b, rows, gap, w, h, more) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / gap); if (n) row(a, b, Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n), rows, w, h, more); };
  for (const [i, j] of [[13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [20, 21], [21, 23], [23, 25], [25, 31]]) auto(t[i], t[j], [238.8, 234, 229.6], 4.3, 1.3, 1.9, { lights: 2 });
  auto(m[16], m[20], [243, 236.5], 5, 1.3, 2.1, { lights: 2 }); auto(m[10], m[11], [243], 2, 0.9, 1.5, { lights: 1 }); auto(m[60], m[61], [251.5, 244.5], 5.5, 1.3, 2.4, { lights: 2 });

  // Three towers with copper helmets like ribbed bells.
  const tower = (c, r, eave, peak, turn, rows, low = CREAM) => {
    const plan = ngon(c, r, 8, turn), H = peak - eave; g.lathe(low, c, 8, [[r + 0.5, FOOT], [r + 0.4, 226], [r, 229]], turn, false); g.lathe(CREAM, c, 8, [[r, 229], [r, eave]], turn, false);
    for (const y of [...rows.slice(1).map((v) => v + 4.6), eave - 3.6]) g.ledge(TRIM, plan, [[0, y - 0.2], [0.18, y - 0.05], [0.18, y + 0.05], [0, y + 0.2]]); g.ledge(TRIM, plan, [[0, eave - 0.6], [0.25, eave - 0.4], [0.3, eave - 0.15], [0.7, eave]]);
    for (const f of sides(plan)) { const p = spot(f, 0, 1); if (top(...p) > rows[0] || court(p)) continue; win(f, 0, eave - 2.8, 1.1, 1.3, { lights: 2, hood: false }); for (const y of rows) win(f, 0, y, 1.35, 2.5, { lights: 2 }); }
    const at = (q, h) => [r * q, eave + H * h]; g.lathe(GREEN, c, 8, [at(1.14, 0), at(1.16, 0.03), at(1, 0.08), at(0.84, 0.16), at(0.74, 0.28), at(0.72, 0.34)], turn, false);
    g.lathe(COPPER, c, 8, [at(0.72, 0.33), at(0.72, 0.44)], turn, false); for (const f of sides(ngon(c, r * 0.72, 8, turn))) for (const u of [-0.3, 0.3]) g.pane("copper #4d766c", f, u * r * 0.55 - 0.35, u * r * 0.55 + 0.35, eave + H * 0.345, eave + H * 0.43, 0.03);
    g.lathe(GREEN, c, 8, [at(0.72, 0.43), at(0.93, 0.51), at(0.95, 0.54), at(0.78, 0.57)], turn, false);
    // The bell bulges out between sixteen grooves.
    const steps = [[0.72, 0.56], [0.86, 0.62], [0.9, 0.7], [0.85, 0.79], [0.7, 0.88], [0.42, 0.95], [0.12, 0.985]], ring = ([q, h]) => Array.from({ length: 32 }, (_, i) => { const a = (i * PI) / 16, k = i % 2 ? 1 : 0.93; return [c[0] + r * q * k * cos(a), eave + H * h, -(c[1] + r * q * k * sin(a))]; }); s.skin(COPPER, steps.map(ring)); g.lathe(GREEN, c, 8, [at(0.13, 0.97), at(0.16, 1), at(0.05, 1.03)]); tip(c, peak + 0.2, peak + 0.9, 0.26);
  };
  tower(NW, 5.05, 251.4, 263.4, 22.5 - 3, [243.3, 236, 229.8]); tower(NE, 5.05, 250.9, 261.7, 22.5 - 3, [242.8, 235.4, 228.6], WHITE); tower(JORDAN, 5.15, 254.6, 265.4, -8, [245.5, 238], WHITE);

  // The Hen's Foot: a white Gothic pavilion with an open loggia under its roof, and a wedge on tall arches beside it.
  { const f = side([185.5, 69.2], [182.5, 83.2]), l = f.long / 2, e = top(...spot(f, 0, -0.5)) ?? 247, y = e - 3.6; g.block("paint #2b2320", f, -l + 0.2, l - 0.2, y, e - 0.5, -0.2, 0.06); for (let i = 0; i <= 5; i++) { const u = -l + 0.3 + (i * (2 * l - 0.6)) / 5; g.block(STONE, f, u - 0.17, u + 0.17, y, e - 0.4, 0, 0.32); } g.block(STONE, f, -l, l, y - 0.45, y, 0, 0.45); g.block(STONE, f, -l, l, e - 0.55, e - 0.15, 0, 0.5); g.block(STONE, f, -l, l, y + 0.75, y + 0.9, 0.1, 0.3);
    for (const [u, v, w, h] of [[-3.4, y - 3.4, 1.5, 1.7], [-3.9, y - 8.4, 1.1, 1.7], [-1.4, y - 8.4, 1.1, 1.7], [4, y - 11.2, 1.3, 2.4], [-3.2, y - 13, 1.1, 2.4]]) win(f, u, v, w, h, { lights: 2, hood: false, frame: STONE }); g.frame(STONE, f, { u: 3.9, w: 1.3, y0: y - 5.2, y1: y - 1.9, rise: 0.75 }, 0.2, 0.12, { teeth: 0 }); g.face(GLASS, f, g.arched(3.9, 1.3, y - 5.2, y - 1.9, 0.75), 0.03); for (const v of [y - 6, y - 9.8, y - 14]) g.mould(STONE, f, -l, l, [[0, v - 0.2], [0.22, v], [0, v + 0.2]]); for (const u of [-l + 0.6, 0.9, l - 0.7]) g.buttress(WHITE, WHITE, f, u, 1.15, FOOT, [[y - 9, 1.6], [y - 2.2, 1.2]]);
    const b = side(m[89], m[93]); win(b, 1.5, 238, 1, 1.8, { lights: 2, hood: false }); win(b, 1.5, 231.5, 1, 1.8, { lights: 2, hood: false }); for (const c of [[177.8, 78.6], [178.6, 74.4], [178.2, 80.6]]) g.turned("paint #d9d0bc", ...c, [[0.45, 248], [0.42, 256.4], [0.6, 256.6], [0.6, 257], [0.35, 257.3]], 10); }
  { const p = [[182.4, 83.6], [189.9, 93.4], [189.7, 96.2], [187, 97.7], [179.4, 88.8]], list = sides(p), E = 243.2, [a, b, c, d] = list; const L = a.long / 2; g.wall(CREAM, a, -L, L, FOOT, E, 0, [[-4.4, -2.2], [-1.2, 1], [2, 4.2]].map(([u0, u1]) => ({ u0, u1, y0: FOOT, y1: 236.4, deep: 1.7, arch: true, fill: (h, q) => g.pane("paint #c9b58f", a, h.u0, h.u1, FOOT, 236.4, q) }))); for (const f of [b, c, d]) g.wall(CREAM, f, -f.long / 2, f.long / 2, FOOT, E, 0, []);
    for (const [f, us] of [[a, [-4.2, -0.6, 3.4]], [b, [0]], [c, [0]], [d, [-3, 1]]]) for (const u of us) win(f, u, 239, 0.9, 1.4, { lights: 1, hood: false }); g.buttress(WHITE, WHITE, b, 0, 2.6, FOOT, [[235.6, 2.6]]); g.ledge(TRIM, p, [[0, E - 0.5], [0.4, E - 0.1], [0.45, E]]); const o = p.map(([x, y]) => [x + (x - 184.6) * 0.07, y + (y - 91) * 0.07]), r0 = [183.4, 88.4, 245.6], r1 = [186.6, 93.4, 246.2]; const v = (q) => xyz(q, E), w = (q) => xyz(q, q[2]); s.quad(GREY, v(o[0]), v(o[1]), w(r1), w(r0)); s.tri(GREY, v(o[1]), v(o[2]), w(r1)); s.tri(GREY, v(o[2]), v(o[3]), w(r1)); s.quad(GREY, v(o[3]), v(o[4]), w(r0), w(r1)); s.tri(GREY, v(o[4]), v(o[0]), w(r0)); tip(r1.slice(0, 2), 246.1, 247.6, 0.2); }

  // White chimneys with small gables, seen by the laser, brick ones on the west wing, and hatches in the roofs.
  for (const c of data.chimneys) { const y = (top(...c) ?? 258) - 3, f = side([c[0] - 0.55, c[1] - 1.7], [c[0] + 0.55, c[1] - 1.7]); void f; const p = [[c[0] - 0.55, c[1] - 1.6], [c[0] + 0.55, c[1] - 1.6], [c[0] + 0.55, c[1] + 1.6], [c[0] - 0.55, c[1] + 1.6]]; const q = c[0] > 160 ? p.map(([x, z]) => [c[0] + (z - c[1]), c[1] - (x - c[0])]) : p; s.skin("paint #ded5c2", [xyz, xyz].map((_, k) => q.map((v) => xyz(v, [y, 264.4][k])))); g.ledge("paint #ded5c2", q, [[0, 263.7], [0.18, 263.9], [0.18, 264.3], [0, 264.5]]); const f2 = sides(q); const long = f2.filter((v) => v.long > 2), short = f2.filter((v) => v.long < 2); for (const v of short) s.tri("paint #ded5c2", v.at(-0.6, 264.4, 0.05), v.at(0.6, 264.4, 0.05), v.at(0, 265.2, 0.05)); for (const v of long) { s.quad(TILE, v.at(-1.65, 264.4, 0.1), v.at(1.65, 264.4, 0.1), v.at(1.65, 265.2, -0.55), v.at(-1.65, 265.2, -0.55)); for (const u of [-1, 0, 1]) g.pane(DARK, v, u - 0.2, u + 0.2, 262.9, 263.5, 0.03); } }
  for (const c of [[100, 27.5], [107, 13], [112.6, 1.6], [93, 41.5]]) { const h = top(...c) ?? 250; g.square("brick #935a45", ...c, [[0.7, h - 2], [0.7, h + 1.9], [0.85, h + 1.95], [0.85, h + 2.2], [0.5, h + 2.4]], 28); }
  // A dormer has a wooden front with a window, wooden cheeks and a flat slope of tiles.
  // The courtyard side has four in the photos and the laser grid, but three in LoD2, so one is copied to its place.
  for (const r of [...dormers, data.west.roofs[0].map(([x, y, h]) => [x + 4.85, y - 9.5, h])]) {
    const up = [...r].sort((p, q) => p[2] - q[2]), mid2 = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], lo = mid2(up[0], up[1]), hi = mid2(up.at(-1), up.at(-2)), l = hypot(lo[0] - hi[0], lo[1] - hi[1]), o = [(lo[0] - hi[0]) / l, (lo[1] - hi[1]) / l], t = [-o[1], o[0]];
    const W = 0.95, high = up[0][2] + 0.05, at = (u, d) => [hi[0] + o[0] * d + t[0] * u, hi[1] + o[1] * d + t[1] * u], F = l - 0.75, back = top(...at(0, 0.15)) ?? up.at(-1)[2], line = (d) => back + ((high - back) * d) / F, P = (u, d, h) => xyz(at(u, d), h), foot = (u) => (top(...at(u, F)) ?? high - 1) - 0.1, both = (m, ...q) => { s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };
    both("paint #5b4a3e", P(-W, F, foot(-W)), P(W, F, foot(W)), P(W, F, high), P(-W, F, high)); for (const u of [-W, W]) for (const q of [[P(u, 0, back - 0.1), P(u, F, foot(u)), P(u, F, high)], [P(u, F, high), P(u, F, foot(u)), P(u, 0, back - 0.1)]]) s.tri("paint #5b4a3e", ...q);
    const f = foot(0) + 0.32, pane = (m, a, b, y0, y1, d) => s.quad(m, P(a, F + d, y0), P(b, F + d, y0), P(b, F + d, y1), P(a, F + d, y1)); pane(GLASS, -0.68, 0.68, f, high - 0.16, 0.03); for (const u of [-0.68, 0, 0.68]) pane("paint #d8d0c0", u - 0.05, u + 0.05, f, high - 0.16, 0.05);
    const e = F + 0.4, V = W + 0.22; s.quad(TILE, P(-V, 0, back + 0.06), P(-V, e, line(e) + 0.1), P(V, e, line(e) + 0.1), P(V, 0, back + 0.06)); both("paint #4a3a30", P(-V, e, line(e) - 0.06), P(V, e, line(e) - 0.06), P(V, e, line(e) + 0.1), P(-V, e, line(e) + 0.1)); for (const u of [-V, V]) both("paint #4a3a30", P(u, 0, back - 0.1), P(u, e, line(e) - 0.06), P(u, e, line(e) + 0.1), P(u, 0, back + 0.06));
  }
  const hatch = (x, y, d, w = 0.9, h = 0.95) => { const l = hypot(...d), o = d.map((v) => v / l), n = top(x, y); if (!n) return; const f = side([x - o[1] * -w, y + o[0] * -w], [x + o[1] * -w, y - o[0] * -w]), F = f.out[0] * o[0] + f.out[1] * o[1] > 0 ? f : side([x + o[1] * -w, y - o[0] * -w], [x - o[1] * -w, y + o[0] * -w]); g.block("paint #4a3a30", F, -w * 0.7, w * 0.7, n - 0.4, n + h, -1.6, 0.1); g.pane(GLASS, F, -w * 0.5, w * 0.5, n + 0.2, n + h - 0.15, 0.12); s.quad(TILE, F.at(-w, n + h - 0.05, 0.3), F.at(w, n + h - 0.05, 0.3), F.at(w, n + h + 0.45, -1.9), F.at(-w, n + h + 0.45, -1.9)); };
  for (const x of [113, 121.5, 132.5, 141]) hatch(x, 81.6, [0, -1]); for (const x of [106, 118, 128, 140, 150]) hatch(x, 91.6, [0, 1]); for (const y of [20, 27, 34]) hatch(160.6 - (y - 13) * 0.075, y, [-1, 0], 1.3);
}
g.lower(Z); g.place(-SPOT[0], -SPOT[1], 0);
let n = 0, high = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 0; i < p.length; i++) { if (!Number.isFinite(p[i])) bad++; if (i % 3 === 1) high = max(high, p[i]); } }
writeFileSync(args.find((a) => !a.startsWith("--")) ?? "wawel-castle.glb", g.save()); console.log(`${n} triangles, ${high.toFixed(1)} m above the ground at its spot (${Z.toFixed(1)} m)${bad ? `, ${bad} bad numbers` : ""}`);
