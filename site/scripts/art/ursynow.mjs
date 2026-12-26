// The five landmarks of Ursynów, drawn in code and put on the map. What lies around them is in ursynow-around.mjs.
// Outlines come from OpenStreetMap, and heights from GUGiK's open surface model (NMPT, 0.5 m). Windows, colors and small details are read from openly licensed photos.
// Run with: node site/scripts/art/ursynow.mjs [names]. What lies on the ground follows the map's ground, so run it again after the ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { grounds } from "./grounds.mjs";
import { box, sides } from "./masonry.mjs";
import { around } from "./ursynow-around.mjs";

const { PI, cos, sin, min, max, abs, hypot, round } = Math, folder = new URL("../../../places/pl/ursynow/", import.meta.url).pathname, { model, install, CENTER, KX, KY } = grounds(folder);
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/ursynow.mjs", MEASURED = "Outline from OpenStreetMap, heights measured from GUGiK's open surface model.", COLORS = "Colors and small details are estimated from openly licensed photos on Wikimedia Commons.";
/** How high above the sea the map's zero is, in meters. The heights below are real ones, so every building stands at its true height. */
const SEA = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")).hills.low, DEEP = -2.5;
const GLASS = "glass #37424c", WHITE = "paint #f3f1e8";

/** The four ways a wall can face, as masonry.mjs wants them: `u` meters to the right seen from outside, `y` up, `d` out. */
const WEST = (x) => ({ at: (u, y, d = 0) => [x - d, y, u] }), EAST = (x) => ({ at: (u, y, d = 0) => [x + d, y, -u] }), SOUTH = (n) => ({ at: (u, y, d = 0) => [u, y, d - n] }), NORTH = (n) => ({ at: (u, y, d = 0) => [-u, y, -n - d] });
/** The same uneven numbers every time. */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Tools for one building. `floor` is the real height of the ground around it. */
function builder(at, turn, floor, far) {
  const m = model(at), { k, s } = m, zero = floor - SEA - m.foot;
  const put = (name, ...p) => { for (let i = 1; i + 1 < p.length; i++) s.tri(name, p[0], p[i], p[i + 1]); };
  const t = {
    m, k, s, far, put,
    /** A shape pushed along: `points` are [right, up] corners, counterclockwise, and each edge that starts at one has its own material, or none. */
    prism(names, f, points, d0, d1, end = names.find(Boolean)) {
      k.slab(end, f, points, d0, d1);
      points.forEach((a, i) => { const b = points[(i + 1) % points.length]; if (names[i] && names[i] !== end) s.quad(names[i], ...[[a, d0], [b, d0], [b, d1], [a, d1]].map(([[u, y], d]) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return f.at(u + ((b[1] - a[1]) / l) * 0.03, y - ((b[0] - a[0]) / l) * 0.03, d); })); });
    },
    /** Walls of an outline. `holes(side, index)` lists openings: [middle, width, bottom, top, { arch, fill, trim, bars, deep }]. */
    walls(name, ring, y0, y1, holes = () => []) {
      sides(ring).forEach((f, i) => {
        const w = f.long / 2, list = far ? [] : (holes(f, i) ?? []);
        k.wall(name, f, -w, w, y0, y1, 0, list.map(([u, wide, a, b, o = {}]) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: a, y1: b, deep: o.deep ?? 0.22, arch: o.arch, fill: (h, d) => {
          k.pane(o.fill ?? GLASS, f, h.u0, h.u1, h.y0, h.y1, d);
          if (o.bars === false) return;
          k.pane(o.bar ?? WHITE, f, u - 0.05, u + 0.05, a, b, d + 0.03); k.pane(o.bar ?? WHITE, f, h.u0, h.u1, a + (b - a) * 0.64, a + (b - a) * 0.64 + 0.09, d + 0.03);
        } })));
        for (const [u, wide, a, b, o = {}] of list) if (o.trim !== false) {
          const c = o.trim ?? WHITE, r = wide / 2; k.block(c, f, u - r - 0.24, u + r + 0.24, a - 0.18, a, 0, 0.12);
          if (o.arch) k.hoop(c, f, [u, b - r], [[r + 0.2, 0], [r + 0.2, 0.07], [r, 0.07]], 12, 0, 0.5);
          else k.block(c, f, u - r - 0.26, u + r + 0.26, b + 0.12, b + 0.34, 0, 0.18);
          for (const v of [-1, 1]) k.block(c, f, min(v * r, v * (r + 0.18)) + u, max(v * r, v * (r + 0.18)) + u, a, o.arch ? b - r : b + 0.12, 0, 0.07);
        }
      });
    },
    ledge(name, ring, y, out = 0.35, high = 0.4) { k.ledge(name, ring, [[0, y - high], [out * 0.4, y - high * 0.6], [out, y - high * 0.3], [out, y], [0, y + 0.02]]); },
    /** A roof whose four sides slope: from its eaves up to a ridge, `hip` meters in from each end. */
    hip(name, [x0, x1, n0, n1], y0, y1, hip, along = "n") {
      const q = (a, b, y) => (along === "n" ? [a, y, -b] : [b, y, -a]), [a0, a1, b0, b1] = along === "n" ? [x0, x1, n0, n1] : [n0, n1, x0, x1], c = (a0 + a1) / 2, r = [q(c, b0 + hip, y1), q(c, b1 - hip, y1)], e = [q(a0, b0, y0), q(a1, b0, y0), q(a1, b1, y0), q(a0, b1, y0)];
      for (const p of [[e[0], e[1], r[0]], [e[1], e[2], r[1], r[0]], [e[2], e[3], r[1]], [e[3], e[0], r[0], r[1]]]) put(name, ...(along === "n" ? p : p.reverse()));
    },
    /** A stone railing along an open line of [x, n] corners. */
    rail(line, y, high = 0.85, name = WHITE) {
      for (let i = 0; i + 1 < line.length; i++) {
        const f = sides([line[i], line[i + 1]])[0], w = f.long / 2; k.block(name, f, -w, w, y, y + 0.15, -0.3, 0); k.block(name, f, -w, w, y + high - 0.16, y + high, -0.32, 0.02);
        if (far) k.block(name, f, -w, w, y + 0.15, y + high - 0.16, -0.2, -0.1); else for (let u = -w + 0.2, j = 0; u < w; u += 0.34, j++) k.block(name, f, u - (j % 8 ? 0.07 : 0.17), u + (j % 8 ? 0.07 : 0.17), y + 0.15, y + high - 0.16, -0.23, -0.07);
      }
    },
    /** Uneven field stones on a wall. */
    boulders(f, u0, u1, y0, y1, seed, skip = () => false) {
      if (far) return; const r = dice(seed), tones = ["#b39a86", "#8f8478", "#a5806c", "#7f7a74", "#c2ab97", "#98705f", "#6f6a66"];
      for (let y = y0 + 0.3; y < y1 - 0.15; y += 0.58) for (let u = u0 + 0.3 + r() * 0.3; u < u1 - 0.25; u += 0.55 + r() * 0.35) {
        const a = 0.24 + r() * 0.12, b = 0.2 + r() * 0.1, d = 0.07 + r() * 0.06, turn = r() * PI, name = `stone ${tones[Math.floor(r() * 7)]}`; if (skip(u, y)) continue;
        const rim = Array.from({ length: 6 }, (_, i) => { const e = turn + (i / 6) * 2 * PI; return f.at(u + a * cos(e), y + b * sin(e), 0.005); }), top = f.at(u, y, d);
        for (let i = 0; i < 6; i++) s.tri(name, rim[i], rim[(i + 1) % 6], top);
      }
    },
    /** A stone figure on a roof. */
    statue(x, n, y, high = 1.7, name = WHITE) { const q = high / 1.7; k.square(name, x, n, [[0.3 * q, y], [0.3 * q, y + 0.35 * q]]); k.turned(name, x, n, [[0.26, 0.35], [0.24, 0.9], [0.17, 1.2], [0.25, 1.5], [0.2, 1.68], [0.08, 1.74], [0.12, 1.85], [0.12, 1.98], [0.03, 2.07]].map(([r, h]) => [r * q, y + h * q]), 8); },
    /** Puts the finished building where it stands, turned to its real direction. */
    done() { k.lower(-zero); m.settle(at, turn); return m; },
  };
  return t;
}
const deg = (a) => (a * PI) / 180, near = (make) => () => { const [m, light] = [false, true].map(make); return { m, light }; };
const AROUND = around({ model, builder, DATA: JSON.parse(readFileSync(new URL("ursynow.json", import.meta.url), "utf8")), SEA, DEEP, GLASS, WHITE, faces: { WEST, EAST, SOUTH, NORTH }, dice });
/** A building with what lies around it. */
const set = (building, name) => near((far) => AROUND[name](building(far), far));
const arc = (x, n, r, a0, a1, c) => Array.from({ length: c + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / c; return [x + r * cos(a), n + r * sin(a)]; });

// ---- the Church of the Ascension, by Marek Budzyński and Zbigniew Badowski. x runs from the square to the back, n to the parish house on the left.
function church(far) {
  const t = builder([-321.8, 1354.9], deg(46), 102.3, far), { k, s, prism } = t, BRICK = "brick #7d4636", DARK = "copper #3c4843", SEAM = "copper #55635c", PINK = "paint #d59a8a", RIM = "stone #d8cdb6", ROCK = "stone #9b8a7a", DOOR = "wood #3a2a22";
  // The nave under its copper roof, and the two ends whose sides come down in a sweep behind the brick fronts.
  prism([null, DARK, SEAM, SEAM, DARK], EAST(-14.5), [[-17.5, DEEP], [17.3, DEEP], [17.3, 14.7], [0, 24.4], [-17.5, 14.6]], 0, 28.1, DARK);
  for (const [x0, x1] of [[-19.5, -14.5], [13.6, 23.2]]) prism([null, BRICK, SEAM, DARK, SEAM, SEAM, DARK, SEAM, BRICK], EAST(x0), [[-22.8, DEEP], [19, DEEP], [19, 5.4], [10.6, 9.6], [10.6, 18.3], [0, 24.4], [-10.6, 18.3], [-10.6, 9.6], [-22.8, 3.6]], 0, x1 - x0, BRICK);
  if (!far) {
    // Raised seams of the copper, on the roof and down the walls.
    for (let x = -14; x < 13.5; x += 1.15) for (const w of [1, -1]) { s.bar(DARK, [x, 24.45, 0], [x, 14.75, -17.4 * w], 0.09, 0.12); s.bar(SEAM, [x, 14.6, -17.45 * w], [x, w > 0 ? 8.4 : 5.9, -17.45 * w - (w < 0 ? -0.12 : 0)], 0.09, 0.12); }
    // Tall windows in threes, high in the copper walls.
    for (const f of [SOUTH(-17.5), NORTH(17.3)]) for (const x of [-9.5, -3.2, 3.1, 9.4]) for (const u of [-1.05, 0, 1.05]) { k.wall("metal #c9c8bd", f, x + u - 0.45, x + u + 0.45, 9.6, 13.3, 0.1, [{ u0: x + u - 0.36, u1: x + u + 0.36, y0: 9.7, y1: 13.2, deep: 0.05, arch: true, fill: (h, d) => k.pane("glass #8d9aa3", f, h.u0, h.u1, h.y0, h.y1, d) }]); }
  }
  // The brick front: a gable whose foot spreads out over the square, with a dark cross cut into it.
  const SWEEP = [[10.4, 21], [10.4, 19], [11, 16.4], [12.6, 13], [14, 10.4], [16, 8.2], [18, 6.4]], FRONT = [[23.1, DEEP], [23.1, 2.4], [22, 3.9], [20, 5], ...[...SWEEP].reverse(), [0, 26.8], ...SWEEP.map(([u, y]) => [-u, y]), [-18, DEEP]], w = WEST(-19.5);
  k.slab(BRICK, w, FRONT, 0, 1.05);
  k.slab(BRICK, EAST(23.2), [[-23.4, DEEP], [19.3, DEEP], [19.3, 5.6], ...[...SWEEP].reverse().slice(1), [0, 27.9], ...SWEEP.map(([u, y]) => [-u, y]), [-20, 5], [-22, 3.9], [-23.4, 2.4]], 0, 0.7);
  // On the back gable: a white cross on the ridge, and a mosaic of Christ with an open book.
  { const g = EAST(23.2); k.slab("paint #f4f2ec", g, [[-0.42, 25.9], [0.42, 25.9], [0.42, 28.6], [1.35, 28.6], [1.35, 29.5], [0.42, 29.5], [0.42, 30.5], [-0.42, 30.5], [-0.42, 29.5], [-1.35, 29.5], [-1.35, 28.6], [-0.42, 28.6]], -0.15, 0.95);
    const q = (name, pts, d) => k.slab(name, g, pts, 0.66, 0.7 + d); q("paint #6f4a35", [[-2.1, 13.6], [2.1, 13.6], [2.1, 20.6], [0, 21], [-2.1, 20.6]], 0.03); q("paint #a8552f", [[-1.95, 15.6], [1.95, 15.6], [1.95, 20.4], [0, 20.8], [-1.95, 20.4]], 0.05);
    if (!far) { q("paint #c79a45", arc(0, 19.1, 1.25, 0, 2 * PI, 18).slice(0, -1), 0.07); q("paint #2b437c", [[-1.8, 15.7], [1.8, 15.7], [1.75, 17], [1.3, 17.7], [0.5, 18], [-0.5, 18], [-1.3, 17.7], [-1.75, 17]], 0.08); q("paint #7a2f2b", [[-0.7, 15.7], [0.1, 15.7], [0.5, 18], [-0.5, 18]], 0.09); q("paint #3b2419", arc(0, 19.1, 0.78, 0, 2 * PI, 14).slice(0, -1), 0.1); q("paint #d3a07c", [[-0.42, 18.7], [0, 18.1], [0.42, 18.7], [0.45, 19.3], [0.25, 19.65], [-0.25, 19.65], [-0.45, 19.3]], 0.12); q("paint #3b2419", [[-0.36, 18.62], [0, 18], [0.36, 18.62], [0.2, 18.75], [-0.2, 18.75]], 0.13); q("paint #ece6d4", [[0.55, 16.4], [1.55, 16.6], [1.5, 17.75], [0.5, 17.55]], 0.12); q("paint #d3a07c", [[-1.25, 16.7], [-0.85, 16.6], [-0.8, 17.6], [-1.1, 17.7]], 0.12);
      for (const u of [-1.4, -0.7, 0, 0.7, 1.4]) { q(u ? "paint #c9b48d" : "paint #3d5c9a", [[u - 0.22, 13.9], [u + 0.22, 13.9], [u + 0.16, 14.9], [u - 0.16, 14.9]], 0.06); q("paint #d3a07c", arc(u, 15.1, 0.17, 0, 2 * PI, 8).slice(0, -1), 0.07); } } }
  k.turned(BRICK, 23.9, 0, [[2.5, DEEP], [2.5, 3.6], [0.1, 4.6]], far ? 8 : 16);
  const cross = (e) => [[-0.75 - e, 1], [0.75 + e, 1], [0.75 + e, 10.7 - e], [3.4 + e, 10.7 - e], [3.4 + e, 12.7 + e], [1 + e, 12.7 + e], [1 + e, 15.2 + e], [-1 - e, 15.2 + e], [-1 - e, 12.7 + e], [-3.4 - e, 12.7 + e], [-3.4 - e, 10.7 - e], [-0.75 - e, 10.7 - e]], f = WEST(-20.55);
  // The ragged brick around the cross, as pale teeth of uneven length.
  if (far) k.slab(RIM, f, cross(0.35), 0, 0.03); else { const r = dice(7), c = cross(0.05); c.forEach((a, i) => { if (!i) return; const b = c[(i + 1) % c.length], l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let q = 0; q < l; q += 0.42) { const o = 0.18 + r() * 0.35, e = min(l, q + 0.4), g = (v, z) => [a[0] + d[0] * v + d[1] * z, a[1] + d[1] * v - d[0] * z]; k.slab(RIM, f, [g(q, -0.1), g(q, o), g(e, o), g(e, -0.1)], 0, 0.05); } }); }
  k.slab(GLASS, f, cross(0), 0, 0.07);
  if (!far) {
    for (const y of [3, 4.6, 6.2, 7.8, 9.4, 13.7]) k.block("metal #24282b", f, -0.75, 0.75, y, y + 0.09, 0, 0.12); for (const u of [-2.6, -1.7, 1.7, 2.6]) k.block("metal #24282b", f, u, u + 0.08, 10.7, 12.7, 0, 0.12); k.block("metal #24282b", f, -0.04, 0.04, 1, 15.2, 0, 0.12);
    for (const u of [-3.1, 3.1]) { k.hoop("brick #8a4634", f, [u, 2.3], [[1.4, 0], [1.4, 0.06], [1.1, 0.06]], 14, 0, 0.5); k.slab(DOOR, f, [[u + 1.1, 0.1], ...arc(u, 2.3, 1.1, 0, PI, 10), [u - 1.1, 0.1]], 0, 0.05); }
    for (const u of [11.3, 15.2]) k.slab(DOOR, f, [[u + 0.55, 0.9], ...arc(u, 2, 0.55, 0, PI, 8), [u - 0.55, 0.9]], 0, 0.04);
    t.boulders(f, -18, -4.6, 0, 1.4, 11); t.boulders(f, 4.6, 23, 0, 1.4, 12);
  }
  k.block(ROCK, f, -18, -4.6, DEEP, 1.4, -0.1, 0.02); k.block(ROCK, f, 4.6, 23.1, DEEP, 1.4, -0.1, 0.02); for (let i = 0; i < 3; i++) k.block("stone #a9a59c", f, -6 + i * 0.4, 6 - i * 0.4, DEEP, 0.15 * (i + 1), 0, 1.6 - i * 0.45);
  // The gabled house to the left of the front, and the low brick parts along the south side.
  prism([null, BRICK, SEAM, SEAM, BRICK], EAST(-20.5), [[17.6, DEEP], [26.6, DEEP], [26.6, 9.9], [22.1, 12.1], [17.6, 9.9]], 0, 6, BRICK);
  prism([null, null, SEAM, BRICK], EAST(-14.5), [[-19.5, DEEP], [-17.5, DEEP], [-17.5, 6], [-19.5, 3.9]], 0, 18, BRICK);
  for (const [x0, x1, n, a, b] of [[3.5, 8.9, -22.1, 6.9, 5.2], [8.9, 13.6, -25.4, 6.9, 5]]) prism([null, null, SEAM, BRICK], EAST(x0), [[n, DEEP], [-17.4, DEEP], [-17.4, a], [n, b]], 0, x1 - x0, BRICK);
  // The gallery on the pink side, on its row of pillars.
  k.lid(DARK, box(-14.5, 13.6, 17.2, 20.6), 4.2, true); prism([null, DARK, SEAM, null], EAST(-14.5), [[17.2, 4.2], [20.6, 4.2], [20.6, 7], [17.2, 7.6]], 0, 28.1, DARK); k.block(PINK, NORTH(17.3), -13.6, 14.5, DEEP, 4.2, 0, 0.05);
  for (let x = -13.8; x < 13.6; x += 2.5) { t.m.block(PINK, box(x, x + 0.75, 19.4, 20.4), DEEP, 4.2, { cap: false }); t.m.block(ROCK, box(x - 0.18, x + 0.93, 19.2, 20.65), DEEP, 0.75); if (!far) t.boulders(NORTH(20.65), -x - 0.93, -x + 0.18, 0, 0.8, 60 + round(x)); }
  if (!far) {
    for (const x of [-10.5, -8, -3, -0.5, 2, 4.5, 7, 9.5]) k.block("wood #5a3b2a", NORTH(17.3), -x - 1.1, -x - 0.1, 0.6, 2.9, 0.05, 0.12);
    const a = WEST(-20.5); k.block(ROCK, a, -26.6, -17.6, DEEP, 1.3, -0.1, 0.02); k.block(ROCK, NORTH(26.6), 14.5, 20.5, DEEP, 1.3, -0.1, 0.02); k.block(ROCK, EAST(23.9), -23.4, 19.3, DEEP, 1.2, -0.1, 0.02); k.slab(DOOR, a, [[-21.5, 4.9], ...arc(-22.1, 6.3, 0.6, 0, PI, 8), [-22.7, 4.9]], 0, 0.04); t.boulders(a, -26.6, -17.6, 0, 1.2, 13); k.slab(DOOR, a, [[-20.9, 0.1], ...arc(-21.7, 1.9, 0.8, 0, PI, 8), [-22.5, 0.1]], 0, 0.12);
    for (const x of [-12.5, -8, -3.6, 0.8]) { t.m.block(BRICK, box(x, x + 0.7, -20.4, -19.4), DEEP, 3.6); t.boulders(SOUTH(-20.4), x, x + 0.7, 0, 1.2, 20 + x * 2); }
    t.boulders(SOUTH(-19.5), -14, 3.4, 0, 1, 14); t.boulders(EAST(23.9), -23, -3, 0, 1, 15); t.boulders(EAST(23.9), 3, 19, 0, 1, 16);
  }
  // The bell tower: field stones below, a slatted wooden house above.
  const [x0, x1, n0, n1] = [45.9, 52, -31.5, -25], TOP = 9.7, stones = box(x0, x1, n0, n1), slat = "wood #2c2a26";
  sides(stones).forEach((q, i) => {
    const u = q.long / 2, gap = (a, y) => abs(a) < 1.6 && y < 4.3; k.wall(ROCK, q, -u, u, DEEP, TOP, 0, i % 2 ? [{ u0: -1.3, u1: 1.3, y0: 0.05, y1: 3.8, deep: 1.1, arch: true }] : []);
    k.block(ROCK, q, -u, i % 2 ? -1.6 : u, DEEP, 1.5, 0, 0.35); if (i % 2) k.block(ROCK, q, 1.6, u, DEEP, 1.5, 0, 0.35);
    t.boulders(q, -u, u, 0, TOP, 31 + i, i % 2 ? gap : undefined); if (i % 2 && !far) { k.block(slat, q, -0.55, 0.55, 6.4, TOP, 0, 0.1); k.hoop("metal #c7c4b8", q, [0, 7.6], [[0.42, 0.1], [0.42, 0.16], [0.01, 0.16]], 12); }
  });
  k.lid(ROCK, stones, TOP); prism([null, slat, slat, slat, slat], EAST(x0 + 0.5), [[n0 + 0.4, TOP], [n1 - 0.4, TOP], [n1 - 0.4, 12.6], [(n0 + n1) / 2, 14], [n0 + 0.4, 12.6]], 0, x1 - x0 - 1, slat);
  for (const v of [1, -1]) { const c = (n0 + n1) / 2, e = c + v * 3.35; const p = [[x0 + 0.1, 14.15, -c], [x1 - 0.1, 14.15, -c], [x1 - 0.1, 12.55, -e], [x0 + 0.1, 12.55, -e]]; t.put(SEAM, ...(v > 0 ? p : [...p].reverse())); t.put(slat, ...(v > 0 ? [...p].reverse() : p).map(([a, b, d]) => [a, b - 0.12, d])); }
  if (!far) for (const q of sides(box(x0 + 0.5, x1 - 0.5, n0 + 0.4, n1 - 0.4))) for (let y = TOP + 0.15; y < 12.5; y += 0.27) k.block("wood #46423b", q, -q.long / 2, q.long / 2, y, y + 0.1, 0, 0.09);
  return t.done();
}

// ---- the Krasiński Palace of 1776, now the rector's office of the university of life sciences. x runs from the drive to the slope at the back.
function krasinski(far) {
  const t = builder([1054, 2133.3], deg(31), 103.15, far), { k, s } = t, CREAM = "paint #f0e4bd", ROOF = "copper #8d9b94", STONE = "stone #cfc4ab", DOOR = "wood #6b3d22";
  const EAVES = 9.55, TOP = 10.5, LOW = [1.35, 3.6], HIGH = [5.75, 8.05];
  const MAIN = box(-5.8, 11.9, -12, 14.4), ENDS = [box(-5.7, 1.7, 14.4, 22.5), box(-5.7, 1.8, -20, -12)], FRONTS = [box(-7.2, -5.7, 12.7, 19.2), box(-7.2, -5.7, -16.6, -9.9)], C = 1.25, two = (...u) => u.flatMap((v) => [[v, 1.15, ...LOW], [v, 1.15, ...HIGH]]), even = (f, pitch = 3.1) => { const n = max(1, Math.floor((f.long - 0.8) / pitch)); return two(...Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (f.long / n))); };
  t.walls(CREAM, MAIN, 0.7, EAVES, (f, i) => (i === 3 ? two(...[11, 7.6, -5, -8.2].map((n) => C - 0.05 - n)) : i === 1 ? two(-10.9, -4.2, -1.3, 1.6, 4.4, 12).filter(([u, , a]) => abs(u) > 5 || a > 5) : even(f, 3.4)));
  for (const r of ENDS) t.walls(CREAM, r, 0.7, TOP - 0.9, (f) => (f.long > 7 ? even(f) : []));
  for (const r of FRONTS) t.walls(WHITE, r, 0.7, TOP - 0.9, (f) => (f.long > 3 ? [[-1.75, 1, ...LOW], [1.75, 1, ...LOW], [0, 1.7, ...HIGH]] : []));
  for (const r of [MAIN, ...ENDS, ...FRONTS]) { t.m.block(STONE, r.map(([x, n]) => [x + Math.sign(x) * 0.12, n]), DEEP, 0.72, { cap: false }); t.ledge(WHITE, r, 5, 0.18, 0.35); t.ledge(WHITE, r, r === MAIN ? EAVES : TOP - 0.9, 0.5, 0.6); if (!far) for (const f of sides(r)) if (f.long > 3) k.row(WHITE, f, -f.long / 2, f.long / 2, 0.7, 0.22, EAVES - 0.6, EAVES - 0.35, 0, 0.3); }
  // Low windows of the cellar, lanterns and a plaque by the door, and flower boxes on the balcony.
  if (!far) { for (const r of [...ENDS, ...FRONTS, MAIN]) for (const f of sides(r)) if (f.long > 3) { const q = max(1, Math.floor(f.long / 3.2)); for (let i = 0; i < q; i++) { const u = (i - (q - 1) / 2) * (f.long / q); k.block(STONE, f, u - 0.55, u + 0.55, 0.02, 0.6, 0, 0.17); k.pane(GLASS, f, u - 0.42, u + 0.42, 0.1, 0.5, 0.18); } }
    for (const n of [3.6, -1.1]) { s.bar("metal #2f3335", [-10.2, 3.1, -n], [-10.75, 3.1, -n], 0.05); k.turned("lamp #ffe9b8", -10.75, n, [[0.08, 2.6], [0.16, 2.95], [0.02, 3.15]], 6); } k.block("metal #4b4a45", WEST(-5.8), -9.8, -8.9, 2.1, 2.9, 0, 0.05);
    for (const n of [-1.6, 0, 2.5, 4.1]) { t.m.block("wood #7a5a44", box(-10.6, -10.3, n - 0.45, n + 0.45), 5.75, 6.05); for (const v of [-0.3, 0, 0.3]) k.turned(v ? "plain #b8402f" : "plain #d06a5a", -10.45, n + v, [[0.16, 6.02], [0.2, 6.2], [0.05, 6.38]], 6); } }
  // White corners.
  if (!far) for (const r of [...ENDS, ...FRONTS, MAIN]) for (const f of sides(r)) if (f.long > 3) for (const v of [-1, 1]) k.block(WHITE, f, min(v * f.long / 2, v * (f.long / 2 - 0.55)), max(v * f.long / 2, v * (f.long / 2 - 0.55)), 0.7, EAVES - 0.6, 0, 0.08);
  t.hip(ROOF, [-6.2, 12.3, -12.3, 14.7], EAVES, 12.35, 7.5);
  for (const [n0, n1] of [[12.4, 22.5], [-20, -9.6]]) { k.lid(ROOF, box(-7.2, 1.75, n0, n1), TOP - 0.85); t.hip(ROOF, [-5.5, 1.5, n0 + (n0 < 0 ? 0.3 : -2), n1 + (n0 < 0 ? 3 : -0.3)], TOP - 0.8, 10.95, 3); const q = n0 < 0 ? [[-5.7, -9.9], [-7.2, -9.9], [-7.2, -16.6], [-5.7, -16.6], [-5.7, -20], [1.8, -20], [1.8, -12.2]] : [[1.7, 14.6], [1.7, 22.5], [-5.7, 22.5], [-5.7, 19.2], [-7.2, 19.2], [-7.2, 12.7], [-5.7, 12.7]]; t.rail(q, TOP - 0.85); if (!far) for (const [x, n] of q.slice(1, -1)) k.turned(WHITE, x + (x < 0 ? 0.2 : -0.2), n + (n < C ? 0.2 : -0.2), [[0.2, TOP], [0.12, TOP + 0.15], [0.3, TOP + 0.45], [0.26, TOP + 0.6], [0.05, TOP + 0.7]], 8); }
  // Busts in round frames beside the upper windows, and figures in niches below.
  if (!far) for (const n of [15.95, -13.25]) { const f = WEST(-7.2); for (const u of [-2.3, 2.3]) { k.hoop(CREAM, f, [-n + u, 7.3], [[0.62, 0], [0.62, 0.08], [0.44, 0.08], [0.4, 0.03], [0.01, 0.03]], 16); k.turned(WHITE, -7.32, n - u, [[0.24, 6.85], [0.2, 7.15], [0.09, 7.2], [0.15, 7.4], [0.03, 7.6]], 7); } k.slab("stone #b8b09c", f, [[-n + 0.45, 1.4], ...arc(-n, 3, 0.45, 0, PI, 8), [-n - 0.45, 1.4]], 0, 0.03); t.statue(-7.3, n, 1.1, 1.35); k.slab(WHITE, f, [[-n - 0.85, 3.7], [-n + 0.85, 3.7], [-n, 4.25]], 0, 0.2); }

  // The middle: a porch with a balcony, and a gable with statues.
  const mid = box(-8.3, -5.5, -2.4, 4.9), porch = box(-10.2, -8.3, -2.4, 4.9), door = box(-11, -10.1, -0.3, 2.8), f = WEST(-8.3), c = -C;
  t.walls(WHITE, mid, 4.9, 11.1, (q, i) => (i === 3 ? [[-2.55, 1.05, 5.75, 8.05], [0, 1.5, 5.3, 8.2, { trim: false }], [2.55, 1.05, 5.75, 8.05]] : []));
  if (!far) { k.slab(CREAM, f, [[c - 1.15, 8.45], [c + 1.15, 8.45], ...arc(c, 8.45, 1.15, 0, PI, 12)], 0, 0.05); k.hoop(WHITE, f, [c, 8.45], [[1.4, 0], [1.4, 0.16], [1.15, 0.16]], 14, 0, 0.5); for (const u of [-3.4, -1.35, 1.35, 3.4]) k.block(WHITE, f, c + u - 0.22, c + u + 0.22, 5.2, 9.9, 0, 0.16); }
  t.ledge(WHITE, mid, 10.6, 0.45, 0.6);
  k.slab(WHITE, f, [[c - 4.1, 10.6], [c + 4.1, 10.6], [c, 12.75]], -1, 0.45); if (!far) { k.slab(CREAM, f, [[c - 2.9, 10.9], [c + 2.9, 10.9], [c, 12.35]], 0.3, 0.47); k.hoop(WHITE, f, [c, 11.4], [[0.4, 0.47], [0.4, 0.6], [0.01, 0.6]], 12); }
  for (const v of [1, -1]) { const p = [[-8.8, 12.85, -C], [2, 12.6, -C], [2, 10.6, -(C + v * 4.2)], [-8.8, 10.7, -(C + v * 4.2)]]; t.put(ROOF, ...(v > 0 ? p : [...p].reverse())); }
  t.statue(-8.5, C - 0.35, 12.75, 1.9); t.statue(-8.5, C + 0.35, 12.75, 1.9); for (const v of [-3.9, 3.9]) t.statue(-8.5, C + v, 10.7, 1.4);
  const gate = (q, i) => (i === 3 ? [[0, 1.9, 0.15, 4, { arch: true, fill: DOOR, bar: "wood #4c2a17" }]] : []), wide = (q, i) => (i === 3 ? [[-2.5, 1.3, 1, 3.8, { arch: true }], [2.5, 1.3, 1, 3.8, { arch: true }]] : i % 2 ? [] : [[0, 0.95, 1, 3.6, { arch: true }]]);
  t.walls(WHITE, porch, 0.1, 5.1, wide); t.walls(WHITE, door, 0.1, 5.1, gate); for (const r of [porch, door]) { t.m.block(STONE, r, DEEP, 0.12); k.lid(STONE, r, 5.1); t.ledge(WHITE, r, 5.1, 0.25, 0.4); }
  t.rail([[-8.3, 4.9], [-10.2, 4.9], [-10.2, 2.8], [-11, 2.8], [-11, -0.3], [-10.2, -0.3], [-10.2, -2.4], [-8.3, -2.4]], 5.15);
  for (let i = 0; i < 3; i++) t.m.block(STONE, box(-13 + i * 0.5, -10.9, -1.2 + i * 0.2, 3.7 - i * 0.2), DEEP, 0.12 * (i + 1));
  // The back: a glazed hall with a terrace on top, and two round bays.
  const hall = box(11.7, 13.3, -3.7, 6.3); t.walls(WHITE, hall, 0.7, 5.3, (q) => (q.long > 5 ? [-3.8, -1.3, 1.3, 3.8].map((u) => [u, 1.5, 0.9, 4.3, { arch: true }]) : [])); t.m.block(STONE, hall, DEEP, 0.72); k.lid(STONE, hall, 5.3); t.ledge(WHITE, hall, 5.3, 0.25, 0.4); t.rail([[11.8, -3.7], [13.3, -3.7], [13.3, 6.3], [11.8, 6.3]], 5.35);
  for (const n of [10.45, -7.85]) { const bay = [...arc(11.8, n, 2.45, -PI / 2, PI / 2, far ? 5 : 9)]; t.m.block(CREAM, bay, DEEP, 5.4, { cap: false }); k.lid(ROOF, bay, 5.5); t.ledge(WHITE, bay, 5.5, 0.25, 0.4); if (!far) for (const q of sides(bay).filter((_, i) => i % 3 === 1 && i < 9)) k.block(GLASS, q, -0.36, 0.36, 1.2, 3.9, 0, 0.03); }
  for (const [x, n] of [[4, 4.8], [5, -4], [4.5, 9.5], [-3, -10]]) s.box("brick #9c6a55", x, -n, 0.7, 1.1, 10.4, 13);
  return t.done();
}

// ---- the middle grandstand of the Służewiec racecourse, by Zygmunt Plater-Zyberk, 1939. x runs toward the track.
function grandstand(far) {
  const t = builder([-1792.1, 1569.1], deg(4), 105.05, far), { k, s, prism } = t, WALL = "paint #dcc78e", PALE = "stone #cfc8b4", GREY = "stone #a7a8a6", ROOF = "plain #83888c", SEAT = "metal #5b6167", FRAME = "metal #2f3437", [S, N] = [-37.5, 54.4], LONG = N - S, f = SOUTH(S);
  // The halls at the back, with a glass wall over the seats, and the roof that hangs out over them without posts.
  prism([null, GLASS, null, WALL], f, [[-20.9, DEEP], [3, DEEP], [3, 11.3], [-20.9, 11.6]], -LONG, 0, WALL);
  prism([PALE, PALE, WALL, ROOF, ROOF], f, [[-21.2, 11.5], [2, 11], [24.6, 12], [25, 12.45], [22.6, 13.9], [-20, 12.1]], -LONG, 0, WALL);
  // The end walls reach out along the slope of the seats.
  for (const d of [-LONG - 0.3, -0.15]) k.slab(WALL, f, [[-21, DEEP], [12.5, DEEP], [12.5, 3.3], [5.4, 6.3], [0.5, 9.4], [3, 11], [24.6, 12], [25, 12.45], [22.6, 13.9], [-20, 12.1], [-21, 11.6]], d, d + 0.45);
  // Rows of benches, from the glass wall down to the paving.
  const ROWS = far ? 5 : 15, X0 = 3, X1 = 21.6, Y0 = 6, Y1 = 0.5, step = (i) => [X0 + ((X1 - X0) * i) / ROWS, Y0 + ((Y1 - Y0) * i) / ROWS], stairs = [[X0, DEEP], [X1, DEEP]]; for (let i = ROWS - 1; i >= 0; i--) { const y = step(i + 1)[1]; stairs.push([step(i + 1)[0], y], [step(i)[0], y]); }
  k.slab(GREY, f, stairs, -LONG, -0.3);
  const DOORS = [-22, 8.4, 39], gap = (n) => DOORS.some((d) => abs(n - d) < 5.2), runs = [[S + 1, -27.2], [-16.8, 3.2], [13.6, 33.8], [44.2, N - 1]];
  if (!far) for (let i = 0; i < ROWS - 1; i++) { const [x, y] = step(i + 1); for (const [a, b] of runs) { s.box(SEAT, x - 0.55, -(a + b) / 2, 0.42, b - a, y + 0.38, y + 0.46); s.box(GREY, x - 0.5, -(a + b) / 2, 0.12, b - a, y, y + 0.38); } }
  k.block(PALE, EAST(3), S + 0.5, N - 0.5, 5.6, 7, 0, 0.6);
  // Ways in under the seats, between two stairs with pale walls.
  for (const n of DOORS) { t.m.block(PALE, box(12.5, 20.5, n - 3.1, n + 3.1), DEEP, 3.6); k.block(GLASS, EAST(20.5), n - 2.5, n + 2.5, 0.1, 2.6, 0, 0.04); k.block(PALE, EAST(20.5), n - 3.1, n + 3.1, 2.75, 3.6, 0, 0.35); for (const v of [-1, 1]) k.slab(PALE, SOUTH(n + v * 3.3), [[12.5, DEEP], [22.4, DEEP], [22.4, 1], [12.5, 4.5]], -0.2, 0.2); if (!far) t.rail([[20.4, n - 3], [20.4, n + 3]], 3.6, 1, FRAME); }
  // The ribs of the roof, and the frames of the glass wall.
  for (let n = S + 6.5, i = 0; n < N - 3; n += 6.57, i++) if (!far || i % 2) k.slab(PALE, SOUTH(n), [[3, 9.7], [4.5, 9.6], [24, 11.75], [24.3, 12.02], [3, 11.1]], -0.28, 0.28);
  if (!far) { for (let n = S + 2.2; n < N; n += 2.2) k.block(FRAME, EAST(3), n - 0.06, n + 0.06, 7, 11.2, 0, 0.1); for (const y of [8.4, 9.6]) k.block(FRAME, EAST(3), S, N, y, y + 0.09, 0, 0.1); }
  // Three rows of windows along the back, between plain bands.
  const back = WEST(-20.9); for (const [a, b] of [[0.9, 3.1], [4.6, 6.9], [8.3, 10.6]]) { k.pane(GLASS, back, -N + 0.7, -S - 0.7, a, b, 0.04); if (!far) for (let n = S + 0.7; n < N; n += 1.55) k.block(FRAME, back, -n - 0.05, -n + 0.05, a, b, 0.04, 0.12); k.block(WALL, back, -N, -S, b, b + 0.35, 0, 0.5); }
  for (const n of [-12, 30]) k.block(WALL, back, -n - 2.4, -n + 2.4, DEEP, 3.6, 0, 1.3);
  // The round end, two floors high.
  const ring = [[-21, -37.4], [-21.1, -38.6], [-20.8, -44.7], [-19.2, -49.1], [-16.3, -52], [-12.5, -53.7], [-8.9, -54.3], [-5.1, -54], [-1.3, -52.4], [0.8, -50.2], [2.6, -47.4], [3.7, -43.9], [4, -40], [3.9, -37.4]]; t.m.block(WALL, ring, DEEP, 7.4, { cap: false }); k.lid(ROOF, ring, 7.1);
  sides(ring).slice(0, -1).forEach((q) => { const u = q.long / 2; for (const [a, b] of [[0.5, 2.9], [4.1, 6.4]]) { k.pane(GLASS, q, -u, u, a, b, 0.05); if (!far) { const c = round(q.long / 1.2) || 1; for (let i = 0; i <= c; i++) k.block(FRAME, q, -u + (q.long * i) / c - 0.05, -u + (q.long * i) / c + 0.05, a, b, 0.05, 0.13); } } });
  t.ledge(WALL, ring, 7.4, 0.3, 0.5);
  // Boxes for light and air on the roof.
  for (let n = -27.4; n < 50; n += 12.4) { t.m.block(ROOF, box(-13, -4.8, n - 2.4, n + 2.4), 12, 13.65); if (!far) t.m.block(ROOF, box(-12.6, -5.2, n + 4.2, n + 8.2), 12, 13.3); }
  return t.done();
}

// ---- the summer palace of 1782 in Natolin, by Szymon Bogumił Zug. x runs from the drive to the round hall that opens on the park.
function natolin(far) {
  const t = builder([2630.9, -559], deg(28), 106.45, far), { k, s } = t, WALL = "paint #ece7da", BASE = "stone #b9a48a", COPPER = "copper #9fc4b5", SHUT = "paint #cfcbbb", DOOR = "wood #a9692f", SHADE = "paint #d9d3c3";
  const FLOOR = 1.55, TOP = 10.65, CORNICE = 9.35, R = 5.7, X = 5.05, low = [2.35, 5], up = [6.7, 8.6], HOLE = arc(X, 0, 5, 1.05, 2 * PI - 1.05, far ? 8 : 20);
  // The outline has a deep court on the drive side, and a round bite where the open hall is.
  const ring = [[-7.2, -12.6], [7.45, -12.3], [7.45, -4.35], ...[...HOLE].reverse(), [7.45, 4.35], [7.45, 12.6], [-7.2, 12.9], [-7.2, 4.6], [-2.4, 4.6], [-2.4, -4.5], [-7.2, -4.5]];
  const isHall = (f) => f.long < 2.6, shutters = (f, list) => { if (!far) for (const [u, w, a, b] of list) { for (const v of [-1, 1]) { const c = u + v * (w * 0.75 + 0.1), q = w / 4 + 0.05; k.block(SHUT, f, c - q, c + q, a, b, 0, 0.07); for (let y = a + 0.12; y < b - 0.1; y += 0.16) if (abs(y - (a + b) / 2) > 0.08) k.pane("paint #a9a595", f, c - q + 0.07, c + q - 0.07, y, y + 0.06, 0.075); }
    // A crossed iron railing at the foot of each upper window.
    if (a > 6) { const y0 = a + 0.05, y1 = a + 0.6, bar = (p, q) => s.bar("metal #3a3d3e", f.at(p[0], p[1], 0.06), f.at(q[0], q[1], 0.06), 0.035); bar([u - w / 2, y1], [u + w / 2, y1]); bar([u - w / 2, y0], [u + w / 2, y0]); for (const v of [-1, 0]) { const l = u + (v * w) / 2, r = l + w / 2; bar([l, y0], [r, y1]); bar([l, y1], [r, y0]); } } } };
  const plan = (f) => {
    if (isHall(f)) return []; const [ox, on] = f.out, end = abs(on) > 0.9 && f.long > 10, park = ox > 0.9, court = ox < -0.9 && f.long > 8.6, drive = ox < -0.9 && !court;
    if (end) return [-5.2, -1.9, 1.9, 5.2].flatMap((u) => [[u, 1.15, ...low], [u, 1.05, ...up]]);
    if (park) return [[0, 1.45, ...low], [0, 1.1, ...up]];
    if (court) return [[0, 1.5, FLOOR + 0.05, 5, { arch: true, fill: DOOR, bars: false }], [-2.6, 1.2, FLOOR + 0.05, 4.8, { arch: true, fill: WALL, bars: false }], [2.6, 1.2, FLOOR + 0.05, 4.8, { arch: true, fill: WALL, bars: false }], ...[-2.6, 0, 2.6].map((u) => [u, 1.05, ...up])];
    return drive ? [[0, 1.6, 2.3, 5.2, { arch: true }], [0, 1.1, ...up]] : [[0, 1, ...low], [0, 0.95, ...up]];
  };
  t.walls(WALL, ring, FLOOR, TOP, plan); t.m.block(BASE, ring, DEEP, FLOOR, { cap: false });
  sides(ring).forEach((f) => {
    if (isHall(f)) return; const u = f.long / 2, list = plan(f); shutters(f, list.filter(([, , , , o]) => !o));
    k.mould(WALL, f, -u - 0.3, u + 0.3, [[0, CORNICE - 0.45], [0.12, CORNICE - 0.3], [0.5, CORNICE - 0.15], [0.5, CORNICE], [0, CORNICE + 0.03]]); k.mould(WALL, f, -u, u, [[0, 5.75], [0.14, 5.85], [0.14, 6.1], [0, 6.12]]); k.block(WALL, f, -u, u, TOP - 0.15, TOP, -0.3, 0.1);
    if (far) return;
    // Lines in the plaster below, rings and garlands on the parapet.
    for (const y of [2.1, 2.65, 3.2, 3.75, 4.3, 4.85, 5.4]) { const cuts = list.filter(([, , a, b]) => a < y && b > y).map(([v, w]) => [v - w * 1.1, v + w * 1.1]).sort((a, b) => a[0] - b[0]); let v = -u; for (const [a, b] of [...cuts, [u, u]]) { if (a > v) k.pane(SHADE, f, v, a, y - 0.03, y + 0.03, 0.01); v = max(v, b); } }
    if (f.out[0] < -0.9 || (abs(f.out[1]) > 0.9 && f.long < 10)) { for (let v = -u + 0.35, j = 0; v < u - 0.2; v += 0.3, j++) k.block(j % 9 ? WHITE : WALL, f, v - (j % 9 ? 0.07 : 0.24), v + (j % 9 ? 0.07 : 0.24), 9.6, 10.35, 0, j % 9 ? 0.09 : 0.13); if (f.out[0] < -0.9 && f.long < 9) { k.block(WHITE, f, -0.6, 0.6, 0.3, 1.1, 0, 0.04); k.pane(GLASS, f, -0.5, 0.5, 0.4, 1, 0.05); k.pane(WHITE, f, -0.03, 0.03, 0.4, 1, 0.06); } }
    else for (let v = -u + 0.9; v < u - 0.6; v += 0.95) k.hoop(WALL, f, [v, 10], [[0.34, 0], [0.34, 0.07], [0.22, 0.07], [0.2, 0]], 12);
  });
  k.lid(COPPER, ring, TOP - 0.45);
  // The hall: a floor, a ceiling, six columns with scrolls and a ring of beams.
  const n = far ? 24 : 48, disc = arc(X, 0, 6.05, 0, 2 * PI, n).slice(0, -1); t.m.block(BASE, disc, DEEP, FLOOR); k.lid(SHADE, arc(X, 0, 5.9, 0, 2 * PI, n).slice(0, -1), 8.95, true);
  for (let i = 0; i < 6; i++) { const a = -1.12 + (2.24 * i) / 5, [x, y] = [X + R * cos(a), R * sin(a)]; k.square(BASE, x, y, [[0.52, FLOOR], [0.52, FLOOR + 0.4]], (a * 180) / PI); k.turned(WHITE, x, y, [[0.5, 1.95], [0.5, 2.1], [0.42, 2.2], [0.42, 4.5], [0.35, 8.3], [0.42, 8.4]], far ? 8 : 16); k.square("stone #cbbfa6", x, y, [[0.36, 8.35], [0.4, 8.7], [0.54, 8.82], [0.54, 8.95]], (a * 180) / PI);
    // The scrolls of the capitals, one at each corner.
    if (!far) for (const v of [-1, 1]) for (const w of [-1, 1]) { const f = { at: (u, h, d = 0) => [x + (0.4 * v + d * v) * cos(a) - (u + 0.36 * w) * sin(a), h, -(y + (0.4 * v + d * v) * sin(a) + (u + 0.36 * w) * cos(a))] }; k.slab("stone #cbbfa6", f, v > 0 ? arc(0, 8.62, 0.2, 0, 2 * PI, 10).slice(0, -1) : arc(0, 8.62, 0.2, 0, 2 * PI, 10).slice(0, -1).reverse(), -0.1, 0.08); } }
  // The ceiling: a painted round in the middle, and a ring of rosettes in six-sided frames.
  if (!far) { const up = (r, y) => arc(X, 0, r, 0, 2 * PI, 36).slice(0, -1), flat = (name, c, d, r, y, n = 6) => k.lid(name, arc(c, d, r, 0, 2 * PI, n).slice(0, -1), y, true); void up; for (const [name, r, y] of [[WHITE, 3.75, 8.93], ["paint #b9a27a", 3.55, 8.91], [WHITE, 3.35, 8.89], ["paint #c58f55", 3.2, 8.87], ["paint #9fb3b0", 2.6, 8.85], ["paint #d9c08c", 1.5, 8.83], ["paint #b0623e", 0.7, 8.81]]) flat(name, X, 0, r, y, 36);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, [c, d] = [X + 4.75 * cos(a), 4.75 * sin(a)]; flat(WHITE, c, d, 0.75, 8.92); flat("paint #b9b3a4", c, d, 0.62, 8.9); flat(WHITE, c, d, 0.36, 8.88, 8); flat("paint #a8a294", c, d, 0.13, 8.86, 8); } }
  k.turned(WALL, X, 0, [[6.05, 8.95], [6.05, 9.5], [6.15, 9.55], [6.15, 10.1], [6.3, 10.2], [6.75, 10.55], [6.75, 10.8], [4.75, 11.35]], n);
  k.turned(WALL, X, 0, [[4.45, 11.2], [4.45, 12.75], [4.85, 12.9], [4.85, 13.1], [3.7, 13.25]], n); k.turned(COPPER, X, 0, [[3.75, 13.2], [3.45, 13.85], [2.8, 14.45], [1.9, 14.85], [0.9, 15.05], [0.02, 15.1]], n);
  if (!far) for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI, c = cos(a), d = sin(a), f = { at: (u, y, e = 0) => [X + (4.45 + e) * c - u * d, y, -((4.45 + e) * d + u * c)] }; k.hoop(WHITE, f, [0, 12.1], [[0.36, 0], [0.36, 0.1], [0.24, 0.1], [0.14, 0.05], [0.01, 0.1]], 12); }
  k.turned("metal #dadada", X, 0, [[0.05, 15], [0.03, 18.6]], 6); k.block("paint #f4f4f2", SOUTH(0), X + 0.04, X + 1.3, 18, 18.4, 0, 0.03); k.block("paint #c8303c", SOUTH(0), X + 0.04, X + 1.3, 17.6, 18, 0, 0.03);
  // Doors in the back of the hall, round steps to the lawn, and the stairs in the court.
  if (!far) for (const a of [PI, PI - 0.75, PI + 0.75]) { const c = -cos(a), d = -sin(a), f = { at: (u, y, e = 0) => [X - (4.86 - e) * c - u * d, y, (4.86 - e) * d - u * c] }; k.block(a === PI ? COPPER : SHADE, f, -0.65, 0.65, FLOOR, 4.4, 0, 0.06); k.block(WHITE, f, -0.95, 0.95, 4.4, 4.75, 0, 0.16); for (const v of [-1, 1]) { k.block(WHITE, f, min(v * 0.65, v * 0.85), max(v * 0.65, v * 0.85), FLOOR, 4.4, 0, 0.1); if (a === PI) for (let i = 0; i < 4; i++) { const y = FLOOR + 0.75 + i * 0.58; k.slab("paint #8fb7a8", f, [[v * 0.32 + 0.24, y], [v * 0.32, y + 0.27], [v * 0.32 - 0.24, y], [v * 0.32, y - 0.27]], 0.05, 0.1); k.hoop("paint #b5d3c8", f, [v * 0.32, y], [[0.1, 0.1], [0.1, 0.13], [0.01, 0.13]], 8); } } }
  for (let i = 0; i < 6; i++) t.m.block("stone #8d8272", [...arc(X, 0, 9.2 - i * 0.5, -1.15, 1.15, far ? 8 : 20), [X, 0]], DEEP, 0.25 * (i + 1));
  t.m.block(BASE, box(-5.2, -2.3, -4.5, 4.6), DEEP, FLOOR); for (let i = 0; i < 8; i++) t.m.block(BASE, box(-9 + i * 0.45, -5, -2.7, 2.8), DEEP, (FLOOR / 8) * (i + 1));
  for (const v of [-1, 1]) { t.rail(v > 0 ? [[-5.2, 4.5], [-5.2, 2.9]] : [[-5.2, -2.8], [-5.2, -4.4]], FLOOR, 1, "metal #3a3d3e"); k.turned(BASE, -5, 2.95 * v, [[0.28, FLOOR], [0.28, 2.6], [0.12, 2.75], [0.42, 3.3], [0.4, 3.4]], 8); for (const [x, w] of [[-2.55, 1.3], [-2.55, 3.8]]) k.square(BASE, x, w * v, [[0.27, FLOOR], [0.24, 5.4]]); }
  k.block(BASE, WEST(-2.4), -4.3, 4.3, 5.3, 5.75, 0, 0.35);
  // Stone boxes with roses beside the middle columns.
  for (const v of [-0.75, 0.75]) { t.m.block(BASE, box(X + 6.15, X + 6.75, v - 0.42, v + 0.42), FLOOR - 0.3, FLOOR + 0.55); if (!far) for (const [a, b] of [[-0.15, -0.25], [0.15, -0.1], [-0.1, 0.1], [0.12, 0.27]]) k.turned(a > 0 ? "plain #d58a92" : "plain #55703a", X + 6.45 + a, v + b, [[0.18, FLOOR + 0.5], [0.25, FLOOR + 0.75], [0.05, FLOOR + 1]], 6); }
  return t.done();
}

/** Kazurka: a sandy top, worn by feet and bikes. */
function kazurka() {
  const at = [(21.0443 - 21.035) * 111320 * cos(deg(52.1455)), (52.1367 - 52.1455) * 111320], m = model(at), SAND = "ground #b7a27d";
  m.drape(SAND, Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 2 * PI, r = 10 + 3 * sin(a * 2 + 1) + 1.5 * sin(a * 5); return [at[0] + r * cos(a), at[1] + r * sin(a)]; }), 1.2);
  return { m };
}

const ALL = {
  "ursynow-ascension": { make: set(church, "church"), name: "Church of the Ascension", building: "w949228006", replaces: ["w176309090", "w949228005", "w949228002", "w949228003", "w949228004"], notes: `${MEASURED} The bell tower stands in the same model. The number of windows in the copper walls is estimated. ${COLORS}` },
  "ursynow-krasinski-palace": { make: set(krasinski, "palace"), name: "Krasiński Palace", building: "w240819068", notes: `${MEASURED} Trees hide parts of the back, so its windows are estimated. Statues are simple shapes. ${COLORS}` },
  "ursynow-sluzewiec-grandstand": { make: near(grandstand), name: "Służewiec Racecourse", building: "w169247553", notes: `${MEASURED} The seats and the inside of the stand are hidden from the scan, so their heights are estimated. ${COLORS}` },
  "ursynow-sluzewiec-track": { make: near(AROUND.track), name: "Służewiec racing track", building: "w5215699", replaces: ["w350279091", "w948527551", "w948527560"], notes: "The track, rails, hedges, paddock and paving are read from OpenStreetMap and GUGiK's open aerial photo of 2025. The north stand, the judges' building and heights of small things are estimated. The horseshoe and the two horses follow an openly licensed photo from 2026 on Wikimedia Commons." },
  "ursynow-natolin-palace": { make: set(natolin, "natolin"), name: "Natolin Palace", building: "w96580389", notes: `${MEASURED} The paintings in the open hall are left out, so its ceiling only shows their colors, and the griffins are simple shapes. ${COLORS}` },
  n1137779926: { make: near(AROUND.hill), name: "Kopa Cwila", building: "n1137779926", notes: "The hill itself is the map's ground, from GUGiK's laser scan. The benches at the top are placed by eye after openly licensed photos on Wikimedia Commons." },
  n38449976: { make: kazurka, simple: true, name: "Kazurka", building: "n38449976", notes: "The hill itself is the map's ground, from GUGiK's laser scan. Its worn sandy top is placed by eye after openly licensed photos on Wikimedia Commons." },
};
const chosen = process.argv.slice(2);
for (const [id, o] of Object.entries(ALL)) if (!chosen.length || chosen.includes(id)) await install(id, { source: SELF, ...o });
// The racecourse's grass, inside its outer fence. The map has the fence and not the grass, so without this the track is bare ground.
if (!chosen.length || chosen.includes("turf")) {
  const file = `${folder}scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), { turf } = JSON.parse(readFileSync(new URL("ursynow.json", import.meta.url), "utf8")), ring = turf.flatMap(([lat, lon]) => [round((lon - CENTER[1]) * KX * 2), round((lat - CENTER[0]) * KY * 2)]), same = JSON.stringify(ring);
  if (!scene.green.some((g) => JSON.stringify(g) === same)) { scene.green.unshift(ring); writeFileSync(file, JSON.stringify(scene)); }
  console.log("The racecourse has its grass.");
}
// Real trees around the five landmarks in place of the scattered ones, from GUGiK's aerial photo and surface model. Run this again after building the map anew.
if (!chosen.length || chosen.includes("trees")) {
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), { boxes, trees } = JSON.parse(readFileSync(new URL("ursynow-trees.json", import.meta.url), "utf8")), kept = [];
  for (let i = 0; i < list.length; i += 3) { const [x, y] = [list[i] / 2, list[i + 1] / 2]; if (!boxes.some(([, x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) kept.push(list[i], list[i + 1], list[i + 2]); }
  for (let i = 0; i < trees.length; i += 3) kept.push(round(trees[i] * 2), round(trees[i + 1] * 2), trees[i + 2]);
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); writeFileSync(`${folder}place.json`, readFileSync(`${folder}place.json`, "utf8").replace(/"trees": \d+/, `"trees": ${kept.length / 3}`)); console.log(`Trees: ${kept.length / 3}, and ${trees.length / 3} of them real ones around the landmarks`);
}
