// The buildings in Wilanów's park: St. Anne's Church, the Orangery with its garden, the Potocki mausoleum, the Chinese pavilion, the pump house and the outbuildings by the gate.
// Outlines come from OpenStreetMap, and heights from GUGiK's open roof shapes and surface model. Everything is given in the palace's own directions: x toward the lake, n toward the Orangery.
import { BOX, GRASS, GRAVEL, PALE, SOIL, STONE, WATER, YEW, gardener } from "./wilanow-gardens.mjs";
import { figure } from "./wilanow-palace.mjs";
import { box, sides } from "./masonry.mjs";
import { egg, join, mesh, rod } from "./sculpt.mjs";

const { PI, cos, sin, hypot, abs, max, min, round } = Math;
const CREAM = "paint #efe3bd", TRIM = "paint #f2ecda", GREEN = "copper #7ba392", SLATE = "slate #596069", RED = "roof #b4583c", DARK = "glass #333e4a", DOOR = "wood #33271f", GOLD = "gold #d9a832", BRICK = "brick #8d4c3a", IRON = "metal #23272a", OLD = "stone #b6ae9c";
const poly = (x, n, r, c, a0 = 0) => Array.from({ length: c }, (_, i) => { const a = a0 + (i / c) * 2 * PI; return [x + r * cos(a), n + r * sin(a)]; });
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
const lion = () => mesh((x, y, z) => { let d = egg(x + 0.1, y - 0.55, z, 0.62, 0.3, 0.24); d = join(d, egg(x - 0.48, y - 0.85, z, 0.27, 0.34, 0.27), 0.1); d = join(d, egg(x - 0.7, y - 0.86, z, 0.14, 0.13, 0.13), 0.05); for (const w of [1, -1]) { d = join(d, rod(x, y, z, [0.42, 0.55, 0.15 * w], [0.5, 0, 0.16 * w], 0.1, 0.08), 0.05); d = join(d, rod(x, y, z, [-0.48, 0.5, 0.15 * w], [-0.45, 0, 0.16 * w], 0.12, 0.08), 0.05); } return max(d, -y); }, [-0.9, -0.1, -0.5, 1, 1.4, 0.5], 0.1);

/** Tools for one building on level ground, `base` meters above the model's zero. */
function mason(m, base, far) {
  const { k, s } = m, up = (list) => list.map(([a, y]) => [a, y + base]); k.zero = base;
  const t = {
    k, s,
    lid: (name, ring, y) => k.lid(name, ring, y + base),
    ledge: (name, ring, steps) => k.ledge(name, ring, up(steps)),
    turned: (name, x, n, steps, c = 12) => k.turned(name, x, n, up(steps), far ? min(c, 8) : c),
    square: (name, x, n, steps, a = 0) => k.square(name, x, n, up(steps), a),
    body: (name, part, p, y, facing, size = 1) => { if (!far) m.body(name, part, p, y + base, facing, size); },
    block: (name, f, u0, u1, y0, y1, d0, d1) => k.block(name, f, u0, u1, y0 + base, y1 + base, d0, d1),
    /** Walls of an outline. `holes(side, index)` lists openings: [middle, width, y0, y1, { arch, frame, fill }]. */
    walls(name, ring, y0, y1, holes = () => []) {
      sides(ring).forEach((f, i) => {
        const list = far ? [] : holes(f, i) ?? [], w = f.long / 2;
        k.wall(name, f, -w, w, y0 + base, y1 + base, 0, list.map(([u, wide, a, b, o = {}]) => ({ u0: u - wide / 2, u1: u + wide / 2, y0: a + base, y1: b + base, deep: o.deep ?? 0.22, arch: o.arch, fill: (h, d) => { if (o.open) return; k.pane(o.fill ?? DARK, f, h.u0, h.u1, h.y0, h.y1, d); if (!o.fill && !o.bare) { for (let q = 1; q < 3; q++) k.block(TRIM, f, h.u0 + ((h.u1 - h.u0) * q) / 3 - 0.025, h.u0 + ((h.u1 - h.u0) * q) / 3 + 0.025, h.y0, h.y1, d, d + 0.05); const c = max(2, round((b - a) / 0.75)); for (let q = 1; q < c; q++) k.block(TRIM, f, h.u0, h.u1, h.y0 + ((h.y1 - h.y0) * q) / c - 0.025, h.y0 + ((h.y1 - h.y0) * q) / c + 0.025, d, d + 0.05); } } })));
        for (const [u, wide, a, b, o = {}] of list) if (o.frame !== false && !o.arch) { const q = o.frame ?? TRIM; t.block(q, f, u - wide / 2 - 0.16, u - wide / 2, a, b + 0.16, 0, 0.07); t.block(q, f, u + wide / 2, u + wide / 2 + 0.16, a, b + 0.16, 0, 0.07); t.block(q, f, u - wide / 2, u + wide / 2, b, b + 0.16, 0, 0.07); t.block(q, f, u - wide / 2 - 0.2, u + wide / 2 + 0.2, a - 0.14, a, 0, 0.12); }
      });
    },
    /** A roof over a rectangle. `hip` is how far the ridge stays from each end: 0 makes gables. */
    roof(name, [x0, x1, n0, n1], y0, y1, { over = 0.45, hip = null, wall = CREAM } = {}) {
      const along = x1 - x0 >= n1 - n0, q = (a, b, y) => (along ? [a, y + base, -b] : [b, y + base, -a]), [a0, a1, b0, b1] = along ? [x0, x1, n0, n1] : [n0, n1, x0, x1], h = hip ?? (b1 - b0) / 2, c = (b0 + b1) / 2, o = over, r0 = a0 - (h ? 0 : o) + h, r1 = a1 + (h ? 0 : o) - h;
      const e = [q(a0 - o, b0 - o, y0), q(a1 + o, b0 - o, y0), q(a1 + o, b1 + o, y0), q(a0 - o, b1 + o, y0)], r = [q(r0, c, y1), q(r1, c, y1)], face = (...p) => (along ? p : [...p].reverse()), put = (p) => (p.length > 3 ? s.quad(name, ...p) : s.tri(name, ...p));
      put(face(e[0], e[1], r[1], r[0])); put(face(e[2], e[3], r[0], r[1]));
      if (h) { put(face(e[1], e[2], r[1])); put(face(e[3], e[0], r[0])); } else for (const [a, z] of [[a0, 0], [a1, 1]]) { const p = [q(a, b0, y0), q(a, b1, y0), q(a, c, y1 - 0.15)]; s.tri(wall, ...((z === 1) === along ? p : [p[1], p[0], p[2]])); }
      const ring = along ? box(x0 - o, x1 + o, n0 - o, n1 + o) : box(x0 - o, x1 + o, n0 - o, n1 + o); k.lid(name, ring, y0 + base - 0.03, true);
    },
    column(x, n, y0, y1, r, name = TRIM) { t.square(name, x, n, [[r * 1.4, y0], [r * 1.4, y0 + r * 0.7]]); t.turned(name, x, n, [[r * 1.25, y0 + r * 0.7], [r, y0 + r * 1.2], [r * 0.86, y1 - r * 2.4], [r * 1.05, y1 - r * 2.2], [r * 1.35, y1 - r * 0.5]], 10); t.square(name, x, n, [[r * 1.4, y1 - r * 0.5], [r * 1.4, y1]]); },
    cross(x, n, y, h = 1.4) { s.bar(GOLD, [x, y + base, -n], [x, y + h + base, -n], 0.09); s.bar(GOLD, [x, y + h * 0.62 + base, -n - h * 0.28], [x, y + h * 0.62 + base, -n + h * 0.28], 0.09); },
  };
  return t;
}
/** Even spots along a wall. */
const spread = (from, to, c) => Array.from({ length: c }, (_, i) => from + ((to - from) * (i + 0.5)) / c);
/** Draws a building twice, up close and from far away, and turns it to the palace's directions. */
const twice = (model, place, turn, spot, draw, ground) => { const [m, light] = [false, true].map((far) => { const m = model(place(spot)), base = m.low(...place(spot)); draw(mason(m, base, far), far, m); m.settle(place([0, 0]), turn); ground?.(gardener(m, place, turn), far); return m; }); return { m, light }; };

export const church = (model, place, turn) => twice(model, place, turn, [-194, 116], (t, far) => {
  const C = 116.4, { k } = t, cornice = (ring, y, e = 0.5) => t.ledge(TRIM, ring, [[0, y - 0.55], [e * 0.4, y - 0.4], [e * 0.45, y - 0.18], [e, y - 0.1], [e, y + 0.06], [0, y + 0.12]]), pil = (f, u, y0, y1, w = 0.42, d = 0.16) => { t.block(TRIM, f, u - w, u + w, y0, y1 - 0.5, 0, d); t.block(TRIM, f, u - w * 1.2, u + w * 1.2, y1 - 0.5, y1, 0, d + 0.12); t.block(TRIM, f, u - w * 1.15, u + w * 1.15, y0, y0 + 0.5, 0, d + 0.08); };
  // The lower storey, with the aisles, and the round end toward the palace.
  const low = box(-215.2, -174.5, 106.6, 126.2), side = (f) => [...spread(-f.long / 2 + 7, f.long / 2 - 1, 7).map((u) => [u, 1.5, 3.4, 6.6, { arch: true }])];
  t.walls(CREAM, low, -0.8, 8.9, (f, i) => (i === 0 || i === 2 ? side(f) : i === 3 ? [[0, 8, 0.3, 7.4, { deep: 2.6, fill: CREAM, frame: false }]] : [])); cornice(low, 9); t.lid(GREEN, low, 9.1); t.ledge(OLD, low, [[0.2, -0.8], [0.2, 0.7], [0, 0.8]]);
  const apse = poly(-179.5, 115.7, 7.8, 20, 0).filter(([x]) => x > -180); void apse; t.turned(CREAM, -179.6, 115.7, [[7.8, -0.8], [7.8, 8.4], [8.2, 8.9], [8.2, 9.1]], 28); t.turned(GREEN, -179.6, 115.7, [[8.2, 9.1], [5.5, 12.4], [2, 14.4], [0, 14.8]], 28);
  sides(low).forEach((f, i) => { if (far) return; if (i === 0 || i === 2) for (const u of spread(-f.long / 2 + 5.4, f.long / 2 + 0.6, 8).slice(0, 7)) pil(f, u - 0.1, 0.8, 8.4); });
  // The nave, the arm across it and the choir.
  const nave = [-211.6, -193.5, 110.2, 122.6], cross = [-194, -182.8, 105.4, 127.2], choir = [-184, -175.6, 110.4, 121.8];
  for (const [r, ridge] of [[nave, 17.5], [cross, 17.6], [choir, 17.2]]) { const p = box(...r); t.walls(CREAM, p, 8.9, 15, (f, i) => (r === nave && i === 3 ? [[0.5, 8.3, 9.1, 14, { arch: true, deep: 0.05, frame: false, open: true }]] : r === nave && (i === 0 || i === 2) ? spread(-8, 6, 4).map((u) => [u, 1.5, 10.8, 13.4, { arch: true }]) : r === cross && (i === 0 || i === 2) ? [[0, 2.6, 10.4, 13.9, { arch: true }]] : [])); cornice(p, 15); t.roof(GREEN, r, 15.05, ridge, { hip: 0, over: 0.5 }); }
  t.walls(CREAM, box(...cross), -0.8, 9);
  // Eight-sided chapels at both ends of the arm.
  for (const n of [103.4, 129.4]) { const p = poly(-188.2, n, 5, 8, PI / 8); t.walls(CREAM, p, -0.8, 8.6, (f) => [[0, 1.1, 4.4, 6.8, { arch: true }]]); cornice(p, 8.7, 0.4); t.turned(GREEN, -188.2, n, [[5.2, 8.8], [4.6, 10.4], [3.2, 12], [1.4, 12.8], [0, 13]], 16); }
  // The dome.
  const [dx, dn] = [-188.4, 116.1], drum = poly(dx, dn, 5.9, 16, PI / 16);
  t.square(CREAM, dx, dn, [[6.4, 14.6], [6.4, 18.1], [6.1, 18.3]]); t.walls(CREAM, drum, 17.5, 22.6, (f, i) => (i % 2 ? [] : [[0, 1.3, 19, 21.6, { arch: true }]])); cornice(drum, 22.8, 0.45); if (!far) sides(drum).forEach((f, i) => { if (i % 2) pil(f, 0, 18.3, 22.2, 0.5, 0.14); });
  t.turned(GREEN, dx, dn, [[6, 23], [5.9, 24.2], [5.1, 26.2], [3.6, 27.8], [1.6, 28.6], [1.2, 28.7]], 24); t.turned(TRIM, dx, dn, [[1.35, 28.5], [1.35, 29], [1, 29.1], [1, 31.2], [1.4, 31.4], [1.4, 31.6]], 10); if (!far) for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; t.square(DARK, dx + 0.95 * cos(a), dn + 0.95 * sin(a), [[0.14, 29.4], [0.14, 30.9]], (a * 180) / PI); }
  t.turned(GREEN, dx, dn, [[1.4, 31.6], [0.9, 32.4], [0.3, 33], [0.2, 33.6]], 10); t.turned(GOLD, dx, dn, [[0.05, 33.5], [0.26, 33.8], [0.05, 34.1]], 8); t.cross(dx, dn, 34);
  // The front: a porch between columns, a deep arch above it, and a gable.
  const front = { at: (u, y, d = 0) => [-215.2 - d, y, -(C - u)] }, F = { at: (u, y, d = 0) => [-211.6 - d, y, -(C - u)] };
  for (const w of [-1, 1]) { t.column(-215, C + w * 1.95, 0.5, 7.3, 0.42); for (const u of [4.5, 5.6, 8.9]) pil(front, w * u, 0.8, 8.4, 0.4, 0.2); t.block(TRIM, front, min(w * 6.3, w * 8.2), max(w * 6.3, w * 8.2), 1.9, 2.1, 0, 0.3); if (!far) { t.block(OLD, front, w * 7.25 - 0.62, w * 7.25 + 0.62, 2.1, 5, 0, 0.05); t.body(TRIM, figure(w > 0 ? 0 : 2, 0.1), [-215.55, C - w * 7.25], 2.1, PI, 1.25); k.slab(TRIM, front, [[w * 7.25 - 1.1, 5.3], [w * 7.25 + 1.1, 5.3], [w * 7.25, 6]].map(([u, y]) => [u, y + t.k.zero]), 0, 0.25); } }
  t.block(DOOR, front, -1.1, 1.1, 0.3, 4.6, -2.6, -2.5); t.block(TRIM, front, -1.5, -1.1, 0.3, 4.9, -2.6, -2.35); t.block(TRIM, front, 1.1, 1.5, 0.3, 4.9, -2.6, -2.35); t.block(TRIM, front, -1.7, 1.7, 4.8, 5.1, -2.6, -2.2); t.block(TRIM, front, -9.4, 9.4, 7.4, 8.4, -0.4, 0.12); for (let i = 0; i < 3; i++) t.block(OLD, front, -4 - i * 0.4, 4 + i * 0.4, -0.6, 0.3 - i * 0.15, -2.6, 0.5 + i * 0.4);
  if (!far) for (let i = 0; i < 14; i++) t.turned(TRIM, -215.4, C - 3.7 + i * 0.57, [[0.12, 9.1], [0.08, 9.3], [0.14, 9.55], [0.08, 9.95], [0.12, 10.05]], 6); t.block(TRIM, front, -4.2, 4.2, 10.05, 10.2, -0.1, 0.45);
  const z = k.zero, R = 4.15; k.wall(CREAM, F, -6.1, 6.1, 9 + z, 15 + z, 0.05, [{ u0: -R, u1: R, y0: 9.1 + z, y1: 14 + z, deep: 0.5, arch: true, fill: () => {} }]);
  // The hollow half dome behind the arch, with rows of coffers.
  const cy = 14 - R + z; for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const p = (a, b) => { const e = PI * a, d = (PI / 2) * b, r = R * cos(d); return F.at(-r * cos(e), cy + r * sin(e), -0.45 - R * 0.75 * sin(d)); }; k.s.quad((i + j) % 2 ? "stone #d9c390" : "stone #c9ae76", p(i / 12, j / 5), p((i + 1) / 12, j / 5), p((i + 1) / 12, (j + 1) / 5), p(i / 12, (j + 1) / 5)); } k.pane("stone #d2ba86", F, -R, R, 9 + z, cy, -2);
  k.hoop(TRIM, F, [0, cy], [[R + 0.5, 0.05], [R + 0.5, 0.25], [R, 0.25], [R, 0]], 20, 0, 0.5); for (const w of [-1, 1]) { pil(F, w * 5.75, 9.1, 15, 0.42, 0.3); k.hoop(TRIM, F, [w * 4.3, 13.5 + z], [[0.62, 0.05], [0.62, 0.16], [0.48, 0.16], [0.4, 0.08], [0.01, 0.1]], 14); }
  const G = [[-6.7, 15], [6.7, 15], [0, 17.9]]; k.slab(CREAM, F, G.map(([u, y]) => [u * 0.95, y + z]), -0.5, 0.15); for (const w of [-1, 1]) k.slab(TRIM, F, (w > 0 ? [[7.1, 14.95], [7.1, 15.35], [0, 18.35], [0, 17.85]] : [[-7.1, 15.35], [-7.1, 14.95], [0, 17.85], [0, 18.35]]).map(([u, y]) => [u, y + z]), -0.6, 0.7); t.block(TRIM, F, -7, 7, 14.75, 15.1, 0, 0.65);
  for (const w of [-1, 1]) { t.square(TRIM, -211.4, C + w * 6, [[0.5, 15.2], [0.5, 16.7]]); t.body(TRIM, figure(w > 0 ? 1 : 0, 0.1), [-211.4, C + w * 6], 16.7, PI, 0.95); }
  // The two bell towers.
  for (const n of [107.4, 125.4]) {
    const x = -212.4, a = box(x - 2.3, x + 2.3, n - 2.3, n + 2.3), b = box(x - 1.8, x + 1.8, n - 1.8, n + 1.8), arch = () => [[0, 1.7, 9.9, 13.6, { arch: true, deep: 0.7, fill: "stone #4b4a48" }]], slats = () => [[0, 1.25, 16.3, 18.9, { fill: DOOR, frame: false }]];
    t.walls(CREAM, box(x - 2.7, x + 2.7, n - 2.7, n + 2.7), -0.8, 9); t.walls(CREAM, a, 9, 14.9, arch); cornice(a, 15.1, 0.55); t.lid(GREEN, a, 15.2); t.square(TRIM, x, n, [[2.1, 15.2], [2.1, 15.9]]); t.walls(CREAM, b, 15.8, 19.6, slats); cornice(b, 19.8, 0.45); if (!far) { for (const f of sides(a)) for (const u of [-1.9, 1.9]) pil(f, u, 9.2, 14.5, 0.3, 0.12); for (const f of sides(b)) for (const u of [-1.35, 1.35]) pil(f, u, 15.9, 19.3, 0.24, 0.1); t.body(TRIM, figure(n > 116 ? 0 : 2, 0.1), [x - 2.15, n], 9.9, PI, 1.2); }
    t.square(TRIM, x, n, [[1.6, 19.9], [1.6, 20.6], [1.8, 20.7], [1.8, 20.85]]); t.turned(GREEN, x, n, [[1.7, 20.8], [1.5, 21.6], [0.8, 22.3], [0.32, 22.6], [0.42, 23], [0.16, 23.4], [0.1, 24.6]], 12); t.turned(GOLD, x, n, [[0.05, 24.5], [0.24, 24.75], [0.05, 25]], 8); t.cross(x, n, 24.9, 1.3);
  }
  // The separate bell tower of 2000, in the churchyard: a wide base with a clock, and a narrower tower with three open arches on each side.
  const [bx, bn] = [-148.6, 153], sq = (r) => box(bx - r, bx + r, bn - r, bn + r), HOLLOW = "stone #55524d", b1 = sq(5), b2 = sq(3.7), slim = (ring, y, e = 0.4) => t.ledge(DOOR, ring, [[0, y - 0.05], [e, y], [e, y + 0.07], [0, y + 0.12]]);
  t.ledge(OLD, b1, [[0.12, -0.8], [0.12, 0.7], [0, 0.75]]); t.walls(CREAM, b1, -0.8, 10, (f, i) => [[0, 3.3, 0.1, 5, { arch: true, deep: 0.5, fill: i === 3 ? "metal #2a2f30" : CREAM, bare: true }]]); for (const y of [6.6, 9.7]) { cornice(b1, y, 0.45); slim(b1, y + 0.1, 0.5); } t.lid(GREEN, b1, 9.85);
  t.walls(CREAM, b2, 9.8, 22.4, (f, i) => [[0, 1.4, 10.2, 12.6, { arch: true }], ...[-2.35, 0, 2.35].map((u) => [u, 1.5, 15.4, 18.3, { arch: true, deep: 0.9, fill: HOLLOW }])]); for (const y of [14.4, 19.9]) { cornice(b2, y, 0.3); slim(b2, y + 0.1, 0.35); } slim(b2, 22.4, 0.2);
  t.lid(DOOR, b2, 22.45); t.turned("slate #54493f", bx, bn, [[3.5, 22.4], [3.4, 23.3], [2.8, 24.6], [1.7, 25.5], [0.7, 25.9], [0.55, 26], [0.55, 26.8], [0.7, 26.9], [0.1, 27.2]], 20); t.turned(GOLD, bx, bn, [[0.05, 27.1], [0.25, 27.35], [0.05, 27.6]], 8); t.cross(bx, bn, 27.5, 1.7);
  if (!far) { for (const f of sides(b1)) { for (const u of [-4.6, -2.6, 2.6, 4.6]) { pil(f, u, 0.7, 6.1, 0.3, 0.12); pil(f, u, 6.75, 9.2, 0.3, 0.12); } k.hoop(DOOR, f, [0, 8.05 + z], [[0.85, 0.05], [0.85, 0.12], [0.01, 0.12]], 20); k.hoop(GOLD, f, [0, 8.05 + z], [[0.98, 0.06], [0.98, 0.15], [0.85, 0.15]], 20); for (const w of [-1, 1]) t.block(TRIM, f, w * 2.9 - 1.9, w * 2.9 + 1.9, 10.75, 10.9, -0.3, 0); for (let i = 0; i < 22; i++) if (abs(i - 10.5) > 2) t.block(TRIM, f, -4.8 + i * 0.45, -4.68 + i * 0.45, 9.85, 10.75, -0.2, -0.08); } for (const f of sides(b2)) { for (const u of [-3.4, -1.18, 1.18, 3.4]) { pil(f, u, 10, 13.9, 0.22, 0.1); pil(f, u, 14.7, 19.4, 0.22, 0.1); } for (const u of [-2.35, 0, 2.35]) k.hoop(DOOR, f, [u, 19.05 + z], [[0.3, 0.03], [0.3, 0.05], [0.01, 0.05]], 12); k.slab(CREAM, f, [[-1.55, 20.1], [1.55, 20.1], ...Array.from({ length: 9 }, (_, i) => [1.55 * cos((i / 8) * PI), 22.6 + 1.5 * sin((i / 8) * PI)])].map(([u, y]) => [u, y + z]), -1.2, 0.1); t.block(DARK, f, -0.45, 0.45, 20.7, 23, 0.1, 0.12); } }
}, (t, far) => { t.drape("stone #a9a6a0", [[-240, 113.4], [-216, 113.4], [-216, 119.4], [-240, 119.4]], 0.05); if (!far) for (const w of [-1, 1]) for (const [x, u, h] of [[-219, 4.6, 5], [-222.5, 4.6, 4.4], [-219, 8.4, 2.9]]) t.turned(YEW, [x, 116.4 + w * u], [[1.1, -0.1], [1.35, h * 0.35], [1.2, h * 0.7], [0.7, h * 0.93], [0.1, h]], 10); });

export const orangery = (model, place, turn, D) => twice(model, place, turn, [-49, 120], (t, far) => {
  const { k } = t, main = [-86.3, -12.2, 130.8, 140.4], wing = [-54.4, -44.2, 140, 153.3], WALL = "paint #e6d5a6", z = k.zero;
  // Tall windows with thin bars all along the garden side.
  t.walls(WALL, box(...main), -0.6, 6.9, (f, i) => (i === 0 ? spread(-f.long / 2 + 1.5, f.long / 2 - 1.5, 17).map((u) => [u, 2.7, 0.7, 5.5]) : i === 2 ? spread(-f.long / 2 + 1, f.long / 2 - 1, 14).filter((u) => abs(u + 0) > 6).map((u) => [u, 1.2, 3.6, 5.2]) : i === 3 ? [[0, 1.6, 0.5, 4]] : [[0, 2, 0.6, 4.4, { fill: DOOR }]])); t.ledge(OLD, box(...main), [[0.14, -0.6], [0.14, 0.5], [0, 0.55]]); t.ledge(TRIM, box(...main), [[0, 6.2], [0.15, 6.3], [0.2, 6.6], [0.6, 6.75], [0.62, 6.95]]); t.roof(SLATE, main, 6.95, 10.9, { over: 0.65 });
  t.walls(WALL, box(...wing), -0.6, 6.9, (f, i) => (i === 1 || i === 3 ? spread(-5, 5, 3).map((u) => [u, 1.2, 2.6, 4.6]) : [])); t.roof(SLATE, wing, 6.95, 10.7, { over: 0.5 });
  if (!far) sides(box(...main)).forEach((f, i) => { if (i === 0) for (let j = 0; j <= 17; j++) t.block(TRIM, f, -35.55 + (j * 71.1) / 17 - 0.3, -35.55 + (j * 71.1) / 17 + 0.3, 0.5, 6.2, 0, 0.13); if (i === 1 || i === 3) for (let j = 0; j < 9; j++) for (const w of [-1, 1]) t.block(TRIM, f, w * 4.1 - 0.7, w * 4.1 + 0.7, 0.6 + j * 0.62, 1.16 + j * 0.62, 0, 0.09); });
  // The porch at the end that faces the gardens: four columns, a gable and steps.
  const f = { at: (u, y, d = 0) => [-12.2 + d, y, -(135.6 + u)] }; for (const u of [-3.4, -1.25, 1.25, 3.4]) t.column(-9.3, 135.6 + u, 0.55, 5, 0.3); for (const u of [-3.4, 3.4]) t.block(TRIM, f, u - 0.3, u + 0.3, 0.55, 5, 0, 0.3); t.block(TRIM, f, -3.9, 3.9, 5, 5.75, 0, 3.3); k.slab(WALL, f, [[-3.9, 5.75], [3.9, 5.75], [0, 7.2]].map(([u, y]) => [u, y + z]), 0, 3.2); for (const w of [-1, 1]) k.slab(SLATE, f, (w > 0 ? [[4.3, 5.7], [4.3, 5.95], [0, 7.55], [0, 7.25]] : [[-4.3, 5.95], [-4.3, 5.7], [0, 7.25], [0, 7.55]]).map(([u, y]) => [u, y + z]), 0, 3.6); for (let i = 0; i < 4; i++) t.block(OLD, f, -4, 4, -0.5, 0.55 - i * 0.14, 0, 3.4 + i * 0.35);
  // Plain working houses behind.
  for (const r of [D.garden.orangery.back1, D.garden.orangery.back2]) { const p = pairs(r), xs = p.map((q) => q[0]), ns = p.map((q) => q[1]), b = [min(...xs), max(...xs), min(...ns), max(...ns)]; t.walls(TRIM, box(...b), -0.6, 3.4, (g, i) => (i === 2 ? spread(-g.long / 2, g.long / 2, 5).map((u) => [u, 2.2, 0.8, 2.8]) : [])); t.roof("metal #b9bfc0", b, 3.4, 4.6, { hip: 0, over: 0.3, wall: TRIM }); }
}, (t, far) => {
  const [X, N] = [-49.1, 110.3], both = (x0, x1, n0, n1, draw) => { for (const w of [-1, 1]) for (const v of [-1, 1]) draw(box(...(w > 0 ? [X + x0, X + x1] : [X - x1, X - x0]), ...(v > 0 ? [N + n0, N + n1] : [N - n1, N - n0])), [X + (w * (x0 + x1)) / 2, N + (v * (n0 + n1)) / 2]); };
  t.drape(GRAVEL, box(-86, -11, 97.5, 131), 0.04); t.drape(GRASS, box(-76, -53.5, 122.8, 126.6), 0.1); t.drape(GRASS, box(-44.5, -22, 122.8, 126.6), 0.1);
  both(4.5, 13.8, 3.6, 11.2, (r, c) => { t.drape(SOIL, r, 0.1); if (far) return; t.band(BOX, r, 0.35, -0.05, 0.4); const tones = ["plain #d9b544", "plain #b9474a", "plain #e9e4d6", "plain #7a6aa0"]; for (let i = 0; i < 13; i++) for (let j = 0; j < 10; j++) { const x = r[0][0] + 0.75 + (i + (j % 2) / 2) * 0.62, n = r[0][1] + 0.75 + j * 0.68; t.turned("plain #55713a", [x, n], [[0.3, 0.05], [0.26, 0.25], [0.02, 0.32]], 5); t.turned(tones[(j >> 1) % 4], [x + 0.05, n], [[0.02, 0.24], [0.15, 0.34], [0.02, 0.45]], 4); } void c; });
  both(16.5, 24.5, 3, 11.2, (r, c) => { t.drape(GRASS, r, 0.1); if (far) return; t.square("wood #9a5b34", c, [[0.55, 0], [0.62, 1]]); t.turned("wood #6b553c", c, [[0.2, 1], [0.15, 2.4]], 6); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, q = (d, h) => t.at([c[0] + d * cos(a), c[1] + d * sin(a)], h); t.s.bar("plain #5f7f35", q(0, 2.4), q(0.9, 3.2), 0.3, 0.05); t.s.bar("plain #587830", q(0.9, 3.2), q(1.8, 2.7), 0.26, 0.05); } });
  both(28, 31.5, 2, 12.5, (r) => t.drape(GRASS, r, 0.1)); const pool = pairs(D.garden.orangery.fountain); if (far) return t.drape(WATER, pool, 0.2);
  t.pool(pool, [X, N], 0.4, 0.5); t.body("copper #5f7f70", figure(3, 0.1), [X, N], 0.3, -PI / 2, 0.9); t.square(STONE, [X, 126], [[0.5, 0], [0.5, 1.1], [0.62, 1.2]]); t.body(OLD, figure(0, 0.1), [X, 126], 1.2, -PI / 2, 1.1);
  for (const x of spread(-84, -14, 14)) { t.square("wood #9a5b34", [x, 128.6], [[0.32, 0], [0.38, 0.6]]); t.turned("plain #4b6a31", [x, 128.6], [[0.1, 0.6], [0.5, 1.2], [0.45, 1.8], [0.05, 2.1]], 7); }
  for (const [x, n, w] of [[-60, 97.8, PI / 2], [-38, 97.8, PI / 2], [-66, 121.5, -PI / 2], [-32, 121.5, -PI / 2]]) t.bench([x, n], w);
});

/** The Potocki mausoleum: an open Gothic hall over a tomb, on steps, with four lions. It stands at its own angle. */
export const mausoleum = (model, place, turn) => { const { m } = twice(model, place, turn, [-196.5, 53.2], (t, far, m) => {
  const { k, s } = t, z = k.zero, GREY = "stone #b9ae98", WORN = "stone #9d9381", list = s.sets, before = new Map([...list].map(([a, b]) => [a, b.length])); void before; void WORN;
  const steps = (a, b, y0, y1) => t.ledge(GREY, box(-a, a, -b, b), [[0, y0], [0, y1]]) ?? t.lid(GREY, box(-a, a, -b, b), y1);
  steps(6.1, 7, -0.5, 1.1); for (let i = 0; i < 4; i++) steps(4.7 - i * 0.35, 5.6 - i * 0.35, 1.1 + i * 0.17, 1.27 + i * 0.17); const Y = 1.78;
  steps(2.3, 3.1, Y, Y + 0.9);
  // Two tombs, and pillars all around with pointed arches between them.
  for (const n of [-1, 1]) { t.square(WORN, 0, n * 1.1, [[0.75, Y + 0.9], [0.75, Y + 1.7], [0.85, Y + 1.8]]); }
  const [a, b, y0, y1] = [2, 2.8, Y + 0.9, Y + 3.7]; for (const x of [-a, a]) for (const n of [-b, -b / 3, b / 3, b]) t.turned(GREY, x, n, [[0.22, y0], [0.15, y0 + 0.2], [0.15, y1], [0.26, y1 + 0.25]], 8); for (const n of [-b, b]) t.turned(GREY, 0, n, [[0.22, y0], [0.15, y0 + 0.2], [0.15, y1], [0.26, y1 + 0.25]], 8);
  for (const f of sides(box(-a - 0.15, a + 0.15, -b - 0.15, b + 0.15))) { const c = f.long > 4.7 ? 3 : 2, w = f.long / c; for (let i = 0; i < c; i++) { const u = -f.long / 2 + w * (i + 0.5), h = w / 2 - 0.12, pts = [[u - w / 2, y1 + 1.5], [u - w / 2, y1 + 0.2], [u - h, y1 + 0.2]]; for (let j = 1; j < 5; j++) pts.push([u - h * cos((j / 5) * PI * 0.5), y1 + 0.2 + 1.05 * sin((j / 5) * PI * 0.5)]); pts.push([u, y1 + 1.3]); for (let j = 4; j > 0; j--) pts.push([u + h * cos((j / 5) * PI * 0.5), y1 + 0.2 + 1.05 * sin((j / 5) * PI * 0.5)]); pts.push([u + h, y1 + 0.2], [u + w / 2, y1 + 0.2], [u + w / 2, y1 + 1.5]); k.slab(GREY, f, pts.map(([p, y]) => [p, y + z]).reverse(), -0.3, 0); } t.block(GREY, f, -f.long / 2, f.long / 2, y1 + 1.5, y1 + 2.6, -0.3, 0); if (!far) { for (const u of spread(-f.long / 2, f.long / 2, round(f.long / 0.42))) { t.block(WORN, f, u - 0.05, u + 0.05, y1 + 1.6, y1 + 2.45, 0, 0.06); t.block(GREY, f, u - 0.11, u + 0.11, y1 + 2.7, y1 + 3.05, -0.2, 0.05); } } t.block(GREY, f, -f.long / 2 - 0.1, f.long / 2 + 0.1, y1 + 2.55, y1 + 2.72, -0.3, 0.12); }
  t.lid(GREY, box(-a, a, -b, b), y1 + 2.6);
  for (const p of [-1, 1]) for (const q of [-1, 1]) { t.square(GREY, p * (a + 0.35), q * (b + 0.35), [[0.45, Y], [0.42, Y + 1.5], [0.3, Y + 2], [0.3, y1 + 2.6], [0.38, y1 + 2.75], [0.24, y1 + 2.9], [0.05, y1 + 4.3]], 45); t.square(GREY, p * 5.4, q * 6.3, [[0.62, 1.1], [0.62, 1.5]]); t.body(WORN, lion(), [p * 5.4, q * 6.3], 1.5, p > 0 ? 0 : PI, 1); }
  // The iron railing.
  if (!far) for (const f of sides(box(-3.2, 3.2, -4.1, 4.1))) { const w = f.long / 2; for (const y of [0.25, 0.95]) s.bar(IRON, f.at(-w, Y + y + z), f.at(w, Y + y + z), 0.04); for (const u of spread(-w, w, round(w * 5))) s.bar(IRON, f.at(u, Y + z), f.at(u, Y + 1.1 + z), 0.03); }
  // Everything so far was drawn around zero: turn it to its own angle, and move it to its place.
  m.settle([-196.5, 53.2], (10 * PI) / 180);
}, (t) => { const c = [-196.5, 53.2], q = (a, b) => [c[0] + a * cos(0.175) - b * sin(0.175), c[1] + a * sin(0.175) + b * cos(0.175)], ring = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map((p) => q(...p)); t.drape(GRAVEL, ring(10.4, 11.4), 0.04); t.drape(GRASS, ring(8.4, 9.4), 0.1); }); return { m }; };

/** The Chinese pavilion by the lake, the pump house, the flood column and Hercules. */
export const pavilion = (model, place, turn, D) => twice(model, place, turn, [55.6, 323.6], (t, far) => {
  const [X, N] = [55.6, 323.6], { k, s } = t, z = k.zero, WOOD = "wood #5b3528", TIN = "copper #56675c", ROOF = "slate #43524c", ring = (r) => poly(X, N, r, 8, PI / 8);
  t.turned(OLD, X, N, [[4.4, -1], [4.4, 0.75], [4.2, 0.85]], 8); for (const [x, n] of ring(3.6)) { t.turned(OLD, x, n, [[0.34, 0.8], [0.34, 1.35], [0.28, 1.4]], 8); t.turned(WOOD, x, n, [[0.24, 1.4], [0.22, 4.7]], 8); }
  sides(ring(3.6)).forEach((f, i) => { const w = f.long / 2; t.block(WOOD, f, -w, w, 4.5, 4.95, -0.15, 0.15); if (far) return; for (const u of spread(-w, w, 7)) { t.block(WOOD, f, u - 0.03, u + 0.03, 4.1, 4.5, -0.03, 0.03); } t.block(WOOD, f, -w, w, 4.05, 4.13, -0.04, 0.04); if (i % 4 !== 1) { for (const y of [1, 1.4, 1.8]) t.block(WOOD, f, -w, w, y, y + 0.06, -0.03, 0.03); for (const u of spread(-w, w, 6)) t.block(WOOD, f, u - 0.03, u + 0.03, 0.9, 1.85, -0.03, 0.03); } });
  // Two roofs that sweep up at the corners, with colored glass between them.
  const sweep = (r0, y0, r1, y1, lift) => { const prof = [0, 0.25, 0.55, 0.8, 1].map((q) => [r0 + (r1 - r0) * q ** 0.75, y0 + (y1 - y0) * q ** 1.7]); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const p = (c, [r, y], h) => { const a = PI / 8 + (c * PI) / 4; return [X + r * cos(a), y + z + h, -(N + r * sin(a))]; }, hi = [lift, lift * 0.35, 0, 0, 0], mid = (q, h) => { const a = p(i, prof[q], 0), b = p(i + 1, prof[q], 0); return a.map((v, c) => (v + b[c]) / 2 + (c === 1 ? h : 0)); }; s.quad(ROOF, p(i, prof[j], hi[j]), mid(j, 0), mid(j + 1, 0), p(i, prof[j + 1], hi[j + 1])); s.quad(ROOF, mid(j, 0), p(i + 1, prof[j], hi[j]), p(i + 1, prof[j + 1], hi[j + 1]), mid(j + 1, 0)); } };
  sweep(5, 4.75, 1.7, 7.3, 0.55); t.lid(WOOD, ring(4.7), 4.72); k.lid("paint #6d5a48", ring(4.6), 4.7 + z, true); const GLASS = ["glass #b8482f", "glass #d9a63a", "glass #cfdcdc"];
  sides(ring(1.5)).forEach((f, i) => { const w = f.long / 2; t.block(WOOD, f, -w, w, 7.1, 7.5, -0.1, 0.05); t.block(WOOD, f, -w, w, 9, 9.3, -0.1, 0.05); for (let c = 0; c < 6; c++) k.pane(GLASS[(i + c) % 3], f, -w + (c % 2) * w, (c % 2) * w, 7.5 + z + 0.5 * (c >> 1), 8 + z + 0.5 * (c >> 1), 0); t.block(WOOD, f, -w - 0.06, -w + 0.06, 7.3, 9.2, -0.05, 0.08); });
  sweep(2.4, 9.2, 0.16, 11.6, 0.35); t.turned(TIN, X, N, [[0.18, 11.5], [0.06, 12.1], [0.2, 12.3], [0.05, 12.5], [0.04, 13.4]], 8); t.turned(GOLD, X, N, [[0.04, 13.3], [0.14, 13.45], [0.04, 13.6]], 6);
}, (t, far) => {
  // The pump house: a brick keep with battlements and a tall chimney beside a lower wing.
  const [hx, hn] = [98.3, 150.2], up = t.low([hx, hn]), tower = poly(hx, hn, 3.9, 8, PI / 8), turnTo = (r) => r.map(([x, n]) => { const p = [x - 0, n]; return p; });
  const wall = (name, r, y0, y1) => { const q = turnTo(r); t.s.skin(name, [y0, y1].map((y) => q.map((p) => { const [e, g] = [t.at(p, 0)[0], t.at(p, 0)[2]]; return [e, y + up, g]; }))); };
  const grow = (r, k1) => r.map(([x, n]) => [hx + (x - hx) * k1, hn + (n - hn) * k1]); wall(BRICK, tower, -1.5, 11.4); wall(BRICK, grow(tower, 1.07), 11.4, 12.6); if (!far) grow(tower, 1.05).forEach((p, i, r) => { const b = r[(i + 1) % 8]; for (const f of [0, 0.33, 0.66]) { const c = [p[0] + (b[0] - p[0]) * (f + 0.1), p[1] + (b[1] - p[1]) * (f + 0.1)]; wall(BRICK, box(c[0] - 0.3, c[0] + 0.3, c[1] - 0.3, c[1] + 0.3), 12.6, 13.3); } const mid = [(p[0] + b[0]) / 2, (p[1] + b[1]) / 2]; for (const y of [3, 6.4]) wall(DARK, box(mid[0] - 0.3, mid[0] + 0.3, mid[1] - 0.3, mid[1] + 0.3).map(([x, n]) => [hx + (x - hx) * 0.98, hn + (n - hn) * 0.98]), y, y + 1.5); });
  t.turned(BRICK, [hx + 0.6, hn + 1], [[1, 11], [0.9, 16.4], [1.15, 16.8], [1.15, 17.4]], 8, up); const wing = pairs(D.park.pump).slice(-6); void wing; const low = [[90.2, 145.8], [92.9, 143.1], [97.4, 147.4], [94.7, 150.1]]; wall(BRICK, low, -1.5, 5.4); if (!far) low.forEach((p, i) => { const b = low[(i + 1) % 4], c = round(hypot(b[0] - p[0], b[1] - p[1]) / 1.3); for (let j = 0; j < c; j++) { const q = [p[0] + ((b[0] - p[0]) * (j + 0.5)) / c, p[1] + ((b[1] - p[1]) * (j + 0.5)) / c]; wall(BRICK, box(q[0] - 0.3, q[0] + 0.3, q[1] - 0.3, q[1] + 0.3), 5.4, 6); } }); wall("wood #2f6b46", box(91, 92, 143.9, 144.9), -0.5, 2.6);
  if (far) return;
  t.square(STONE, [97.3, 128], [[0.6, -0.1], [0.6, 0.5], [0.4, 0.6]]); t.turned(PALE, [97.3, 128], [[0.32, 0.6], [0.26, 3.4], [0.4, 3.6], [0.4, 3.8]], 12); t.statue([122, 134.4], 3, 0, { plinth: 1.4, size: 1.1 }); t.statue([0.5, 203.6], 1, 0, { plinth: 1.3 }); t.statue([124.7, -145.1], 0, 0, { plinth: 1.3 });
  // The brick gate that plays at being medieval.
  for (const w of [-1, 1]) { t.square(BRICK, [-93, 143.2 + w * 2.6], [[0.7, -0.3], [0.7, 4.4], [0.85, 4.6], [0.85, 5.2]]); } t.band(BRICK, [[-93, 141], [-93, 145.4]], 0.9, 3.4, 4.6, false);
});

/** The guard house, the kitchen house and the sculpture pavilion south of the gate, with the garden stables. */
export const outbuildings = (model, place, turn) => { const { m } = twice(model, place, turn, [-112, -50], (t) => {
  const rows = (a, b) => (f) => { const c = max(1, round(f.long / 3.6)), list = []; for (const u of spread(-f.long / 2 + 0.8, f.long / 2 - 0.8, c)) for (const [y0, y1] of [a, b].filter(Boolean)) list.push([u, 1.15, y0, y1]); return list; }, GLASSY = (f, i) => (i === 0 ? spread(-f.long / 2, f.long / 2, round(f.long / 2.2)).map((u) => [u, 1.7, 0.4, 2.8]) : []);
  const house = (r, eave, ridge, roof, holes) => { t.walls(CREAM, box(...r), -1.2, eave, holes); t.ledge(TRIM, box(...r), [[0, eave - 0.5], [0.12, eave - 0.4], [0.4, eave - 0.1], [0.4, eave]]); t.roof(roof, r, eave, ridge, { over: 0.5 }); };
  house([-149.6, -130, -55.3, -30.2], 7.2, 11.4, RED, rows([1.1, 2.9], [4.4, 6])); house([-121, -89, -53.8, -40.3], 6.1, 10.8, RED, rows([1, 2.9], [3.9, 5.2])); for (const [x, n] of [[-143, -43], [-137, -40], [-113, -47], [-99, -47]]) t.square(TRIM, x, n, [[0.5, 8.5], [0.5, 12.2], [0.6, 12.3], [0.6, 12.5]]);
  house([-149, -140.8, -79, -64.5], 5.7, 7.9, GREEN, rows([0.8, 3.6])); house([-141, -80, -78, -70.5], 5.5, 7.7, GREEN, rows([0.8, 3.6])); house([-113, -98, -78.4, -67.5], 6.9, 9.1, GREEN, rows([0.8, 4])); house([-80.5, -72.4, -78.5, -62.6], 5.7, 7.7, GREEN, rows([0.8, 3.6])); t.walls(TRIM, box(-140, -82, -82.4, -78), -1, 3.1, GLASSY); t.lid("glass #9fb9bd", box(-140, -82, -82.4, -78), 3.15);
}, (t) => { t.drape("stone #c4b3a2", [[-129.5, -64], [-73, -64], [-73, -61], [-88.5, -61], [-88.5, -39], [-129.5, -39]], 0.04); }); return { m }; };

/** The paths and the wide alleys of the park, laid on the ground of another model that shows up close. */
export const paths = (t, D) => { for (const [wide, tone, ...line] of D.paths) t.line(tone ? "stone #a9a59c" : "stone #cfc3a4", pairs(line), wide, 0.05, false); };
