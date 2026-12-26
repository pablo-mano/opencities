// Wilanów Palace and its park, drawn in code and put on the map.
// Outlines come from OpenStreetMap, heights from GUGiK's open surface model and roof shapes. The palace itself is drawn in wilanow-palace.mjs.
// Run with: node site/scripts/art/wilanow.mjs [names]. What lies on the ground follows the map's ground, so run it again after the ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { FRAME, figure, palace } from "./wilanow-palace.mjs";
import { church, mausoleum, orangery, outbuildings, paths, pavilion } from "./wilanow-park.mjs";
import { temple } from "./wilanow-temple.mjs";
import { gardener, sides, terrace } from "./wilanow-gardens.mjs";
import { grounds } from "./grounds.mjs";
import { box } from "./masonry.mjs";
import { egg, join, mesh, rod } from "./sculpt.mjs";

const { PI, cos, sin, max, hypot } = Math, D = JSON.parse(readFileSync(new URL("wilanow.json", import.meta.url), "utf8")), folder = new URL("../../../places/pl/wilanow/", import.meta.url).pathname, { model, install } = grounds(folder);
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/wilanow.mjs", ART = (n) => SELF.replace("wilanow.mjs", `${n}.mjs`), COLORS = "Colors and small details are estimated from openly licensed photos on Wikimedia Commons.";
// The palace is drawn from half a meter under its lawn. The map's ground is up to 1.2 m higher here than the real one, so the palace stands on the map's.
const LEVEL = 89.15 - 75.4;
/** A spot in the palace's own directions, on the map. */
export const place = ([x, n]) => [FRAME.at[0] + x * cos(FRAME.turn) - n * sin(FRAME.turn), FRAME.at[1] + x * sin(FRAME.turn) + n * cos(FRAME.turn)];

function house() {
  const [m, light] = [false, true].map((far) => { const m = model(place([-20, 0])); palace(m, far); m.k.lower(m.foot - LEVEL); for (const b of m.bodies) b.y -= m.foot - LEVEL; m.settle(FRAME.at, FRAME.turn); return m; });
  return { m, light };
}
// ---------------------------------------------------------------- the courtyard and the gate
const STONE = "stone #c4b698", WORN = "stone #ab9f86", CAP = "stone #9d9482", STATUE = "stone #a7a297", COBBLES = "stone #b4b1ab", GRASS = "plain #6d8a45", LAWN = "plain #728f49", KERB = "stone #cbc7bd", HEDGE = "plain #3f5c2e", IRON = "metal #1e2022", BRICK = "brick #a5624a", PINK = "stone #cf9f80", WHITE = "paint #e8e8e2";
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
const bear = () => mesh((x, y, z) => { let d = egg(x, y - 0.55, z, 0.3, 0.5, 0.3); d = join(d, egg(x - 0.12, y - 1.12, z, 0.24, 0.2, 0.18), 0.12); d = join(d, egg(x - 0.34, y - 1.1, z, 0.14, 0.09, 0.09), 0.06); for (const w of [1, -1]) { d = join(d, egg(x - 0.2, y - 0.16, z - 0.2 * w, 0.3, 0.16, 0.13), 0.08); d = join(d, rod(x, y, z, [0.1, 0.85, 0.22 * w], [0.4, 0.72, 0.16 * w], 0.09, 0.07), 0.06); d = join(d, egg(x + 0.02, y - 1.3, z - 0.13 * w, 0.05, 0.07, 0.05), 0.04); } return max(d, -y); }, [-0.5, -0.1, -0.6, 0.7, 1.5, 0.6], 0.09);
function court() {
  const m = model(place([-80, 100])), { k, s } = m, spot = (p) => place(p), ring = (r) => pairs(r).map(spot), soft = (r) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length], at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return [at(0.25), at(0.75)]; }), lawn = soft(ring(D.lawn));
  m.drape(COBBLES, ring(D.paving), 0.06);
  for (const r of D.grass) m.drape(GRASS, ring(r), 0.11);
  m.drape(LAWN, lawn, 0.11);
  const line = (name, r, wide, lift, closed = true) => r.forEach((p, i) => { if (closed || i + 1 < r.length) m.strip(name, p, r[(i + 1) % r.length], wide, lift); });
  line(KERB, lawn, 0.3, 0.16);
  line("stone #b9b19c", Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * PI; return spot([-63.3 + 8 * cos(a), -0.4 + 8 * sin(a)]); }), 0.5, 0.18);
  // Low hedges along the edges of the grass by the walls.
  const hedge = (pts, wide = 0.6, high = 0.45) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [spot(pts[i]), spot(pts[i + 1])], l = hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * wide / 2, (-(b[0] - a[0]) / l) * wide / 2], e = [((b[0] - a[0]) / l) * wide / 2, ((b[1] - a[1]) / l) * wide / 2], c = [[a, -1, 1], [b, 1, 1], [b, 1, -1], [a, -1, -1]].map(([p, f, g]) => [p[0] + e[0] * f + n[0] * g, p[1] + e[1] * f + n[1] * g]), up = (h) => c.map(([x, y]) => [x, m.low(x, y) + h, -y]); s.skin(HEDGE, [up(-0.1), up(high)]); } };
  for (const r of [D.grass[1], D.grass[2], D.grass[3], D.grass[5], D.grass[6]]) { const p = pairs(r); for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], in1 = [(mid[0] + 60) * 0.99 - 60, mid[1] * 0.985]; if (Math.abs(mid[1]) < 32.8 && mid[0] < -11.4 && mid[0] > -90 && hypot(b[0] - a[0], b[1] - a[1]) > 0.4 && !(a[0] > -13 || b[0] > -13)) hedge([a, b]); } }
  // White benches along the drive.
  const bench = (x, n, way) => { const [e, g] = spot([x, n]), y = m.low(e, g), c = cos(way + FRAME.turn), d = sin(way + FRAME.turn), at = (u, v, h) => [e + u * d + v * c, y + h, -(g - u * c + v * d)]; for (const v of [-0.12, 0.05, 0.22]) s.bar(WHITE, at(-0.9, v, 0.46), at(0.9, v, 0.46), 0.13, 0.04); for (const h of [0.66, 0.85]) s.bar(WHITE, at(-0.9, -0.26, h), at(0.9, -0.26, h), 0.04, 0.12); for (const u of [-0.75, 0.75]) { s.bar(IRON, at(u, -0.22, 0), at(u, -0.26, 0.9), 0.05); s.bar(IRON, at(u, 0.22, 0), at(u, 0.22, 0.45), 0.05); } };
  for (const [x, n, w] of [[-24.5, -93.9], [-23.2, -97.8], [-21, -104.8], [-19.4, -109.7], [-16, -116.7], [15.7, -115.6], [17.8, -111.3], [19.7, -106.7], [21.5, -101.8], [29.4, -68], [29.6, -72], [29, -76], [29.8, -58], [29.8, -54]].map(([n, x]) => [x, n - Math.sign(n) * 1.5, n < 0 ? PI / 2 : -PI / 2])) bench(x, n, w);

  // ---- the gate, drawn along the palace's own directions
  const g = model(place([-80, 100])), q = g.k, base = g.low(...place([-148.4, 0])), low = m.low(...place([-148.4, 0])), X = -148.4, W = (p) => ({ at: (u, y, d = 0) => [p - d, y + low, u] }), bars = (a, b, y0, y1) => { const l = hypot(b[0] - a[0], b[1] - a[1]), c = Math.round(l / 0.16); for (let i = 0; i <= c; i++) { const t = i / c, x = a[0] + (b[0] - a[0]) * t, n = a[1] + (b[1] - a[1]) * t, top = y1 + 1.5 * (1 - t) ** 2; g.s.bar(IRON, [x, low + 0.1, -n], [x, low + top + 0.2, -n], 0.035); } for (const y of [0.15, 1.05, 1.3]) g.s.bar(IRON, [a[0], low + y, -a[1]], [b[0], low + y, -b[1]], 0.05, 0.07); for (let i = 0; i < 6; i++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, low + y1 + 1.5 * (1 - t) ** 2, -(a[1] + (b[1] - a[1]) * t)]; g.s.bar(IRON, f(i / 6), f((i + 1) / 6), 0.06, 0.08); } };
  void base;
  for (const w of [-1, 1]) {
    const c = 3 * w, sq = (steps, x = X, n = c, name = STONE) => q.square(name, x, n, steps.map(([r, y]) => [r, y + low]));
    sq([[1.02, -0.6], [1.02, 0.55], [0.95, 0.62], [0.88, 0.72]], X, c, WORN); sq([[0.68, 0.7], [0.68, 4.35]]); sq([[0.86, 4.3], [0.9, 4.4], [0.82, 4.46], [0.8, 4.95], [0.95, 5.1], [1.3, 5.32], [1.34, 5.5]], X, c); sq([[1.38, 5.5], [1.38, 5.56], [0.95, 5.62], [0.92, 5.9]], X, c, CAP);
    // Banded corners, and a long relief on each face.
    for (let i = 0; i < 9; i++) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) sq([[0.24, 0.74 + i * 0.4], [0.24, 1.09 + i * 0.4]], X + a * 0.58, c + b * 0.58);
    for (const [f, u] of [[W(X - 0.68), -c], [{ at: (u, y, d = 0) => [X + 0.68 + d, y + low, -u] }, c]]) { q.block(STONE, f, u - 0.33, u + 0.33, 0.9, 4.2, 0, 0.1); for (let i = 0; i < 9; i++) q.hoop(WORN, f, [u, 1.2 + i * 0.33], [[0.2, 0.1], [0.12, 0.2], [0.01, 0.16]], 7); }
    g.body(STATUE, figure(w > 0 ? 2 : 0, 0.07), [X, c], low + 5.9, PI, 1.28); q.turned(STATUE, X + 0.35, c - 0.55, [[0.2, low + 5.9], [0.22, low + 6.5], [0.12, low + 6.55]], 10); q.hoop(STATUE, W(X - 0.3), [-c + 0.6 * w, 6.35], [[0.42, 0.05], [0.42, 0.12], [0.3, 0.12], [0.3, 0.05]], 12);
    // The curved shoulder, the low wall and the post with a bear.
    const f = W(X - 0.3), pts = [[3.75, 1.9], [5.3, 1.9]]; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([5.3 - 1.55 * t, 2.1 + 2.1 * t ** 2.4]); }
    q.slab(STONE, f, w > 0 ? pts.map(([a, b]) => [-a, b]).reverse() : pts, -0.6, 0); q.block(STONE, f, Math.min(-w * 3.7, -w * 5.3), Math.max(-w * 3.7, -w * 5.3), -0.6, 1.95, -0.6, 0); q.block(WORN, f, Math.min(-w * 3.95, -w * 5.05), Math.max(-w * 3.95, -w * 5.05), 0.75, 1.75, 0, 0.09);
    sq([[0.62, -0.6], [0.62, 0.45], [0.5, 0.55], [0.5, 2.1], [0.66, 2.2], [0.68, 2.36], [0.45, 2.42], [0.45, 2.65]], X, 5.75 * w); g.body(STATUE, bear(), [X, 5.75 * w], low + 2.62, PI - w * 0.5, 1);
    // One half of the iron gate, standing open.
    bars([X + 0.3, 2.25 * w], [X + 2.1, 1.0 * w], 0, 2.1);
    // The bridge in front, with a parapet, a stone bench and a lamp on a pink column.
    const p = { at: (u, y, d = 0) => [u, y + low, -(4.15 * w + d * w)] }, wall = (name, a, b, y0, y1, d0, d1) => q.lid && g.s.box(name, (a + b) / 2, -(4.15 + (d0 + d1) / 2) * w, b - a, d1 - d0, y0 + low, y1 + low); void p;
    wall(BRICK, -157.4, -149.4, -0.8, 0.75, 0, 0.5); wall(STONE, -157.5, -149.3, 0.75, 0.95, -0.06, 0.56); wall(PINK, -154.6, -150.4, 0.42, 0.52, -0.75, -0.2); wall(PINK, -154.6, -150.4, 0.52, 1.0, -0.22, -0.1); for (const x of [-154.3, -152.5, -150.7]) wall(PINK, x - 0.12, x + 0.12, -0.3, 0.42, -0.65, -0.2);
    const l = [-156.6, 3.5 * w]; sq([[0.42, -0.5], [0.42, 0.9], [0.3, 1], [0.34, 1.15], [0.2, 1.3]], ...l); q.turned(PINK, ...l, [[0.17, 1.3], [0.15, 2.7], [0.25, 2.85]].map(([r, y]) => [r, y + low]), 12); q.turned(IRON, ...l, [[0.05, 2.85], [0.12, 3.05]].map(([r, y]) => [r, y + low]), 6); q.square("lamp #f4efdc", ...l, [[0.16, 3.05 + low], [0.27, 3.55 + low]]); q.square(IRON, ...l, [[0.32, 3.55 + low], [0.3, 3.65 + low], [0.05, 3.85 + low]]);
  }
  g.settle(FRAME.at, FRAME.turn);
  for (const [name, list] of g.s.sets) for (let i = 0; i < list.length; i += 9) s.tri(name, list.slice(i, i + 3), list.slice(i + 3, i + 6), list.slice(i + 6, i + 9));
  m.bodies.push(...g.bodies);
  m.drape(COBBLES, box(-157.6, -147, -4.1, 4.1).map(spot), 0.06);
  paths(gardener(m, place, FRAME.turn), D);
  return { m };
}
const inRing = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = [r[i], r[j]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const ALL = {
  "wilanow-palace": { make: house, name: "Wilanów Palace", building: "w8106732", source: SELF, notes: `Plan from OpenStreetMap. Heights of the roofs, the towers and the parapets measured from GUGiK's open surface model and roof shapes. Statues, busts and reliefs are simple shapes, not portraits of each one. ${COLORS}` },
  "wilanow-courtyard": { make: court, name: "Wilanów Palace courtyard, gate and park paths", building: "n783667075", partly: true, source: SELF, notes: `Paths, alleys and grass from OpenStreetMap, and the big lawn traced from GUGiK's open aerial photo of Warsaw. The gate's sizes, its statues and its iron doors are simplified and estimated. ${COLORS}` },
  "wilanow-gardens": { make: () => terrace(model, place, FRAME.turn, D), name: "Wilanów Palace gardens", building: "w8106730", partly: true, source: ART("wilanow"), notes: `Beds, hedges and statues from OpenStreetMap. The patterns are sorted from GUGiK's open aerial photo into flat colors, and the yews stand where it shows them. The map's ground is a smooth slope here, so the wall below the terrace is about half its real height. ${COLORS}` },
  "wilanow-side-gardens": { make: () => sides(model, place, FRAME.turn, D), name: "Wilanów Rose Garden and northern garden", building: "w435944992", partly: true, source: ART("wilanow"), notes: `Beds, hedges and fountains from OpenStreetMap, and flower patterns drawn after GUGiK's open aerial photo. Roses, vases and statues are simplified. ${COLORS}` },
  "wilanow-church": { make: () => church(model, place, FRAME.turn), name: "St. Anne's Church", building: "w63060518", replaces: ["w63060523"], source: ART("wilanow"), notes: `Outline from OpenStreetMap. Heights of the roofs, the dome and the towers from GUGiK's open roof shapes. Its separate bell tower stands in the same model. Windows, columns and statues are simplified. ${COLORS}` },
  "wilanow-orangery": { make: () => orangery(model, place, FRAME.turn, D), name: "Wilanów Orangery", building: "w159142844", source: ART("wilanow"), notes: `Outline from OpenStreetMap, roof heights from GUGiK's open roof shapes, and garden beds measured on its open aerial photo. The number of windows is estimated. ${COLORS}` },
  "wilanow-mausoleum": { make: () => mausoleum(model, place, FRAME.turn), simple: true, name: "Potocki Mausoleum", building: "w313004871", source: ART("wilanow"), notes: `Outline from OpenStreetMap, height from GUGiK's open surface model. The Gothic carving and the lions are simplified. ${COLORS}` },
  "wilanow-pavilion": { make: () => pavilion(model, place, FRAME.turn, D), name: "Chinese Pavilion", building: "w352829004", replaces: ["w848539509"], source: ART("wilanow"), notes: `Plans from OpenStreetMap. Trees hide the pavilion from the laser scan, so its height is estimated from photos. The brick pump house, the flood column and a few statues stand in the same model. ${COLORS}` },
  "wilanow-outbuildings": { make: () => outbuildings(model, place, FRAME.turn), simple: true, name: "Guard house, kitchen house and sculpture pavilion", building: "w111646527", replaces: ["w111646527", "w111646529", "w352833048"], source: ART("wilanow"), notes: `Outlines from OpenStreetMap, roof heights from GUGiK's open roof shapes. Windows are estimated. ${COLORS}` },
  "wilanow-temple": { make: () => { const [m, light] = [false, true].map((far) => temple(model, far)); return { m, light }; }, name: "Temple of Divine Providence", building: "w62343341", source: SELF, notes: `Heights and the dome's curve measured from GUGiK's open surface model, plan from it and OpenStreetMap. The number of fins, and where each one ends, is estimated. Windows and doors are simplified. ${COLORS}` },
};
const chosen = process.argv.slice(2);
for (const [id, o] of Object.entries(ALL)) if (!chosen.length || chosen.includes(id)) await install(id, o);
// Real trees in place of the scattered ones: tree tops from GUGiK's surface model and aerial photo, kept off the paths, beds and buildings. Run this again after building the map anew.
if (!chosen.length || chosen.includes("trees")) {
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [], real = JSON.parse(readFileSync(new URL("wilanow-trees.json", import.meta.url))), rim = real.rim.map(place);
  for (let i = 0; i < list.length; i += 3) if (!inRing([list[i] / 2, list[i + 1] / 2], rim)) kept.push(list[i], list[i + 1], list[i + 2]);
  for (let i = 0; i < real.trees.length; i += 3) { const p = place([real.trees[i], real.trees[i + 1]]); kept.push(Math.round(p[0] * 2), Math.round(p[1] * 2), real.trees[i + 2]); }
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer)); const file2 = `${folder}place.json`, about = JSON.parse(readFileSync(file2)); about.counts.trees = kept.length / 3; writeFileSync(file2, `${JSON.stringify(about, null, 2)}\n`); console.log(`Trees: ${kept.length / 3}, and ${real.trees.length / 3} of them real ones in the park`);
}
