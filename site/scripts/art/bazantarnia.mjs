// The church of Blessed Ladislaus of Gielniów in Ursynów, its bell tower, and Przy Bażantarni Park beside them, drawn in code and put on the map.
// Outlines come from OpenStreetMap, and heights from GUGiK's open surface model (NMPT, 0.5 m) and roof shapes (LoD2). Windows, colors and small details are read from openly licensed photos.
// Run with: node site/scripts/art/bazantarnia.mjs [names]. What lies on the ground follows the map's ground, so run it again after the ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { grounds } from "./grounds.mjs";
import { box, grow, sides } from "./masonry.mjs";
import { egg, join, mesh, rod } from "./sculpt.mjs";

const { PI, cos, sin, min, max, abs, hypot, round, floor } = Math, folder = new URL("../../../places/pl/ursynow/", import.meta.url).pathname, { model, ground, install, CENTER, KX, KY } = grounds(folder);
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/bazantarnia.mjs", COLORS = "Colors and small details are estimated from openly licensed photos on Wikimedia Commons.";
/** How high above the sea the map's zero is, in meters. Building heights below count from the churchyard, 106.2 m above the sea. */
const SEA = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")).hills.low, YARD = 106.2, DEEP = -2.5;
const deg = (a) => (a * PI) / 180, near = (make) => () => { const [m, light] = [false, true].map(make); return { m, light }; };
/** The church's own directions: its middle dome, and the way it is turned. x is to the right of someone who stands inside and looks at the doors' side from above, n is toward the doors. */
const AT = [2103, -907], TURN = deg(28.2);

const WHITE = "paint #f1efe8", ROOF = "roof #8e3733", EDGE = "roof #5b2a2c", AMBER = "glass #85642f", BLUE = "glass #4d6379", DARK = "copper #4b4540", BAR = "metal #3b322c", BEIGE = "paint #d9bf8a", DOOR = "wood #a9682f", PLINTH = "stone #75423f", STEP = "stone #b9b6ae", BRONZE = "metal #3d3029", BROWN = "copper #6e5a47";

/** Tools for a building drawn in the church's directions. */
function yard(far) {
  const m = model(AT), { k, s } = m, zero = YARD - SEA - m.foot;
  const t = {
    m, k, s, far, zero,
    /** A flat piece that faces up, or down. */
    flat(name, pts, up = true) { for (let i = 1; i + 1 < pts.length; i++) { const [a, b, c] = [pts[0], pts[i], pts[i + 1]].map(([x, n, y]) => [x, y, -n]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); ny > 0 === up ? s.tri(name, a, b, c) : s.tri(name, a, c, b); } },
    /** A roof piece with a thickness: red above, dark at its edge and white below. */
    plate(pts, thick = 0.28) { t.flat(ROOF, pts); if (far) return; const low = pts.map(([x, n, y]) => [x, n, y - thick]); t.flat(WHITE, low, false); pts.forEach((p, i) => { const j = (i + 1) % pts.length, q = [p, pts[j], low[j], low[i]].map(([x, n, y]) => [x, y, -n]); s.quad(EDGE, ...q); s.quad(EDGE, ...[...q].reverse()); }); },
    /** A side to draw on, tangent to a round wall. */
    round: (x, n, r, a) => ({ at: (u, y, d = 0) => [x + (r + d) * cos(a) - u * sin(a), y, -(n + (r + d) * sin(a) + u * cos(a))] }),
    disc(name, f, [u, y], r, d, c = 20) { for (let i = 0; i < c; i++) { const [a, b] = [i, i + 1].map((j) => (j / c) * 2 * PI); s.tri(name, f.at(u, y, d), f.at(u + r * cos(a), y + r * sin(a), d), f.at(u + r * cos(b), y + r * sin(b), d)); } },
    /** A round window with a cross in it. */
    eye(f, [u, y], r, fill = BLUE) { t.disc(fill, f, [u, y], r, 0.04, far ? 8 : 20); if (far) return; k.hoop(WHITE, f, [u, y], [[r + 0.16, 0], [r + 0.16, 0.12], [r, 0.12], [r, 0.02]], 20); k.block(BAR, f, u - 0.05, u + 0.05, y - r, y + r, 0.04, 0.08); k.block(BAR, f, u - r, u + r, y - 0.05, y + 0.05, 0.04, 0.08); if (r > 0.8) k.hoop(BAR, f, [u, y], [[r * 0.55, 0.04], [r * 0.55, 0.09], [r * 0.45, 0.09], [r * 0.45, 0.04]], 16); },
    /** A tall window on a wall: glass between frames, with a round top or a flat one. */
    tall(f, u, w, y0, y1, { arch = true, fill = AMBER, rows = 1.05, frame = WHITE, d = 0.05, sash = false } = {}) {
      const r = w / 2, top = arch ? y1 - r : y1;
      k.pane(fill, f, u - r, u + r, y0, top, d);
      if (arch) { const c = far ? 6 : 14; for (let i = 0; i < c; i++) { const [a, b] = [i, i + 1].map((j) => (j / c) * PI); s.tri(fill, f.at(u, top, d), f.at(u + r * cos(a), top + r * sin(a), d), f.at(u + r * cos(b), top + r * sin(b), d)); } }
      if (far) return;
      for (const v of [-1, 1]) { const [a, b] = [v * r, v * (r + 0.1)].sort((p, q) => p - q); k.block(frame, f, u + a, u + b, y0, top, 0, d + 0.1); }
      if (arch) k.hoop(frame, f, [u, top], [[r + 0.1, 0], [r + 0.1, d + 0.1], [r, d + 0.1], [r, d]], 14, 0, 0.5); else k.block(frame, f, u - r - 0.1, u + r + 0.1, y1, y1 + 0.1, 0, d + 0.1);
      k.block(EDGE, f, u - r - 0.18, u + r + 0.18, y0 - 0.12, y0, 0, d + 0.2);
      k.block(BAR, f, u - 0.035, u + 0.035, y0, arch ? y1 : top, d, d + 0.04); const c = max(1, round((top - y0) / rows)); for (let i = 1; i <= c; i++) if (i < c || arch) k.block(BAR, f, u - r, u + r, y0 + ((top - y0) * i) / c - 0.03, y0 + ((top - y0) * i) / c + 0.03, d, d + 0.04);
      if (sash) k.block(BAR, f, u - r, u + r, y0 + (top - y0) * 0.62, y0 + (top - y0) * 0.62 + 0.09, d, d + 0.09);
    },
    pipe(f, u, y0, y1) { if (!far) k.block(EDGE, f, u - 0.07, u + 0.07, y0, y1, 0.02, 0.16); },
    /** A dome on a round wall, with its lantern and cross. */
    dome(x, n, wall, y0, rings, lantern, cross, c = 48) {
      const [r, y1, flange] = lantern, base = rings.at(-1)[1], w = far ? 16 : c; k.turned(WHITE, x, n, [[wall, y0], [wall, rings[0][1]]], w); k.turned(EDGE, x, n, [[wall, rings[0][1] - 0.02], rings[0], rings[1]], w); k.turned(ROOF, x, n, rings.slice(1), w);
      k.turned(AMBER, x, n, [[r * 0.93, base - 0.3], [r * 0.93, y1]], 8);
      if (!far) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, f = t.round(x, n, r * 0.93, a); k.block(DARK, f, -0.13, 0.13, base - 0.3, y1, -0.1, r * 0.09); } for (let i = 0; i < 8; i++) { const f = t.round(x, n, r * 0.86, ((i + 0.5) / 8) * 2 * PI); for (let y = base + 0.8; y < y1 - 0.3; y += 0.85) k.block(DARK, f, -r * 0.36, r * 0.36, y, y + 0.06, 0, 0.09); } }
      k.turned(DARK, x, n, [[r, y1 - 0.05], [flange, y1], [flange, y1 + 0.22], [r * 0.9, y1 + 0.4], [0.05, y1 + 0.5]], far ? 8 : 20); t.cross(x, n, ...cross);
    },
    /** A cross of round bars, seen from the doors. */
    cross(x, n, y0, y1, wide, thick = 0.26, name = DARK) { const y = y0 + (y1 - y0) * 0.7; s.bar(name, [x, y0, -n], [x, y1, -n], thick); s.bar(name, [x - wide / 2, y, -n], [x + wide / 2, y, -n], thick); },
    done() { k.lower(-zero); for (const b of m.bodies) b.y += zero; m.settle(AT, TURN); return m; },
  };
  return t;
}
const EAST = (x) => ({ at: (u, y, d = 0) => [x + d, y, -u] }), WEST = (x) => ({ at: (u, y, d = 0) => [x - d, y, u] }), NORTH = (n) => ({ at: (u, y, d = 0) => [-u, y, -n - d] }), SOUTH = (n) => ({ at: (u, y, d = 0) => [u, y, d - n] });
const kept = new Map(), once = (id, f) => { if (!kept.has(id)) kept.set(id, f()); return kept.get(id); };
/** Christ with open hands, or a friar who holds up a cross. 1.8 m tall. He looks along x. */
const saint = (kind) => once(kind, () => mesh((x, y, z) => {
  let d = egg(x, y - 0.35, z, 0.27, 0.75, 0.31); d = join(d, egg(x, y - 1.12, z, 0.19, 0.38, 0.26), 0.12); d = join(d, egg(x + 0.02, y - 1.65, z, 0.115, 0.15, 0.1), 0.05); d = join(d, egg(x - 0.05, y - 1.55, z, 0.1, 0.2, 0.13), 0.05);
  if (kind === "christ") for (const w of [-1, 1]) { d = join(d, rod(x, y, z, [0, 1.36, 0.22 * w], [0.1, 1.05, 0.38 * w], 0.1, 0.09), 0.06); d = join(d, rod(x, y, z, [0.1, 1.05, 0.38 * w], [0.34, 0.92, 0.44 * w], 0.08, 0.045), 0.05); }
  else { d = join(d, rod(x, y, z, [0, 1.38, -0.2], [0.24, 1.6, -0.36], 0.1, 0.08), 0.06); d = join(d, rod(x, y, z, [0.24, 1.6, -0.36], [0.3, 1.98, -0.4], 0.075, 0.045), 0.05); d = join(d, rod(x, y, z, [0, 1.34, 0.22], [0.24, 1.12, 0.06], 0.1, 0.06), 0.06); d = join(d, rod(x, y, z, [0.3, 1.95, -0.4], [0.3, 2.4, -0.4], 0.028, 0.028), 0.01); d = join(d, rod(x, y, z, [0.3, 2.24, -0.53], [0.3, 2.24, -0.27], 0.028, 0.028), 0.01); }
  return max(d, -y);
}, [-0.4, -0.05, -0.7, 0.55, 2.5, 0.7], 0.06));

// ---- the church
function church(far) {
  const t = yard(far), { k, s, flat, plate, eye, tall, pipe } = t, X = 18.1, IN = 15.3, B = 9;
  // The tall aisles stand in four corners, and step back beside the two round chapels.
  for (const e of [-1, 1]) for (const [n0, n1] of [[10.8, 28], [-32.4, -10.8]]) {
    const ring = e > 0 ? box(B, X, n0, n1) : box(-X, -B, n0, n1), out = e > 0 ? EAST(X) : WEST(-X), u = (n) => n * e, front = n1 > 0, end = front ? NORTH(28) : SOUTH(-32.4), v = (x) => (front ? -x : x);
    s.skin(WHITE, [DEEP, 15.1].map((y) => ring.map(([x, n]) => [x, y, -n])), { cap: false });
    if (!far) k.ledge(PLINTH, ring, [[0.05, 0], [0.05, 0.45], [0, 0.46]]);
    const rows = front ? [20.2, 14.4] : [-16, -21.5, -27]; for (const n of rows) { tall(out, u(n), 1.5, 2.9, 11.5, { sash: true }); eye(out, [u(n), 13.3], 0.65); }
    tall(end, v(e * 14.4), 1.45, 4.3, 11.5, { sash: true });
    for (const n of front ? [17.3, 27.7, 11.1] : [-13.2, -18.8, -24.3, -32.1]) pipe(out, u(n), 0, 14.9); pipe(end, v(e * 11.4), 0, 14.9); pipe(end, v(e * 17.8), 0, 14.9);
    // Its roof rises from wide eaves to a low upper story.
    const [nn, near0, top] = front ? [29.6, 10.4, 26.4] : [-34, -10.4, -31];
    plate([[e * 19.7, near0, 15.15], [e * 19.7, nn, 15.15], [e * IN, top, 16.1], [e * IN, near0, 16.1]]); plate([[e * 19.7, nn, 15.15], [e * (front ? 8.6 : 9.6), nn, 15.15], [e * (front ? 8.6 : 9.6), top, 16.1], [e * IN, top, 16.1]]);
    // The raised end of the upper story, under a roof of its own.
    const c = front ? 23.4 : -27.4, q = [[e * 10.6, c - 2.7], [e * 15.35, c - 2.7], [e * 15.35, c + 2.7], [e * 10.6, c + 2.7]], r = e > 0 ? q : [...q].reverse(), w = grow(r, 0.45), mid = [e * 13, c, 19.75];
    s.skin(WHITE, [16, 18.5].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); w.forEach((p, i) => flat(ROOF, [[...p, 18.5], [...w[(i + 1) % 4], 18.5], mid])); if (!far) k.ledge(EDGE, r, [[0, 18.35], [0.45, 18.35], [0.45, 18.52]]);
  }
  for (const [n, e] of [[28, 1], [28, -1]]) eye(NORTH(n), [-e * 14.4, 13.3], 0.65);
  for (const e of [-1, 1]) eye(SOUTH(-32.4), [e * 14.4, 13.3], 0.65);
  // The walls behind the chapels, with a low and a lower roof on each side of them.
  for (const e of [-1, 1]) {
    const out = e > 0 ? EAST(IN) : WEST(-IN); k.pane(WHITE, out, -10.9, 10.9, DEEP, 16.1, 0);
    for (const g of [-1, 1]) {
      eye(out, [g * 8 * e, 13.4], 0.62); eye(out, [g * 8 * e, 11], 0.95);
      const a = [[e * IN, g * 5], [e * X, g * 5], [e * X, g * 10.8], [e * IN, g * 10.8]], b = [[e * IN, g * 4.6], [e * 20.5, g * 4.6], [e * 20.5, g * 5.6], [e * X, g * 10.8], [e * IN, g * 10.8]], turn = (r) => (e * g > 0 ? r : [...r].reverse());
      s.skin(WHITE, [DEEP, 8.6].map((y) => turn(a).map(([x, n]) => [x, y, -n])), { cap: false }); s.skin(WHITE, [DEEP, 3.1].map((y) => turn(b).map(([x, n]) => [x, y, -n])), { cap: false });
      plate([[e * (X + 0.6), g * 4.4, 8.6], [e * (X + 0.6), g * 10.9, 8.6], [e * IN, g * 10.9, 9.5], [e * IN, g * 4.4, 9.5]], 0.2);
      plate([[e * 21, g * 4.5, 3], [e * 21, g * 6, 3], [e * (X + 0.7), g * 11.2, 3], [e * (X - 0.05), g * 10.9, 3.9], [e * (X - 0.05), g * 4.5, 3.9]], 0.2);
      const f = e > 0 ? EAST(X) : WEST(-X); eye(f, [g * 8.2 * e, 6.2], 0.95);
    }
  }
  // The low upper story: a band of small windows under a second roof.
  for (const e of [-1, 1]) {
    const f = e > 0 ? EAST(IN) : WEST(-IN), n0 = -31, n1 = 26.4;
    k.pane(WHITE, f, min(n0 * e, n1 * e), max(n0 * e, n1 * e), 16, 17.65, 0.02);
    for (const [g, n] of [[NORTH(n1), -1], [SOUTH(n0), 1]]) k.pane(WHITE, g, min(n * e * B, n * e * IN), max(n * e * B, n * e * IN), 16, 18.5, 0);
    plate([[e * 15.9, n0 - 0.5, 17.6], [e * 15.9, n1 + 0.5, 17.6], [e * B, n1 + 0.5, 18.65], [e * B, n0 - 0.5, 18.65]]);
    for (let n = n0 + 1.6; n < n1 - 7; n += 2.05) if (abs(n + 27.4) > 3.4) { k.pane(BLUE, f, n * e - 0.68, n * e + 0.68, 16.45, 17.2, 0.05); if (!far) k.block(WHITE, f, n * e - 0.03, n * e + 0.03, 16.45, 17.2, 0.05, 0.09); }
    if (!far) { for (const n of [16.5, 12.6, -14, -18.4]) { s.box(WHITE, e * 11.4, -n, 0.9, 2.1, 18, 20); s.box(EDGE, e * 11.4, -n, 1.05, 2.25, 20, 20.1); } }
  }
  // The nave, with its gable to the square and a cross of light in it.
  const F = NORTH(28), D = 0.85;
  for (const e of [-1, 1]) k.pane(WHITE, e > 0 ? EAST(8.8) : WEST(-8.8), min(-20 * e, 28.8 * e), max(-20 * e, 28.8 * e), 18.2, 20.2, 0);
  for (const e of [-1, 1]) { plate([[e * 9.5, -20, 20.1], [e * 9.5, 29.4, 20.1], [0, 29.4, 22.55], [0, -20, 22.55]], 0.3); k.pane(WHITE, e > 0 ? EAST(8.8) : WEST(-8.8), e > 0 ? 28 : -28.85, e > 0 ? 28.85 : -28, DEEP, 20.1, 0); }
  k.wall(WHITE, F, -4.2, 4.2, 0, 20, D, far ? [] : [{ u0: -2.35, u1: 2.35, y0: 7.2, y1: 18.3, deep: 0.45, arch: true }]);
  for (const e of [-1, 1]) { const [a, b] = [4.2 * e, 8.8 * e].sort((p, q) => p - q); k.pane(WHITE, F, a, b, 0, 15.7, D - 0.25); k.block(WHITE, F, a, b, 15.7, 20, 0, D); if (!far) k.pane(WHITE, e > 0 ? EAST(4.2) : WEST(-4.2), e > 0 ? 28.6 : -28.85, e > 0 ? 28.85 : -28.6, 0, 15.7, 0); }
  k.slab(WHITE, F, [[-8.8, 20], [8.8, 20], [8.8, 20.1], [0, 22.35], [-8.8, 20.1]], 0, D);
  const g = far ? D + 0.03 : D - 0.4; k.pane(BLUE, F, -2.35, 2.35, 7.2, 16, g); for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((j) => (j / 12) * PI); s.tri(BLUE, F.at(0, 15.95, g), F.at(2.35 * cos(a), 15.95 + 2.35 * sin(a), g), F.at(2.35 * cos(b), 15.95 + 2.35 * sin(b), g)); }
  k.block(BEIGE, F, -0.52, 0.52, 7.2, 18.25, g, g + 0.3); k.block(BEIGE, F, -2.3, 2.3, 15.2, 16.2, g, g + 0.3);
  if (!far) { for (const u of [-1.75, -1.15, 1.15, 1.75]) k.block(BAR, F, u - 0.03, u + 0.03, 7.2, 17.2, g, g + 0.06); for (let y = 8.2; y < 15; y += 1) k.block(BAR, F, -2.35, 2.35, y, y + 0.06, g, g + 0.06); }
  t.cross(0, 29.1, 22.4, 24.6, 1.2, 0.14); t.cross(0, -16.5, 22.4, 24.2, 1, 0.13);
  // The porch: a wide roof on brackets over five doors.
  const P = NORTH(33.6), up = 0.6, eave = 5.55;
  k.pane(WHITE, P, -10.4, 10.4, 0, 5.4, 0); s.skin(WHITE, [DEEP, 4.6].map((y) => box(-10.4, 10.4, 28, 33.58).map(([x, n]) => [x, y, -n])), { cap: false });
  plate([[-8.8, 38.2, eave], [8.8, 38.2, eave], [8.2, 28.7, 7.35], [-8.2, 28.7, 7.35]], 0.3); for (const e of [-1, 1]) plate([[e * 8.8, 38.2, eave], [e * 8.2, 28.7, 7.35], [e * 12.1, 28.1, 4.7], [e * 12.1, 33.6, 3.95]], 0.3);
  s.skin(WHITE, [[4.5, 0], [6.1, 0]].map(([y]) => box(-8.4, 8.4, 28.6, 33.6).map(([x, n]) => [x, y, -n])), { cap: false });
  for (const x of [-7.5, -2.6, 2.6, 7.5]) { const w = 0.42; for (const e of [-1, 1]) s.tri(WHITE, ...(e > 0 ? [[x + w, 3.4, -33.6], [x + w + 0.3, 5.3, -37.9], [x + w, 6.1, -33.6]] : [[x - w, 3.4, -33.6], [x - w, 6.1, -33.6], [x - w - 0.3, 5.3, -37.9]])); s.quad(WHITE, [x - w, 3.4, -33.6], [x - w - 0.3, 5.3, -37.9], [x + w + 0.3, 5.3, -37.9], [x + w, 3.4, -33.6]); k.turned(WHITE, x, 33.6, [[0.42, up], [0.42, 3.4]], far ? 6 : 14); }
  const door = (u, w, h, leaves = 2) => { k.block("wood #7a4a22", P, u - w / 2 - 0.12, u + w / 2 + 0.12, up, up + h + 0.12, 0, 0.08); k.pane(DOOR, P, u - w / 2, u + w / 2, up, up + h, 0.1); if (!far) { for (let j = 0; j < leaves; j++) for (let i = 0; i < 6; i++) for (const q of [0, 1]) { const l = w / leaves, a = u - w / 2 + j * l + l * (0.1 + q * 0.42); k.block("wood #96592a", P, a, a + l * 0.36, up + (h * (i + 0.14)) / 6, up + (h * (i + 0.86)) / 6, 0.1, 0.14); } k.pane(BAR, P, u - 0.02, u + 0.02, up, up + h, 0.13); } };
  door(0, 3.4, 3.1); door(-5.05, 2.7, 2.6); door(5.05, 2.7, 2.6); door(-9.1, 1.7, 2.6, 1); k.pane("wood #8a5a2c", P, 7.95, 10.25, up, up + 2.7, 0.08); k.pane("paint #d8cfb8", P, 8.1, 10.1, up + 1.1, up + 2.5, 0.1);
  for (const u of [-5.05, 5.05]) eye(P, [u, up + 3.95], 1.05, "glass #6d7b7c"); for (const u of [-9.1, 9.1]) eye(P, [u, up + 3.35], 0.4, "glass #6d7b7c");
  { const c = [0, up + 3.45], n = far ? 6 : 16; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => (j / n) * PI); s.tri("glass #6d7b7c", P.at(...c, 0.05), P.at(1.45 * cos(a), c[1] + 1.45 * sin(a), 0.05), P.at(1.45 * cos(b), c[1] + 1.45 * sin(b), 0.05)); } if (!far) { k.hoop(WHITE, P, c, [[1.6, 0], [1.6, 0.12], [1.45, 0.12], [1.45, 0.03]], 16, 0, 0.5); for (const a of [0.2, 0.4, 0.6, 0.8]) s.bar(BAR, P.at(0, c[1], 0.07), P.at(1.45 * cos(a * PI), c[1] + 1.45 * sin(a * PI), 0.07), 0.05); } }
  if (!far) for (const [u, a, b] of [[-2.6, "paint #3f63a8", "gold #c79a3e"], [2.6, "paint #b8343a", "gold #c79a3e"]]) { k.block("wood #a9682f", NORTH(36.3), u - 0.5, u + 0.5, 4.45, 5.35, 0, 0.12); k.pane(WHITE, NORTH(36.3), u - 0.4, u + 0.4, 4.55, 5.25, 0.13); k.pane(a, NORTH(36.3), u - 0.24, u + 0.24, 4.62, 5.02, 0.14); k.pane(b, NORTH(36.3), u - 0.12, u + 0.12, 5.04, 5.2, 0.14); }
  for (let i = 0; i < 4; i++) s.skin(i ? STEP : "stone #a9a59c", [i ? up - 0.15 * i - 0.15 : DEEP, up - 0.15 * i].map((y) => box(-14.2, 14.2, 27.9, 39.2 + i * 0.42).map(([x, n]) => [x, y, -n]))); s.skin(STEP, [DEEP, 0.12].map((y) => box(-14.2, 14.2, 27.9, 40.4).map(([x, n]) => [x, y, -n])));
  if (!far) for (const x of [-9.7, -4, 4, 9.7]) { s.box("stone #a7a59f", x, -38.4, 1.7, 0.6, up, up + 0.65); s.box("plain #5b7a35", x, -38.4, 1.5, 0.45, up + 0.65, up + 0.95); }
  s.box("stone #8d8a84", 0, -34, 1.1, 1.1, 6, 7.3); if (far) k.turned(BRONZE, 0, 34, [[0.6, 7.3], [0.5, 9.6], [0.1, 10.9]], 6); else t.m.body(BRONZE, saint("christ"), [0, 34], 7.3, PI / 2, 1.95);
  // The four domes.
  t.dome(0.1, 0.6, 11, 16, [[12.15, 31], [12.2, 31.3], [11.2, 31.95], [10, 33.1], [9, 34.5], [8, 35.65], [7, 36.6], [6, 37.45], [4.6, 38.35], [3, 38.95], [1.65, 39.2]], [1.65, 43.5, 2.25], [50.6, 56.8, 3, 0.34], 60);
  k.turned(DARK, 0.1, 0.6, [[2.2, 43.7], [1.75, 44.4], [1.2, 46.8], [0.75, 49], [0.42, 50.9]], far ? 8 : 20); if (!far) k.turned(DARK, 0.1, 0.6, [[0.42, 50.8], [0.75, 50.9], [0.75, 51.05], [0.3, 51.1]], 12);
  for (let i = 0; i < 12; i++) { const f = t.round(0.1, 0.6, 11, deg(15 + i * 30)); tall(f, 0, 1.15, 23.6, 29.8, { frame: "paint #a98a63" }); tall(f, 0, 1.15, 18.4, 22.4, { arch: false, frame: "paint #a98a63" }); if (i % 2) pipe(t.round(0.1, 0.6, 11, deg(i * 30)), 0, 18, 31); }
  t.dome(0.3, -26.4, 8.2, 8, [[9.2, 24.4], [9.25, 24.7], [8.1, 25.6], [7, 27], [6, 28.15], [5, 29.05], [4, 29.75], [2.7, 30.4], [1.4, 30.7]], [1.4, 34.2, 1.95], [34.6, 38, 1.7, 0.24], 48);
  for (let i = 0; i < 7; i++) tall(t.round(0.3, -26.4, 8.2, deg(180 + i * 30)), 0, 0.95, 18.6, 23.2, { frame: "paint #a98a63" });
  { const arc = (r) => Array.from({ length: far ? 10 : 28 }, (_, i, a = deg(180 + (i / (far ? 9 : 27)) * 180)) => [0.45 + r * cos(a), -27.4 + r * sin(a)]); const w = arc(10.3), o = arc(11), q = arc(8.1); s.skin(WHITE, [DEEP, 9.2].map((y) => w.map(([x, n]) => [x, y, -n])), { cap: false }); for (let i = 0; i + 1 < w.length; i++) { flat(ROOF, [[...o[i], 9.2], [...o[i + 1], 9.2], [...q[i + 1], 11.3], [...q[i], 11.3]]); if (!far) flat(EDGE, [[...o[i], 9.19], [...o[i + 1], 9.19], [...w[i + 1], 9.19], [...w[i], 9.19]], false); } for (let i = 1; i < 6; i++) tall(t.round(0.45, -27.4, 10.3, deg(180 + i * 30)), 0, 1.1, 3, 7.4); }
  for (const [x, a] of [[-20.2, PI], [20.4, 0]]) {
    t.dome(x, 0.35, 5.2, DEEP, [[5.9, 16.9], [5.95, 17.2], [5.05, 17.9], [4.2, 18.75], [3.4, 19.35], [2.4, 19.9], [1.3, 20.15]], [1.3, 23.1, 1.8], [23.5, 27.1, 1.8, 0.24], 36);
    const f = t.round(x, 0.35, 5.2, a), W = 1.85, top = 16.2; k.slab(WHITE, f, [[-W, 3.2], [W, 3.2], [W, top - 0.9], ...[0.2, 0.35, 0.5, 0.65, 0.8].map((q) => [W * cos(q * PI), top - 0.9 + 1.5 * sin(q * PI)]), [-W, top - 0.9]], -0.6, 0.75);
    const h = { at: (u, y, d = 0) => f.at(u, y, d + 0.75) }; tall(h, 0, 1.7, 4.4, 12.2, { arch: false }); tall(h, 0, 1.7, 13, 15.1, { rows: 2 });
  }
  return t.done();
}

// ---- the bell tower: seven floors of offices under an open belfry.
function belfry(far) {
  const t = yard(far), { k, s, tall, eye } = t, [X, N] = [-44.1, 26], H = 4.55, body = box(X - H, X + H, N - H, N + H), ringAt = (r, y) => r.map(([x, n]) => [x, y, -n]), S = 25.2;
  s.skin(WHITE, [DEEP, S - 0.1].map((y) => ringAt(body, y)), { cap: false }); k.ledge(PLINTH, body, [[0.05, 0], [0.05, 0.5], [0, 0.51]]);
  k.ledge(WHITE, body, [[0, S - 1.5], [0.1, S - 1.45], [0.1, S - 0.15]]); s.skin(EDGE, [S - 0.15, S + 0.05].map((y) => ringAt(grow(body, 0.5), y)), { base: true }); k.lid(ROOF, grow(body, 0.5), S + 0.06);
  sides(body).forEach((f, i) => {
    for (let j = 0; j < 7; j++) { const y = 2 + j * 3.15; k.pane("glass #5d6f7c", f, -0.62, 0.62, y, y + 1.4, 0.04); if (far) continue; for (const [a, b, c, d] of [[-0.7, -0.6, y, y + 1.4], [0.6, 0.7, y, y + 1.4], [-0.7, 0.7, y + 1.4, y + 1.5], [-0.05, 0.05, y, y + 1.4], [-0.75, 0.75, y - 0.1, y]]) k.block(c < y ? EDGE : WHITE, f, a, b, c, d, 0, 0.1); }
    if (i > 1) eye(f, [0, 23.9 - 0.5], 0.55, "glass #3a444c");
    // The belfry's walls hang from the roof on round columns, each cut open by an arch.
    const W = 4.35, R = 2.35, q = -0.25, low = 27.9, mid = 28.15, arch = Array.from({ length: far ? 7 : 15 }, (_, j, a = [0, PI]) => { const b = a[1] * (j / (far ? 6 : 14)); return [R * cos(b), mid + R * sin(b)]; });
    k.slab(WHITE, f, [[W, low], [W, 30.85], [-W, 30.85], [-W, low], [-R, low], ...arch.reverse(), [R, low]], q - 0.45, q);
    for (const e of [-1, 1]) { const p = f.at(e * 2.95, 0, q - 0.35); k.turned(WHITE, p[0], -p[2], [[0.27, S], [0.27, low + 0.1]], far ? 6 : 14); }
    if (!far) { for (const y of [S + 0.55, S + 1.05]) s.bar(BAR, f.at(-H, y, 0.1), f.at(H, y, 0.1), 0.05); for (let u = -H; u <= H + 0.01; u += H / 4) s.bar(BAR, f.at(u, S, 0.1), f.at(u, S + 1.05, 0.1), 0.05); }
  });
  const e = grow(body, 0.45), c = grow(body, -0.3); s.skin(WHITE, [30.85, 30.95].map((y) => ringAt(body, y)), { base: true }); s.skin("copper #3a2c25", [30.9, 31.15].map((y) => ringAt(e, y)), { base: true }); s.skin(BROWN, [ringAt(e, 31.15), ringAt(c, 31.75)]);
  k.turned(BROWN, X, N, [[4.2, 31.6], [4.12, 32.3], [3.85, 33.1], [3.3, 34], [2.5, 34.75], [1.6, 35.2], [0.95, 35.35]], far ? 14 : 40);
  k.turned(BROWN, X, N, [[1, 35.1], [1, 39.1]], 8); k.turned("copper #54453a", X, N, [[1.18, 39.05], [1.18, 39.25], [0.85, 39.65], [0.3, 39.95], [0.05, 40]], 8); t.cross(X, N, 39.9, 42.4, 1.3, 0.1, "metal #a8aaa8");
  // The great bell Władysław, 2.33 m across, in its steel frame.
  k.turned("gold #8a6a3a", X, N, [[1.16, 26.4], [1.12, 26.6], [0.85, 27.2], [0.68, 28], [0.6, 28.35], [0.2, 28.6]], far ? 8 : 20); s.bar(BAR, [X - 2.6, 28.75, -N], [X + 2.6, 28.75, -N], 0.35);
  if (!far) for (const g of [-1, 1]) for (const v of [-1, 1]) { s.bar(BAR, [X + g * 2.4, S, -N - v * 1.7], [X + g * 1.5, 28.7, -N], 0.16); s.bar(BAR, [X + g * 2.4, S + 0.2, -N - v * 1.7], [X + g * 2.4, 30.8, -N - v * 1.7], 0.14); }
  return t.done();
}

// ---- the parish house, the funeral home and the shed behind it
/** A row of plain windows on a side. */
function windows(t, f, us, ys, w, h, fill = BLUE) { for (const u of us) for (const y of ys) { t.k.pane(fill, f, u - w / 2, u + w / 2, y, y + h, 0.03); if (t.far) continue; for (const [a, b, c, d] of [[-w / 2 - 0.07, -w / 2, y, y + h], [w / 2, w / 2 + 0.07, y, y + h], [-w / 2 - 0.07, w / 2 + 0.07, y + h, y + h + 0.07], [-0.035, 0.035, y, y + h]]) t.k.block(WHITE, f, u + a, u + b, c, d, 0, 0.09); t.k.block(EDGE, f, u - w / 2 - 0.12, u + w / 2 + 0.12, y - 0.1, y, 0, 0.16); } }
const spread = (long, gap, edge = 1.6) => { const n = max(1, round((long - 2 * edge) / gap)); return Array.from({ length: n + 1 }, (_, i) => -long / 2 + edge + ((long - 2 * edge) * i) / n); };
/** Slopes from an outline up to the same outline, `inward` meters in and `up` meters higher. */
function hip(t, ring, y, inward, up, name = ROOF, eave = 0.6) {
  const a = grow(ring, eave), b = grow(ring, -inward); a.forEach((p, i) => { const j = (i + 1) % a.length; t.flat(name, [[...p, y], [...a[j], y], [...b[j], y + up], [...b[i], y + up]]); if (!t.far) t.flat(WHITE, [[...p, y - 0.02], [...a[j], y - 0.02], [...ring[j], y - 0.02], [...ring[i], y - 0.02]], false); });
  t.s.skin(EDGE, [y - 0.16, y].map((h) => a.map(([x, n]) => [x, h, -n])), { cap: false }); t.k.lid(name, b, y + up);
}
function parish(far) {
  const t = yard(far), { k, s } = t, walls = (r, y0, y1) => s.skin(WHITE, [y0, y1].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }), LOW = -3.6;
  const main = [[-33.4, -37], [-33.4, -9.6], [-51.8, -9.6], [-51.8, -22.4], [-42.6, -22.4], [-42.6, -37]], tower = box(-51.8, -44, -22.4, -16.5), wing = box(-42.7, -33.3, -43.9, -36.9);
  walls(main, LOW, 14.5); hip(t, main, 14.5, 1.1, 0.9); walls(grow(main, -1.1), 15.3, 16.5); hip(t, grow(main, -1.1), 16.4, 2.4, 0.6, ROOF, 0.4);
  sides(main).forEach((f, i) => { const us = spread(f.long, 2.7); windows(t, f, us, [0.9, 4, 7.1, 10.2, 12.6], 1.15, 1.45); if (!far) k.block(PLINTH, f, -f.long / 2, f.long / 2, LOW, i > 1 ? -2.5 : 0.35, 0, 0.05); });
  sides(grow(main, -1.1)).forEach((f) => windows(t, f, spread(f.long, 2.7), [15.5], 1, 0.7));
  walls(tower, 14.4, 17); s.skin(EDGE, [16.95, 17.1].map((y) => grow(tower, 0.6).map(([x, n]) => [x, y, -n])), { base: true }); { const r = grow(tower, 0.6), c = [-47.9, -19.45, 18.5]; r.forEach((p, i) => t.flat(ROOF, [[...p, 17.1], [...r[(i + 1) % 4], 17.1], c])); } sides(tower).forEach((f) => windows(t, f, spread(f.long, 2.6), [15.45], 1, 1));
  walls(wing, LOW, 6.1); s.quad(ROOF, [-43.1, 6.1, 44.4], [-32.9, 6.1, 44.4], [-32.9, 7.4, 36.95], [-43.1, 7.4, 36.95]); for (const x of [-42.7, -33.3]) { const p = [[x, 6, 43.9], [x, 6, 36.9], [x, 7.3, 36.9]]; s.tri(WHITE, ...(x < -40 ? [p[1], p[0], p[2]] : p)); } windows(t, sides(wing)[0], [-2.8, 0, 2.8], [0.9, 3.7], 1.15, 1.3);
  k.block(DOOR, sides(main)[0], -0.9, 0.9, 0, 2.4, 0, 0.06); t.plate([[-32.9, -26, 2.9], [-31.2, -26, 2.75], [-31.2, -20.6, 2.75], [-32.9, -20.6, 2.9]], 0.15);
  return t.done();
}
function hall(far) {
  const t = yard(far), { k, s, flat } = t, GREY = "roof #8b939b", WALL = "paint #dfe2d8", [w, e, a, b] = [-79.6, -60.5, -27.3, 17.9], r = box(w, e, a, b);
  s.skin(WALL, [-3.6, 2.8].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); const cut = [[w, 5.3], [-74, 7.6], [-67, 5], [-67, 3.8], [e, 2.9]];
  for (const n of [a, b]) flat(WALL, n === b ? [[w, n, 2.8], [w, n, 5.3], [-74, n, 7.6], [-67, n, 5], [-67, n, 2.8]] : [[w, n, 2.8], [w, n, 5.3], [-74, n, 7.6], [-67, n, 5], [-67, n, 2.8]]);
  for (const [n, d] of [[a, 1], [b, -1]]) { const f = n === a ? SOUTH(a) : NORTH(b), q = d; k.slab(WALL, f, [[q * w, 2.8], [q * -67, 2.8], [q * -67, 5], [q * -74, 7.6], [q * w, 5.3]].slice()[q > 0 ? "slice" : "reverse"](), -0.05, 0); k.slab(WALL, f, [[q * -67, 2.8], [q * e, 2.8], [q * e, 2.9], [q * -67, 3.8]][q > 0 ? "slice" : "reverse"](), -0.05, 0); }
  k.pane(WALL, WEST(w), a, b, 2.8, 5.3, 0); k.pane(WHITE, EAST(-67), -b, -a, 3.7, 5, 0); windows(t, { at: (u, y, d = 0) => [-67 + d, y, u] }, [], [], 1, 1); for (let n = a + 2; n < b - 1; n += 2.6) k.pane(BLUE, EAST(-67), n - 0.9 > 0 ? -n - 0.9 : -n - 0.9, -n + 0.9, 3.95, 4.7, 0.04);
  for (const [p, q] of [[0, 1], [1, 2], [3, 4]]) { const [x0, y0] = cut[p], [x1, y1] = cut[q], g = p ? 0 : 0.4, h = q === 1 ? 0 : 0.4; flat(GREY, [[x0 - g, a - 0.4, y0 - g * 0.3], [x1 + h, a - 0.4, y1 - h * 0.2], [x1 + h, b + 0.4, y1 - h * 0.2], [x0 - g, b + 0.4, y0 - g * 0.3]]); }
  windows(t, EAST(e), Array.from({ length: 12 }, (_, i) => 24 - i * 3.6), [0.8], 1.5, 1.4); windows(t, WEST(w), Array.from({ length: 12 }, (_, i) => -24 + i * 3.6), [1.2], 1.5, 1.6); k.block(DOOR, NORTH(b), 69.5, 71.7, 0, 2.4, 0, 0.06); k.block("stone #6b7078", NORTH(b), 66, 74.5, 2.8, 3, 0, 1.6);
  return t.done();
}
function shed(far) {
  const t = yard(far), { k, s, flat } = t, r = box(-40.5, -17.8, -61.3, -52), mid = -56.65;
  s.skin(WHITE, [-3, 4].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false });
  for (const [f, q] of [[EAST(-17.8), 1], [WEST(-40.5), -1]]) k.slab(WHITE, f, [[-4.65 + q * mid, 4], [4.65 + q * mid, 4], [q * mid, 7]], -0.05, 0);
  flat(ROOF, [[-41, -61.9, 3.7], [-17.3, -61.9, 3.7], [-17.3, mid, 7.1], [-41, mid, 7.1]]); flat(ROOF, [[-41, mid, 7.1], [-17.3, mid, 7.1], [-17.3, -51.4, 3.7], [-41, -51.4, 3.7]]);
  windows(t, SOUTH(-61.3), [-37, -33, -25, -21], [1.1], 1.2, 1.3); windows(t, NORTH(-52), [21, 37], [1.1], 1.2, 1.3); for (const u of [26, 31]) k.block("wood #7a4a22", NORTH(-52), u - 1.3, u + 1.3, 0, 2.6, 0, 0.06);
  return t.done();
}

// ---- the park. Everything below is in meters from the middle of the map, x to the east and y to the north.
const D = JSON.parse(readFileSync(new URL("bazantarnia.json", import.meta.url), "utf8")), pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
const PAVE = "stone #d2b795", GRAVEL = "stone #cdc5b4", KERB = "stone #8f8d89", BIKE = "stone #b77a68", TAR = "stone #8b8a88", EARTH = "stone #a08a68", PLANK = "wood #8a6a4a", GABION = "stone #8c8a82", STEEL = "metal #b9bdbf", POST = "metal #7f8588", CORTEN = "copper #9c4526", RED = "metal #9a2f22", HEDGE = "plain #54752f", SHRUB = "plain #4b6a31", DUSK = "plain #5a3338", ROSES = ["plain #efe6da", "plain #d98a9a", "plain #c43f50"], CONCRETE = "stone #c9c8c2", SEAT = "wood #7c4630", LAWN = "plain #6f8d43", GRANITE = "stone #a5a29b", LAMP = "lamp #fff1d2";
const within = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = [r[i], r[j]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const dice = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }, circle = (x, y, r, c = 32) => Array.from({ length: c }, (_, i) => [x + r * cos((i / c) * 2 * PI), y + r * sin((i / c) * 2 * PI)]);
/** Spots read from the aerial photo, in its own pixels. */
const shot = (list) => list.map(([a, b]) => [1940 + a / 15, -960 - b / 15]), skate = (list) => list.map(([a, b]) => [1825 + a / 20, -970 - b / 20]);
const clump = () => once("clump", () => mesh((x, y, z) => egg(x, y - 0.1, z, 0.42, 0.46, 0.42) + 0.05 * sin(x * 17) * sin(z * 15), [-0.5, 0, -0.5, 0.5, 0.65, 0.5], 0.3));
const HUB = [2005.7, -1018.3];
/** How far a point is from a line between two others. */
const apart = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], q = min(1, max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return hypot(a[0] + d[0] * q - p[0], a[1] + d[1] * q - p[1]); };
/** Every straight piece of a path, with its width. Nothing grows on them. */
const LANES = D.paths.flatMap(([, wide, r]) => { const q = pairs(r); return q.slice(1).map((b, i) => [q[i], b, wide]); });

/** Things that stand in the park, each on the ground under it. */
function park(spot) {
  const m = model(spot), { k, s } = m, low = (p) => m.low(...p), at = ([x, y], h) => [x, m.low(x, y) + h, -y];
  const normals = (r) => r.map((p, i) => { const a = r[max(0, i - 1)], b = r[min(r.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const t = {
    m, k, s, low, at, normals,
    /** A path with smooth bends. */
    ribbon(name, r, wide, lift) { const v = normals(r); for (let i = 0; i + 1 < r.length; i++) { const e = (j, q) => [r[j][0] + v[j][0] * q, r[j][1] + v[j][1] * q]; m.drape(name, [e(i, wide / 2), e(i, -wide / 2), e(i + 1, -wide / 2), e(i + 1, wide / 2)], lift); } },
    ring(name, c, r, wide, lift, n = 40) { const a = circle(...c, r - wide / 2, n), b = circle(...c, r + wide / 2, n); a.forEach((p, i) => m.drape(name, [p, b[i], b[(i + 1) % n], a[(i + 1) % n]], lift)); },
    /** A wall or hedge along a line. Its foot follows the ground, and so does its top. */
    band(name, r, wide, y0, y1, top = name) {
      const v = normals(r), e = (j, q, y) => at([r[j][0] + v[j][0] * q, r[j][1] + v[j][1] * q], y), h = wide / 2, n = r.length - 1;
      for (let i = 0; i < n; i++) { s.quad(name, e(i, -h, y0), e(i + 1, -h, y0), e(i + 1, -h, y1), e(i, -h, y1)); s.quad(name, e(i + 1, h, y0), e(i, h, y0), e(i, h, y1), e(i + 1, h, y1)); s.quad(top, e(i, -h, y1), e(i + 1, -h, y1), e(i + 1, h, y1), e(i, h, y1)); }
      s.quad(name, e(0, h, y0), e(0, -h, y0), e(0, -h, y1), e(0, h, y1)); s.quad(name, e(n, -h, y0), e(n, h, y0), e(n, h, y1), e(n, -h, y1));
    },
    turned(name, p, steps, c = 8) { const y = low(p); k.turned(name, ...p, steps.map(([r, h]) => [r, y + h]), c); },
    bar(name, p, h, q, g, thick, tall) { s.bar(name, at(p, h), at(q, g), thick, tall); },
    /** A square post. */
    post(name, p, h, r = 0.05, from = -0.2) { s.bar(name, at(p, from), at(p, h), r * 2); },
    lamp(p, h = 4.4) { t.turned(STEEL, p, [[0.09, -0.2], [0.07, h]], 6); t.turned(LAMP, p, [[0.1, h - 0.02], [0.28, h + 0.12], [0.1, h + 0.14]], 8); t.turned(STEEL, p, [[0.32, h + 0.13], [0.42, h + 0.26], [0.05, h + 0.32]], 10); },
    /** A long wooden bench on steel legs. `way` is where people look. */
    bench(p, way, long = 1.9) { const c = cos(way), d = sin(way), q = (u, v) => [p[0] + u * d + v * c, p[1] - u * c + v * d], l = long / 2; for (const v of [-0.16, 0, 0.16]) t.bar(SEAT, q(-l, v), 0.44, q(l, v), 0.44, 0.12, 0.05); for (const h of [0.62, 0.8]) t.bar(SEAT, q(-l, -0.29), h, q(l, -0.29), h, 0.04, 0.12); for (const u of [-l + 0.25, l - 0.25]) { t.bar(POST, q(u, 0), -0.1, q(u, 0), 0.42, 0.07); t.bar(POST, q(u, -0.22), 0.4, q(u, -0.3), 0.86, 0.05); } },
    bush(name, p, size, turn = 0) { m.body(name, clump(), p, low(p) - 0.05, turn, size); },
    /** Shrubs over a bed. */
    bed(r, roll, { gap = 1.5, size = 1.5, name = SHRUB, roses = false } = {}) { m.drape(roses ? "plain #6a5a47" : "plain #58703a", r, 0.05); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); for (let x = min(...xs) + gap / 2; x < max(...xs); x += gap) for (let y = min(...ys) + gap / 2; y < max(...ys); y += gap) { const p = [x + (roll() - 0.5) * gap * 0.5, y + (roll() - 0.5) * gap * 0.5]; if (!within(p, r) || LANES.some(([a, b, w]) => apart(p, a, b) < w / 2 + size * 0.42)) continue; t.bush(name, p, size * (0.8 + roll() * 0.4), roll() * 6); if (roses) for (let i = 0; i < 2; i++) { const a = roll() * 6.3, z = size * (0.1 + roll() * 0.2); t.turned(ROSES[floor(roll() * 3)], [p[0] + z * cos(a), p[1] + z * sin(a)], [[0.05, size * 0.5], [0.12, size * 0.56], [0.03, size * 0.62]], 4); } } },
    /** A curved ramp of a skatepark: its high edge runs along a line, and it slopes to the left or the right of it. */
    ramp(r, side, h, wide) { const v = normals(r), cut = [[-0.9, -0.1], [-0.9, h], [0, h], [wide * 0.12, h * 0.68], [wide * 0.4, h * 0.26], [wide, 0.03]]; for (let i = 0; i + 1 < r.length; i++) for (let j = 0; j + 1 < cut.length; j++) { const e = (a, [q, y]) => at([r[a][0] + v[a][0] * q * side, r[a][1] + v[a][1] * q * side], y), f = [e(i, cut[j]), e(i + 1, cut[j]), e(i + 1, cut[j + 1]), e(i, cut[j + 1])]; s.quad(j === 1 ? CONCRETE : "stone #bebdb8", ...(side > 0 ? f : f.reverse())); } for (const i of [0, r.length - 1]) { const e = ([q, y]) => at([r[i][0] + v[i][0] * q * side, r[i][1] + v[i][1] * q * side], y); for (let j = 1; j + 1 < cut.length; j++) for (const f of [[0, j, j + 1], [0, j + 1, j]]) s.tri(CONCRETE, ...f.map((n) => e(cut[n]))); } },
  };
  return t;
}
/** From far away a park is only one slim thing, so that people can walk through the rest of it. */
const mast = (spot, p, h, r = 0.12, name = STEEL) => { const t = park(spot); t.turned(name, p, [[r, 0], [r * 0.8, h]], 5); return t.m; };

/** The paths of the whole park, with hedges, benches and lamps along them. */
function paths() {
  const spot = [2080, -960], t = park(spot), { m } = t, LOOK = { brick: [PAVE, 0.18], asphalt: [TAR, 0.14], gravel: [GRAVEL, 0.1], earth: [EARTH, 0.06], wood: [PLANK, 0.2], bike: [BIKE, 0.22] }, ways = D.paths.map(([kind, wide, r]) => [kind, wide, pairs(r)]);
  for (const [kind, wide, r] of ways) { const [name, lift] = LOOK[kind], g = hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 40 && r.every(([x, y]) => hypot(x - HUB[0], y - HUB[1]) < 8); if (g) continue; if (kind === "brick" || kind === "gravel") t.ribbon(KERB, r, wide + 0.36, 0.02); t.ribbon(name, r, wide, lift); for (const p of [r[0], r.at(-1)]) if (kind !== "earth") m.drape(name, circle(...p, wide / 2, 10), lift); }
  for (const f of D.hedges) {
    const r = pairs(f), edges = r.map((p, i) => { const q = r[(i + 1) % r.length]; return [q[0] - p[0], q[1] - p[1]]; }), e = edges.reduce((a, b) => (hypot(...b) > hypot(...a) ? b : a)), u = e.map((v) => v / hypot(...e)), along = r.map((p) => p[0] * u[0] + p[1] * u[1]), over = r.map((p) => p[1] * u[0] - p[0] * u[1]), [a0, a1, o] = [min(...along), max(...along), (min(...over) + max(...over)) / 2], n = max(1, round((a1 - a0) / 10));
    t.band(HEDGE, Array.from({ length: n + 1 }, (_, i) => { const q = a0 + ((a1 - a0) * i) / n; return [u[0] * q - u[1] * o, u[1] * q + u[0] * o]; }), min(1.6, max(1, max(...over) - min(...over))), -0.2, 0.85);
  }
  // A bench looks at the path beside it.
  for (const p of pairs(D.benches)) { let best = [1e9]; for (const [, , r] of ways) for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]], d = [b[0] - a[0], b[1] - a[1]], q = min(1, max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), e = [a[0] + d[0] * q - p[0], a[1] + d[1] * q - p[1]], l = hypot(...e); if (l < best[0]) best = [l, l > 0.3 ? Math.atan2(e[1], e[0]) : Math.atan2(d[1], d[0]) + PI / 2]; } t.bench(p, best[1]); }
  const lamps = [...pairs(D.lamps), ...shot([[620, 380], [795, 590], [890, 795], [655, 850], [1130, 820], [1290, 670], [180, 1055], [485, 1045], [640, 1260], [815, 1108], [965, 1022], [1180, 1105], [1330, 1368], [375, 1497], [1210, 1680], [135, 1718], [1385, 890], [1380, 385], [370, 935]]), ...skate([[1078, 150], [530, 180], [205, 355], [100, 543], [845, 8]])]; for (const p of lamps) t.lamp(p);
  for (const p of pairs(D.bins)) { t.turned(POST, p, [[0.2, 0.1], [0.2, 0.85], [0.23, 0.87]], 10); t.turned(SEAT, p, [[0.215, 0.18], [0.215, 0.76]], 10); }
  for (const p of pairs(D.tables)) { m.block(PLANK, box(p[0] - 0.9, p[0] + 0.9, p[1] - 0.38, p[1] + 0.38), t.low(p) + 0.68, t.low(p) + 0.75, { base: true }); for (const v of [-0.75, 0.75]) t.bar(PLANK, [p[0] - 0.9, p[1] + v], 0.44, [p[0] + 0.9, p[1] + v], 0.44, 0.26, 0.05); for (const u of [-0.6, 0.6]) { t.bar(POST, [p[0] + u, p[1] - 0.75], 0, [p[0] + u, p[1] + 0.2], 0.7, 0.07); t.bar(POST, [p[0] + u, p[1] + 0.75], 0, [p[0] + u, p[1] - 0.2], 0.7, 0.07); } }
  // Wavy loungers of red slats between white sides.
  pairs(D.loungers).forEach((p, i) => { const a = i * 0.7 + 0.4, c = cos(a), d = sin(a), q = (u, v) => [p[0] + u * c - v * d, p[1] + u * d + v * c], line = [[-1.05, 0.3], [-0.7, 0.42], [-0.3, 0.4], [0.05, 0.36], [0.4, 0.48], [0.75, 0.78], [1.0, 1.05]]; for (let j = 0; j + 1 < line.length; j++) { const [[u, y], [w, z]] = [line[j], line[j + 1]]; for (const f of [0.25, 0.75]) t.bar("wood #a8432c", q(u + (w - u) * f, -0.45), y + (z - y) * f, q(u + (w - u) * f, 0.45), y + (z - y) * f, 0.13, 0.05); for (const v of [-0.42, 0.42]) { const [g, h] = [at0(q(u, v), y - 0.04), at0(q(w, v), z - 0.04)]; t.s.quad("paint #e6e6e2", at0(q(u, v), 0), at0(q(w, v), 0), h, g); t.s.quad("paint #e6e6e2", at0(q(w, v), 0), at0(q(u, v), 0), g, h); } } });
  function at0(p, h) { return t.at(p, h); }
  for (const p of pairs(D.hammocks)) { for (const u of [-1.5, 1.5]) t.post(POST, [p[0] + u, p[1]], 1.5, 0.05); for (let i = 0; i < 6; i++) { const y = (j) => 0.5 + 0.8 * ((j - 3) / 3) ** 2; t.bar("paint #c98b3a", [p[0] - 1.5 + i * 0.5, p[1]], y(i), [p[0] - 1 + i * 0.5, p[1]], y(i + 1), 0.6, 0.04); } }
  // The wooden cross by the eastern path, and two memorial stones.
  { const p = [2281.5, -1048.1]; t.post(PLANK, p, 4.2, 0.12); t.bar(PLANK, [p[0] - 1, p[1]], 3.1, [p[0] + 1, p[1]], 3.1, 0.2); }
  t.turned(GRANITE, [1871.9, -1137], [[0.75, -0.2], [0.8, 0.5], [0.55, 1.1], [0.1, 1.35]], 7);
  return { m, light: mast(spot, lamps.at(-24) ?? lamps[0], 4.6) };
}

/** The round square, the rose garden, the footbridge between stone baskets, and the playgrounds. */
function garden() {
  const t = park(HUB), { m, s, at, low } = t, roll = dice(41), A = Object.fromEntries(Object.entries(D.areas).map(([n, r]) => [n, pairs(r)]));
  m.drape(PAVE, circle(...HUB, 8.6, 48), 0.26); t.ring(KERB, HUB, 8.35, 0.5, 0.3, 48); t.ring(KERB, HUB, 5, 0.4, 0.3, 36);
  D.beds.forEach((f, i) => t.bed(pairs(f), roll, [2, 3, 8, 9, 10, 11].includes(i) ? { gap: 1.35, size: 1.7, roses: true } : i > 11 ? { gap: 1.2, size: 1.2 } : {}));
  // Trees with dark red leaves stand in rows here, over low shrubs of the same color.
  for (const [a, b] of [shot([[690, 1330], [850, 1580]]), shot([[610, 1420], [270, 1700]])]) for (let i = 0; i < 9; i++) t.bush(DUSK, [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8], 3.2, i);
  // Baskets full of stone, in steps on both sides of the sunken path, with the lawn rising to their tops.
  const TALL = [1.7, 0.6, 1.7, 1, 1, 1.1], G = D.walls.map(pairs); G.forEach((r, i) => { t.band(GABION, r, 1, -0.3, TALL[i], "stone #9c9a92"); const v = t.normals(r); for (let j = 0; j + 1 < r.length; j++) for (const h of [0.55, 1.1]) if (h < TALL[i] - 0.2) for (const d of [-0.51, 0.51]) t.bar("stone #6f6d67", [r[j][0] + v[j][0] * d, r[j][1] + v[j][1] * d], h, [r[j + 1][0] + v[j + 1][0] * d, r[j + 1][1] + v[j + 1][1] * d], h, 0.03, 0.05); });
  for (const [i, wide] of [[0, 9], [2, 9]]) { const r = G[i], v = t.normals(r), far = i ? -1 : 1, d = v[2][1] * far > 0 ? 1 : -1; const e = (j, q, y) => at([r[j][0] + v[j][0] * q * d, r[j][1] + v[j][1] * q * d], y); for (let j = 0; j + 1 < r.length; j++) { const ends = (n) => (n === 0 || n === r.length - 1 ? 0.35 : 1), f = [e(j, 0.45, TALL[i] - 0.12), e(j + 1, 0.45, TALL[i] - 0.12), e(j + 1, wide * ends(j + 1), 0), e(j, wide * ends(j), 0)]; const a = f[0], b = f[1], c = f[2], up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; s.quad(LAWN, ...(up ? f : f.reverse())); } for (const [j, w] of [[0, 0.35], [r.length - 1, 0.35]]) { const f = [e(j, 0.45, TALL[i] - 0.12), e(j, wide * w, 0), e(j, 0.45, -0.1)]; s.tri(LAWN, ...f); s.tri(LAWN, ...[...f].reverse()); } }
  // ---- the footbridge: a red arch under a deck of planks, between rails of steel and glass
  { const a = [1958.6, -1009.6], b = [1978.6, -1043.8], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = 28, base = low([1968.6, -1026.7]), rise = (f) => { const g = low([a[0] + u[0] * l * f, a[1] + u[1] * l * f]) - base, e = min(1, min(f, 1 - f) / 0.32), z = e * e * (3 - 2 * e); return base + g + 0.06 + 2.15 * z + 0.75 * sin(PI * min(1, max(0, (f - 0.3) / 0.4))); }, q = (f, w, y = 0) => { const p = [a[0] + u[0] * l * f - u[1] * w, a[1] + u[1] * l * f + u[0] * w]; return [p[0], rise(f) + y, -p[1]]; };
    for (let i = 0; i < N; i++) { const [f, g] = [i / N, (i + 1) / N], mid = (f + g) / 2, over = mid > 0.3 && mid < 0.7; s.quad(over ? PLANK : GRAVEL, q(f, -1.35), q(g, -1.35), q(g, 1.35), q(f, 1.35)); for (const w of [-1, 1]) { const x = 1.45 * w, deep = over ? 0.42 : 6, foot = (h) => { const p = q(h, x); return [p[0], over ? p[1] - deep : low([p[0], -p[2]]) - 0.2, p[2]]; }, side = [foot(f), foot(g), q(g, x, 0.04), q(f, x, 0.04)]; s.quad(over ? RED : GABION, ...side); s.quad(over ? RED : GABION, ...[...side].reverse()); } if (over) s.quad(RED, q(f, 1.45, -0.42), q(g, 1.45, -0.42), q(g, -1.45, -0.42), q(f, -1.45, -0.42));
      if (mid > 0.17 && mid < 0.83) for (const w of [-1.42, 1.42]) { const top = (h) => 0.25 + 0.95 * sin(PI * min(1, max(0, (h - 0.14) / 0.72))) ** 0.5; s.bar(STEEL, q(f, w, top(f)), q(g, w, top(g)), 0.09); const glass = [q(f, w, 0.12), q(g, w, 0.12), q(g, w, top(g) - 0.08), q(f, w, top(f) - 0.08)]; if (i % 2) for (let j = 1; j < 5; j++) s.bar(STEEL, q(f + (g - f) * j / 5, w, 0.1), q(f + (g - f) * j / 5, w, top(mid) - 0.03), 0.025); else { s.quad("glass #9db4b6", ...glass); s.quad("glass #9db4b6", ...glass.reverse()); } s.bar(STEEL, q(f, w, -0.1), q(f, w, top(f)), 0.07); } }
    for (const f of [0.3, 0.7]) { const c = [q(f, -1.45), q(f, 1.45)].map(([x, y, z]) => [x, y, z]), side = [[c[0][0], base - 0.4, c[0][2]], [c[1][0], base - 0.4, c[1][2]], c[1], c[0]]; s.quad(GABION, ...side); s.quad(GABION, ...side.reverse()); } }
  // ---- steel pergolas with a net for the climbing roses
  for (const f of D.pergolas) { const r = pairs(f), v = t.normals(r), e = (j, w) => [r[j][0] + v[j][0] * w, r[j][1] + v[j][1] * w]; for (let j = 0; j + 1 < r.length; j++) { const l = hypot(r[j + 1][0] - r[j][0], r[j + 1][1] - r[j][1]), n = max(1, round(l / 3.4)), mix = (w, g) => { const [a, b] = [e(j, w), e(j + 1, w)]; return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; }; for (const w of [-1.5, 1.5]) t.bar(STEEL, e(j, w), 2.75, e(j + 1, w), 2.75, 0.12, 0.16); for (let i = 0; i <= n; i++) { for (const w of [-1.5, 1.5]) if (i < n || j + 2 === r.length) t.post(STEEL, mix(w, i / n), 2.7, 0.06); t.bar(STEEL, mix(-1.9, i / n), 2.86, mix(1.9, i / n), 2.86, 0.08, 0.1); if (i < n) for (let c = 1; c < 5; c++) t.bar(POST, mix(-1.5, (i + c / 5) / n), 2.84, mix(1.5, (i + c / 5) / n), 2.84, 0.02); } for (const w of [-0.75, 0, 0.75]) t.bar(POST, e(j, w), 2.84, e(j + 1, w), 2.84, 0.02); } }
  // ---- the space playground, on blue rubber behind a hedge
  m.drape("plain #7fb0cf", A.space, 0.14); m.drape("plain #d58f86", circle(...shot([[915, 1430]])[0], 2.7, 24), 0.18); for (const p of shot([[1125, 1385], [975, 1510], [1085, 1470], [880, 1350]])) m.drape("plain #e8dcc0", circle(...p, 0.7, 10), 0.18);
  for (const r of [shot([[790, 1390], [1030, 1160]]), shot([[1080, 1170], [1290, 1570]]), shot([[1290, 1590], [1030, 1720]]), shot([[1010, 1710], [880, 1500]])]) t.band(HEDGE, r, 1, -0.2, 1.05);
  const fence = (r, h, name = POST, gap = 2.4, rails = 2) => r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / gap)); for (let j = 0; j < n; j++) t.post(name, [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n], h, 0.035); for (let j = 0; j < rails; j++) t.bar(name, p, h - (j * h) / rails, q, h - (j * h) / rails, 0.04); });
  fence(A.space, 1.15); fence(A.small, 1.05);
  { // The rocket tower: three floors of brown planks under a steel point, and a long tube to slide down.
    const c = shot([[1008, 1236]])[0], y = low(c), R = 1.45, a = 0.72, q = (u, v) => [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)], ring = (r) => [q(-r, -r), q(r, -r), q(r, r), q(-r, r)];
    for (const p of ring(R)) t.post(STEEL, p, 8.4, 0.08); for (const [h0, h1] of [[1.9, 2.9], [3.1, 5.5], [5.7, 8.2]]) sides(ring(R)).forEach((f) => { for (let u = -R + 0.14; u < R - 0.02; u += 0.29) m.k.block("wood #5e3527", f, u - 0.11, u + 0.11, y + h0, y + h1, 0, 0.05); }); for (const h of [1.8, 3, 5.6]) m.block("wood #5e3527", ring(R), y + h - 0.05, y + h + 0.05, { base: true });
    const w = ring(R + 0.3); w.forEach((p, i) => { const g = w[(i + 1) % 4]; s.tri("metal #9fb0bd", [p[0], y + 8.3, -p[1]], [g[0], y + 8.3, -g[1]], [c[0], y + 10, -c[1]]); s.tri("metal #9fb0bd", [g[0], y + 8.3, -g[1]], [p[0], y + 8.3, -p[1]], [c[0], y + 10, -c[1]]); }); t.turned("paint #d9542f", c, [[0.04, 9.9], [0.04, 10.3], [0.16, 10.42], [0.16, 10.6], [0.04, 10.72]], 8);
    const tube = Array.from({ length: 23 }, (_, i) => { const f = i / 22, b = a - 0.2 - f * 4, r = 1.5 + 1.5 * min(1, f * 3) - 0.2 * f; return [c[0] + 0.6 + (r + f * 1.4) * cos(b), y + 6 - 5.5 * f, -(c[1] - 3.4 * f + (r + f * 0.6) * sin(b))]; }); tube.slice(1).forEach((p, i) => { const o = tube[i], d = p.map((n, j) => n - o[j]), l = hypot(...d), g = [-d[2] / hypot(d[0], d[2]), 0, d[0] / hypot(d[0], d[2])], h = [(d[1] * g[2]) / l, (d[2] * g[0] - d[0] * g[2]) / l, (-d[1] * g[0]) / l], e = (o1, z) => [0, 1, 2].map((j) => o1[j] + 0.42 * (g[j] * cos(z) + h[j] * sin(z))); for (let z = 0; z < 8; z++) { const [z0, z1] = [z, z + 1].map((n) => (n / 8) * 2 * PI), f = [e(o, z0), e(p, z0), e(p, z1), e(o, z1)]; s.quad(STEEL, ...f); } });
    for (const i of [7, 14, 20]) { const p = tube[i]; s.bar(STEEL, [p[0], low([p[0], -p[2]]) - 0.1, p[2]], [p[0], p[1] - 0.4, p[2]], 0.1); }
  }
  // Climbing frames of steel tubes, a slide and round seats on springs.
  for (const [a, b, h] of [[1165, 1530, 3], [1190, 1500, 2.6], [1045, 1625, 3.4]]) { const c = shot([[a, b]])[0]; for (let i = 0; i < 6; i++) { const z = (i / 6) * 2 * PI, p = [c[0] + 1.5 * cos(z), c[1] + 1.5 * sin(z)], q = [c[0] + 1.5 * cos(z + PI / 3), c[1] + 1.5 * sin(z + PI / 3)]; t.post(STEEL, p, h, 0.05); for (const y of [0.8, 1.6, h - 0.05]) t.bar(STEEL, p, y, q, y, 0.05); t.bar("paint #3c78a8", p, h - 0.1, [c[0], c[1]], h + 0.6, 0.05); } }
  { const [p, q] = shot([[1010, 1555], [1050, 1615]]); t.bar(STEEL, p, 0.3, q, 2.4, 0.6, 0.08); for (const c of shot([[960, 1360], [1035, 1300], [1100, 1350], [1050, 1500], [955, 1440]])) { t.turned(STEEL, c, [[0.05, 0], [0.05, 0.5]], 5); t.turned("paint #e2b13c", c, [[0.1, 0.45], [0.55, 0.55], [0.55, 0.65], [0.05, 0.68]], 12); } m.drape("plain #3c5f7a", shot([[845, 1450], [885, 1450], [890, 1510], [855, 1515]]), 0.2); }
  // ---- sand with climbing posts, and the small playground under a white sail
  m.drape("stone #dcc69a", A.sand, 0.12); { const posts = shot([[1310, 1150], [1365, 1110], [1385, 1185], [1435, 1160], [1480, 1140], [1345, 1235], [1400, 1250], [1435, 1275], [1350, 1295], [1395, 1310]]); posts.forEach((p, i) => { t.post("wood #a57a4c", p, 1.6 + (i % 3) * 0.7, 0.1); const q = posts[(i + 1) % posts.length]; if (hypot(p[0] - q[0], p[1] - q[1]) < 6) { t.bar("paint #b23b32", p, 1.4, q, 1.5, 0.05); t.bar("paint #b23b32", p, 0.6, q, 0.6, 0.05); } }); }
  m.drape("plain #b9cdbb", A.small, 0.12); m.drape("stone #dcc69a", shot([[420, 1770], [560, 1690], [640, 1800], [510, 1860]]), 0.16);
  { const c = shot([[470, 1730], [525, 1675], [580, 1745], [510, 1800]]), top = [3.4, 2.6, 3.6, 2.7], mid = [c.reduce((n, p) => n + p[0], 0) / 4, c.reduce((n, p) => n + p[1], 0) / 4]; c.forEach((p, i) => { const g = c[(i + 1) % 4], f = [at(p, top[i]), at(g, top[(i + 1) % 4]), at(mid, 2.75)]; s.tri("paint #f3f2ee", ...f); s.tri("paint #f3f2ee", ...f.reverse()); t.post(STEEL, p, top[i] + 0.1, 0.06); }); }
  { const c = shot([[590, 1640]])[0]; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) t.post("wood #a57a4c", [c[0] + u, c[1] + v], 2.4, 0.07); m.block("paint #3f79ad", box(c[0] - 1.2, c[0] + 1.2, c[1] - 1.2, c[1] + 1.2), low(c) + 2.4, low(c) + 2.5, { base: true }); m.block("wood #a57a4c", box(c[0] - 1, c[0] + 1, c[1] - 1, c[1] + 1), low(c) + 1, low(c) + 1.1, { base: true }); t.bar(STEEL, [c[0] + 1, c[1]], 1.05, [c[0] + 3, c[1] - 0.8], 0.2, 0.5, 0.06); }
  // ---- the rope park under the trees
  { const r = A.ropes, c = [2060, -1058], P = [c, [2049, -1062], [2043, -1070], [2054, -1072], [2067, -1068], [2073, -1056], [2064, -1049]]; for (const p of r.length ? P : []) { t.post("wood #8f6a42", p, 2.6, 0.11); } P.forEach((p, i) => { const q = P[(i + 1) % P.length]; for (const h of [0.5, 1.5, 2.3]) t.bar("wood #b59a6a", p, h, q, h, 0.045); }); m.drape("stone #a88f6b", P.slice(1), 0.05); }
  // ---- a round lawn with a small mound and boulders
  m.drape(GRAVEL, A.mound, 0.08); { const c = [1950, -993.5]; t.turned(LAWN, c, [[4.2, -0.05], [3, 0.75], [1.5, 1.25], [0.05, 1.35]], 18); for (let i = 0; i < 9; i++) { const a = i * 2.1, r = 5.2 + (i % 3); t.turned(GRANITE, [c[0] + r * cos(a), c[1] + r * sin(a)], [[0.45, -0.1], [0.55, 0.25], [0.35, 0.55], [0.05, 0.65]], 6); } }
  const light = mast(HUB, shot([[1008, 1236]])[0], 9.8, 1.3, "wood #5e3527"); return { m, light };
}

/** The skatepark by the crossroads, with the sculptures near it. */
function skatepark() {
  const spot = [1852, -1000], t = park(spot), { m, s, at } = t, line = (list, h, wide) => { const [a, b] = skate(list); t.band(CONCRETE, [a, b], wide, -0.1, h); t.band(STEEL, [a, b], wide + 0.04, h - 0.05, h + 0.01); };
  m.drape(CONCRETE, pairs(D.areas.skate), 0.24); m.drape(LAWN, skate([[510, 650], [585, 630], [600, 685], [540, 715]]), 0.3);
  t.ramp(skate([[355, 565], [290, 590], [240, 625], [212, 680], [207, 735], [220, 790], [250, 835], [300, 862], [400, 868]]), 1, 1.35, 2.6); t.ramp(skate([[655, 345], [690, 365], [725, 370], [765, 355], [795, 320], [803, 280]]), -1, 0.95, 1.5); t.ramp(skate([[985, 165], [1040, 170], [1075, 205], [1075, 260], [1040, 320]]), -1, 1.25, 2.2);
  t.ramp(skate([[830, 655], [790, 735], [735, 810]]), -1, 0.9, 1.9); t.ramp(skate([[470, 445], [435, 470], [415, 510]]), 1, 0.5, 1); line([[555, 885], [720, 825]], 0.5, 0.7); line([[495, 645], [572, 605]], 0.45, 0.5); line([[728, 512], [778, 486]], 0.4, 0.6); line([[875, 525], [915, 460]], 0.35, 0.3); line([[690, 300], [800, 230]], 0.55, 0.8);
  { const [a, b] = skate([[810, 245], [850, 225]]); for (const p of [a, b]) t.post(STEEL, p, 0.6, 0.03); t.bar(STEEL, a, 0.6, b, 0.6, 0.06); }
  // Tall floodlights.
  const M = skate([[685, 630], [855, 550], [145, 610], [425, 860]]); for (const p of M) { t.turned(STEEL, p, [[0.12, -0.2], [0.07, 9]], 8); t.bar(STEEL, [p[0] - 0.6, p[1]], 9, [p[0] + 0.6, p[1]], 9, 0.08); for (const u of [-0.45, 0.45]) { const y = t.low(p); s.box(POST, p[0] + u, -p[1], 0.4, 0.3, y + 9.05, y + 9.2); s.box(LAMP, p[0] + u, -p[1], 0.32, 0.22, y + 9, y + 9.06); } }
  // "Sculpture in the park": letters of rusty steel, piled on top of each other.
  { const c = [1841, -1024.5], a = 0.35, w = 0.11, put = (x, y, size, lines) => { for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const e = ([u, v]) => { const g = x + u * size; return at([c[0] + g * cos(a), c[1] + g * sin(a)], y + v * size); }; s.bar(CORTEN, e(l[i]), e(l[i + 1]), 0.42 * 0.8, w); } };
    put(-0.75, 2.05, 0.55, [[[0, 1], [0.25, 0], [0.6, 1]]]); put(-0.3, 2, 0.75, [[[0, 1], [0.8, 1.1], [0, 0], [0.85, 0.05]]]); put(0.45, 2.15, 0.45, [[[0, 0.5], [0.7, 0.6], [0.4, 1], [0, 0.6], [0.2, 0], [0.8, 0.1]]]); put(0.85, 2.25, 0.4, [[[0, 0.1], [0.5, 0.9], [0.5, 0.1], [1, 0.7]]]);
    put(-0.6, 1.45, 0.6, [[[0, 1], [0, 0], [0.6, 0], [0.6, 0.5], [0, 0.5]]]); put(0.05, 1.45, 0.65, [[[0, 0], [0.45, 1], [0.9, 0]], [[0.2, 0.35], [0.7, 0.35]]]); put(-0.6, 0.95, 0.55, [[[0, 1], [0.45, 0], [0.95, 0.8], [1.45, 0], [1.9, 1]]]); put(-0.95, 0.5, 0.5, [[[0.9, 0], [0.9, 1], [0.2, 1], [0.2, 0.5], [0.9, 0.5], [0, 0]]]); put(-0.3, 0.5, 0.5, [[[0.1, 0.8], [0.8, 0.8], [0.8, 0], [0.1, 0], [0.1, 0.45], [0.8, 0.45]]]); put(0.35, 0.3, 0.7, [[[0.1, 0], [0.1, 1], [0.8, 1], [0.8, 0.5], [0.1, 0.5]]]);
    put(-0.75, 0, 0.5, [[[0, 1], [0.1, 0.05], [0.6, 0], [0.7, 0.9]]]); put(-0.3, 0, 0.55, [[[0.1, 0], [0.1, 1]], [[0.8, 0.95], [0.1, 0.45], [0.9, 0]]]); put(0.3, 0, 0.5, [[[0, 0.8], [0.2, 0], [0.7, 0.1], [0.8, 0.9]]]); }
  return { m, light: mast(spot, M[0], 9.1) };
}

/** The square in front of the church, with its cross and monuments, and the sports pitches behind it. */
function square() {
  const spot = [2110, -880], t = park(spot), { m, s, low, at } = t, c = cos(TURN), d = sin(TURN), own = ([x, n]) => [AT[0] + x * c - n * d, AT[1] + x * d + n * c];
  m.drape("stone #b9b5ac", pairs(D.areas.yard), 0.04); m.drape("stone #b98a74", [[-14, 39], [14, 39], [17, 49], [9, 51.5], [-9, 51.5], [-17, 49]].map(own), 0.12); for (const x of [-15, 0, 15]) t.ribbon("stone #d8cfc0", [own([x * 0.8, 40]), own([x * 1.02, 49])], 0.6, 0.16);
  // The mission cross, the bust of János Esterházy, and Blessed Ladislaus with his cross.
  { const p = [2071, -877], a = TURN, u = [cos(a), sin(a)]; t.post("wood #5b3a26", p, 8, 0.16); t.bar("wood #5b3a26", [p[0] - u[0] * 1.9, p[1] - u[1] * 1.9], 6.1, [p[0] + u[0] * 1.9, p[1] + u[1] * 1.9], 6.1, 0.3); t.turned(GRANITE, p, [[0.9, -0.1], [0.9, 0.25], [0.7, 0.4]], 8); }
  { const p = [2072.5, -886]; m.block("stone #a8736a", box(p[0] - 0.42, p[0] + 0.42, p[1] - 0.42, p[1] + 0.42), low(p) - 0.2, low(p) + 1.75); m.block("stone #8d8a84", box(p[0] - 0.75, p[0] + 0.75, p[1] - 0.75, p[1] + 0.75), low(p) - 0.2, low(p) + 0.18); m.body(BRONZE, once("bust", () => mesh((x, y, z) => { let f = egg(x, y - 0.05, z, 0.17, 0.26, 0.32); f = join(f, egg(x, y - 0.32, z, 0.09, 0.18, 0.09), 0.06); f = join(f, egg(x + 0.02, y - 0.55, z, 0.135, 0.18, 0.115), 0.05); return max(f, -y); }, [-0.3, -0.05, -0.45, 0.3, 0.85, 0.45], 0.06)), p, low(p) + 1.75, 2, 1.1); }
  { const p = own([16.5, 41.5]); m.block("stone #35322f", box(p[0] - 0.55, p[0] + 0.55, p[1] - 0.55, p[1] + 0.55), low(p) - 0.2, low(p) + 1.7); m.body(BRONZE, saint("friar"), p, low(p) + 1.7, TURN + PI / 2, 1.25); }
  // Two rows of slim thujas along the church's side.
  for (let n = -30; n < 28; n += 2.1) if (abs(n) > 8) t.turned("plain #3f5f35", own([26.4, n]), [[0.35, -0.1], [0.55, 0.5], [0.45, 1.8], [0.05, 3.1]], 7);
  // ---- a football pitch and a basketball court inside one tall fence
  const mix = (r, u, v) => { const [a, b, e, f] = r, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], q = [f[0] + (e[0] - f[0]) * u, f[1] + (e[1] - f[1]) * u]; return [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]; }, F = pairs(D.areas.football), B = pairs(D.areas.basketball), LINE = "plain #e9ece4";
  const chalk = (r, list, w = 0.12) => list.forEach(([a, b]) => m.strip(LINE, mix(r, ...a), mix(r, ...b), w, 0.24)), frame = (u0, u1, v0, v1) => [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]];
  const size = (r) => [hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), hypot(r[3][0] - r[0][0], r[3][1] - r[0][1])], loop = (r, u, v, rad, a0 = 0, a1 = 2 * PI) => { const [U, V] = size(r); return Array.from({ length: 18 }, (_, i) => [0, 1].map((j) => { const a = a0 + ((a1 - a0) * (i + j)) / 18; return [u + (rad * cos(a)) / U, v + (rad * sin(a)) / V]; })); };
  m.drape("plain #3d8a45", F, 0.14); m.drape("plain #b8584a", B, 0.14);
  { const [U, V] = size(F), long = U > V, g = (list) => (long ? list : list.map((l) => l.map(([u, v]) => [v, u]))); chalk(F, g([...frame(0.03, 0.97, 0.05, 0.95), [[0.5, 0.05], [0.5, 0.95]], ...frame(0.03, 0.17, 0.22, 0.78), ...frame(0.83, 0.97, 0.22, 0.78)])); chalk(F, loop(F, 0.5, 0.5, 3.2)); for (const e of [0.025, 0.975]) { const [a, b] = [0.45, 0.55].map((v) => mix(F, ...(long ? [e, v + (v - 0.5)] : [v + (v - 0.5), e]))); for (const p of [a, b]) t.post("paint #f2f2ef", p, 2, 0.05); t.bar("paint #f2f2ef", a, 2, b, 2, 0.1); const back = mix(F, ...(long ? [e < 0.5 ? 0 : 1, 0.5] : [0.5, e < 0.5 ? 0 : 1])), v = [back[0] - (a[0] + b[0]) / 2, back[1] - (a[1] + b[1]) / 2]; for (const p of [a, b]) t.bar(POST, p, 1.95, [p[0] + v[0], p[1] + v[1]], 0.05, 0.04); } }
  { const [U, V] = size(B), long = U > V, g = (list) => (long ? list : list.map((l) => l.map(([u, v]) => [v, u]))); chalk(B, g([...frame(0.03, 0.97, 0.05, 0.95), [[0.5, 0.05], [0.5, 0.95]], ...frame(0.03, 0.23, 0.33, 0.67), ...frame(0.77, 0.97, 0.33, 0.67)]), 0.08); chalk(B, loop(B, 0.5, 0.5, 1.8), 0.08); for (const e of [0, 1]) { const uv = (a) => (long ? [a, 0.5] : [0.5, a]), p = mix(B, ...uv(e ? 0.985 : 0.015)), q = mix(B, ...uv(e ? 0.93 : 0.07)), l = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], y = low(p); t.post(POST, p, 3.2, 0.08); t.bar(POST, p, 3.2, q, 3.4, 0.1); const f = { at: (a, h, w = 0) => [q[0] + u[0] * w - u[1] * a, h, -(q[1] + u[1] * w + u[0] * a)] }; m.k.block("paint #f2f2ef", f, -0.9, 0.9, y + 2.9, y + 3.95, 0, 0.05); m.k.pane("paint #f2f2ef", { at: (a, h, w = 0) => f.at(-a, h, w) }, -0.9, 0.9, y + 2.9, y + 3.95, 0); m.k.turned("paint #d9542f", q[0] + u[0] * 0.32, q[1] + u[1] * 0.32, [[0.23, y + 3.03], [0.25, y + 3.05], [0.23, y + 3.07]], 12); } }
  { const r = pairs(D.areas.fence), P = "metal #4f6b58"; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 3)); for (let j = 0; j < n; j++) t.post(P, [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n], 4, 0.04); for (const h of [0.1, 1, 2, 3, 4]) t.bar(P, p, h, q, h, 0.035); }); }
  const M = [...[0.1, 0.9].flatMap((u) => [-0.06, 1.06].map((v) => mix(F, ...(size(F)[0] > size(F)[1] ? [u, v] : [v, u]))))]; for (const p of M) { t.turned(STEEL, p, [[0.13, -0.2], [0.08, 9]], 8); const y = low(p); s.box(POST, p[0], -p[1], 0.9, 0.4, y + 9, y + 9.2); s.box(LAMP, p[0], -p[1], 0.8, 0.3, y + 8.94, y + 9); }
  void at; return { m, light: mast(spot, M[0], 9.1) };
}

const PARK = "Outlines of paths, playgrounds, pitches and hedges, and where the benches stand, come from OpenStreetMap. Beds, walls, lamps and small things are placed on GUGiK's open aerial photo. Play equipment and sculptures are simplified, and their heights are estimated.";
const ALL = {
  "ursynow-ladislaus-church": { make: near(church), name: "Church of Blessed Ladislaus of Gielniów", building: "w96577299", notes: `Outline from OpenStreetMap. Heights of the walls, the roofs and the four domes measured from GUGiK's open surface model and roof shapes. How many windows the main dome has, and where they stand at the back, is estimated. The statue is a simple shape. ${COLORS}` },
  "ursynow-ladislaus-belfry": { make: near(belfry), name: "Bell tower of the Church of Blessed Ladislaus", building: "w813709167", notes: `Its middle, width and heights are measured from GUGiK's open surface model, because OpenStreetMap's outline takes in what stands beside it. The bell's width is the published one, and its frame is simplified. ${COLORS}` },
  "ursynow-ladislaus-parish": { make: near(parish), name: "Parish house of Blessed Ladislaus", building: "w321796527", notes: `Outline from OpenStreetMap, heights from GUGiK's open surface model. How many windows there are is estimated. ${COLORS}` },
  "ursynow-ladislaus-hall": { make: near(hall), simple: true, name: "Funeral home of the parish", building: "w321797001", notes: `Outline from OpenStreetMap, heights of the roofs from GUGiK's open surface model. Windows are estimated. ${COLORS}` },
  "ursynow-ladislaus-shed": { make: near(shed), simple: true, name: "Outbuilding of the parish", building: "w321796494", notes: `Outline from OpenStreetMap, heights from GUGiK's open surface model. Windows and doors are estimated. ${COLORS}` },
  "ursynow-bazantarnia-square": { make: square, partly: true, name: "Square and pitches of the Church of Blessed Ladislaus", building: "w96577300", notes: `${PARK} ${COLORS}` },
  "ursynow-bazantarnia-garden": { make: garden, partly: true, name: "Przy Bażantarni Park: rose garden, footbridge and playgrounds", building: "w22987815", notes: `${PARK} The map's ground is flat here, so the banks beside the sunken path are raised instead. ${COLORS}` },
  "ursynow-bazantarnia-skatepark": { make: skatepark, partly: true, name: "Przy Bażantarni Park: skatepark", building: "w298794298", notes: `${PARK} The shape of the ramps is read from the aerial photo. ${COLORS}` },
  "ursynow-bazantarnia-paths": { make: paths, partly: true, name: "Przy Bażantarni Park: paths", building: "w995924903", notes: `${PARK} ${COLORS}` },
};
const chosen = process.argv.slice(2);
for (const [id, o] of Object.entries(ALL)) if (!chosen.length || chosen.includes(id)) await install(id, { source: SELF, ...o });
// Real trees in place of the scattered ones: tree tops from GUGiK's surface model where it could be read, and crowns seen in its aerial photo elsewhere. Run this again after building the map anew.
if (!chosen.length || chosen.includes("trees")) {
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [], rim = pairs(D.region);
  for (let i = 0; i < list.length; i += 3) if (!within([list[i] / 2, list[i + 1] / 2], rim)) kept.push(list[i], list[i + 1], list[i + 2]);
  for (let i = 0; i < D.trees.length; i += 3) kept.push(round(D.trees[i] * 2), round(D.trees[i + 1] * 2), D.trees[i + 2]);
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); writeFileSync(`${folder}place.json`, readFileSync(`${folder}place.json`, "utf8").replace(/("trees": )\d+/, `$1${kept.length / 3}`)); console.log(`Trees: ${kept.length / 3}, and ${D.trees.length / 3} of them in the park`);
}
