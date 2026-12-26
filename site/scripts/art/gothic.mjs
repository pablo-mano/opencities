// Tools for brick Gothic buildings, on top of masonry.mjs: pointed windows with stone frames and tracery, buttresses with pinnacles, lean-to roofs and helmets in stages.
// Plans are [x, y] corners in meters, counterclockwise seen from above. A side comes from `sides` in masonry.mjs.
import { bow, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, hypot, max, min, round, abs, floor } = Math;
/** The corners of a regular shape with n sides. `r` reaches to the middle of a side, and the first side faces `turn` degrees counterclockwise from east. */
export const ngon = ([x, y], r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + ((i - 0.5) / n) * 2 * PI, q = r / cos(PI / n); return [x + q * cos(a), y + q * sin(a)]; });
export const square = ([x, y], h) => [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];

export function gothic() {
  const k = masonry(), { s } = k, xyz = ([x, y], h) => [x, h, -y];
  /** The outline of an arched opening, counterclockwise from its lower left corner. */
  const arched = (u, w, y0, y1, rise, n = 10) => [[u - w / 2, y0], [u + w / 2, y0], ...Array.from({ length: n + 1 }, (_, i) => { const [a, b] = bow(w / 2, rise, 1 - i / n); return [u + a, y1 - rise + b]; })];
  const g = {
    ...k, xyz, arched,
    /** A stage that narrows or widens: [distance to a side, height] steps from the bottom up. */
    lathe(m, c, n, steps, turn = 0, cap = true) { s.skin(m, steps.map(([r, h]) => ngon(c, max(r, 0.015), n, turn).map((p) => xyz(p, h))), { cap }); },
    /** A flat face with an arched top. */
    face(m, f, points, d) { const c = points.reduce((t, p) => [t[0] + p[0] / points.length, t[1] + p[1] / points.length], [0, 0]); points.forEach((p, i) => { const q = points[(i + 1) % points.length]; s.tri(m, f.at(...c, d), f.at(...p, d), f.at(...q, d)); }); },
    /** Glass behind stone bars: `lights` tall panes, crossbars, and a ring in the head of the arch. */
    glazing(f, { u, w, y0, y1, rise }, d, { glass = "glass #39444c", bar = "stone #cfc6b2", lights = 2, cross = 1.3, thick = 0.11, ring = true } = {}) {
      g.face(glass, f, arched(u, w, y0, y1, rise), d);
      const spring = y1 - rise, crown = (v) => { for (let i = 0; i <= 60; i++) { const [a, b] = bow(w / 2, rise, i / 60); if (a >= v) return spring + b; } return spring; };
      const head = ring && w > 0.9, stop = head ? spring + rise * 0.05 : Infinity;
      for (let i = 1; i < lights; i++) { const v = -w / 2 + (w * i) / lights; k.block(bar, f, u + v - thick / 2, u + v + thick / 2, y0, min(stop, crown(v)), d, d + 0.12); }
      for (let y = y0 + cross; cross && y < spring - 0.3; y += cross) k.block("metal #55585a", f, u - w / 2, u + w / 2, y - 0.025, y + 0.025, d, d + 0.05);
      if (!head) return;
      const part = w / lights;
      // Each pane ends in a small arch, and a wheel fills the space above them.
      for (let i = 0; i < lights; i++) { const c = u - w / 2 + part * (i + 0.5); let last = null; for (let j = 0; j <= 6; j++) { const [a, b] = bow(part / 2, part * 0.8, j / 6), p = [c + a, spring + b]; if (last) k.s.quad(bar, f.at(last[0], last[1], d + 0.1), f.at(p[0], p[1], d + 0.1), f.at(p[0], p[1] + thick, d + 0.1), f.at(last[0], last[1] + thick, d + 0.1)); last = p; } }
      const r = min(w * 0.27, rise * 0.3), cy = spring + part * 0.8 + r * 0.8;
      if (cy + r < y1) { k.hoop(bar, f, [u, cy], [[r, d + 0.1], [r - thick, d + 0.1]], 16); for (const a of w > 2 ? [0, 1, 2] : [0, 1]) { const q = (a * PI) / (w > 2 ? 3 : 2) + PI / 4, c = cos(q) * r, e = sin(q) * r, x = -sin(q) * thick * 0.35, z = cos(q) * thick * 0.35; k.s.quad(bar, f.at(u - c + x, cy - e + z, d + 0.1), f.at(u - c - x, cy - e - z, d + 0.1), f.at(u + c - x, cy + e - z, d + 0.1), f.at(u + c + x, cy + e + z, d + 0.1)); } }
    },
    /** A stone frame around an arched opening. `teeth` makes its blocks reach into the brick by turns. */
    frame(m, f, { u, w, y0, y1, rise }, wide, d, { teeth = 0.22, sill = 0.12 } = {}) {
      const n = 10, spring = y1 - rise, inner = [], outer = [];
      for (let i = 0; i <= n; i++) { const [a, b] = bow(w / 2, rise, i / n), [c, e] = bow(w / 2 + wide, rise + wide * 1.15, i / n); inner.push([u + a, spring + b]); outer.push([u + c, spring + e]); }
      for (let i = 0; i < n; i++) { s.quad(m, f.at(...inner[i], d), f.at(...inner[i + 1], d), f.at(...outer[i + 1], d), f.at(...outer[i], d)); s.quad(m, f.at(...outer[i], d), f.at(...outer[i + 1], d), f.at(...outer[i + 1], 0), f.at(...outer[i], 0)); }
      const rows = max(1, round((spring - y0) / 0.5)), step = (spring - y0) / rows;
      for (let i = 0; i < rows; i++) { const q = wide + (i % 2 ? teeth : 0); for (const e of [-1, 1]) { const a = u + (e * w) / 2, b = a + e * q; k.block(m, f, min(a, b), max(a, b), y0 + i * step, y0 + (i + 1) * step, 0, d); } }
      if (sill) k.block(m, f, u - w / 2 - wide - 0.1, u + w / 2 + wide + 0.1, y0 - 0.25, y0, 0, d + sill);
    },
    /** What `wall` needs to cut an arched window that is glazed at the back of its niche. */
    hole(f, { u, w, y0, y1, rise = w * 0.9 }, deep, fill) { return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: true, rise, fill: (_, e) => fill({ u, w, y0, y1, rise }, e) }; },
    /** White or colored stones up a corner of a wall, long and short by turns. `end` is -1 for the left end of a side and 1 for the right. */
    quoins(m, f, end, y0, y1, d = 0.05, [long, short] = [0.55, 0.32], step = 0.5) { const n = max(1, round((y1 - y0) / step)), h = (y1 - y0) / n, a = (end * f.long) / 2; for (let i = 0; i < n; i++) { const b = a - end * (i % 2 ? short : long); k.block(m, f, min(a, b), max(a, b), y0 + i * h, y0 + (i + 1) * h, 0, d); } },
    /** A buttress on a side, around `u`: [height where a stage ends, meters out] from the ground up. Each stage ends in a sloping stone. */
    buttress(m, cap, f, u, wide, y0, stages) {
      let y = y0;
      stages.forEach(([top, out], i) => {
        const next = stages[i + 1]?.[1] ?? 0, rise = min(1.6, (out - next) * 1.3), a = u - wide / 2, b = u + wide / 2;
        k.block(m, f, a, b, y, top - rise, -0.05, out);
        s.quad(cap, f.at(a - 0.06, top - rise, out + 0.1), f.at(b + 0.06, top - rise, out + 0.1), f.at(b + 0.06, top, next), f.at(a - 0.06, top, next));
        for (const [v, e] of [[a, -0.06], [b, 0.06]]) s.quad(m, ...(e > 0 ? [f.at(v, top - rise, out), f.at(v, top - rise, next - 0.05), f.at(v, top, next - 0.05), f.at(v, top, next)] : [f.at(v, top - rise, next - 0.05), f.at(v, top - rise, out), f.at(v, top, next), f.at(v, top, next - 0.05)]));
        k.block(cap, f, a - 0.08, b + 0.08, top - rise - 0.18, top - rise, 0, out + 0.12);
        y = top - rise;
      });
    },
    /** A small stone spire on a square block, with gables on its sides and crockets on its edges. */
    pinnacle(m, c, r, y0, tall) {
      const body = y0 + tall * 0.42, tip = y0 + tall; g.lathe(m, c, 4, [[r, y0], [r, body]]); g.lathe(m, c, 4, [[r * 1.18, body - 0.12], [r * 1.18, body + 0.05]]);
      for (const f of sides(square(c, r))) { s.tri(m, f.at(-r, body, 0.08), f.at(r, body, 0.08), f.at(0, body + r * 2, 0.02)); g.face("stone #a79d8a", f, arched(0, r * 0.9, y0 + 0.2, body - 0.15, r * 0.8, 6), 0.02); }
      g.lathe(m, c, 4, [[r * 0.72, body], [0.05, tip - 0.25]]); for (const t of [0.25, 0.5, 0.75]) { const q = r * 0.72 * (1 - t); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.turned(m, c[0] + i * q, c[1] + j * q, [[0, body + (tip - body) * t - 0.1], [r * 0.2, body + (tip - body) * t], [0, body + (tip - body) * t + 0.12]], 4); }
      g.lathe(m, c, 6, [[0.03, tip - 0.35], [r * 0.32, tip - 0.2], [0.03, tip]]);
    },
    /** A room with a sloping roof over a plan of [x, y, height] corners, with walls down to `y0`. `skip` lists the sides that need no wall. */
    shed(m, roof, plan, y0, { skip = [], over = 0.3 } = {}) {
      const list = sides(plan);
      plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; if (!skip.includes(i)) s.quad(m, xyz(a, y0), xyz(b, y0), xyz(b, b[2]), xyz(a, a[2])); });
      const c = [0, 1, 2].map((q) => plan.reduce((t, p) => t + p[q], 0) / plan.length), out = plan.map((p, i) => { const l = hypot(p[0] - c[0], p[1] - c[1]), e = skip.includes(i) && skip.includes((i + plan.length - 1) % plan.length) ? 0 : over; return [p[0] + ((p[0] - c[0]) / l) * e, p[1] + ((p[1] - c[1]) / l) * e, p[2] - (p[2] > c[2] ? -1 : 1) * e * 0.3]; });
      out.forEach((a, i) => { const b = out[(i + 1) % out.length], up = 0.12; s.tri(roof, xyz(c, c[2] + up), xyz(a, a[2] + up), xyz(b, b[2] + up)); s.quad(roof, xyz(a, a[2] - 0.14), xyz(b, b[2] - 0.14), xyz(b, b[2] + up), xyz(a, a[2] + up)); s.tri(roof, xyz(c, c[2] - 0.14), xyz(b, b[2] - 0.14), xyz(a, a[2] - 0.14)); });
      return list;
    },
    /** A mast with a gold ball and a small flag on top. */
    ball(c, y0, y1, r, tip, { rod = "metal #7d8285", gold = "gold #cfa545", foot = 0.12, flag = 0.6 } = {}) {
      k.turned(rod, ...c, [[foot, y0], [foot * 0.6, y1 - r]], 6); k.turned(gold, ...c, [[0.02, y1 - r], [r * 0.75, y1 - r * 0.65], [r, y1], [r * 0.75, y1 + r * 0.65], [0.02, y1 + r]], 10);
      if (tip > y1 + r) { k.turned(gold, ...c, [[0.05, y1 + r * 0.9], [0.035, tip]], 4); if (flag) { const a = xyz(c, tip - flag * 0.75), b = xyz(c, tip - 0.05), e = (p, d) => [p[0], p[1], p[2] + d]; s.quad(gold, a, e(a, flag), e(b, flag), b); s.quad(gold, b, e(b, flag), e(a, flag), a); } }
    },
    /** Moves everything by x and y, then turns it counterclockwise seen from above. */
    place(x, y, degrees) { for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] += x; list[i + 2] -= y; } k.turn(degrees); },
  };
  return g;
}
export { sides };
