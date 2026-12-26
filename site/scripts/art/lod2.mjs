// Buildings from roof planes, such as those of Poland's LoD2 models: every plane becomes a roof, with walls under the edges that stand free.
// Planes are lists of [x, y, height] corners, counterclockwise seen from above.
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { hypot, max, min, ceil, abs, cos, PI } = Math, xyz = ([x, y], h) => [x, h, -y];
const within = (r, x, y) => { let on = false; r.forEach(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) on = !on; }); return on; };
const level = (r) => { const n = [0, 0, 0], m = [0, 0, 0]; r.forEach(([x, y, h], i) => { const [a, b, c] = r[(i + 1) % r.length]; n[0] += (y - b) * (h + c); n[1] += (h - c) * (x + a); n[2] += (x - a) * (y + b); m[0] += x / r.length; m[1] += y / r.length; m[2] += h / r.length; }); return (x, y) => m[2] - (n[0] * (x - m[0]) + n[1] * (y - m[1])) / n[2]; };

/** The map's own ground height at a spot in Poland's grid, in meters above the sea. A model stands on the ground at its spot. */
export function groundAt(place) {
  const scene = JSON.parse(readFileSync(new URL(`../../../places/${place}/scene.json`, import.meta.url), "utf8")), { center } = JSON.parse(readFileSync(new URL(`../../../places/${place}/place.json`, import.meta.url), "utf8")), ground = groundFrom(scene.hills);
  return (e, n) => { const [lon, lat] = fromGrid(e, n); return scene.hills.low + ground([(lon - center[1]) * 222640 * cos((center[0] * PI) / 180), (lat - center[0]) * 222640]); };
}

/** The roofs of a list of planes. `on(x, y)` gives the height of the roof over a spot, or null beside it. */
export function roofs(planes) {
  const list = planes.map((r) => ({ r, h: level(r), low: min(...r.map((p) => p[2])), box: [0, 1].flatMap((k) => [min(...r.map((p) => p[k])), max(...r.map((p) => p[k]))]) }));
  const on = (x, y) => { let top = null; for (const { r, h, box } of list) if (x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3] && within(r, x, y)) top = max(top ?? -Infinity, h(x, y)); return top; };
  return {
    list, on,
    /** Draws them. `roof(plane)` and `wall(middle, plane)` name the materials, `foot` is how far down walls go, and `eave(middle, plane)` says how far a roof hangs over a free lower edge, unless that is shorter than `short`. `wall` also hears how far the next roof lies below. */
    draw(s, { roof, wall, foot, eave = () => 0.45, trim, short = 0.5 }) {
      for (const p of list) {
        const { r } = p, m = roof(p), flat = r.map(([x, y]) => new Vector2(x, y));
        for (const t of ShapeUtils.triangulateShape(flat, [])) { let [a, b, c] = t.map((i) => r[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; s.tri(m, xyz(a, a[2]), xyz(b, b[2]), xyz(c, c[2])); }
        const left = r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) > 0, ring = left ? r : [...r].reverse();
        ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return;
          const out = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], n = max(1, ceil(l / 1.2)), at = (t) => a.map((v, k) => v + (b[k] - v) * t), runs = [];
          for (let j = 0; j < n; j++) { const c = at((j + 0.5) / n), other = on(c[0] + out[0] * 0.2, c[1] + out[1] * 0.2), kind = other === null ? "free" : other > c[2] - 0.35 ? null : "step", last = runs.at(-1); if (last?.kind === kind) { last.to = (j + 1) / n; last.low = min(last.low, other ?? foot); } else runs.push({ kind, from: j / n, to: (j + 1) / n, low: other ?? foot }); }
          for (const { kind, from, to, low } of runs) {
            if (!kind) continue; const p0 = at(from), p1 = at(to), mid = at((from + to) / 2), w = wall(mid, p, out, kind === "free" ? Infinity : mid[2] - low); if (!w) continue; const y = kind === "free" ? foot : low - 0.6;
            s.quad(w, xyz(p0, y), xyz(p1, y), xyz(p1, p1[2]), xyz(p0, p0[2]));
            // A roof hangs over its lower edge, with a molding under it.
            const e = kind === "free" && abs(p0[2] - p1[2]) < 0.4 && mid[2] < p.low + 0.7 ? eave(mid, p, out) : 0; if (!e || (to - from) * l < short) continue;
            const back = p.h(mid[0] - out[0] * 0.5, mid[1] - out[1] * 0.5), down = min(0.6, max(0, (back - mid[2]) * 2) * e), move = (q, d, h) => xyz([q[0] + out[0] * d, q[1] + out[1] * d], q[2] + h);
            s.quad(m, move(p0, e, -down), move(p1, e, -down), move(p1, 0, 0), move(p0, 0, 0)); s.quad(trim ?? m, move(p0, e, -down - 0.18), move(p1, e, -down - 0.18), move(p1, e, -down), move(p0, e, -down)); s.quad(trim ?? m, move(p0, 0, -down - 0.55), move(p1, 0, -down - 0.55), move(p1, e, -down - 0.18), move(p0, e, -down - 0.18));
          }
        });
      }
    },
  };
}
