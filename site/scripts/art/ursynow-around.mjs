// What lies around the five landmarks of Ursynów: the racecourse's track, squares, drives, gardens, walls, benches and paths. ursynow.mjs puts it on the map.
// Outlines come from OpenStreetMap and from GUGiK's open aerial photo of 2025. Each photo has its own corner and scale, so spots are written as they are read: pixels to the right and down.
// Heights of the parish house come from GUGiK's open 3D models (LoD2). Small things are placed and sized by eye after openly licensed photos on Wikimedia Commons.
import { box, sides } from "./masonry.mjs";

const { PI, cos, sin, min, max, abs, hypot, round, atan2, floor } = Math;
const photo = (x0, y1, scale) => (...p) => { const out = []; for (let i = 0; i < p.length; i += 2) out.push([x0 + p[i] / scale, y1 - p[i + 1] / scale]); return out; };
const RACE = photo(-1900, 2200, 2), STAND = photo(-1900, 1700, 6), CHURCH = photo(-400, 1440, 8), PALACE = photo(960, 2230, 7), NATOLIN = photo(2500, -440, 6), KOPA = photo(-1060, 2280, 3);
const pairs = (list) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]]);
const far1 = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), deg = (a) => (a * PI) / 180;
const HEDGE = "plain #3f5a2b", BUSH = "plain #4d6a33", LAWN = "ground #5f7f42", STONE = "stone #cfc7b6", PAVED = "ground #b9b3a8", IRON = "metal #2d3133", TIMBER = "wood #7b5233", RAIL = "paint #f4f4f0", COPPER = "copper #55635c";

/** A smooth line through points. */
function curve(points, closed = false, each = 6) {
  const n = points.length, at = (i) => points[closed ? (i + n) % n : max(0, min(n - 1, i))], out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < each; j++) { const t = j / each, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  return closed ? out : [...out, points.at(-1)];
}
/** A line moved `d` meters to its left. `d` may be a list, one for each point. */
function beside(line, d, closed = false) {
  const n = line.length, of = (a, b) => { const l = far1(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return line.map((p, i) => { const u = i || closed ? of(line[(i - 1 + n) % n], p) : of(p, line[i + 1]), v = i < n - 1 || closed ? of(p, line[(i + 1) % n]) : u, k = max(0.4, 1 + u[0] * v[0] + u[1] * v[1]), e = d[i] ?? d; return [p[0] + ((u[0] + v[0]) * e) / k, p[1] + ((u[1] + v[1]) * e) / k]; });
}
/** Spots every `step` meters along a line, each with the direction there. */
function beads(line, step, closed = false) {
  const out = [], l = closed ? [...line, line[0]] : line; let left = 0;
  for (let i = 0; i + 1 < l.length; i++) { const d = far1(l[i], l[i + 1]), a = atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]); let t = left; for (; t < d; t += step) out.push([...mix(l[i], l[i + 1], t / d), a]); left = t - d; }
  return out;
}
const oval = ([x, y], a, b, turn = 0, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, u = a * cos(t), v = b * sin(t); return [x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn)]; });

/** Tools for things that stand and lie on the map's own ground. */
function land(m, far) {
  const { k, s } = m, up = (p, h = 0) => [p[0], m.low(p[0], p[1]) + h, -p[1]];
  const cutUp = (line, closed) => { const l = closed ? [...line, line[0]] : line, out = []; for (let i = 0; i + 1 < l.length; i++) { const c = max(1, round(far1(l[i], l[i + 1]) / 9)); for (let j = 0; j < c; j++) out.push(mix(l[i], l[i + 1], j / c)); } return closed ? out : [...out, l.at(-1)]; };
  const t = {
    up,
    /** A flat shape on the ground. From far away it lies a little higher, so that it doesn't flicker. */
    lay(name, ring, lift) { m.drape(name, ring, far ? 0.2 + lift * 5 : lift); },
    path(name, line, wide, lift, closed = false) { const a = beside(line, wide / 2, closed), b = beside(line, -wide / 2, closed), n = line.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; t.lay(name, [b[i], b[j], a[j], a[i]], lift); } },
    /** A wall, hedge or rail that follows the ground, from `y0` to `y1` above it. */
    wall(name, line, wide, y0, y1, { closed = false, top = name } = {}) {
      const l = cutUp(line, closed), a = beside(l, wide / 2, closed), b = beside(l, -wide / 2, closed), n = l.length, h = l.map((p) => m.low(...p)), at = (p, i, y) => [p[i][0], h[i] + y, -p[i][1]];
      for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; s.quad(name, at(b, i, y0), at(b, j, y0), at(b, j, y1), at(b, i, y1)); s.quad(name, at(a, j, y0), at(a, i, y0), at(a, i, y1), at(a, j, y1)); s.quad(top, at(b, i, y1), at(b, j, y1), at(a, j, y1), at(a, i, y1)); }
      if (!closed) { s.quad(name, at(a, 0, y0), at(b, 0, y0), at(b, 0, y1), at(a, 0, y1)); const e = n - 1; s.quad(name, at(b, e, y0), at(a, e, y0), at(a, e, y1), at(b, e, y1)); }
    },
    posts(name, line, step, wide, high, closed = false, base = -0.2) { if (!far) for (const p of beads(line, step, closed)) s.bar(name, up(p, base), up(p, high), wide); },
    /** A white rail along the track. */
    rail(line, closed = false, step = 5) { t.wall(RAIL, line, far ? 0.4 : 0.12, far ? 0.8 : 0.98, 1.12, { closed }); t.posts(RAIL, line, step, 0.09, 1, closed); },
    fence(line, high = 1.4, name = IRON, step = 0.5) { t.wall(name, line, 0.05, high - 0.12, high - 0.06); if (far) return; t.wall(name, line, 0.05, 0.15, 0.2); t.posts(name, line, step, 0.03, high); t.posts(name, line, 2.5, 0.07, high + 0.05); },
    balustrade(line, closed = false) { t.wall(STONE, line, 0.42, -0.6, 0.22, { closed }); t.wall(STONE, line, 0.42, 0.78, 0.94, { closed }); if (far) t.wall(STONE, line, 0.15, 0.2, 0.8, { closed }); else { t.posts(STONE, line, 0.4, 0.15, 0.8, closed); t.posts(STONE, line, 4, 0.5, 1.02, closed); } },
    bush([x, n], r, h = r * 1.5, name = BUSH) { const y = m.low(x, n); k.turned(name, x, n, far ? [[r * 0.75, y - 0.2], [r, y + h * 0.35], [r * 0.85, y + h * 0.7], [r * 0.3, y + h]] : [[r * 0.75, y - 0.2], [r * 0.97, y + h * 0.2], [r, y + h * 0.42], [r * 0.9, y + h * 0.66], [r * 0.62, y + h * 0.87], [0.02, y + h]], far ? 5 : r > 0.6 ? 11 : 8); },
    cone([x, n], r, h, name = "plain #37512f") { const y = m.low(x, n); k.turned(name, x, n, [[r * 0.8, y], [r, y + h * 0.15], [r * 0.6, y + h * 0.6], [0.05, y + h]], far ? 5 : 8); },
    bench([x, n, a], name = TIMBER) {
      if (far) return; const y = m.low(x, n), c = cos(a), d = sin(a), p = (u, v, h) => [x + u * c - v * d, y + h, -(n + u * d + v * c)];
      s.bar(name, p(-0.9, 0, 0.45), p(0.9, 0, 0.45), 0.42, 0.06); s.bar(name, p(-0.9, 0.24, 0.78), p(0.9, 0.24, 0.78), 0.05, 0.28); for (const u of [-0.7, 0.7]) { s.bar(IRON, p(u, 0.2, -0.1), p(u, 0.25, 0.9), 0.06); s.bar(IRON, p(u, -0.15, -0.1), p(u, -0.15, 0.43), 0.06); }
    },
    lamp([x, n], high = 4.2) { const y = m.low(x, n); s.bar(IRON, [x, y - 0.2, -n], [x, y + high, -n], far ? 0.2 : 0.11); k.turned("lamp #ffe9b8", x, n, [[0.12, y + high], [0.24, y + high + 0.2], [0.2, y + high + 0.45], [0.02, y + high + 0.6]], 7); },
    urn([x, n], high = 1.2, name = STONE, y = m.low(x, n)) { const q = high / 1.2; k.square(name, x, n, [[0.3 * q, y - 0.1], [0.3 * q, y + 0.12 * q]]); k.turned(name, x, n, [[0.2, 0.12], [0.1, 0.3], [0.13, 0.45], [0.42, 0.75], [0.5, 1.05], [0.56, 1.15], [0.45, 1.16]].map(([r, h]) => [r * q, y + h * q]), 12); },
    flagpole([x, n], high) { const y = m.low(x, n); s.bar(RAIL, [x, y - 0.2, -n], [x, y + high, -n], far ? 0.18 : 0.1); },
    /** A flag in plain colors, such as the racecourse's. Never a country's flag: those poles stay bare. */
    flag([x, n], high, colors, wide = 1.5) {
      const y = m.low(x, n), h = (wide * 0.62) / colors.length, q = (u) => [x + 0.05 + wide * u, -n - 0.3 * u - 0.1 * sin(u * 7)]; t.flagpole([x, n], high);
      colors.forEach((c, i) => { const b = y + high - 0.15 - h * i, a = b - h; for (let j = 0; j < 4; j++) { const [p, o] = [q(j / 4), q((j + 1) / 4)], f = (v, e) => [v[0], e, v[1]], g = (v, e) => [v[0], e, v[1] - 0.03]; s.quad(c, f(p, a), f(o, a), f(o, b), f(p, b)); s.quad(c, g(o, a), g(p, a), g(p, b), g(o, b)); } });
    },
    /** A round limb through [x, up, north, thickness] points, for animals. `at` turns a point of the animal into a spot on the map. */
    limb(name, at, points, n = 8) {
      const p = points.map(([x, y, z]) => at(x, y, z)), rings = p.map((c, i) => {
        const a = p[max(0, i - 1)], b = p[min(p.length - 1, i + 1)], d = b.map((v, j) => v - a[j]), l = hypot(...d), w = d.map((v) => v / l), e = abs(w[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
        const u = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]], q = hypot(...u), U = u.map((v) => v / q), V = [w[1] * U[2] - w[2] * U[1], w[2] * U[0] - w[0] * U[2], w[0] * U[1] - w[1] * U[0]], r = points[i][3];
        return Array.from({ length: n }, (_, j) => { const o = (j / n) * 2 * PI; return c.map((v, h) => v + r * (cos(o) * U[h] + sin(o) * V[h])); });
      });
      s.skin(name, rings, { cap: true, base: true });
    },
    /** Puts another finished model into this one. */
    add(o) { for (const [name, list] of o.k.s.sets) { const own = s.sets.get(name) ?? []; if (!s.sets.has(name)) s.sets.set(name, own); for (let i = 0; i < list.length; i += 3) own.push(list[i], list[i + 1] + o.foot - m.foot, list[i + 2]); } },
  };
  return t;
}

/** A place on the map for an animal that looks along `face` (counterclockwise from east): x forward, y up, z to its left. */
const stands = (t, [x, n], face, lift = 0, size = 1) => { const [, y] = t.up([x, n]), c = cos(face), d = sin(face); return (a, b, e = 0) => [x + (a * c - e * d) * size, y + lift + b * size, -(n + (a * d + e * c) * size)]; };

function horse(t, name, spot, face, lift) {
  const at = stands(t, spot, face, lift), L = (p, n) => t.limb(name, at, p, n);
  L([[-0.95, 1.22, 0, 0.12], [-0.8, 1.27, 0, 0.3], [-0.4, 1.23, 0, 0.35], [0.1, 1.19, 0, 0.36], [0.5, 1.25, 0, 0.35], [0.78, 1.3, 0, 0.22], [0.86, 1.3, 0, 0.06]], 12);
  L([[0.55, 1.34, 0, 0.27], [0.82, 1.62, 0, 0.19], [1.02, 1.95, 0, 0.14], [1.1, 2.1, 0, 0.12]], 10); L([[1.02, 2.12, 0, 0.1], [1.16, 2.1, 0, 0.14], [1.36, 1.92, 0, 0.1], [1.54, 1.74, 0, 0.085], [1.6, 1.69, 0, 0.05]], 9);
  for (const z of [-0.07, 0.07]) L([[1.05, 2.15, z, 0.045], [1.07, 2.32, z, 0.01]], 5);
  for (const [x, z, back] of [[0.56, 0.17, 0], [0.62, -0.17, 0], [-0.75, 0.19, 1], [-0.66, -0.19, 1]]) L(back ? [[x, 1.2, z, 0.23], [x + 0.04, 0.85, z, 0.13], [x - 0.12, 0.58, z, 0.075], [x - 0.08, 0.2, z, 0.05], [x - 0.04, 0.08, z, 0.055], [x, 0, z, 0.075]] : [[x, 1.15, z, 0.16], [x, 0.8, z, 0.095], [x + 0.02, 0.55, z, 0.065], [x, 0.2, z, 0.045], [x + 0.03, 0.08, z, 0.055], [x + 0.06, 0, z, 0.07]], 7);
  L([[-0.98, 1.38, 0, 0.05], [-1.12, 1.25, 0, 0.08], [-1.16, 0.9, 0, 0.09], [-1.12, 0.55, 0, 0.02]], 6);
}

/** The griffins of Natolin: a sitting lion's body with an eagle's head and raised wings. */
function griffin(t, spot, face, lift, size = 1) {
  const G = "stone #8d867a", at = stands(t, spot, face, lift, size), L = (p, n) => t.limb(G, at, p, n);
  L([[-0.72, 0.25, 0, 0.2], [-0.55, 0.36, 0, 0.32], [-0.2, 0.55, 0, 0.29], [0.15, 0.82, 0, 0.27], [0.32, 1.1, 0, 0.23], [0.38, 1.3, 0, 0.15], [0.42, 1.42, 0, 0.13]], 10);
  L([[0.36, 1.4, 0, 0.14], [0.5, 1.5, 0, 0.15], [0.64, 1.47, 0, 0.09], [0.74, 1.38, 0, 0.03]], 8); for (const z of [-0.09, 0.09]) L([[0.4, 1.55, z, 0.04], [0.34, 1.7, z, 0.01]], 5);
  for (const z of [-0.17, 0.17]) { L([[0.28, 0.85, z, 0.15], [0.36, 0.45, z, 0.09], [0.36, 0.08, z, 0.08], [0.5, 0.05, z, 0.09]], 7); L([[-0.5, 0.35, z * 1.4, 0.25], [-0.25, 0.22, z * 1.6, 0.16], [-0.32, 0.08, z * 1.6, 0.09], [0, 0.06, z * 1.6, 0.08]], 7); }
  // Three rows of feathers on each wing.
  for (const z of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = 2.35 - i * 0.13, from = 0.2 + r * 0.28, long = 0.5 + (r === 2 ? 0.25 : 0), b = [0.1, 0.85]; L([[b[0] + from * cos(a), b[1] + from * sin(a), z * (0.24 + r * 0.03), 0.05], [b[0] + (from + long * 0.6) * cos(a), b[1] + (from + long * 0.6) * sin(a), z * (0.27 + r * 0.03), 0.06], [b[0] + (from + long) * cos(a), b[1] + (from + long) * sin(a), z * (0.28 + r * 0.03), 0.015]], 5); }
}

export function around({ model, builder, DATA, SEA, DEEP, GLASS, WHITE, faces: { WEST, EAST, SOUTH, NORTH }, dice }) {
  // ---- the racecourse: 2.3 km of grass around a field, with rails, hedges to jump, the paddock and what stands at the finish.
  /** The north stand, open to the track under a flat roof on posts. */
  function northStand(far) {
    const t = builder([-1781.5, 1872], deg(-2.4), 105.05, far), { k, s, prism } = t, WALL = "paint #d9cba0", ROOF = "slate #4e4d4e", GREY = "stone #8f8f8d", [S, N] = [-52.5, 53];
    prism([null, WALL, ROOF, WALL], SOUTH(S), [[-11, DEEP], [4, DEEP], [4, 4.8], [-11, 4.8]], -(N - S), 0, WALL); k.slab(ROOF, SOUTH(S), [[-11.6, 9.2], [12, 10], [12, 10.5], [-11.6, 9.9]], -(N - S), 0); k.block(WALL, WEST(-11), -N, -S, 4.8, 9.3, -0.3, 0);
    const c = far ? 5 : 14, stairs = [[4, DEEP], [25, DEEP]]; for (let i = c - 1; i >= 0; i--) { const y = 0.3 + (4.5 * (c - i)) / c, x = (j) => 4 + (21 * j) / c; stairs.push([x(i + 1), y], [x(i), y]); } k.slab(GREY, SOUTH(S), stairs, -(N - S), 0);
    for (let n = S + 1; n < N; n += 8.6) { k.block(WALL, EAST(8), n - 0.25, n + 0.25, 3, 10, -0.5, 0); k.slab(WALL, SOUTH(n), [[-10.8, 8.6], [11.6, 9.7], [11.6, 10], [-10.8, 9.3]], -0.15, 0.15); }
    if (!far) for (let n = S + 2; n < N - 1; n += 3.4) { for (const [a, b] of [[1, 2.6], [6, 8]]) k.pane(GLASS, WEST(-11), -n - 2.4, -n, a, b, 0.04); }
    for (const n of [-17, 33]) { t.m.block(WALL, box(9, 20, n - 2.4, n + 2.4), DEEP, 3); k.block("metal #2f3437", EAST(20), n - 1.8, n + 1.8, 0, 2.3, 0, 0.04); }
    return t.done();
  }
  /** The judges' building, three floors high with a round end and a terrace. */
  function judges(far) {
    const t = builder([-1775.5, 1405], 0, 105.05, far), { k, m } = t, WALL = "paint #ead9ae", PANE = "glass #5d8894", FRAME = "metal #3b4246", x0 = -8.6, x1 = 8.4, S = -41.5, c = 9.7;
    const end = Array.from({ length: far ? 7 : 13 }, (_, i) => { const a = (i / (far ? 6 : 12)) * PI; return [-0.1 + 8.5 * cos(a), c + 9.5 * sin(a)]; }), ring = [[x0, S], [x1, S], ...end], grow = (e) => ring.map(([x, n]) => [x + (abs(x) > 8 ? Math.sign(x) * e : (x * e) / 8.5), n + (n > c + 0.1 ? ((n - c) / 9.5) * e : n < -41 ? -e : 0)]);
    m.block(WALL, ring, DEEP, 10.6, { cap: false }); k.lid("slate #62666a", ring, 10.5);
    for (const [y, e] of [[3.5, 0.9], [7, 0.7], [10.5, 1.1]]) m.block(WALL, grow(e), y, y + 0.55, { base: true });
    for (const [a, b] of [[0.5, 2.9], [4.4, 6.8], [7.9, 10.2]]) sides(ring).forEach((f) => { const u = f.long / 2 - 0.02; if (f.long < 0.1) return; k.pane(PANE, f, -u, u, a, b, 0.05); if (!far) { const q = max(1, round(f.long / 1.6)); for (let i = 0; i <= q; i++) k.block(FRAME, f, -u + (2 * u * i) / q - 0.04, -u + (2 * u * i) / q + 0.04, a, b, 0.05, 0.12); } });
    m.block(WALL, box(-3, 3, -30, -12), 11, 12.8); m.block(PANE, box(-1.6, 2.4, 0, 6), 11, 12.2);
    // The terrace on the low part to the north.
    const low = box(-9, 4, c + 9, 41.5); m.block(WALL, low, DEEP, 3.9); k.lid("stone #d9d4c8", low, 3.92); sides(low).forEach((f, i) => { if (i !== 0) k.pane(PANE, f, -f.long / 2 + 0.8, f.long / 2 - 0.8, 0.6, 2.9, 0.04); }); t.rail([[4, 20], [4, 41.5], [-9, 41.5], [-9, 20]], 3.9, 1, "metal #b9bdbf");
    return t.done();
  }

  function track(far) {
    const at = [-1484, 1635], m = model(at), t = land(m, far), { k, s } = m, y0 = (p) => m.low(...p);
    // The inner edge of the track, and how wide the track is at each of these points.
    const EDGE = [425, 560, 95, 424, 700, 95, 428, 900, 97, 430, 1100, 99, 432, 1300, 99, 435, 1500, 100, 437, 1650, 101, 447, 1735, 100, 478, 1820, 98, 540, 1915, 92, 640, 2000, 80, 740, 2047, 70, 860, 2063, 62, 980, 2043, 64, 1080, 1985, 68, 1160, 1890, 70, 1210, 1785, 70, 1233, 1680, 70, 1238, 1500, 68, 1236, 1300, 68, 1230, 1000, 72, 1226, 750, 76, 1218, 580, 82, 1192, 465, 88, 1130, 370, 94, 1050, 293, 98, 960, 250, 102, 860, 235, 102, 740, 243, 102, 640, 277, 102, 560, 327, 100, 500, 385, 98, 455, 455, 97, 432, 520, 96];
    const three = Array.from({ length: EDGE.length / 3 }, (_, i) => EDGE.slice(i * 3, i * 3 + 3)), EACH = far ? 2 : 4, inner = curve(three.map(([x, y]) => RACE(x, y)[0]), true, EACH), wide = curve(three.map(([, , w]) => [w / 2, 0]), true, EACH).map(([w]) => w), out = (part) => beside(inner, wide.map((w) => -w * part), true), outer = out(1);
    // Mown in long stripes, light and dark.
    const BANDS = far ? 6 : 10; for (let i = 0; i < BANDS; i++) { const a = out(i / BANDS), b = out((i + 1) / BANDS); a.forEach((p, j) => { const n = (j + 1) % a.length; t.lay(i % 2 ? "ground #4f8238" : "ground #578c3e", [p, b[j], b[n], a[n]], 0.1); }); }
    // The field inside, drier than the track, and the course with the hedges to jump.
    const lane = beside(inner, 5, true), field = beside(inner, 48, true); lane.forEach((p, j) => { const n = (j + 1) % lane.length; t.lay("ground #5f7f42", [inner[j], inner[n], lane[n], p], 0.06); t.lay("ground #66803f", [p, lane[n], field[n], field[j]], 0.06); });
    t.lay("ground #76804a", field, 0.06);
    const SAND = "ground #b9a584"; for (const q of [[940, 440, 985, 440, 1020, 470, 1030, 550, 990, 600, 930, 640, 870, 670, 850, 640, 860, 600, 910, 540], [945, 1080, 1000, 1068, 1055, 1065, 1068, 1150, 1050, 1250, 1040, 1285, 1020, 1280, 985, 1240, 960, 1230, 930, 1240, 912, 1195, 935, 1150]]) t.lay(SAND, curve(RACE(...q), true, 3), 0.16);
    t.lay("ground #8a7a5e", curve(RACE(1010, 1120, 1045, 1085, 1050, 1130, 1035, 1180, 1015, 1205, 975, 1200, 985, 1150), true, 3), 0.26); t.lay("ground #6d8440", curve(RACE(1040, 625, 1072, 655, 1060, 715, 1010, 712, 1000, 680), true, 3), 0.2);
    t.path("ground #87955a", curve(RACE(538, 1650, 545, 1590, 580, 1500, 640, 1400, 740, 1300, 840, 1230, 870, 1150, 910, 1080, 980, 1045, 1100, 1040, 1150, 1040), false, 4), 3.2, 0.2);
    t.rail(inner, true, 6); t.rail(outer, true, 6);
    // Hedges beside the rails, with gaps.
    const inside = beside(inner, 5, true), bits = (line, each, gap, h, w) => { let run = [], long = 0; line.forEach((p, i) => { if (run.length) long += far1(run.at(-1), p); run.push(p); if (long > each || i === line.length - 1) { if (run.length > 1) t.wall(HEDGE, run.length > 2 && gap ? [...run.slice(0, -1), mix(run.at(-2), run.at(-1), 0.5)] : run, w, -0.2, h); run = [p]; long = 0; } }); };
    bits(inside, 34, true, 0.85, 1);
    for (const q of [[480, 1330, 481, 1480], [481, 1500, 483, 1690], [520, 1560, 521, 1660, 529, 1760, 546, 1825, 590, 1880, 650, 1930], [652, 1937, 730, 1965, 850, 1985]]) t.wall(HEDGE, RACE(...q), 1.2, -0.2, 1);
    for (const [x, y, long, a] of [[513, 692, 12, 90], [512, 1215, 14, 90], [597, 1160, 12, 10], [1106, 630, 10, 90], [965, 942, 9, 45], [990, 968, 9, 45], [1150, 1040, 6, 90], [665, 1265, 10, 45], [700, 1298, 14, 50], [980, 1295, 7, -20], [952, 1325, 7, 100], [1153, 1432, 7, 90], [701, 1050, 13, 42], [732, 1024, 16, 40]]) {
      const [c] = RACE(x, y), d = [cos(deg(a)), sin(deg(a))], e = (q) => [c[0] + d[0] * q, c[1] + d[1] * q]; t.wall(HEDGE, [e(-long / 2), e(long / 2)], 2.2, -0.2, 1.25); t.wall("wood #8b6b4a", [e(-long / 2), e(long / 2)], 2.8, -0.2, 0.35);
      for (const v of [-1, 1]) { const p = e((v * (long + 1)) / 2), q = [-d[1] * 2.2, d[0] * 2.2]; t.wall(RAIL, [[p[0] - q[0], p[1] - q[1]], [p[0] + q[0], p[1] + q[1]]], 0.1, 1, 1.15); t.posts(RAIL, [[p[0] - q[0], p[1] - q[1]], [p[0] + q[0], p[1] + q[1]]], 1.4, 0.1, 1.1); }
    }
    for (const q of [[733, 1505, 730, 1550], [805, 292, 805, 320], [1120, 632, 1180, 632], [485, 953, 510, 953], [490, 545, 515, 555], [1155, 1178, 1180, 1178], [1160, 1675, 1187, 1675], [490, 1557, 515, 1557], [740, 1970, 733, 2000]]) { t.wall("wood #9a7d58", RACE(...q), 0.35, 0.45, 0.85); t.posts("wood #9a7d58", RACE(...q), 2, 0.2, 0.9); }

    // The big screen across the track, and the two starting gates that wait behind it.
    const [sc] = RACE(578, 1462), h = y0(sc), frame = "metal #c9cdd0"; for (const v of [-7, -3.5, 0, 3.5, 7]) { s.bar(frame, [sc[0], h - 0.3, -sc[1] - v], [sc[0], h + 9.6, -sc[1] - v], 0.25); s.bar(frame, [sc[0] + 4, h - 0.3, -sc[1] - v], [sc[0], h + 8, -sc[1] - v], 0.16); }
    s.box("metal #22262a", sc[0] - 0.35, -sc[1], 0.4, 14.4, h + 2.2, h + 9.8); s.box("lamp #3f6fb5", sc[0] - 0.58, -sc[1], 0.06, 13.6, h + 2.6, h + 9.4); s.box("lamp #e9eef5", sc[0] - 0.63, -sc[1], 0.05, 13.6, h + 2.6, h + 3.7);
    for (const x of [538, 562]) { const [g] = RACE(x, 1762), y = y0(g); for (let i = 0; i <= 10; i++) s.box(i % 2 ? RAIL : "paint #3f74b8", g[0], -(g[1] - 6.5 + i * 1.3), 2.6, 0.18, y + 0.5, y + 2.6); s.box(frame, g[0], -g[1], 0.5, 13.4, y + 2.6, y + 3); s.box("paint #2f5f9f", g[0], -(g[1] - 8), 2.2, 2.4, y + 0.4, y + 2.4); if (!far) for (const n of [-5, 5]) for (const v of [-1.3, 1.3]) s.box("metal #26282a", g[0] + v, -(g[1] + n), 0.25, 0.8, y, y + 0.8); }

    // The paved ground in front of the stands, its lawns and rows of benches, and the hedge along the track.
    t.lay(PAVED, [[-1734.6, 1360], [-1734.6, 1674], [-1752, 1676], [-1758, 1672], [-1759, 1650], [-1768, 1636], [-1768, 1515], [-1790, 1505], [-1790, 1484], [-1786, 1470], [-1784.5, 1447], [-1767, 1446], [-1767, 1360]], 0.12);
    t.lay(PAVED, [[-1769, 1816], [-1746, 1812], [-1738.5, 1812], [-1738, 1880], [-1735, 1925], [-1739, 1945], [-1765, 1928]], 0.12);
    if (!far) { for (let y = 1366; y < 1672; y += 6) t.path("ground #a29c92", [[y > 1447 && y < 1484 ? -1784 : -1766.5, y], [-1734.8, y]], 0.08, 0.2); for (const x of [-1760, -1754, -1748, -1742, -1736]) t.path("ground #a29c92", [[x, 1361], [x, 1645]], 0.08, 0.2); }
    t.lay(LAWN, curve(STAND(852, 300, 850, 265, 868, 225, 890, 212, 918, 222, 918, 255, 890, 290, 862, 320), true, 3), 0.24);
    for (const [a, b] of [[405, 500], [555, 678], [730, 855], [910, 995], [1035, 1115]]) { t.lay(LAWN, STAND(877, b, 890, b, 890, a, 877, a), 0.24); if (!far) for (const x of [904, 922]) for (let y = max(a, 448) + 8; y < b - 6; y += 9.6) { const [p] = STAND(x, y); t.bench([p[0], p[1], -PI / 2], "wood #9c4a35"); } else for (const x of [904, 922]) t.wall("wood #9c4a35", STAND(x, max(a, 448) + 6, x, b - 6), 0.9, 0.3, 0.5); }
    for (const [a, b] of [[1451, 1478], [1481, 1500], [1504, 1541], [1545, 1580], [1584, 1597], [1601, 1660]]) t.wall(HEDGE, [[-1735.6, a], [-1735.6, b]], 0.9, -0.2, 0.8);
    for (let y = 1440; y < 1512; y += 8) t.flag([-1736.8, y], 8, [y % 16 ? "paint #2f62ae" : "paint #3c79c4"], 2);
    for (const [x, y] of [[980, 600], [985, 865], [988, 1130], [992, 1395], [972, 330]]) { const [p] = STAND(x, y); t.lamp(p, 8); }
    // White canopies and tables beside the judges' building.
    for (const ring of [[[-1758.6, 1430], [-1758.5, 1409.2], [-1738.1, 1409.3], [-1738.5, 1430.3]], [[-1749.9, 1404.9], [-1749.6, 1391.2], [-1738.1, 1391.4], [-1738.4, 1405.2]], [[-1745.8, 1386.8], [-1745.6, 1371], [-1738, 1372], [-1737.9, 1386.9]]]) t.lay(LAWN, ring, 0.24);
    for (const y of [1427, 1421.5, 1416, 1402, 1396, 1384, 1378.5, 1373]) { const p = [y > 1410 ? -1756 : -1753, y], h = y0(p); for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) s.bar(frame, [p[0] + a, h, -p[1] - b], [p[0] + a, h + 2.4, -p[1] - b], 0.08); k.square("paint #f5f5f2", p[0], p[1], [[2.4, h + 2.3], [2.4, h + 2.5], [0.1, h + 3.7]]); }
    if (!far) for (let x = -1747; x < -1739; x += 2.6) for (let y = 1373; y < 1429; y += 2.8) if ((y < 1386 || y > 1392) && (y < 1404 || y > 1410)) { const h = y0([x, y]); s.box("wood #b99a72", x, -y, 1.2, 0.8, h + 0.7, h + 0.76); s.box(IRON, x, -y, 0.08, 0.08, h, h + 0.7); for (const v of [-0.75, 0.75]) s.box("wood #a88a64", x, -y - v, 1.2, 0.3, h + 0.42, h + 0.47); }

    // The horseshoe between two painted horses.
    const GATE = [-1772.4, 1469.2], gh = y0(GATE), f = { at: (u, y, d = 0) => [GATE[0] - d, gh + 0.45 + y, -GATE[1] + u] }, shoe = (r, w) => { const line = [], n = far ? 14 : 28; for (let i = 0; i <= n; i++) { const a = -0.98 + ((PI + 1.96) * i) / n; line.push([r * cos(a) * 0.86, 2.35 + r * sin(a)]); } return [line, line.map(([u, y], i) => { const a = -0.98 + ((PI + 1.96) * i) / n; return [u - w * cos(a) * 0.86, y - w * sin(a)]; })]; };
    const arch = (name, r, w, d0, d1) => { const [a, b] = shoe(r, w); for (let i = 0; i + 1 < a.length; i++) k.slab(name, f, [b[i], a[i], a[i + 1], b[i + 1]], d0, d1); }; arch("plain #46662f", 2.75, 0.45, -0.4, 0.3); arch("paint #f3f2ec", 2.45, 0.62, -0.32, 0.45);
    s.box("ground #5c8a3c", GATE[0], -GATE[1], 2.6, 4.6, gh, gh + 0.45);
    for (const [v, name, face] of [[6, "paint #2f86d6", 0.25], [-6, "paint #c9202b", PI / 2 - 0.2]]) { const p = [GATE[0] - 0.4, GATE[1] + v]; s.box("ground #5c8a3c", p[0], -p[1], v > 0 ? 3 : 1.4, v > 0 ? 1.4 : 3, y0(p), y0(p) + 0.16); horse(t, name, p, v > 0 ? 0 : PI / 2, 0.16); }

    // The paddock, where the horses are shown before a race, with steps to stand on.
    const PADDOCK = [[-1791.8, 1365.8], [-1792, 1391.7], [-1792.3, 1418.3], [-1792.7, 1454.5], [-1793.4, 1461.9], [-1795.2, 1467.6], [-1799.7, 1474.2], [-1805.6, 1479.3], [-1812.2, 1482.2], [-1819.9, 1483.4], [-1828, 1482.6], [-1832.5, 1480.8], [-1836.4, 1478.7], [-1839.8, 1476.1], [-1841.9, 1473.2], [-1843.2, 1468.5], [-1843.8, 1464.4], [-1844.6, 1451.9], [-1844.4, 1425.8], [-1849.4, 1425.7], [-1850.5, 1406.9], [-1845.7, 1368.8], [-1819.4, 1365.3]];
    const LOOP = [[-1829, 1381.8], [-1833.1, 1387.2], [-1835.5, 1394.8], [-1835.8, 1398.4], [-1835.8, 1455.8], [-1834.6, 1462.7], [-1828.5, 1470.6], [-1819.2, 1474], [-1811.4, 1472.1], [-1805.5, 1465.9], [-1802.9, 1458.6], [-1802.6, 1454.5], [-1802.8, 1398], [-1804.7, 1387.7], [-1811, 1378.6], [-1818.4, 1375.7], [-1823.6, 1377.3]].reverse();
    t.lay("ground #5b8a40", PADDOCK, 0.14); t.path("ground #c4bfb4", LOOP, 2.4, 0.26, true); const bank = PADDOCK.slice(2, 19); t.rail(bank, false, 3);
    for (let i = 0; i < 4; i++) t.wall("stone #b5afa4", beside(bank, -(0.9 + i * 0.95)), 0.95, -0.5, 0.18 + i * 0.36); if (!far) for (const [x, n, a] of beads(beside(bank, -4.1), 5)) t.bench([x, n, a + PI], "wood #9c4a35");
    const hut = [-1828.5, 1421.5], hh = y0(hut); s.box("paint #f3f1ea", hut[0], -hut[1], 2.8, 2.8, hh, hh + 2.4); k.square("tile #a8452f", hut[0], hut[1], [[1.8, hh + 2.4], [0.05, hh + 3.5]]);
    t.wall(HEDGE, [[-1819.4, 1364.6], [-1792.5, 1365.2]], 1, -0.2, 1); t.wall(HEDGE, [[-1843, 1367.7], [-1825, 1365.1]], 1, -0.2, 1);
    // The round clump of trees at the end of the middle stand stands in a bed.
    t.lay("ground #6b7f45", oval(STAND(655, 1165)[0], 17, 8, 0.1), 0.22);
    t.add(northStand(far)); t.add(judges(far));
    return m;
  }

  // ---- the church's square, its parish house, the brick wall and the gate.
  function church(m, far) {
    const t = land(m, far), { k, s } = m, PINK = "paint #e0a596", BRICK = "brick #8a4a38", ROCK = "stone #9b8a7a", back = (x, n) => { const c = cos(deg(46)), d = sin(deg(46)); return [-321.8 + x * c - n * d, 1354.9 + x * d + n * c]; }, zero = SEA + m.foot;
    // The parish house, plane by plane from the survey's model, with windows on every wall that is long enough.
    for (const [kind, ...q] of DATA.parish) {
      const ring = []; for (let i = 0; i < q.length; i += 3) ring.push([q[i], q[i + 1], q[i + 2] - zero]);
      if (kind === "R" || kind === "S") { const lid = { at: (u, y) => [u, 0, -y] }, one = ring.map(([x, n]) => [x, n]); let [a, b, c] = [0, 0, 0]; ring.forEach(([x0, y0, z0], i) => { const [x1, y1, z1] = ring[(i + 1) % ring.length]; a += (y0 - y1) * (z0 + z1); b += (z0 - z1) * (x0 + x1); c += (x0 - x1) * (y0 + y1); }); const mid = ring[0], h = (x, n) => (abs(c) < 1e-6 ? mid[2] : mid[2] - (a * (x - mid[0]) + b * (n - mid[1])) / c), before = (s.sets.get(COPPER) ?? []).length; k.lid(COPPER, one, 0); const list = s.sets.get(COPPER) ?? []; for (let i = before; i < list.length; i += 3) list[i + 1] = h(list[i], -list[i + 2]) + 0.06; void lid; continue; }
      const low = min(...ring.map((p) => p[2])), high = max(...ring.map((p) => p[2])); let [a, b] = [ring[0], ring[1]]; for (const p of ring) for (const o of ring) if (hypot(p[0] - o[0], p[1] - o[1]) > hypot(a[0] - b[0], a[1] - b[1]) + 0.01) [a, b] = [p, o]; const long = hypot(a[0] - b[0], a[1] - b[1]); if (long < 0.15) continue;
      // Which way it faces: the corners turn left when seen from outside.
      const dir = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], flat = ring.map(([x, n, z]) => [(x - a[0]) * dir[0] + (n - a[1]) * dir[1] - long / 2, z]), turn = flat.reduce((v, [x, y], i) => { const [e, g] = flat[(i + 1) % flat.length]; return v + x * g - e * y; }, 0) > 0, F = turn ? { long, out: [dir[1], -dir[0]] } : { long, out: [-dir[1], dir[0]] }, [A, D] = turn ? [a, dir] : [b, [-dir[0], -dir[1]]];
      F.at = (u, y, d = 0) => [A[0] + D[0] * (u + long / 2) + F.out[0] * d, y, -(A[1] + D[1] * (u + long / 2) + F.out[1] * d)]; const shape = flat.map(([u, z]) => [turn ? u : -u, z]), name = kind === "T" ? BRICK : PINK;
      const deep = shape.map(([u, z]) => [u, z < low + 0.4 ? z - 2 : z]); k.slab(name, F, deep, -0.05, 0); const ground = m.low(...mix(a, b, 0.5)), eaves = (() => { const e = shape.filter(([u]) => abs(u) > long / 2 - 0.2).map((p) => p[1]); return min(...[-1, 1].map((v) => max(...shape.filter(([u]) => u * v > long / 2 - 0.2).map((p) => p[1]), low))) || max(...e); })();
      if (far || low > ground + 2.5 || kind === "T" || long < 2.4) continue; const n = floor((long - 0.8) / 2.5); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * (long / n); for (const [y, h, arch] of [[ground + 1.1, 1.7, true], [ground + 4.5, 1.4], [ground + 7.7, 1.2]]) if (y + h < eaves - 0.4) { k.block("wood #5a3b2a", F, u - 0.55, u + 0.55, y, y + h, 0, 0.06); k.pane(GLASS, F, u - 0.45, u + 0.45, y + 0.1, y + h - 0.1, 0.08); k.pane("wood #5a3b2a", F, u - 0.03, u + 0.03, y, y + h, 0.09); if (arch) k.slab("wood #5a3b2a", F, [[u + 0.55, y + h], [u + 0.4, y + h + 0.38], [u, y + h + 0.55], [u - 0.4, y + h + 0.38], [u - 0.55, y + h]], 0, 0.06); } }
    }
    // The cloister's round tower and its garden.
    const [tw] = CHURCH(517, 300), th = m.low(...tw); k.turned(PINK, tw[0], tw[1], [[2.5, th - 1], [2.5, th + 11]], 8); k.turned(COPPER, tw[0], tw[1], [[2.9, th + 10.9], [0.05, th + 13]], 8);
    t.lay(LAWN, CHURCH(400, 232, 480, 142, 578, 232, 500, 312), 0.14); t.path("ground #a98a78", CHURCH(420, 235, 480, 200, 545, 225), 1.4, 0.24); if (!far) for (const [x, y, r] of [[485, 175, 1.6], [430, 240, 1], [540, 200, 0.9], [560, 225, 0.8], [440, 265, 0.9]]) t.bush(CHURCH(x, y)[0], r);

    // The square: paving, the low stage with its steps, and beds of grasses.
    t.lay("ground #aba59b", CHURCH(100, 890, 250, 745, 330, 660, 400, 640, 420, 700, 655, 928, 702, 985, 575, 1140, 475, 1185, 300, 1310, 205, 1300, 35, 1135, 30, 1045), 0.1);
    const [mid] = CHURCH(240, 1078), S = (r) => [0, 1, 2, 3].map((i) => { const a = deg(46 + 45 + i * 90); return [mid[0] + r * cos(a), mid[1] + r * sin(a)]; }), mh = m.low(...mid); t.lay("ground #77736d", S(11.4), 0.2); m.block("stone #d4cfc4", S(7), mh - 0.5, mh + 0.42); for (let i = 0; i < 3; i++) { const [, , a, b] = S(11.6 - i * 0.7), [c, d] = S(11.6 - i * 0.7); t.wall("stone #c2bcb0", [b, c], 0.55, -0.3, 0.14 * (3 - i)); t.wall("stone #c2bcb0", [d, a], 0.55, -0.3, 0.14 * (3 - i)); }
    const r = dice(5), beds = [[228, 935, 270, 930, 335, 945, 272, 985], [330, 1030, 378, 1003, 395, 1040, 385, 1085, 365, 1080], [200, 958, 212, 970, 130, 1062, 112, 1045], [65, 1095, 90, 1070, 150, 1120, 135, 1135], [360, 1090, 375, 1105, 310, 1180, 290, 1165], [185, 1170, 220, 1190, 210, 1210, 178, 1185], [225, 1225, 270, 1190, 285, 1205, 235, 1245]];
    for (const q of beds) { const ring = CHURCH(...q); t.lay("ground #6f7548", ring, 0.2); t.wall("stone #c9c3b7", ring, 0.2, -0.2, 0.14, { closed: true }); if (!far) for (let i = 0; i < 16; i++) { const a = r(), b = r(), n = ring.length, p = mix(mix(ring[0], ring[1], a), mix(ring[n - 1], ring[n - 2], a), 0.1 + b * 0.8); t.bush(p, 0.32 + r() * 0.25, 0.6 + r() * 0.5, r() > 0.6 ? "plain #8b8a4f" : BUSH); } }
    if (!far) { for (const q of [[312, 1108], [345, 1122], [170, 985], [148, 1010], [95, 1158], [165, 1230], [245, 1215], [330, 1150]]) { const [p] = CHURCH(...q); t.bench([...p, deg(46)]); } for (const q of [[288, 858], [452, 1000], [60, 1020], [365, 1215], [525, 960]]) t.lamp(CHURCH(...q)[0], 5); }

    // The gate from the square to the yard, and the brick wall with field stones at its foot and a copper top.
    const wall = (line) => { t.wall(BRICK, line, 0.5, -0.6, 1.75, { top: BRICK }); t.wall(COPPER, line, 0.8, 1.75, 1.95); t.wall(ROCK, line, 0.75, -0.6, 0.6); if (!far) for (const [x, n, a] of beads(line, 0.62)) { const o = r() > 0.5 ? 1 : -1; for (const v of [-1, 1]) { const p = [x - sin(a) * 0.36 * v, n + cos(a) * 0.36 * v]; k.turned(["stone #b39a86", "stone #8f8478", "stone #a5806c", "stone #7f7a74"][floor(r() * 4)], p[0], p[1], [[0.22, m.low(...p) + 0.05], [0.3, m.low(...p) + 0.25 + o * 0.04], [0.16, m.low(...p) + 0.5]], 6); } } };
    const pillar = (p, high = 3) => { const y = m.low(...p); k.square(ROCK, p[0], p[1], [[0.95, y - 0.6], [0.9, y + 1.1]], 46); k.square(BRICK, p[0], p[1], [[0.75, y + 1.1], [0.75, y + high]], 46); k.square(COPPER, p[0], p[1], [[1, y + high], [0.1, y + high + 0.7]], 46); };
    wall([[-311.2, 1316.9], [-291.6, 1337.4]]); pillar([-291.2, 1337.9]); pillar([-287.6, 1341.8]); wall([[-287.2, 1342.2], [-276, 1353.6]]); pillar([-275.7, 1354]); wall([[-273, 1356.7], [-262.6, 1367.6]]);
    const gate = sides([[-318.3, 1324.4], [-311.2, 1316.9]])[0], gy = m.low(-314.7, 1320.6), A = { at: (u, y, d = 0) => gate.at(u, y + gy, d) }, arc = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return [1.1 + 2.1 * cos(a), 1.7 + 2.1 * sin(a)]; });
    k.slab(BRICK, A, [[3.2, -0.6], [5, -0.6], [5, 3.7], [1.1, 6.1], [-2.6, 3.9], [-2.6, 4.4], [-3.8, 5.1], [-5, 4.4], [-5, -0.6], [-1, -0.6], ...[...arc].reverse()], -0.5, 0.5);
    k.slab(COPPER, A, [[5.3, 3.5], [5.3, 3.75], [1.1, 6.35], [-2.8, 4.05], [-2.8, 3.8], [1.1, 6.1]], -0.75, 0.75); for (const [a, b] of [[3.15, 5.1], [-5.1, -0.95]]) k.block(ROCK, A, a, b, -0.6, 1.2, -0.7, 0.7); if (!far) { k.hoop("brick #a2604a", A, [1.1, 1.7], [[2.5, 0.5], [2.5, 0.58], [2.1, 0.58]], 16, 0, 0.5); k.slab("wood #3a2a22", A, [[-3.2, 1.3], [-3.2, 2.7], [-3.5, 3.1], [-3.8, 3.2], [-4.1, 3.1], [-4.4, 2.7], [-4.4, 1.3]], 0.4, 0.53); }

    // The yard and garden behind, and the double stairs down to the lower church.
    t.lay(PAVED, CHURCH(660, 930, 705, 985, 890, 800, 990, 690, 900, 640, 880, 660, 890, 690, 830, 760, 770, 780, 690, 880), 0.12); t.lay(PAVED, CHURCH(790, 500, 860, 420, 1010, 560, 940, 640, 880, 610), 0.12);
    t.lay(LAWN, CHURCH(595, 355, 690, 245, 760, 290, 838, 400, 835, 440, 780, 510, 720, 480), 0.12); t.path("ground #a9705f", curve(CHURCH(620, 380, 640, 335, 690, 345, 720, 380, 750, 400, 775, 440), false, 3), 1.6, 0.22); t.path("ground #bfb6a8", curve(CHURCH(690, 260, 760, 300, 815, 370, 830, 420, 800, 490), false, 3), 2.2, 0.22);
    if (!far) for (const [x, y, q] of [[680, 300, 1], [735, 330, 1.3], [765, 350, 1.4], [785, 385, 1.5], [735, 420, 1.2], [760, 440, 1.3], [700, 440, 1.1], [660, 410, 1], [640, 440, 0.9], [800, 430, 1.2]]) t.bush(CHURCH(x, y)[0], q, q * 1.3, y > 415 && x > 730 ? "plain #a3a044" : "plain #41592f");
    const stair = (a, b, ya, yb) => { const l = far1(a, b), f = sides([a, b])[0], y = min(m.low(...a), m.low(...b)), w = l / 2; for (const d of [-1, 0.75]) { k.slab(WHITE, f, [[-w, y + ya - 0.35], [w, y + yb - 0.35], [w, y + yb + 0.1], [-w, y + ya + 0.1]], d, d + 0.25); k.slab("brick #9a5a46", f, [[-w, y + ya + 0.1], [w, y + yb + 0.1], [w, y + yb + 1], [-w, y + ya + 1]], d + 0.02, d + 0.23); } const c = far ? 3 : 16; for (let i = 0; i < c; i++) { const h = ya + ((yb - ya) * (i + 0.5)) / c; k.block("stone #b8b2a6", f, -w + (l * i) / c, -w + (l * (i + 1)) / c, y + h - 0.3, y + h, -0.75, 0.75); } };
    stair(back(2.6, 22.2), back(10.6, 22.2), 0.3, 3.7); stair(back(12, 32), back(12, 24), 0.3, 3.7); { const p = back(12, 22.4), y = m.low(...p); k.square("stone #b8b2a6", p[0], p[1], [[1.5, y + 3.3], [1.5, y + 3.75]], 46); for (const [a, b] of [[10.8, 21.2], [13.2, 21.2], [13.2, 23.6]]) { const q = back(a, b); k.square(PINK, q[0], q[1], [[0.3, y - 0.5], [0.3, y + 3.4]], 46); } }
    return m;
  }

  // ---- the forecourt of the Krasiński Palace, the box garden, and the terraces down to the pond.
  function palace(m, far) {
    const t = land(m, far), { k } = m, SETT = "ground #b5b1a8", KERB = "stone #cdc8bc";
    const north = curve([[934.3, 2071.6], [960, 2086.4], [1000, 2109.8], [1022, 2122.8]], false, 4), south = curve([[942.1, 2058.6], [946.3, 2062.9], [990, 2088.7], [1031, 2113]], false, 4);
    for (const line of [north, south]) { t.path(SETT, line, 4.2, 0.12); for (const v of [-2.2, 2.2]) t.wall(KERB, beside(line, v), 0.22, -0.2, 0.12); if (!far) for (const [x, n, a] of beads(beside(line, line === north ? 3 : -3), 17)) t.lamp([x, n], 3.6); }
    t.lay(SETT, PALACE(395, 760, 470, 690, 545, 640, 575, 690, 605, 725, 655, 822, 600, 842, 500, 838, 492, 800, 447, 748, 405, 772), 0.14); if (!far) t.path("ground #9d988e", PALACE(480, 722, 555, 668, 630, 795, 545, 830, 480, 722), 0.5, 0.24);
    for (const q of [[462, 545, 515, 532, 560, 640], [612, 735, 660, 830, 705, 915, 750, 990, 800, 1075, 850, 1165, 875, 1200], [440, 745, 435, 660, 462, 545]]) t.path("ground #bdb5a6", curve(PALACE(...q), false, 3), 2.4, 0.1);
    // Two squares of clipped box around a bed with an urn.
    const [c] = PALACE(450, 791), Q = (r) => [0, 1, 2, 3].map((i) => { const a = deg(31 + 45 + i * 90); return [c[0] + r * cos(a), c[1] + r * sin(a)]; }); t.lay("ground #6d5a48", Q(6.9), 0.2); t.wall(HEDGE, Q(6.6), 1.1, -0.2, 0.8, { closed: true }); for (let i = 0; i < 4; i++) { const q = Q(4.7), a = q[i], b = q[(i + 1) % 4]; t.wall(HEDGE, [mix(a, b, 0.06), mix(a, b, 0.4)], 0.9, -0.2, 0.6); t.wall(HEDGE, [mix(a, b, 0.6), mix(a, b, 0.94)], 0.9, -0.2, 0.6); } t.urn(c, 1.7); if (!far) { const y = m.low(...c); k.turned("plain #c9c24a", c[0], c[1], [[0.7, y + 1.62], [0.55, y + 1.95], [0.1, y + 2.15]], 8); }
    // Flowers along the front, two clipped yews and the boulder in memory of Edward Raczyński.
    const F = (x, n) => { const a = deg(31), u = cos(a), d = sin(a); return [1054 + x * u - n * d, 2133.3 + x * d + n * u]; }, r = dice(9);
    for (const [n0, n1, x] of [[5.4, 12.2, -7], [13, 19, -8.4], [-9.4, -3, -7], [-16.4, -10.2, -8.4]]) { t.lay("ground #6d5a48", [F(x - 0.7, n0), F(x + 0.6, n0), F(x + 0.6, n1), F(x - 0.7, n1)], 0.18); if (!far) for (let n = n0 + 0.3; n < n1; n += 0.5) t.bush(F(x + (r() - 0.5) * 0.7, n), 0.27, 0.42, ["plain #b8402f", "plain #d08a35", "plain #b9bdb4", "plain #a33a3a"][floor(r() * 4)]); }
    for (const [x, n] of [[-9.8, 10.4], [-10, -9.2]]) t.bush(F(x, n), 1.5, 4.4, "plain #34492c");
    const stone = [1030.2, 2138.1], y = m.low(...stone); k.square(KERB, stone[0], stone[1], [[1.4, y - 0.3], [1.4, y + 0.25]], 31); k.turned("stone #a07c6c", stone[0], stone[1], [[1, y + 0.2], [1.15, y + 0.7], [0.9, y + 1.4], [0.45, y + 1.9], [0.1, y + 2]], 7);
    // The garden behind: retaining walls with stone rails, stairs, and the fountain above the pond.
    const wall1 = [[1089, 2140.4], [1084.2, 2148.6], [1085.5, 2149.3], [1086.3, 2150.5], [1086.6, 2151.9], [1086.3, 2153.4], [1085.3, 2154.6], [1083.8, 2155.3], [1082.2, 2155.2], [1080.7, 2154.4], [1075.6, 2163]], wall2 = [[1098.8, 2147.2], [1093.4, 2156.2]], wall3 = [[1092, 2158.6], [1086, 2168.6]];
    for (const w of [wall1, wall2, wall3]) t.balustrade(w); for (const [a, b] of [[[1090, 2139.5], [1097.4, 2143.8]], [[1100.8, 2145.9], [1093.6, 2158.3]], [[1086.3, 2170.4], [1093.6, 2158.3]], [[1074.9, 2163.7], [1082.8, 2168.3]], [[1093.6, 2158.3], [1101.2, 2163]]]) { t.path("ground #c3bcae", [a, b], 2.2, 0.14); if (!far) for (const [x, n, q] of beads([a, b], 0.9)) t.path("ground #a39c8e", [[x + sin(q) * 1.05, n - cos(q) * 1.05], [x - sin(q) * 1.05, n + cos(q) * 1.05]], 0.14, 0.22); }
    const [fo] = PALACE(1042, 435), tilt = deg(105), fy = m.low(...fo); t.lay("ground #c3bcae", curve(PALACE(1047, 340, 1005, 395, 993, 445, 1025, 482, 1090, 482, 1080, 430, 1062, 385), true, 3), 0.14);
    t.wall(STONE, oval(fo, 5, 3.7, tilt), 0.5, -0.5, 0.6, { closed: true }); m.block("glass #5f7f86", oval(fo, 4.8, 3.5, tilt), fy - 0.2, fy + 0.36); t.urn(fo, 1.9, STONE, fy); t.balustrade(beside(curve(PALACE(1047, 345, 1002, 400, 996, 445, 1028, 480, 1088, 480), false, 3), -0.3));
    return m;
  }

  // ---- the brick drive of Natolin Palace, and the garden in front of the round hall.
  function natolin(m, far) {
    const t = land(m, far), { k, s } = m, CLINKER = "ground #a3685a", GRAVEL = "ground #c9bfb0", r = dice(3), P = (...q) => curve(NATOLIN(...q), false, 4), F = (x, n) => { const a = deg(28), u = cos(a), d = sin(a); return [2630.9 + x * u - n * d, -559 + x * d + n * u]; };
    const north = P(735, 745, 650, 738, 560, 768, 430, 815, 305, 865, 190, 915, 100, 905), west = P(60, 885, 150, 935, 215, 965, 330, 1030, 430, 1015, 478, 985), south = P(745, 800, 690, 862, 600, 912, 475, 990), down = P(478, 985, 485, 1060, 487, 1190);
    for (const [line, w] of [[north, 5], [west, 6], [south, 5.4], [down, 4.4]]) { t.path(CLINKER, line, w, 0.12); for (const v of [-1, 1]) t.path("ground #8d5a4e", beside(line, (v * w) / 2), 0.35, 0.2); }
    t.lay(CLINKER, NATOLIN(640, 722, 712, 698, 735, 740, 772, 800, 760, 845, 690, 878, 655, 800, 640, 765), 0.28); t.path("ground #b8ab9a", P(487, 1192, 560, 1180, 650, 1148), 3, 0.14);
    // The oval lawn is mown in stripes, and two tall flagpoles stand on it, without flags.
    const lawn = curve(NATOLIN(240, 935, 330, 885, 440, 845, 560, 800, 640, 782, 655, 812, 590, 870, 480, 950, 390, 995, 310, 985), true, 3); t.lay("ground #6a8a45", lawn, 0.1); for (const p of NATOLIN(440, 850, 466, 900)) t.flagpole(p, 13);
    if (!far) { for (const line of [beside(north, 2.9), beside(south, -2.9)]) { const l = line.filter(([x]) => x < 2606); t.posts("wood #4a3b2e", l, 4, 0.1, 0.75); t.wall("paint #d9d5c8", l, 0.03, 0.62, 0.65); } }
    // Gravel paths and small lawns on the garden side, ending at a terrace wall.
    t.lay(GRAVEL, NATOLIN(812, 600, 835, 575, 900, 568, 942, 528, 1003, 662, 965, 692, 925, 695, 932, 782, 900, 785, 855, 735, 868, 690, 855, 645), 0.12);
    t.lay(GRAVEL, [...Array.from({ length: 13 }, (_, i) => { const a = -1.25 + (2.5 * i) / 12; return F(5 + 12.2 * cos(a), 12.2 * sin(a)); }), F(6, 0)], 0.13);
    for (const q of [[855, 592, 893, 574, 908, 608, 903, 640, 880, 645], [906, 573, 936, 552, 957, 594, 925, 612], [823, 606, 842, 612, 860, 642, 838, 634], [880, 682, 894, 700, 892, 730, 876, 727], [905, 742, 922, 758, 910, 768], [950, 630, 982, 625, 994, 668, 960, 680], [896, 660, 934, 650, 936, 700, 908, 702]]) t.lay("ground #6a8a45", curve(NATOLIN(...q), true, 3), 0.22);
    t.balustrade(NATOLIN(943, 526, 973, 594)); t.balustrade(NATOLIN(977, 603, 1006, 668)); for (const q of [[973, 594], [977, 604], [943, 526], [1006, 668]]) t.urn(NATOLIN(...q)[0], 1.3, STONE, m.low(...NATOLIN(...q)[0]) + 0.95);
    for (const line of [P(812, 805, 828, 855, 806, 885, 800, 930, 812, 1010), P(828, 855, 880, 832, 925, 815), P(850, 1150, 905, 1250, 940, 1310)]) t.path(GRAVEL, line, 2.6, 0.12);
    // Spreading junipers beside the south wall, and cone-shaped ones at the corners.
    for (let i = 0; i < (far ? 8 : 26); i++) t.bush(NATOLIN(812 + r() * 95, 778 + r() * 52)[0], 1 + r() * 0.7, 1 + r() * 0.7, r() > 0.5 ? "plain #3c5a34" : "plain #48663a"); t.cone(F(-8.7, 9.6), 0.9, 4.6); t.cone(F(8.8, -13.4), 0.8, 4);
    // The griffins, in pairs, on pedestals beside the steps.
    for (const v of [-1, 1]) { const p = F(12.2, 10.2 * v), y = m.low(...p); k.square("stone #b9a48a", p[0], p[1], [[1, y - 0.6], [1, y + 0.75], [1.1, y + 0.75], [1.1, y + 0.9]], 28); griffin(t, p, deg(28), 0.9, 1.15); }
    { const [a, b] = NATOLIN(893, 776, 915, 786); for (const p of [a, b]) { const y = m.low(...p); k.square("stone #b9a48a", p[0], p[1], [[0.8, y - 0.6], [0.8, y + 0.6]], 28); griffin(t, p, deg(28), 0.6, 0.85); } t.wall("stone #b9a48a", [a, b], 0.8, -0.4, 0.45); }
    if (!far) for (const q of [[425, 1005], [700, 890], [560, 760]]) { const [p] = NATOLIN(...q); t.bench([p[0], p[1] + 3.4, PI]); } void s;
    return m;
  }

  // ---- Kopa Cwila: its paths, benches, lamps and shrubs, and the stone at the top.
  function hill(far) {
    const at = [-874.2, 2094.1], m = model(at), t = land(m, far), { k, s } = m, spots = (name) => pairs(DATA.kopa[name]), inside = (p) => p[0] > -1000 && p[1] < 2285;
    const LOOK = { asphalt: "ground #9a9893", dirt: "ground #a5916a", grass: "ground #8f8a58", gravel: "ground #bdb094", fine_gravel: "ground #bdb094", compacted: "ground #bdb094", pebblestone: "ground #bdb094", wood: "ground #8b6b4a" }, lines = [];
    for (const [kind, surface, width, ...q] of DATA.kopa.paths) { const line = pairs(q); if (!line.some(inside) || kind === "service") continue; const w = width || (kind === "path" ? 1.3 : kind === "cycleway" ? 3 : 2.6); t.path(LOOK[surface] ?? "ground #c2bcb1", line, w, kind === "cycleway" ? 0.16 : 0.12); lines.push(line); if (kind === "steps" && !far) for (const [x, n, a] of beads(line, 0.8)) t.path("ground #8d877c", [[x + sin(a) * 1.2, n - cos(a) * 1.2], [x - sin(a) * 1.2, n + cos(a) * 1.2]], 0.14, 0.24); }
    for (const q of [[563, 250, 566, 400, 563, 545], [662, 250, 645, 340, 585, 538], [720, 290, 650, 400, 588, 540], [560, 572, 527, 632], [568, 572, 535, 634], [558, 733, 620, 765, 675, 808], [545, 742, 515, 810, 495, 865], [550, 670, 610, 700, 700, 745]]) t.path("ground #a1936a", curve(KOPA(...q), false, 4), 0.9, 0.1);
    t.lay("ground #b3a88e", oval(KOPA(566, 558)[0], 5, 4.4), 0.2); t.lay("stone #aca79b", oval(KOPA(566, 558)[0], 1.7, 1.7, 0, 14), 0.3); t.lay("ground #b3a88e", oval(KOPA(552, 735)[0], 2, 2, 0, 12), 0.2);
    // A bench looks at the path beside it.
    const faces = ([x, n]) => { let best = 1e9, a = 0; for (const l of lines) for (let i = 0; i + 1 < l.length; i++) { const [p, q] = [l[i], l[i + 1]], d = [q[0] - p[0], q[1] - p[1]], u = max(0, min(1, ((x - p[0]) * d[0] + (n - p[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), e = [p[0] + d[0] * u - x, p[1] + d[1] * u - n], f = hypot(...e); if (f < best) { best = f; a = atan2(e[1], e[0]) + PI / 2; } } return a; };
    for (const p of spots("bench")) t.bench([...p, faces(p)]); for (const a of [0.7, 2.6, 4.3, 5.6]) { const [c] = KOPA(566, 558); t.bench([c[0] + 4 * cos(a), c[1] + 4 * sin(a), a - PI / 2]); }
    for (const p of spots("lamp")) t.lamp(p); if (!far) { for (const p of spots("bin")) { const y = m.low(...p); k.turned("metal #5b6367", p[0], p[1], [[0.22, y - 0.1], [0.24, y + 0.85], [0.12, y + 0.95]], 8); } for (const [x, n] of spots("table")) { const y = m.low(x, n); s.box(TIMBER, x, -n, 1.8, 0.75, y + 0.7, y + 0.76); s.box(IRON, x, -n, 0.12, 0.4, y - 0.1, y + 0.7); for (const v of [-0.75, 0.75]) s.box(TIMBER, x, -n - v, 1.8, 0.3, y + 0.42, y + 0.47); } }
    // Rows of shrubs along the paths.
    const r = dice(21); for (const [n, ...q] of [[12, 375, 555, 385, 600, 402, 648], [10, 690, 492, 712, 462, 738, 432], [7, 688, 622, 695, 660, 700, 690], [16, 455, 500, 490, 480, 525, 450], [5, 350, 480, 335, 500], [9, 620, 862, 660, 850, 690, 838]]) { const line = curve(KOPA(...q), false, 6), step = line.reduce((v, p, i) => (i ? v + far1(line[i - 1], p) : 0), 0) / n; for (const [x, y] of beads(line, step)) t.bush([x + (r() - 0.5) * 2, y + (r() - 0.5) * 2], 1.1 + r() * 0.8, 1.1 + r(), r() > 0.7 ? "plain #7d8a3a" : BUSH); }
    return m;
  }
  void NORTH;
  return { track, church, palace, natolin, hill };
}
