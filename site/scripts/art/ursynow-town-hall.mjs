// Ursynów Town Hall at 61 KEN Avenue, drawn in code and put on the map.
// The outline comes from OpenStreetMap, and heights from GUGiK's 3D building models (LoD2) and surface model (NMPT, 0.5 m). Windows, colors and small details are read from openly licensed photos on Wikimedia Commons, and the roof from GUGiK's aerial photo.
// Run with: node site/scripts/art/ursynow-town-hall.mjs. It follows the map's ground, so run it again after the ground changes.
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { grounds } from "./grounds.mjs";
import { box } from "./masonry.mjs";

const { PI, cos, sin, max, min, round, abs } = Math, folder = new URL("../../../places/pl/ursynow/", import.meta.url).pathname, { model, install } = grounds(folder);
const SEA = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")).hills.low, FLOOR = 104.45, DEEP = -2.5;
/** Outlines of the letters on the tower, from the typeface Geist (OFL), in thousandths of their size. */
const LETTERS = JSON.parse(readFileSync(new URL("ursynow-town-hall.json", import.meta.url), "utf8"));

// x runs along the building from Gandhi Street to the tower, n toward KEN Avenue. The building is drawn along its own walls and turned at the end.
const TURN = (-44 * PI) / 180, AT = [730, 383];
const X0 = -48.3, X1 = 41.95, PARK = -10.3, KEN = 9.4, WING = 12.6, TOWER = 19.4, COURT = 17.5, SIDE = 24.5, BACK = 7.7, NOTCH = -43.1, DOORS = 2.3;
const TOP = 23.45, HIGH = 31.95, BASE = 8.5, SOFFIT = 7.4, STOREY = 3.45, STOREYS = [0, 1, 2, 3];
const WHITE = "paint #dad8d0", GREY = "paint #6a6d72", DARK = "paint #4b4e54", BAND = "paint #55585e", POST = "paint #63686d", LINE = "paint #595c61", FRAME = "metal #83878b", GLASS = "glass #6d8ba1", CLEAR = "glass #34495a", DIM = "glass #2a3238", RED = "paint #b3202b", ROOF = "dull #c9c9c5", STEEL = "metal #b4b8ba", LETTER = "paint #f4f4f1", PANEL = "glass #1d2636";

/** The four ways a wall can face. Points on them are given by the building's own x or n, so nothing has to be counted from a middle. */
const face = {
  west: (x) => ({ of: (n) => -n, at: (u, y, d = 0) => [x - d, y, u] }), east: (x) => ({ of: (n) => n, at: (u, y, d = 0) => [x + d, y, -u] }),
  south: (n) => ({ of: (x) => x, at: (u, y, d = 0) => [u, y, d - n] }), north: (n) => ({ of: (x) => -x, at: (u, y, d = 0) => [-u, y, -n - d] }),
};

function townHall(far) {
  const m = model(AT), { k, s } = m, zero = FLOOR - SEA - m.foot;
  /** A window: a frame, a tall pane and a low one. */
  const window = (f, c, wide, a, b, d, glass = GLASS) => {
    const l = c - wide / 2, r = c + wide / 2, bar = a + (b - a) * 0.3;
    if (far) return k.pane(glass, f, l, r, a, b, d + 0.04);
    k.pane(FRAME, f, l, r, a, b, d + 0.03);
    k.pane(glass, f, l + 0.07, r - 0.07, bar + 0.05, b - 0.07, d + 0.06); k.pane(glass, f, l + 0.07, r - 0.07, a + 0.07, bar - 0.05, d + 0.06);
  };
  /** Slats over an opening of the garage. */
  const slats = (f, c, wide, a, b) => { k.pane(DARK, f, c - wide / 2, c + wide / 2, a, b, 0.02); if (!far) for (let y = a + 0.12; y < b; y += 0.3) k.pane(FRAME, f, c - wide / 2, c + wide / 2, y, y + 0.1, 0.05); };
  /** A wall between two spots, whose holes are dark bands with windows: { from, to, y0, y1, at: [middles], wide }. */
  const wall = (name, f, p, q, y0, y1, bands = []) => {
    const [u0, u1] = [f.of(p), f.of(q)].sort((a, b) => a - b), span = (b) => [f.of(b.from), f.of(b.to)].sort((x, y) => x - y);
    k.wall(name, f, u0, u1, y0, y1, 0, far ? [] : bands.map((b) => { const [a, c] = span(b); return { u0: max(a, u0), u1: min(c, u1), y0: b.y0, y1: b.y1, deep: 0.18, side: DARK, fill: (h, d) => k.pane(BAND, f, h.u0, h.u1, h.y0, h.y1, d) }; }));
    for (const b of bands) {
      const [a, c] = span(b); if (far) k.pane(BAND, f, a, c, b.y0, b.y1, 0.03);
      for (const v of b.at) window(f, f.of(v), b.wide, b.y0 + 0.08, b.y1 - 0.08, far ? 0.03 : -0.18);
      // A thin dark frame stands out around every band.
      if (!far) { k.block(DARK, f, a, c, b.y0 - 0.06, b.y0, 0, 0.14); k.block(DARK, f, a, c, b.y1, b.y1 + 0.06, 0, 0.14); if (!b.open) for (const v of [a - 0.06, c]) k.block(DARK, f, v, v + 0.06, b.y0 - 0.06, b.y1 + 0.06, 0, 0.14); }
    }
  };
  const middles = (from, to, count) => Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 0.5)) / count);
  const storeys = (y0, y1, list) => STOREYS.flatMap((i) => list.map((b) => ({ ...b, y0: y0 + i * STOREY, y1: y1 + i * STOREY })));
  /** Joints between the grey panels. */
  const joints = (f, p, q, y0, y1, step, rows) => {
    if (far) return; const [a, b] = [f.of(p), f.of(q)].sort((x, y) => x - y), count = max(1, round((b - a) / step));
    for (let i = 1; i < count; i++) { const u = a + ((b - a) * i) / count; k.pane(LINE, f, u - 0.02, u + 0.02, y0, y1, 0.012); }
    for (const y of rows) if (y > y0 && y < y1) k.pane(LINE, f, a, b, y - 0.02, y + 0.02, 0.014);
  };
  /** Low joints that the pale concrete was cast with. */
  const seams = (f, p, q, rows) => { if (far) return; const [a, b] = [f.of(p), f.of(q)].sort((x, y) => x - y); for (const y of rows) k.pane("paint #c3c1b9", f, a, b, y - 0.015, y + 0.015, 0.012); };
  /** A wall of glass with posts and rails. */
  const curtain = (f, p, q, y0, y1, posts, rails, glass = CLEAR) => {
    const [a, b] = [f.of(p), f.of(q)].sort((x, y) => x - y), count = max(1, round((b - a) / posts)); k.pane(glass, f, a, b, y0, y1, 0);
    for (let i = 0; i <= count; i += far ? 3 : 1) { const u = a + ((b - a) * i) / count; if (far) k.pane(POST, f, u - 0.08, u + 0.08, y0, y1, 0.03); else k.block(FRAME, f, max(a, u - 0.035), min(b, u + 0.035), y0, y1, 0, 0.09); }
    if (!far) for (const y of rails) k.block(FRAME, f, a, b, y - 0.035, y + 0.035, 0, 0.07);
  };
  const LOW = [9.35, 11.2], TALL = [9.35, 11.9], rows = [2.95, 4.4, 7.7, BASE, 12.6, 16, 19.45, 22.9, 26.5, 29.2];

  // ---- the side along the parking lot: five rows of bands on each floor, with louvers and windows in the grey base.
  const park = face.south(PARK), end = face.west(X0), tail = face.east(X1), ken = face.north(KEN);
  const at = [[0, 11.7, 4], [12.7, 35, 8], [35.9, 56.8, 8], [57.7, 77.3, 7], [78.2, 90.25, 4]].map(([a, b, c], i) => ({ from: X0 + a, to: X0 + b, wide: 1.55, open: i === 0 || i === 4, at: middles(X0 + a + (i ? 0.1 : 0.7), X0 + b - (i === 4 ? 0.7 : 0.1), c) }));
  wall(WHITE, park, X0, X1, BASE, TOP, storeys(...LOW, at)); seams(park, X0, X1, [22.3]);
  wall(GREY, park, X0, X1, DEEP, BASE); joints(park, X0, X1, 0, BASE, 1.37, [3.4, 7.9]);
  const lower = at.slice(0, 3).flatMap((b) => b.at).filter((x) => x < 6);
  for (const [i, x] of lower.entries()) { window(park, park.of(x), 1.5, 4.5, 7.4, 0); if (i % 9 !== 6) slats(park, park.of(x), 1.5, 0.35, 3); else k.block(DARK, park, x - 0.8, x + 0.8, 0, 2.7, 0, 0.05); }

  // ---- the end at Gandhi Street: bands around the corner, blank concrete, and a passage under the corner by the avenue.
  const RIGHT = PARK + 11.9;
  wall(WHITE, end, PARK, KEN, BASE, TOP, storeys(...LOW, [{ from: PARK, to: RIGHT, wide: 1.7, open: true, at: [1.95, 4.95, 7.85, 10.75].map((v) => PARK + v) }])); seams(end, RIGHT + 0.3, KEN, [11.95, 15.4, 18.85, 22.3]);
  wall(GREY, end, PARK, DOORS, DEEP, BASE); wall(GREY, end, DOORS, KEN, SOFFIT, BASE); joints(end, PARK, KEN, SOFFIT, BASE, 1.4, [7.9]); joints(end, PARK, DOORS, 0, SOFFIT, 1.4, [3.4]);
  for (const v of [1.95, 4.95, 7.85, 10.75]) { window(end, end.of(PARK + v), 1.6, 4.5, 7.4, 0); slats(end, end.of(PARK + v), 1.6, 0.35, 3); }

  // ---- the side along the avenue: rows of tall windows over a wall of glass.
  wall(WHITE, ken, X0, COURT, BASE, TOP, storeys(...TALL, [{ from: X0 + 0.5, to: COURT - 0.35, wide: 1.5, at: middles(X0 + 0.55, COURT - 0.4, 24) }]));
  wall(GREY, ken, X0, COURT, SOFFIT, BASE); joints(ken, X0, COURT, SOFFIT, BASE, 1.37, []);
  curtain(ken, NOTCH, COURT, 0, SOFFIT, 1.35, [2.7, 4.3, 5.9, SOFFIT - 0.05]); m.block(GREY, box(NOTCH, COURT, DOORS, KEN), DEEP, 0, { cap: false });
  // The passage: a thick post at the corner, glass behind, a dark ceiling and a red door.
  m.block(GREY, box(X0, X0 + 1.6, KEN - 1.6, KEN), DEEP, SOFFIT, { cap: false }); k.lid(DARK, box(X0, NOTCH, DOORS, KEN), SOFFIT, true); k.lid("stone #a4a29c", box(X0, NOTCH, DOORS, KEN), 0.04);
  curtain(face.west(NOTCH), DOORS, KEN, 0, SOFFIT, 1.4, [2.7, 4.3, 5.9]); wall(GREY, face.north(DOORS), X0, NOTCH, 0, SOFFIT); joints(face.north(DOORS), X0, NOTCH, 0, SOFFIT, 1.3, [3.4]);
  /** A red doorway standing out from a wall, `c` its middle. */
  const doorway = (f, c, wide, high, out, roof = 0) => {
    const [l, r] = [c - wide / 2, c + wide / 2]; k.block(RED, f, l, l + 0.45, 0, high, 0, out); k.block(RED, f, r - 0.45, r, 0, high, 0, out); k.block(RED, f, l - roof, r, high - 0.45, high, 0, out + (roof ? 1 : 0));
    k.pane(CLEAR, f, l + 0.45, r - 0.45, 0, high - 0.45, 0.12); if (!far) for (let i = 0; i < 4; i++) { const u = l + 0.45 + ((wide - 0.9) * i) / 3; k.block(FRAME, f, max(l + 0.45, u - 0.05), min(r - 0.45, u + 0.05), 0, high - 0.45, 0.1, 0.2); } if (!far) k.block(FRAME, f, l + 0.45, r - 0.45, 2.2, 2.3, 0.1, 0.2);
  };
  doorway(face.west(NOTCH), -4.6, 2.9, 3.3, 0.5);

  // ---- the glass court between the two parts, with its own roof, and the main entrance below.
  const court = face.north(BACK), slip = face.east(COURT), inner = face.west(SIDE);
  curtain(court, COURT, SIDE, BASE, TOP, 1.4, STOREYS.flatMap((i) => [BASE + 0.4 + i * STOREY, 11.1 + i * STOREY]), DIM); if (!far) for (const i of STOREYS) k.pane(DARK, court, -SIDE, -COURT, BASE + i * STOREY, BASE + 0.4 + i * STOREY, 0.03);
  wall(GREY, court, COURT, SIDE, DEEP, BASE); joints(court, COURT, SIDE, 3.4, BASE, 1.4, [5.9]); wall(GREY, slip, BACK, KEN, DEEP, BASE); wall(WHITE, slip, BACK, KEN, BASE, TOP);
  doorway(court, -(COURT + SIDE) / 2, 5, 3.3, 1.35, 1);
  if (!far) for (const u of [-1.05, 1.05]) for (const y of [4.4, 5.35]) k.block(RED, court, -(COURT + SIDE) / 2 + u - 0.9, -(COURT + SIDE) / 2 + u + 0.9, y, y + 0.7, 0, 0.05);
  wall(WHITE, inner, BACK, WING, BASE, TOP, storeys(...TALL, [{ from: BACK, to: 11.1, wide: 1.4, open: true, at: [10.1] }])); wall(GREY, inner, BACK, WING, DEEP, BASE); joints(inner, BACK, WING, 0, BASE, 1.3, [3.4, 7.9]);
  // Four glass slopes over the court.
  const [p, q, r, t] = [[COURT, -3.7], [SIDE, -3.7], [SIDE, BACK], [COURT, BACK]].map(([x, n]) => [x, TOP + 0.45, -n]), ridge = [[21, 24.4, 0.6], [21, 24.4, -3.9]];
  for (const w of [[p, q, ridge[0]], [q, r, ridge[1], ridge[0]], [r, t, ridge[1]], [t, p, ridge[0], ridge[1]]]) for (let i = 1; i + 1 < w.length; i++) s.tri(GLASS, w[0], w[i], w[i + 1]);
  m.block(STEEL, box(COURT, SIDE, -3.7, BACK), TOP - 0.35, TOP + 0.45, { cap: false });
  if (!far) {
    const over = (x) => TOP + 0.5 + 0.75 * (1 - abs(x - 21) / 3.5);
    for (let n = -3.3; n < BACK - 0.2; n += 0.95) { const y = min(1, (n + 3.7) / 3.1, (BACK - n) / 3.8), c = 3.5 * (1 - y); for (const w of [-1, 1]) s.bar(STEEL, [21 + w * 3.45, TOP + 0.5, -n], [21 + w * c, over(21 + w * c), -n], 0.07, 0.07); if (c > 0.1) s.bar(STEEL, [21 - c, over(21 - c), -n], [21 + c, over(21 + c), -n], 0.07, 0.07); }
  }

  // ---- the end by the tower: two groups of windows, and grey panels below.
  const five = [8.6, 6, 3.4, 0.8, -1.8].map((v) => v - 0.05);
  wall(WHITE, tail, PARK, WING, BASE, TOP, storeys(...LOW, [{ from: PARK, to: -4.3, wide: 1.6, open: true, at: [-8.4, -5.6] }, { from: -3.3, to: 9.9, wide: 1.6, at: five }])); seams(tail, 10.2, WING, [22.3]);
  wall(GREY, tail, PARK, WING, DEEP, BASE); joints(tail, PARK, WING, 0, BASE, 1.35, [3.4, 7.9]);
  for (const n of [-2.3, 0.5, 3.3, 6.1, 8.9, 11.7]) { window(tail, n, 1.6, 4.5, 7.4, 0); if (n > 3) slats(tail, n, 1.6, 0.2, 2.9); }
  k.block(DARK, tail, -3.1, -1.4, 0, 2.6, 0, 0.05);

  // ---- the tower, all in grey panels, with a glass corner toward the avenue.
  const street = face.north(TOWER), out = face.west(SIDE), GLAZED = 21.9, G0 = X1 - 5.25, G1 = TOWER - 3.4;
  wall(GREY, tail, WING, TOWER, DEEP, HIGH); joints(tail, WING, TOWER, 0, HIGH, 0.97, rows);
  for (const i of STOREYS) window(tail, WING + 4.6, 1.65, 9.2 + i * 3.37, 11.85 + i * 3.37, 0); for (const n of [1.65, 4.6]) { window(tail, WING + n, 1.65, 4.6, 7.5, 0); slats(tail, WING + n, 1.65, 0.2, 2.9); }
  wall(GREY, street, X1, SIDE, GLAZED, HIGH); wall(GREY, street, X1, G0, DEEP, GLAZED); joints(street, X1, SIDE, GLAZED, HIGH, 1.09, rows); joints(street, X1, G0, 0, GLAZED, 1.05, rows);
  wall(GREY, out, WING, TOWER, GLAZED, HIGH); wall(GREY, out, WING, G1, DEEP, GLAZED); joints(out, WING, TOWER, GLAZED, HIGH, 1.13, rows); joints(out, WING, G1, 0, GLAZED, 1.13, rows);
  wall(GREY, face.south(WING), SIDE, X1, TOP - 0.35, HIGH); joints(face.south(WING), SIDE, X1, TOP, HIGH, 1.09, rows);
  for (const [f, a, b, list] of [[street, G0, SIDE, [[G0 - 0.15, G0 - 3.3], [G0 - 4.1, SIDE + 0.9]]], [out, G1, TOWER, [[G1 + 0.1, TOWER - 0.55]]]]) {
    const [u0, u1] = [f.of(a), f.of(b)].sort((x, y) => x - y); k.pane("glass #3f464d", f, u0, u1, 0, GLAZED, -0.06);
    for (const [c, d] of list) { const [l, w] = [f.of(c), f.of(d)].sort((x, y) => x - y); for (let i = 0; i < 5; i++) k.pane("glass #7592a6", f, l, w, i ? 9.3 + (i - 1) * 3.37 : 3.5, i ? 11.8 + (i - 1) * 3.37 : 7.9, -0.03); k.pane(DIM, f, l, w, 0.1, 2.7, -0.03); }
    if (far) continue; const count = round((u1 - u0) / 0.82);
    for (let i = 0; i <= count; i++) { const u = u0 + ((u1 - u0) * i) / count; k.block(POST, f, max(u0, u - 0.03), min(u1, u + 0.03), 0, GLAZED, -0.06, 0.04); }
    for (const y of [2.9, 3.5, 4.4, 7.9, ...STOREYS.flatMap((i) => [9.3, 10, 11.8].map((v) => v + i * 3.37)), GLAZED]) k.block(POST, f, u0, u1, y - 0.03, y + 0.03, -0.06, 0.02);
  }

  // The name of the office, on both narrow sides of the tower.
  const write = (f, middle, text, wide, y, size, d0, d1, name) => {
    const long = [...text].reduce((n, c) => n + (LETTERS[c]?.wide ?? 250), 0), squeeze = wide / ((long * size) / 1000); let u = middle - wide / 2;
    for (const c of text) {
      const { wide: step, rings } = LETTERS[c], to = ([a, b]) => [u + (a * size * squeeze) / 1000, y + (b * size) / 1000], area = (r) => ShapeUtils.area(r.map((v) => new Vector2(...v)));
      for (const outer of rings.filter((r) => area(r) < 0)) {
        const holes = rings.filter((r) => area(r) > 0 && r.every(([a, b]) => a > min(...outer.map((v) => v[0])) && a < max(...outer.map((v) => v[0])) && b > min(...outer.map((v) => v[1])) && b < max(...outer.map((v) => v[1])))), all = [outer, ...holes].flat();
        for (const three of ShapeUtils.triangulateShape(outer.map((v) => new Vector2(...v)), holes.map((h) => h.map((v) => new Vector2(...v))))) { const [a, b, e] = three.map((i) => to(all[i])), left = (b[0] - a[0]) * (e[1] - a[1]) > (b[1] - a[1]) * (e[0] - a[0]); s.tri(name, ...(left ? [a, b, e] : [a, e, b]).map((v) => f.at(...v, d1))); }
        if (!far) for (const ring of [outer, ...holes]) ring.forEach((a, i) => { const b = to(ring[(i + 1) % ring.length]), v = to(a); s.quad("paint #b9bab8", f.at(...b, d0), f.at(...v, d0), f.at(...v, d1), f.at(...b, d1)); });
      }
      u += (step * size * squeeze) / 1000;
    }
  };
  for (const f of [tail, out]) { const c = f.of((WING + TOWER) / 2); if (!far) { write(f, c, "Urząd Dzielnicy", 5.75, 28.75, 1.15, 0.1, 0.22, LETTER); write(f, c, "m.st. Warszawy", 5.75, 26.05, 1.05, 0.1, 0.22, LETTER); } write(f, c, "Ursynów", 5.85, 27.2, 1.95, 0.1, 0.24, LETTER); }
  // The clock: two thin rings, twelve marks and two hands, at ten past ten.
  const c = street.of(X1 - 3.3), y = 28.6, hand = (turn, long, wide) => { const a = (turn * PI) / 180, [e, g] = [sin(a), cos(a)], spot = (v, w) => street.at(c + e * v + g * w, y + g * v - e * w, 0.12); s.quad(LETTER, spot(-0.25, wide), spot(-0.25, -wide), spot(long, -wide), spot(long, wide)); s.quad(LETTER, spot(long, wide), spot(long, -wide), spot(-0.25, -wide), spot(-0.25, wide)); };
  for (const r of [1.62, 1.34]) k.hoop(LETTER, street, [c, y], [[r, 0.02], [r, 0.1], [r - 0.06, 0.1], [r - 0.06, 0.02]], far ? 16 : 40);
  if (!far) for (let i = 0; i < 12; i++) { const a = (i * PI) / 6, [e, g] = [sin(a), cos(a)], spot = (v, w) => street.at(c + e * v + g * w, y + g * v - e * w, 0.09); s.quad(LETTER, spot(1.34, 0.03), spot(1.34, -0.03), spot(1.6, -0.03), spot(1.6, 0.03)); s.quad(LETTER, spot(1.6, 0.03), spot(1.6, -0.03), spot(1.34, -0.03), spot(1.34, 0.03)); }
  hand(305, 0.95, 0.07); hand(60, 1.4, 0.05);

  // ---- the hall that stands out over the parking lot, on one block of its own.
  const H = [7.3, 27.3, -19.1, PARK], [LOWEST, LID] = [4.6, 12.7], front = face.south(H[2]);
  k.wall(WHITE, front, H[0], H[1], LOWEST, LID, 0, [{ u0: 10.9, u1: 25.1, y0: 5.9, y1: 8.6, deep: 0.35, side: DARK, fill: (h, d) => k.pane(GLASS, front, h.u0, h.u1, h.y0, h.y1, d) }]);
  if (!far) { for (let u = 11.1; u < 25.1; u += 0.62) k.block(DARK, front, u, u + 0.07, 5.75, 8.7, -0.05, 0.25); for (const v of [6.5, 8.6]) k.block(DARK, front, 10.9, 25.1, v, v + 0.07, 0, 0.2); }
  wall(WHITE, face.west(H[0]), H[2], H[3], LOWEST, LID); wall(WHITE, face.east(H[1]), H[2], H[3], LOWEST, LID); for (const f of [front, face.west(H[0]), face.east(H[1])]) seams(f, f === front ? H[0] : H[2], f === front ? H[1] : H[3], f === front ? [10.6] : [7, 9.6]);
  k.lid(DARK, box(...H), LOWEST, true); k.lid("dull #8f8d88", box(...H), LID - 0.3); m.block(GREY, box(7.9, 16.8, -18.2, -14.6), DEEP, LOWEST, { cap: false }); curtain(park, 9, 26, 0, LOWEST, 1.6, [2.4], DIM);
  /** The inner side of a roof's edge, and its top. */
  const edge = (name, ring, y0, y1, wide = 0.35) => ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * wide, ((b[0] - a[0]) / l) * wide], [e, g] = [a, b].map((v) => [v[0] + n[0], v[1] + n[1]]), at3 = ([x, z], h) => [x, h, -z]; s.quad(name, at3(a, y1), at3(b, y1), at3(g, y1), at3(e, y1)); s.quad(name, at3(g, y0), at3(e, y0), at3(e, y1), at3(g, y1)); });
  edge(WHITE, box(...H), LID - 0.3, LID);

  // ---- the roofs, with what the aerial photo shows on them.
  const main = [[X0, PARK], [X1, PARK], [X1, WING], [SIDE, WING], [SIDE, BACK], [COURT, BACK], [COURT, KEN], [X0, KEN]];
  k.lid(ROOF, main, TOP - 0.35); edge("metal #8b8e90", main, TOP - 0.35, TOP); const crown = box(SIDE, X1, WING, TOWER); k.lid(ROOF, crown, HIGH - 0.35); edge("metal #5d6064", crown, HIGH - 0.35, HIGH);
  const unit = (x0, x1, n0, n1, high, name = STEEL) => m.block(name, box(x0, x1, n0, n1), TOP - 0.35, TOP - 0.35 + high);
  unit(-31.8, -28.2, -2.4, 2.2, 2.3, "metal #d3d5d4"); unit(11.3, 15, -2.5, 2, 2.3, "metal #d3d5d4"); unit(-39, -36, -4, 1.4, 1.7); unit(-13.4, -8, 1.5, 3.7, 1.7); unit(30, 34, -1, 6, 1.8); unit(35, 38.6, -2, 5, 2, "metal #d3d5d4");
  if (!far) {
    // Air ducts, coolers in rows, dark solar panels and two masts.
    for (const [a, b] of [[[-33, 3.2], [-14, 3.2]], [[-28, 0.3], [11, 0.3]], [[-37, -4.7], [-12.4, -4.7]], [[-11, -4.7], [9, -4.7]], [[-12.6, 1], [-12.6, -4.7]], [[-9, 1], [-9, -4.7]], [[31, 6], [40, 6]]]) s.bar(STEEL, [a[0], TOP + 0.3, -a[1]], [b[0], TOP + 0.3, -b[1]], 1, 0.75);
    for (const [x, n, count] of [[-32, 5.5, 8], [2.5, 5, 6], [30, 8.5, 5], [38.6, -5, 1]]) for (let i = 0; i < count; i++) unit(x + i * 1.65, x + i * 1.65 + 1.1, n, n + 0.9, 1.3, "metal #9da1a3");
    for (const [x0, x1, n] of [[-46.8, -37.2, 7], [-46.8, -37.2, 5.2], [-46.8, -43, 3.4], [-8, -2, 7], [-8, -2, 5.2], [-41, -19.6, -8.6], [-15.4, 10, -8.6], [13.6, 29.4, -8.6]]) for (let x = x0; x < x1; x += 1.07) { const z = (e, h) => [e, TOP - 0.35 + h, 0], a = [x, TOP - 0.2, -n], b = [x + 1, TOP - 0.2, -n]; s.quad(PANEL, a, b, [x + 1, TOP + 0.1, -n - 1.3], [x, TOP + 0.1, -n - 1.3]); s.quad(STEEL, [x + 1, TOP - 0.35, -n - 1.3], [x, TOP - 0.35, -n - 1.3], [x, TOP + 0.1, -n - 1.3], [x + 1, TOP + 0.1, -n - 1.3]); }
    for (const [x, n] of [[-47, -2.5], [-47, 3], [X1 - 0.8, WING + 0.9], [X1 - 0.8, TOWER - 0.9], [SIDE + 1, TOWER - 0.9]]) { const y = x > 0 ? HIGH : TOP; k.turned(STEEL, x, n, [[0.07, y - 0.6], [0.05, y + 2.6]], 6); for (const w of [-0.3, 0.3]) s.bar("paint #e2e3e1", [x + w, y + 0.9, -n], [x + w, y + 2.4, -n], 0.22, 0.14); }
  }
  k.lower(-zero); m.settle(AT, TURN); return m;
}

await install("ursynow-town-hall", {
  make: () => ({ m: townHall(false), light: townHall(true) }), name: "Ursynów Town Hall", building: "w5857805", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/ursynow-town-hall.mjs",
  notes: "Outline from OpenStreetMap, heights from GUGiK's 3D building models (LoD2) and surface model (NMPT, 0.5 m). Windows, colors and small details are estimated from openly licensed photos on Wikimedia Commons, and the machines on the roof from GUGiK's aerial photo. The wall under the hall is hidden in the photos, so it is guessed. The clock always shows ten past ten.",
});
