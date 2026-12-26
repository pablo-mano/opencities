// A kit for parks and squares drawn as 3D models that lie on the map's own ground: paving, water, fences, walls and rocks.
// Everything is in meters from the map's center, east and north. `park(folder)` reads the ground of one place.
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { masonry } from "./masonry.mjs";

const { PI, cos, sin, hypot, max, min, floor, abs } = Math;
export const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
export const middle = (r) => [0, 1].map((k) => r.reduce((n, p) => n + p[k], 0) / r.length);
/** Twice the area of an outline, above zero when it turns left. */
export const turning = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0);
export const left = (r) => (turning(r) < 0 ? [...r].reverse() : r);
export const inRing = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = [r[i], r[j]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** The part of a flat shape where `f` is above zero. */
export const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b))); }); return out; };
const triangulate = (ring, holes = []) => { const all = [...ring, ...holes.flat()], v = (r) => r.map((p) => new Vector2(...p)); return ShapeUtils.triangulateShape(v(ring), holes.map(v)).map((t) => t.map((i) => all[i])); };

export function park(folder) {
  const read = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8")), CENTER = read("place.json").center, hills = read("scene.json").hills, KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
  const { half, across } = hills, up = new Float32Array(hills.steps.length), cell = (2 * half) / (across - 1), smooth = groundFrom(hills);
  hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
  const spot = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX];
  /** The ground as the viewer draws it: two triangles in every cell. */
  function ground(x, y) {
    const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  }
  /** Cuts one triangle along the ground's own cells, so what lies on the ground bends where it does. */
  function cells(three) {
    const c = three.map(([x]) => (x + half) / cell), r = three.map(([, y]) => (half - y) / cell), out = [];
    for (let i = floor(min(...c)); i <= floor(max(...c)); i++) for (let j = floor(min(...r)); j <= floor(max(...r)); j++) {
      let ring = three;
      for (const f of [([x]) => (x + half) / cell - i, ([x]) => i + 1 - (x + half) / cell, ([, y]) => (half - y) / cell - j, ([, y]) => j + 1 - (half - y) / cell]) if (ring.length) ring = cut(ring, f);
      if (ring.length < 3) continue;
      const bend = ([x, y]) => (x + half) / cell - i + (half - y) / cell - j - 1;
      for (const f of [bend, (p) => -bend(p)]) { const piece = cut(ring, f); if (piece.length > 2) out.push(piece); }
    }
    return out;
  }
  /** A model on its own spot, with heights counted from the ground there. */
  function model(at0) {
    const at = spot(at0).map((v) => Math.round(v * 1e6) / 1e6), [x0, y0] = [(at[1] - CENTER[1]) * KX, (at[0] - CENTER[0]) * KY], foot = Math.round(10 * smooth([x0 * 2, y0 * 2])) / 10, k = masonry(), bodies = [];
    const m = {
      at, k, s: k.s, foot,
      low: (x, y) => ground(x, y) - foot,
      /** A flat shape laid over the ground, `lift` meters above it. */
      drape(name, ring, lift, holes = []) {
        for (const t of triangulate(ring, holes)) for (const piece of cells(t)) for (let i = 1; i + 1 < piece.length; i++) {
          let three = [piece[0], piece[i], piece[i + 1]];
          const turn = turning(three);
          if (abs(turn) < 1e-3) continue;
          if (turn < 0) three = [three[0], three[2], three[1]];
          k.s.tri(name, ...three.map(([x, y]) => [x, m.low(x, y) + lift, -y]));
        }
      },
      /** A line on the ground with a width. Its bends are rounded off. */
      strip(name, line, wide, lift) {
        line.forEach((b, i) => {
          if (i && i + 1 < line.length) m.drape(name, Array.from({ length: 8 }, (_, j) => [b[0] + (wide / 2) * cos((j * PI) / 4), b[1] + (wide / 2) * sin((j * PI) / 4)]), lift);
          if (!i) return;
          const a = line[i - 1], l = hypot(b[0] - a[0], b[1] - a[1]);
          if (l < 0.02) return;
          const n = [((b[1] - a[1]) / l) * (wide / 2), (-(b[0] - a[0]) / l) * (wide / 2)];
          m.drape(name, [[a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]]], lift);
        });
      },
      /** A block over an outline. */
      block(name, ring, y0b, y1, top = name) { const r = left(ring); k.s.skin(name, [y0b, y1].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); k.lid(top, r, y1); },
      /** A wall or a hedge along a line, following the ground. */
      wall(name, line, wide, high, top = name) {
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue;
          const t = [((b[0] - a[0]) / l) * (wide / 2), ((b[1] - a[1]) / l) * (wide / 2)], n = [t[1], -t[0]], P = (p, e, u, y) => [p[0] + e * t[0] + u * n[0], m.low(...p) + y, -(p[1] + e * t[1] + u * n[1])];
          for (const u of [1, -1]) { const q = [P(a, -1, u, -0.3), P(b, 1, u, -0.3), P(b, 1, u, high), P(a, -1, u, high)]; k.s.quad(name, ...(u > 0 ? q : q.reverse())); }
          k.s.quad(top, P(a, -1, 1, high), P(b, 1, 1, high), P(b, 1, -1, high), P(a, -1, -1, high));
          k.s.quad(name, P(a, -1, -1, -0.3), P(a, -1, 1, -0.3), P(a, -1, 1, high), P(a, -1, -1, high)); k.s.quad(name, P(b, 1, 1, -0.3), P(b, 1, -1, -0.3), P(b, 1, -1, high), P(b, 1, 1, high));
        }
      },
      /** Posts with rails at the given heights, following the ground. */
      fence(name, line, high, rails, apart = 2.5, thick = 0.07) {
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(l / apart)), at1 = (t, y) => { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [p[0], m.low(...p) + y, -p[1]]; };
          for (let j = 0; j < n; j++) { k.s.bar(name, at1(j / n, -0.1), at1(j / n, high), thick); }
          for (const y of rails) k.s.bar(name, at1(0, y), at1(1, y), thick * 0.55);
        }
      },
      /** A smooth solid from sculpt.mjs on its own spot, turned counterclockwise from east. */
      body(name, part, [x, n], y, facing, size = 1) { bodies.push({ name, part, x, n, y, c: cos(facing), d: sin(facing), size }); },
      soup() {
        const out = soup(), push = (three, normals, color, kind) => { three.forEach((p, i) => { out.position.push(p[0] - x0, p[1], p[2] + y0); out.normal.push(...normals[i]); out.uv.push(0, 0); out.color.push(color); }); out.kind.push(kind); out.under.push(kind); out.picture.push(0); out.flat.push(0); };
        const what = (name) => { const [n, hex] = name.split(" "); return [parseInt(hex.slice(1), 16), surfaceOf({ name: n })]; };
        const own = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1; return n.map((v) => v / l); };
        for (const [name, list] of k.s.sets) { const [color, kind] = what(name); for (let i = 0; i < list.length; i += 9) { const three = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), n = own(three); if (hypot(...n) > 0.5) push(three, [n, n, n], color, kind); } }
        for (const { name, part, x, n, y, c, d, size } of bodies) { const [color, kind] = what(name), turn = ([a, b, e]) => [a * c + e * d, b, e * c - a * d]; for (let i = 0; i < part.index.length; i += 3) { const three = part.index.slice(i, i + 3), q = (l) => three.map((j) => l.slice(j * 3, j * 3 + 3)); push(q(part.position).map((v) => { const w = turn(v); return [x + w[0] * size, y + w[1] * size, -n + w[2] * size]; }), q(part.normal).map(turn), color, kind); } }
        return out;
      },
    };
    return m;
  }
  return { model, ground, spot, CENTER, KX, KY };
}
