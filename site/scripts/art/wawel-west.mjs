// The west side of Wawel Hill in Kraków, along the brick bastions: the administration building behind its white stone wall, the Thieves' Tower, the former seminary and the Cathedral House.
// Walls and roofs follow GUGiK's open LoD2 model (`west` in wawel.json). The model has no openings, so the windows, arches, chimneys, bands of brick and colors are drawn by eye from openly licensed photos. Rows of windows are counted, but their exact places are not measured.
//   node site/scripts/art/wawel-west.mjs offices|tower|seminary|house wawel-west.glb
import { readFileSync, writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { groundAt, roofs } from "./lod2.mjs";
import { glb, shape } from "./tools.mjs";

const { hypot, max, min, floor, ceil, PI, cos, sin } = Math, WHICH = process.argv[2], data = JSON.parse(readFileSync(new URL("wawel.json", import.meta.url), "utf8")).west, [E0, N0] = data.origin, { roofs: planes, outlines } = data[WHICH];
const SPOT = { offices: [-77.5, -20], tower: [-76.5, -55], seminary: [-53, 35], house: [-17, 64] }[WHICH], ground = groundAt("pl/krakow"), Z = ground(E0 + SPOT[0], N0 + SPOT[1]);
if (process.argv.includes("--at")) { const [lon, lat] = fromGrid(E0 + SPOT[0], N0 + SPOT[1]); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const TILE = "tile #b0492f", WHITE = "ashlar #d8cdb4", GRAY = "ashlar #b5ab98", BRICK = "brick #9a5a43", WARM = "brick #b87552", PLASTER = "paint #cf9a66", GLASS = "glass #4a5a66", FRAME = "stone #ddd5c4", DARK = "paint #33261f", STONE = "stone #a99f8c", TRIM = "stone #8b7d6c", IRON = "metal #4d4a46", CHIMNEY = "brick #8f5038";
const s = shape(), roof = roofs(planes), xyz = (x, y, z) => [x - SPOT[0], z - Z, -(y - SPOT[1])], mix = (a, b, t) => a + (b - a) * t;
const FOOT = 222.4, MIDDLE = [-20, 20], tower = WHICH === "tower";
/** Whether a wall looks away from the hill, toward the river. */
const outer = (m, out) => (m[0] - MIDDLE[0]) * out[0] + (m[1] - MIDDLE[1]) * out[1] > 0;
const below = (m, out) => (tower ? BRICK : WHICH === "offices" ? (outer(m, out) ? WHITE : GRAY) : outer(m, out) ? GRAY : WARM);
roof.draw(s, { roof: () => TILE, wall: (m, p, out, drop) => (drop < 3 ? BRICK : below(m, out)), foot: FOOT - Z + Z, eave: () => (tower ? 0.5 : 0.4), trim: TRIM });
// `draw` works in the grid's own meters, so everything it made moves to the model's spot.
for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] -= SPOT[0]; list[i + 1] -= Z; list[i + 2] += SPOT[1]; }

for (const ring of outlines) {
  const left = ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0) > 0, line = left ? ring : [...ring].reverse();
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.6) return;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [u[1], -u[0]], mid = [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)], far = outer(mid, out);
    // Nothing is drawn where the next building stands right against this wall.
    if (Object.entries(data).some(([k, o]) => k !== WHICH && o.roofs && roofs(o.roofs).on(mid[0] + out[0], mid[1] + out[1]) !== null)) return;
    const eave = (t) => roof.on(a[0] + u[0] * t - out[0] * 0.3, a[1] + u[1] * t - out[1] * 0.3) ?? null, at = (t, z, d) => xyz(a[0] + u[0] * t + out[0] * d, a[1] + u[1] * t + out[1] * d, z);
    const plate = (m, t0, t1, z0, z1, d) => s.quad(m, at(t0, z0, d), at(t1, z0, d), at(t1, z1, d), at(t0, z1, d));
    const window = (t, z, w, h, { frame = FRAME, rim = 0.18, bars = true } = {}) => { if (t - w / 2 < 0.5 || t + w / 2 > l - 0.5) return; plate(frame, t - w / 2 - rim, t + w / 2 + rim, z - rim, z + h + rim, 0.08); plate(GLASS, t - w / 2, t + w / 2, z, z + h, 0.11); if (bars) { plate(frame, t - 0.05, t + 0.05, z, z + h, 0.14); plate(frame, t - w / 2, t + w / 2, z + h * 0.6 - 0.05, z + h * 0.6 + 0.05, 0.14); } };
    /** An opening with a round top. */
    const arch = (t, z, w, h) => { const n = 7, top = Array.from({ length: n + 1 }, (_, k) => { const g = PI * (1 - k / n); return [t + (cos(g) * w) / 2, z + h - w / 2 + (sin(g) * w) / 2]; }); for (let k = 0; k < n; k++) s.tri(DARK, at(t, z + h - w / 2, 0.1), at(...top[k + 1], 0.1), at(...top[k], 0.1)); plate(DARK, t - w / 2, t + w / 2, z, z + h - w / 2, 0.1); };
    /** A band of another material under the eaves, which follows them. */
    const band = (m, down, to = 0) => { const n = max(1, ceil(l / 3)); for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map((v) => mix(0.02, l - 0.02, v)), [y, z] = [eave(p), eave(q)]; if (y === null || z === null || Math.abs(y - z) > 1.5) continue; s.quad(m, at(p, y - down, 0.05), at(q, z - down, 0.05), at(q, z - to, 0.05), at(p, y - to, 0.05)); } };
    const spread = (gap, first = 0) => { const n = max(l > 3 ? 1 : 0, floor(l / gap)); return Array.from({ length: n }, (_, k) => ((k + 0.5) * l) / n + first); };
    const top = eave(l / 2); if (top === null) return;
    if (tower) {
      // Brick over a stone base, a ledge on little arches, and a row of small holes under the roof.
      plate(STONE, 0, l, FOOT, 227.5, 0.05); plate(CHIMNEY, 0, l, 241.6, 242.1, 0.3); s.quad(CHIMNEY, at(0, 242.1, 0.3), at(l, 242.1, 0.3), at(l, 242.1, 0), at(0, 242.1, 0)); s.quad(CHIMNEY, at(l, 241.6, 0.3), at(0, 241.6, 0.3), at(0, 241.6, 0), at(l, 241.6, 0));
      for (const t of spread(1.25)) plate(DARK, t - 0.35, t + 0.35, 240.9, 241.5, 0.07);
      for (const t of spread(1.7)) plate(DARK, t - 0.24, t + 0.24, top - 2.1, top - 1.5, 0.07);
      for (const [z, n] of [[237.2, 2], [232.6, 1], [228.6, 1]]) for (let k = 0; k < n; k++) window((l * (k + 1)) / (n + 1), z, 0.8, 1.6);
    } else if (WHICH === "offices" && far) {
      // The river side: a high white wall with a broken edge of brick, big openings under the eaves and very few windows.
      band(BRICK, 1.5); for (const t of spread(5.6)) { const y = eave(t); if (y !== null) arch(t, y - 2.7, 1.5, 1.8); }
      spread(9.4, 1.8).forEach((t, k) => { window(t, 232.4, 0.7, 1.5, { bars: false }); if (k % 2 === 0) window(t, 228.3, 0.7, 1.7, { bars: false }); });
    } else if (WHICH === "offices") {
      band(BRICK, 3.4); for (const t of spread(4.1)) { window(t, top - 2.6, 1.2, 1.4); window(t, top - 6.4, 1.2, 1.7, { frame: GRAY }); window(t, top - 10.2, 1.2, 1.8, { frame: GRAY }); if (top > 236) plate(DARK, t - 0.55, t + 0.55, 223.9, 225, 0.07); }
      // The door in the middle of the courtyard front, with its stone frame.
      if (l > 20) { plate(STONE, l / 2 - 3, l / 2 - 0.7, 223, 229.2, 0.13); plate(DARK, l / 2 - 2.5, l / 2 - 1.2, 223, 226.2, 0.16); }
    } else if (far) {
      // The old defensive wall below, with brick floors and two rows of windows on top of it.
      band(BRICK, 6.6); for (const t of spread(4)) { window(t, top - 2.4, 1.1, 1.3); window(t, top - 5.6, 1.1, 1.5); }
      for (const t of spread(8)) { const o = [at(t - 0.9, FOOT, 1.6), at(t + 0.9, FOOT, 1.6), at(t + 0.9, top - 8, 0), at(t - 0.9, top - 8, 0)]; s.quad(WHITE, ...o); for (const e of [-0.9, 0.9]) { const p = [at(t + e, FOOT, 0), at(t + e, FOOT, 1.6), at(t + e, top - 8, 0)]; s.tri(WHITE, ...(e < 0 ? p : p.reverse())); } }
    } else {
      plate(GRAY, 0, l, FOOT, 226, 0.05); if (WHICH === "seminary") band(PLASTER, 2.3);
      for (const t of spread(4)) { window(t, top - 1.9, 1.2, 1); window(t, top - 5.4, 1.3, 1.6); window(t, top - 9.8, 1.5, 2.3); if (top > 239) window(t, 224.2, 0.7, 0.6, { bars: false }); }
    }
  });
}
// Chimneys stand along the ridge.
const ridge = []; for (const p of planes) p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (!tower && l > 6 && min(a[2], b[2]) > max(...planes.flat().map((q) => q[2])) - 3 && Math.abs(a[2] - b[2]) < 0.6 && !ridge.some((r) => hypot(r[0][0] + r[1][0] - a[0] - b[0], r[0][1] + r[1][1] - a[1] - b[1]) < 3) && [-1, 1].every((k) => (roof.on((a[0] + b[0]) / 2 - (k * (b[1] - a[1])) / l, (a[1] + b[1]) / 2 + (k * (b[0] - a[0])) / l) ?? 0) < min(a[2], b[2]))) ridge.push([a, b, l]); });
for (const [a, b, l] of ridge) for (let t = 4; t < l - 2; t += 7.5) { const c = [0, 1, 2].map((k) => mix(a[k], b[k], t / l)), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1] * 0.9, u[0] * 0.9]; const box = (m, w, d, z0, z1) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + v[0] + u[0] * i * w - u[1] * j * d, c[1] + v[1] + u[1] * i * w + u[0] * j * d]); q.forEach((p, i) => { const o = q[(i + 1) % 4]; s.quad(m, xyz(...p, z0), xyz(...o, z0), xyz(...o, z1), xyz(...p, z1)); }); s.quad(m, ...q.map((p) => xyz(...p, z1))); }; box(CHIMNEY, 0.75, 0.4, c[2] - 1.6, c[2] + 1.1); box(TRIM, 0.85, 0.5, c[2] + 1.1, c[2] + 1.3); }
if (tower) { const peak = planes.flat().reduce((a, b) => (b[2] > a[2] ? b : a)); s.bar(IRON, xyz(peak[0], peak[1], peak[2] - 0.3), xyz(peak[0], peak[1], peak[2] + 6), 0.12); }
const file = process.argv[3] ?? "wawel-west.glb"; writeFileSync(file, glb(s));
let n = 0, bad = 0; for (const p of s.sets.values()) { n += p.length / 9; for (const v of p) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);
