// The Temple of Divine Providence, on the edge of Wilanów's map.
// Heights and the dome's curve are measured from GUGiK's open surface model (NMPT, 0.5 m), and the plan comes from it and OpenStreetMap. The fins, windows and doors are read from openly licensed photos.
// Everything is given in the building's own directions, from the middle of the dome: x along its east front, n toward the main door.
import { box, sides } from "./masonry.mjs";

const { PI, cos, sin, min } = Math;
/** The middle of the dome, in meters from the map's center, and how far the walls are turned from east. */
export const TEMPLE = { at: [-1249, -733.25], turn: (12.26 * PI) / 180 };
const STONE = "stone #c9c8bf", JOINT = "stone #a9a797", PALE = "stone #d3d2ca", ROOF = "plain #a5a6a4", FIN = "metal #6d5348", SHELL = "metal #46342e", SOFFIT = "metal #4d3a32", DARK = "glass #2c343c", GLASS = "glass #8fa3ad", DOOR = "metal #3a2c27", CROSS = "metal #dcdcd8";
// The paving around the temple is 1.7 m above the scan's zero. Here it stands a little above the lawn, because the map's ground slopes.
const FLOOR = 0.9, up = (scan) => scan - 1.7 + FLOOR, DEEP = -2.5;
// The dome from its foot to the tips of the fins: [height in the scan, radius].
const CURVE = [[39.7, 14.7], [44, 14.4], [48, 14], [51, 13.5], [54, 12.85], [57.5, 12], [60.3, 11], [62.8, 10], [65.3, 8.8], [67.8, 7.3]];
const reach = (y) => { let i = 1; while (i < CURVE.length - 1 && y > CURVE[i][0]) i++; const [[a, r], [b, q]] = [CURVE[i - 1], CURVE[i]]; return r + ((q - r) * (y - a)) / (b - a); };
const FINS = 52, OPEN = 62.6;
// Where each fin starts. Under those that start high there is a window or a second, shorter fin.
const STARTS = [51.5, 39.7, 46.5, 43, 39.7, 48.5, 44.5, 39.7, 49.5, 42, 45.5, 39.7, 47.5];
// The low chapels in the four corners, for one of them. The others are the same, turned.
const CORNER = [[28, 28], [36.9, 28], [36.9, 29.5], [38.1, 29.7], [38.1, 33.6], [35.1, 34], [33.3, 35.4], [33.3, 37.9], [29.6, 37.9], [29.6, 36.8], [28, 36.8]];
const SOUTH = [[-20.5, -40], [-20.2, -49.4], [-12.9, -47.6], [-1.9, -46.4], [6.7, -46.7], [14.8, -47.5], [21.2, -48.8], [21.2, -40]];

export function temple(model, far) {
  const m = model(TEMPLE.at), { k, s } = m;
  const ring = (r, n) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]), turned = (list, q) => list.map(([x, n]) => [[x, n], [-n, x], [-x, -n], [n, -x]][q]);
  /** A bar that stands on a round wall, from its foot to its top, `r` giving how far out it reaches at each height. */
  const fin = (name, a, wide, levels, out, back) => {
    const c = cos(a), d = sin(a), at = (r, w, y) => [r * c - w * d, y, -(r * d + w * c)], h = wide / 2, rows = levels.map((y) => [y, out(y), back(y)]);
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y, r, b] = rows[i], [z, q, e] = rows[i + 1];
      s.quad(name, at(r, -h, y), at(r, h, y), at(q, h, z), at(q, -h, z)); s.quad(name, at(b, -h, y), at(r, -h, y), at(q, -h, z), at(e, -h, z)); s.quad(name, at(r, h, y), at(b, h, y), at(e, h, z), at(q, h, z));
      if (y >= up(OPEN) - 0.01) s.quad(name, at(b, h, y), at(b, -h, y), at(e, -h, z), at(e, h, z));
    }
    const [y, r, b] = rows[0], [z, q, e] = rows.at(-1); s.quad(name, at(q, -h, z), at(q, h, z), at(e, h, z), at(e, -h, z)); s.quad(name, at(b, -h, y), at(b, h, y), at(r, h, y), at(r, -h, y));
  };
  /** Thin darker joints down a stone wall, at uneven distances as on the real one. */
  const joints = (f, u0, u1, y0, y1) => { if (far) return; const gaps = [2.1, 0.9, 2.6, 1.5, 3, 1.2]; let u = u0 + 1.1; for (let i = 0; u < u1 - 0.4; u += gaps[i++ % 6]) k.pane(JOINT, f, u - 0.07, u + 0.07, y0, y1, 0.03); };

  // The dome: a dark shell, and copper fins that go on past its open top.
  const n = far ? 26 : FINS * 2, heights = CURVE.map(([y]) => y), shell = [...heights.filter((y) => y < OPEN), OPEN].filter((_, i) => !far || i % 2 === 0 || i > 6);
  s.skin(SHELL, shell.map((y) => ring(reach(y) - 0.85, n).map(([x, q]) => [x, up(y), -q])), { cap: false });
  k.turned(GLASS, 0, 0, [[reach(OPEN) - 0.9, up(OPEN)], [6.4, up(63.9)], [4.2, up(65)], [1.2, up(65.5)]], far ? 12 : 32);
  for (let i = 0; i < FINS; i++) {
    const a = (i / FINS) * 2 * PI, from = far ? 39.7 : STARTS[(i * 5) % 13], levels = [from, ...heights.filter((y) => y > from + 0.3 && y < OPEN && (!far || [48, 54].includes(y))), OPEN, 65.3, 67.8].map(up), out = (y) => reach(y - up(0)), back = (y) => out(y) - 0.9;
    fin(FIN, a, 0.72, levels.slice(0, -2), out, back);
    fin(FIN, a, far ? 0.6 : 0.42, levels.slice(-3), (y) => out(y) - 0.05, (y) => out(y) - 0.6);
    if (far || from < 40) continue;
    // A window under the fin, or a shorter fin a little to its side.
    if (i % 3) fin(FIN, a + 0.045, 0.5, [39.7, ...heights.filter((y) => y > 40 && y < from + 1), from + 1.4].map(up), (y) => out(y) - 0.15, back);
    else fin(DARK, a, 0.8, [39.7, ...heights.filter((y) => y > 40 && y < from - 0.3), from].map(up), (y) => out(y) - 0.78, back);
  }
  // The cross, over 5 m tall above the fins.
  s.box(CROSS, 0, 0, 0.42, 0.42, up(65.3), up(75.7)); s.box(CROSS, 0, 0, 3.9, 0.42, up(73.6), up(74.05));

  // The round drum and the round roof under it.
  const c = far ? 32 : 96, tube = (name, r, y0, y1, wide = 0.4) => { const q = ring(r, c); m.block(name, q, up(y0), up(y1), { cap: false }); const inner = ring(r - wide, c); for (let i = 0; i < c; i++) { const j = (i + 1) % c, g = ([x, z], y) => [x, up(y), -z]; s.quad(name, g(q[i], y1), g(q[j], y1), g(inner[j], y1), g(inner[i], y1)); s.quad(name, g(inner[j], y1 - 1), g(inner[i], y1 - 1), g(inner[i], y1), g(inner[j], y1)); } };
  tube(PALE, 19.4, 33.7, 40.8); k.lid(ROOF, ring(19.2, c), up(39.75)); tube(PALE, 34.3, 32, 35); k.lid(ROOF, ring(34, c), up(33.9));
  for (let q = 0; q < 8; q++) { const mid = (q * PI) / 4, half = q % 2 ? 0.15 : 0.52, steps = q % 2 ? 2 : 6, arc = Array.from({ length: steps + 1 }, (_, i) => mid - half + (2 * half * i) / steps); m.block(ROOF, [...arc.map((a) => [30.3 * cos(a), 30.3 * sin(a)]), ...arc.reverse().map((a) => [24.6 * cos(a), 24.6 * sin(a)])], up(33.8), up(35.3)); }

  // The round hall: stone ribs with tall windows between them.
  const RIBS = 84, top = up(28), gap = (a) => [[PI / 2, 0.135], [0, 0.075], [PI, 0.075]].some(([b, w]) => Math.abs(Math.atan2(sin(a - b), cos(a - b))) < w);
  m.block(DARK, ring(33.3, far ? 42 : RIBS), 0, top, { cap: false });
  for (let i = 0; i < RIBS; i++) {
    const a = ((i + 0.5) / RIBS) * 2 * PI; if (gap(a)) continue;
    fin(STONE, a, 1.5, [0, top], () => 34.35, () => 33.2);
    if (!far && !gap(a + PI / RIBS)) fin(STONE, a + PI / RIBS, 1.25, [0, up(11)], () => 33.75, () => 33.2);
  }
  // The main door faces north, with glass above it and bronze bars. The doors on the east and west fronts are narrower.
  for (const [a, w] of [[PI / 2, 4.4], [0, 2.5], [PI, 2.5]]) {
    const f = { at: (u, y, d = 0) => { const r = 33.6 + d; return [r * cos(a) - u * sin(a), y, -(r * sin(a) + u * cos(a))]; } };
    k.block(DOOR, f, -w, w, 0, up(7), -0.6, 0.1); k.block(DOOR, f, -w, w, up(7), up(7.6), -0.6, 0.3);
    if (!far) for (let u = -w; u <= w + 0.01; u += w / 6) k.block(DOOR, f, u - 0.08, u + 0.08, up(7.6), top, -0.2, 0.25);
  }

  // Four fronts, each a stone frame 5 m thick at the top over an opening 42 m wide.
  const E = 40.2, W = 28.2, IN = 21, UNDER = 28, HIGH = 33.2, cross = [0, 1, 2, 3].flatMap((q) => turned([[E, -W], [E, W], [W, W]], q));
  m.block(STONE, cross, up(UNDER), up(HIGH), { cap: false }); k.lid(SOFFIT, cross, up(UNDER), true); k.lid(ROOF, cross, up(HIGH - 0.7));
  // The low wall around the roof, seen from inside.
  sides(cross).forEach((f) => { const u = f.long / 2; k.block(PALE, f, -u, u, up(HIGH - 0.7), up(HIGH), -0.45, 0); joints(f, -u, u, up(UNDER), up(HIGH)); });
  for (let q = 0; q < 4; q++) for (const w of [1, -1]) {
    const pier = turned(w > 0 ? box(31.3, E, IN, W) : box(31.3, E, -W, -IN), q);
    m.block(STONE, pier, DEEP, up(UNDER), { cap: false }); for (const f of sides(pier)) joints(f, -f.long / 2, f.long / 2, 0, up(UNDER));
  }
  // The chapels in the corners, with narrow windows, and the terraces they stand on.
  for (let q = 0; q < 4; q++) {
    const plan = turned(CORNER, q); m.block(STONE, plan, DEEP, up(14.6), { cap: false }); k.lid(ROOF, plan, up(14.4));
    m.block(PALE, turned(box(28, E, 28, E), q), DEEP, up(2.7));
    if (!far) sides(plan).forEach((f, i) => { for (let u = -f.long / 2 + 0.8, j = i; u < f.long / 2 - 0.4; u += 1.35, j++) { k.pane(JOINT, f, u - 0.42, u - 0.34, up(2.7), up(14.6), 0.03); if (j % 2) k.pane(DARK, f, u - 0.17, u + 0.17, up(j % 4 === 1 ? 3 : 8.5), up(j % 4 === 1 ? 9.5 : 14), 0.05); } });
  }
  // The low hall in front of the south side, with one long window.
  m.block(PALE, SOUTH, DEEP, up(3.3)); m.block(DARK, SOUTH.map(([x, y]) => [x * 0.98, y + 0.5]), up(3.3), up(4.8), { cap: false }); m.block(PALE, SOUTH, up(4.8), up(6.1), { base: true });
  // The floor under it all, and the steps to the main door.
  m.block(PALE, cross, DEEP, FLOOR);
  for (let i = 0; i < 6; i++) m.block(PALE, box(-23, 23, E - 0.2, E + 4 - i * 0.7), DEEP, FLOOR - (6 - i) * 0.15);
  for (const w of [1, -1]) m.block(STONE, box(min(23 * w, 39 * w), min(23 * w, 39 * w) + 16, E, E + 1), DEEP, up(2.4));
  m.settle(TEMPLE.at, TEMPLE.turn);
  return m;
}
