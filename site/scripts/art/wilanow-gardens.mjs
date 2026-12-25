// The gardens around Wilanów Palace: the terrace with its parterres, the lower garden, the rose garden and the northern garden.
// Outlines come from OpenStreetMap. The patterns of the beds and the places of the clipped yews are sorted out of GUGiK's open aerial photo.
// Everything is given in the palace's own directions: x toward the lake, n toward the Orangery.
import sharp from "sharp";
import { figure } from "./wilanow-palace.mjs";
import { box } from "./masonry.mjs";
import { egg, join, mesh, min as least, rod } from "./sculpt.mjs";

const { PI, cos, sin, hypot, atan2, max, min, round, abs, floor } = Math;
export const GRAVEL = "stone #d9d1be", SAND = "stone #cbbd9d", STONE = "stone #cdc4ae", PALE = "stone #dcd6c6", OLD = "stone #a39c8c", BOX = "plain #55702f", BUSH = "plain #4b6a31", YEW = "plain #33502c", GRASS = "plain #6d8a45", SOIL = "plain #6a5a47", WATER = "glass #7fb0ae", TILE = "stone #b9705a";
const FLOWERS = ["plain #c9384a", "plain #e39ab0", "plain #f0e6d6", "plain #d8627a"];
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]);
export const inside = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = [r[i], r[j]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const dice = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const circle = (x, n, r, c = 24, a0 = 0, a1 = 2 * PI) => Array.from({ length: c }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.2 ? c : c - 1); return [x + r * cos(a), n + r * sin(a)]; });

/** Victory with her wings up and a wreath in her hand, 1.8 m tall. */
const victory = () => { let d; return mesh((x, y, z) => {
  d = egg(x, y - 0.5, z, 0.2, 0.62, 0.24); d = join(d, egg(x + 0.08, y - 0.3, z, 0.3, 0.32, 0.2), 0.12); d = join(d, egg(x, y - 1.14, z, 0.14, 0.32, 0.18), 0.1); d = join(d, egg(x + 0.02, y - 1.58, z, 0.1, 0.13, 0.09), 0.05);
  d = join(d, rod(x, y, z, [0, 1.36, 0.16], [0.18, 1.75, 0.24], 0.06, 0.05), 0.05); d = join(d, rod(x, y, z, [0.18, 1.75, 0.24], [0.22, 2.05, 0.2], 0.05, 0.04), 0.04); d = join(d, rod(x, y, z, [0, 1.36, -0.16], [0.2, 1.05, -0.34], 0.06, 0.05), 0.05);
  for (const w of [1, -1]) d = join(d, max(egg(x + 0.42, y - 1.5, z - 0.32 * w, 0.42, 0.55, 0.16), abs(z - 0.32 * w - (x + 0.42) * 0.25 * w) - 0.05), 0.05);
  const q = hypot(x - 0.24, y - 2.18) - 0.13; return max(least(d, hypot(q, z - 0.2) - 0.035), -y);
}, [-1, -0.1, -0.6, 0.55, 2.4, 0.6], 0.09); };
const kept = new Map(), once = (id, f) => { if (!kept.has(id)) kept.set(id, f()); return kept.get(id); };
const child = () => once("child", () => figure(3, 0.13)), clump = () => once("clump", () => mesh((x, y, z) => egg(x, y - 0.1, z, 0.42, 0.46, 0.42) + 0.05 * sin(x * 17) * sin(z * 15), [-0.5, 0, -0.5, 0.5, 0.65, 0.5], 0.3));

/** Tools that take the palace's directions and find the ground by themselves. */
export function gardener(m, place, turn) {
  const { k, s } = m, low = (p) => m.low(...place(p)), at = ([x, n], h) => { const [e, g] = place([x, n]); return [e, m.low(e, g) + h, -g]; };
  const t = {
    m, k, s, low, at,
    drape: (name, ring, lift) => m.drape(name, ring.map(place), lift),
    line(name, r, wide, lift, closed = true) { r.forEach((p, i) => { if (closed || i + 1 < r.length) m.strip(name, place(p), place(r[(i + 1) % r.length]), wide, lift); }); },
    /** A picture over a rectangle [x0, x1, n0, n1], shown inside an outline. */
    pattern(picture, ring, uv, lift) { const map = (q) => { const c = cos(turn), d = sin(turn), O = place([0, 0]), a = q[0] - O[0], b = q[1] - O[1]; return uv([a * c + b * d, b * c - a * d]); }; m.drape(picture, ring.map(place), lift, map); },
    /** A clipped hedge or a low wall along a line. */
    band(name, r, wide, y0, y1, closed = true) {
      for (let i = 0; i + (closed ? 0 : 1) < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue;
        const e = [((b[0] - a[0]) / l) * wide / 2, ((b[1] - a[1]) / l) * wide / 2], steps = Math.ceil(l / 12);
        for (let j = 0; j < steps; j++) { const p = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], c = [[p(j / steps), j ? 0 : -1, 1], [p((j + 1) / steps), j + 1 < steps ? 0 : 1, 1], [p((j + 1) / steps), j + 1 < steps ? 0 : 1, -1], [p(j / steps), j ? 0 : -1, -1]].map(([q, f, g]) => [q[0] + e[0] * f + e[1] * g, q[1] + e[1] * f - e[0] * g]); s.skin(name, [c.map((q) => at(q, y0)), c.map((q) => at(q, y1))]); }
      }
    },
    turned(name, p, steps, sides = 8, up = low(p)) { const [e, g] = place(p); k.turned(name, e, g, steps.map(([r, y]) => [r, y + up]), sides); },
    square(name, p, steps, up = low(p), a = 0) { const [e, g] = place(p); k.square(name, e, g, steps.map(([r, y]) => [r, y + up]), (turn * 180) / PI + a); },
    body(name, part, p, y, facing, size = 1, up = low(p)) { m.body(name, part, place(p), y + up, facing + turn, size); },
    yew(p, h = 1.9, r = 0.5) { t.turned(YEW, p, [[r * 0.8, -0.05], [r, 0.25], [r * 0.62, h * 0.55], [0.04, h]], 7); },
    vase(name, p, y, size = 1) { t.turned(name, p, [[0.24, 0], [0.24, 0.1], [0.1, 0.2], [0.12, 0.34], [0.4, 0.62], [0.46, 0.9], [0.4, 0.94], [0.2, 0.9]].map(([r, h]) => [r * size, y + h * size]), 10); },
    statue(p, kind, facing, { plinth = 1.3, size = 1.05, name = OLD, wide = 0.42 } = {}) { t.square(STONE, p, [[wide * 1.25, -0.2], [wide * 1.25, 0.18], [wide, 0.26], [wide, plinth - 0.16], [wide * 1.2, plinth - 0.1], [wide * 1.2, plinth]]); t.body(name, kind === "victory" ? once("victory", victory) : figure(kind, 0.1), p, plinth, facing, size); },
    bench(p, way) { const c = cos(way), d = sin(way), q = (u, v, h) => at([p[0] + u * d + v * c, p[1] - u * c + v * d], h); for (const v of [-0.12, 0.08]) s.bar(PALE, q(-0.9, v, 0.45), q(0.9, v, 0.45), 0.18, 0.07); s.bar(PALE, q(-0.9, -0.26, 0.75), q(0.9, -0.26, 0.75), 0.04, 0.2); for (const u of [-0.7, 0.7]) s.bar("metal #2a2c2e", q(u, -0.24, 0), q(u, -0.24, 0.8), 0.06); },
    /** A pool with a stone rim. */
    pool(r, c, high = 0.42, wide = 0.45) { t.band(STONE, r, wide, -0.2, high); const y = low(c) + high - 0.12; k.lid(WATER, r.map(place), y); },
  };
  return t;
}
export async function pictureBook(folder) {
  const pictures = [], add = async (data) => { const { data: png, info } = await sharp(data).png().toBuffer({ resolveWithObject: true }), stats = await sharp(png).flatten({ background: "#888" }).stats(), p = { index: pictures.length, data: png, w: info.width, h: info.height, mean: stats.channels.slice(0, 3).reduce((c, q) => c * 256 + round(q.mean), 0) }; pictures.push(p); return p; };
  return { pictures, add, file: (name) => add(new URL(name, folder).pathname) };
}

/** The terrace behind the palace and the garden below it. */
export async function terrace(model, place, turn, D) {
  const G = D.garden, m = model(place([40, 0])), t = gardener(m, place, turn), { k, s } = m, book = await pictureBook(new URL(".", import.meta.url));
  const [north, south, long, small] = [await book.file("wilanow-bed-n.webp"), await book.file("wilanow-bed-s.webp"), await book.file("wilanow-lowa.webp"), await book.file("wilanow-lowb.webp")];
  // ---- the ground of both gardens
  t.drape(GRAVEL, [[-4, -92], [51.3, -92.5], [51.4, -81], [49.1, -81], [51.6, -17.4], [52.1, -4.6], [52.5, 3.9], [53, 16.5], [55.5, 80.6], [58.2, 80.6], [58.2, 92], [-4, 90.5]], 0.04);
  t.drape(SAND, [[56, -99], [86, -99], [86, 97], [62, 97], [57, 10], [56.5, -10]], 0.04);
  for (const r of G.lowgrass) t.drape(GRASS, pairs(r), 0.1);
  for (const r of [G.bank[0], G.bank[1], G.bank[2], G.bank[3]]) t.drape(GRASS, pairs(r), 0.1);
  t.drape(GRASS, [[53.2, 16.5], [57.9, 16.3], [60.6, 80], [55.6, 80]], 0.1); t.drape(GRASS, [[49.3, -81], [54.6, -81], [56, -17.4], [51.8, -17.4]], 0.1);
  // ---- the brick lines in front of the garden rooms
  for (const r of [5.6, 4.4]) t.line(TILE, circle(33, 0.4, r, 32), 0.28, 0.1);
  t.line(TILE, box(21, 46.5, -16.6, 17.4), 0.28, 0.1);
  // ---- the beds on the terrace
  for (const r of G.beds) {
    const b = pairs(r), up = b[0][1] > 0; t.pattern(up ? north : south, b, up ? ([x, n]) => [(x + 3) / 52.5, (84 - n) / 63] : ([x, n]) => [(x + 3) / 52.5, (-22 - n) / 63], 0.12);
    t.band(BOX, b, 0.42, -0.05, 0.48);
  }
  for (const p of pairs(G.yews)) t.yew(p, p[0] > 45 ? 1.7 : 2.1, p[0] > 45 ? 0.55 : 0.5);
  // ---- the lower beds, each along its own axes
  for (const [name, r, picture] of [["lowb", 2, small], ["lowbs", 0, small], ["lowa", 3, long], ["lowas", 1, long]]) {
    const [x, n, c, d, w, h] = G.frames[name], uv = ([a, b]) => { const u = a - x, v = b - n; return [(u * c + v * d) / w + 0.5, 0.5 - (v * c - u * d) / h].map((q) => min(0.999, max(0.001, q))); }, out = ([u, v]) => [x + u * c - v * d, n + u * d + v * c];
    t.pattern(picture, pairs(G.low[r]), uv, 0.12); t.band(BOX, pairs(G.low[r]), 0.3, -0.05, 0.22);
    // Clipped yews along the edge, and a statue or a vase in the middle.
    const [a, b] = [w / 2 - 1.1, h / 2 - 1.1], long1 = picture === long; for (const u of [-a, a]) for (let i = -(long1 ? 3 : 1); i <= (long1 ? 3 : 1); i++) t.yew(out([u, (i * (b - 2.4)) / (long1 ? 3 : 1)]), 1.5, 0.5);
    for (const v of [-b, b]) for (const u of [-0.5, 0, 0.5]) t.yew(out([u * a * 1.2, v]), 1.5, 0.5);
    if (long1) { t.statue(out([0, 0]), d < -0.03 ? 3 : 1, 0, { plinth: 1.6, size: 1.15 }); for (const v of [-6.4, 6.4]) { t.square(STONE, out([-8.3, v]), [[0.3, -0.1], [0.3, 1.1]]); t.vase(OLD, out([-8.3, v]), 1.1, 0.9); } }
    else { const q = Array.from({ length: 28 }, (_, i) => { const e = (i / 28) * 2 * PI, z = 3.1 + 0.9 * abs(cos(2 * e)); return out([z * cos(e), z * sin(e) * 0.8]); }); t.drape(SOIL, q, 0.2); t.band(BOX, q, 0.4, -0.05, 0.55); t.square(STONE, out([0, 0]), [[0.45, -0.1], [0.45, 0.2], [0.34, 0.25], [0.34, 1.5], [0.42, 1.55]]); t.vase(OLD, out([0, 0]), 1.55); }
  }
  // ---- the statues that the map names
  let i = 0; for (const [x, n] of [[14.7, 58.3], [14.8, 64.4], [22.1, 64.4], [22.1, 57.9], [13.9, -58], [21.3, -58], [13.7, -64.2], [21.1, -64.4]]) t.statue([x, n], i++ % 4, atan2(-(abs(n) - 61.2) * Math.sign(n), 17.8 - x), { plinth: 1.5 });
  for (const [x, n, w] of [[99.8, -29.7, PI], [100.9, 32.1, PI], [127.1, 5.3, 0], [127.3, -6.9, 0], [81.3, -63.9, PI], [81.4, -58.6, PI], [85.7, 64.5, PI], [85.4, 57.5, PI]]) t.statue([x, n], i++ % 4, w, { plinth: 1.4 });
  for (const [x, n] of [[52.7, 87.1], [47.6, -87.3]]) { t.square(STONE, [x, n], [[0.9, -0.1], [0.9, 0.5], [0.7, 0.6]]); t.body(OLD, figure(3, 0.1), [x, n], 0.6, 0, 1.2); }
  // Orange trees in tubs in front of the palace.
  for (const n of [-20, -14.5, -8.5, 8.5, 14.5, 20.5]) for (const x of [22.5]) { t.square("paint #e8e4d8", [x, n], [[0.42, 0], [0.46, 0.75]]); t.turned("wood #6a5238", [x, n], [[0.06, 0.7], [0.05, 1.7]], 5); t.turned(BUSH, [x, n], [[0.15, 1.5], [0.62, 1.8], [0.72, 2.2], [0.5, 2.65], [0.05, 2.85]], 8); }
  // ---- the wall below the terrace: pilasters, niches and a parapet with balusters
  const wall = (a, b, out) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), c = round(l / 3.1), bay = l / c, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = place(a), h = place(b), e = [(h[0] - g[0]) / l, (h[1] - g[1]) / l];
    for (let j = 0; j < c; j++) {
      const mid = [a[0] + d[0] * bay * (j + 0.5), a[1] + d[1] * bay * (j + 0.5)], top = t.low(mid) + 0.12, [x, y] = place(mid), f = { at: (u, v, w = 0) => [x + e[0] * u + e[1] * out * w, v, -(y + e[1] * u - e[0] * out * w)] }, foot = t.low([mid[0] + 3.5, mid[1]]) - 0.5, w = bay / 2;
      k.block(PALE, f, -w, w, foot, top - 0.1, -0.3, 0.3); k.block(STONE, f, -w, w, top - 0.1, top + 0.08, -0.38, 0.42);
      k.block(PALE, f, -w - 0.22, -w + 0.22, foot, top + 0.95, -0.24, 0.4); k.block(STONE, f, -w, w, top + 0.82, top + 0.97, -0.26, 0.3);
      if (j % 2) k.block(PALE, f, -w, w, top, top + 0.85, -0.1, 0.14); else for (let q = 0; q < 6; q++) { const u = -w + 0.42 + (q * (2 * w - 0.84)) / 5, p = f.at(u, 0, 0); k.turned(PALE, p[0], -p[2], [[0.09, top + 0.08], [0.06, top + 0.2], [0.11, top + 0.42], [0.06, top + 0.7], [0.09, top + 0.84]], 5); }
      // A niche with a shell, or one with a bust over a basin.
      const y0 = foot + 0.62, y1 = top - 0.2; k.block(j % 2 ? OLD : STONE, f, -0.62, 0.62, y0, y1, 0.3, 0.36); if (j % 2) { const p = f.at(0, 0, 0.5); k.turned(PALE, p[0], -p[2], [[0.1, y0], [0.34, y0 + 0.22], [0.36, y0 + 0.28]], 8); }
    }
    return e;
  };
  wall([53.2, 17], [55.5, 80.6], 1); wall([49.1, -81], [51.6, -17.4], 1);
  for (const [p, q] of [[[55.5, 80.6], [58.2, 80.6]], [[58.2, 80.6], [58.4, 92.1]], [[58.4, 92.1], [20.7, 90.5]], [[39.8, -91.1], [19.4, -90.7]], [[51.2, -92.8], [39.8, -92.9]], [[51.6, -81.3], [51.2, -92.8]]]) { t.band(PALE, [p, q], 0.5, -0.6, 0.85, false); t.band(STONE, [p, q], 0.62, 0.85, 0.98, false); }
  // ---- the double stairs in the middle, with small figures on the rail
  const stairs = (y0, y1, x, w) => { for (let j = 0; j < 16; j++) { const n = y0 + ((y1 - y0) * j) / 16; t.line(j % 2 ? STONE : PALE, [[x - w, n], [x + w, n]], 0.42, 0.14 - j * 0.004, false); } };
  t.drape(PALE, box(52.4, 57, -16.5, 17), 0.08); stairs(-3, -15.5, 54.8, 1.9); stairs(3, 15.5, 54.8, 1.9);
  for (const w of [-1, 1]) { t.band(PALE, [[57, w * 2.5], [57.1, w * 16]], 0.4, -0.7, 0.75, false); t.band(STONE, [[57, w * 2.5], [57.1, w * 16]], 0.52, 0.75, 0.87, false); t.band(PALE, [[52.4, w * 4], [52.8, w * 16]], 0.36, -0.4, 0.75, false); t.band(STONE, [[52.4, w * 4], [52.8, w * 16]], 0.48, 0.75, 0.87, false); for (const n of [2.5, 9, 16]) { t.square(PALE, [57, w * n], [[0.34, -0.6], [0.34, 1.1], [0.42, 1.14], [0.42, 1.22]]); t.body(PALE, child(), [57, w * n], 1.22, 0, 0.55); } }
  t.band(PALE, [[57, -2.5], [57, 2.5]], 0.4, -0.7, 0.75, false); t.band(STONE, [[57, -2.5], [57, 2.5]], 0.52, 0.75, 0.87, false);
  // ---- the walk to the lake, and the landing
  t.drape(SAND, [[84, -5], [120, -4], [120, 3], [84, 4]], 0.05); t.drape(PALE, box(119, 129, -9, 8), 0.08);
  for (const w of [-1, 1]) { t.band(PALE, [[128.6, -0.5 + w * 3], [128.6, -0.5 + w * 8.4]], 0.4, -0.6, 0.7, false); for (const x of [90, 98, 106, 114]) t.yew([x, -0.5 + w * 5.4], 1.8, 0.6); }
  for (const [x, n, w] of [[88, -30, PI], [88, -42, PI], [88, 24, PI], [88, 38, PI], [88, 48, PI], [47.5, -14, PI], [48.5, 13, PI]]) t.bench([x, n], w);
  void floor;
  return { m, light: far(model, place, turn, D, "terrace"), pictures: book.pictures };
}
/** The same ground from far away: plain beds and no small things. */
function far(model, place, turn, D, which) {
  const G = D.garden, m = model(place(which === "terrace" ? [40, 0] : [-40, 0])), t = gardener(m, place, turn);
  if (which === "terrace") {
    t.drape(GRAVEL, [[-4, -92], [51, -92], [53, 10], [58, 92], [-4, 90]], 0.04); t.drape(SAND, [[56, -99], [86, -99], [86, 97], [62, 97]], 0.04);
    for (const r of G.beds) t.drape("plain #8d9854", pairs(r), 0.14); for (const r of [...G.low, ...G.lowgrass]) t.drape("plain #62803f", pairs(r), 0.14);
    for (const [a, b] of [[[53.2, 17], [55.5, 80.6]], [[49.1, -81], [51.6, -17.4]], [[57, -16], [57, 16]]]) t.band(PALE, [a, b], 0.6, -1, 1, false);
  } else {
    t.drape(GRAVEL, D.garden.rosefield ?? ROSE, 0.04); t.drape(GRAVEL, NORTH, 0.04); for (const r of G.roses.slice(1)) t.drape("plain #6d7448", pairs(r), 0.14); for (const r of G.northbeds) t.drape("plain #8f8c5c", pairs(r), 0.14);
    for (const r of HEDGES) t.band(BUSH, r, 2.4, 0, 2.6, false); t.drape(WATER, pairs(G.quatrefoil), 0.2); t.drape(WATER, pairs(G.octagon), 0.2);
  }
  return m;
}
const ROSE = [[-68, -88], [-68, -49], [-10, -49], [-10, -88], [-24, -88.5], [-25, -92.5], [-28.5, -97], [-34, -99.8], [-39.5, -100.4], [-45, -99.6], [-50.4, -96.8], [-54, -92.5], [-55, -88.5]], NORTH = [[-121, 48.4], [-9.5, 48.4], [-9.5, 75.5], [-34, 75.5], [-36, 79], [-41, 79], [-43, 75.5], [-121, 75.5]];
const HEDGES = [[[-93, 77.6], [-44.5, 77.6]], [[-32.5, 77.6], [-10.5, 77.6]], [[-93, 83], [-10.5, 83]], [[-7.2, 50.5], [-7.2, 73]], [[-142, 78], [-101, 78]], [[-142, 83], [-101, 83]]];

/** The rose garden south of the palace and the flower beds north of it. */
export async function sides(model, place, turn, D) {
  const G = D.garden, m = model(place([-40, 0])), t = gardener(m, place, turn), { k, s } = m, book = await pictureBook(new URL(".", import.meta.url)), roll = dice(77);
  // ---- the rose garden
  t.drape(GRAVEL, ROSE, 0.04);
  for (const r of [G.rosesides[0], G.rosesides[1], G.rosesides[3]]) { t.drape(GRASS, pairs(r), 0.1); const p = pairs(r), xs = p.map((q) => q[0]), ns = p.map((q) => q[1]); for (let n = min(...ns) + 1.4; n < max(...ns) - 1; n += 2.2) t.body(BUSH, clump(), [(min(...xs) + max(...xs)) / 2, n], 0.02, roll() * 6, 1.5); }
  for (const r of G.roses) {
    const p = pairs(r), xs = p.map((q) => q[0]), ns = p.map((q) => q[1]); t.drape(SOIL, p, 0.1); t.band(BOX, p, 0.38, -0.05, 0.42);
    const tone = FLOWERS[floor(roll() * 4)];
    for (let x = min(...xs) + 0.8; x < max(...xs) - 0.5; x += 1.25) for (let n = min(...ns) + 0.8; n < max(...ns) - 0.5; n += 1.25) {
      const q = [x + roll() * 0.3, n + roll() * 0.3]; if (![[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => inside([q[0] + a, q[1] + b], p))) continue;
      t.body(BUSH, clump(), q, 0, roll() * 6, 0.85 + roll() * 0.3); for (let c = 0; c < 4; c++) { const a = roll() * 2 * PI, z = 0.12 + roll() * 0.2; t.turned(tone, [q[0] + z * cos(a), q[1] + z * sin(a)], [[0.05, 0.36], [0.11, 0.5], [0.03, 0.58]], 4); }
    }
  }
  const quad = pairs(G.quatrefoil), mid = [-39.05, -72.1]; t.pool(quad, mid);
  t.turned(STONE, mid, [[1.1, 0], [1, 0.5], [0.5, 0.7], [0.4, 1.1]], 10); const GREEN = "copper #5f7f70"; for (const a of [0, 2.1, 4.2]) t.body(GREEN, child(), [mid[0] + 0.45 * cos(a), mid[1] + 0.45 * sin(a)], 0.9, a, 0.7); t.turned(GREEN, mid, [[0.3, 1], [0.22, 1.9], [0.7, 2.2], [0.72, 2.28], [0.1, 2.3]], 10); t.body(GREEN, child(), mid, 2.3, 0, 0.6);
  // Round beds of marigolds with a tripod in the middle.
  for (const r of G.rounds) { const p = pairs(r), c = [p.reduce((v, q) => v + q[0], 0) / p.length, p.reduce((v, q) => v + q[1], 0) / p.length]; t.band(STONE, p, 0.2, 0, 0.2); t.drape("plain #d59a24", p, 0.4); t.square(PALE, c, [[0.32, 0], [0.32, 0.25]]); t.turned(OLD, c, [[0.16, 0.25], [0.12, 1], [0.42, 1.2], [0.44, 1.35]], 8); }
  t.drape(GRASS, pairs(G.victory), 0.12); t.band(BOX, pairs(G.victory), 0.3, 0, 0.3); t.turned(PALE, [-38.8, -87.1], [[0.8, 0], [0.8, 0.3], [0.62, 0.4], [0.6, 1.3], [0.76, 1.4], [0.76, 1.5]], 14); t.body(PALE, once("victory", victory), [-38.8, -87.1], 1.5, PI / 2, 1.2);
  t.band(PALE, ROSE.slice(4), 0.4, -0.4, 0.6, false); t.band(PALE, [[-68.4, -88.6], [-55, -88.6]], 0.4, -0.4, 0.6, false); t.band(PALE, [[-24, -88.6], [-9.6, -88.6]], 0.4, -0.4, 0.6, false);
  for (const [x, n, w] of [[-47, -64.8, -0.8], [-31, -64.8, -2.3], [-47, -79.5, 0.8], [-31, -79.5, 2.3]]) t.bench([x, n], w);
  for (const [x, n, c] of [[-45.4, -49.8, 0], [-32.6, -49.8, 1]]) { t.square(PALE, [x, n], [[0.36, 0], [0.36, 1.3], [0.44, 1.36]]); t.body(PALE, figure(c, 0.1), [x, n], 1.36, -PI / 2, 0.9); }

  // ---- the northern garden
  t.drape(GRAVEL, NORTH, 0.04);
  // One bed, 24 by 10 m: a white disc with flowers between two four-leaved ones, all on grass.
  const W = 720, H = 300, q = W / 24, scroll = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 0C10 -4 20 -26 40 -26C58 -26 58 -4 44 -4C36 -4 36 -14 43 -14" fill="none" stroke="#cf9f2c" stroke-width="11" stroke-linecap="round"/></g>`;
  const leaf = (x) => { const y = H / 2; return `<g><path d="M${x - 64} ${y}C${x - 46} ${y - 8} ${x - 66} ${y - 56} ${x - 26} ${y - 58}C${x - 10} ${y - 60} ${x - 8} ${y - 48} ${x} ${y - 48}C${x + 8} ${y - 48} ${x + 10} ${y - 60} ${x + 26} ${y - 58}C${x + 66} ${y - 56} ${x + 46} ${y - 8} ${x + 64} ${y}C${x + 46} ${y + 8} ${x + 66} ${y + 56} ${x + 26} ${y + 58}C${x + 10} ${y + 60} ${x + 8} ${y + 48} ${x} ${y + 48}C${x - 8} ${y + 48} ${x - 10} ${y + 60} ${x - 26} ${y + 58}C${x - 66} ${y + 56} ${x - 46} ${y + 8} ${x - 64} ${y}Z" fill="#ece8dc" stroke="#5d5478" stroke-width="7"/>${[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => scroll(x, y, a * 0.8, b * 1.15)).join("")}<ellipse cx="${x}" cy="${y}" rx="44" ry="7" fill="#cf9f2c"/><circle cx="${x}" cy="${y}" r="11" fill="#a8741f"/></g>`; };
  const disc = `<circle cx="${W / 2}" cy="${H / 2}" r="86" fill="#c58a60"/><circle cx="${W / 2}" cy="${H / 2}" r="81" fill="#ece8dc"/>${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a} ${W / 2} ${H / 2})"><path d="M${W / 2} ${H / 2 - 30}C${W / 2 - 8} ${H / 2 - 48} ${W / 2 - 34} ${H / 2 - 40} ${W / 2 - 30} ${H / 2 - 62}C${W / 2 - 26} ${H / 2 - 76} ${W / 2 - 12} ${H / 2 - 70} ${W / 2} ${H / 2 - 76}C${W / 2 + 12} ${H / 2 - 70} ${W / 2 + 26} ${H / 2 - 76} ${W / 2 + 30} ${H / 2 - 62}C${W / 2 + 34} ${H / 2 - 40} ${W / 2 + 8} ${H / 2 - 48} ${W / 2} ${H / 2 - 30}Z" fill="#d0742f"/><circle cx="${W / 2 + 46}" cy="${H / 2 - 46}" r="8" fill="#4f6b34"/></g>`).join("")}<circle cx="${W / 2}" cy="${H / 2}" r="24" fill="#a63c30"/><circle cx="${W / 2}" cy="${H / 2}" r="13" fill="#ece8dc"/><circle cx="${W / 2}" cy="${H / 2}" r="6" fill="#4f6b34"/>`;
  const flowers = await book.add(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#7f8a4a"/>${leaf(W / 2 - 190)}${leaf(W / 2 + 190)}${disc}</svg>`)); void q;
  for (const [i, r] of G.northbeds.entries()) {
    const p = pairs(r), xs = p.map((v) => v[0]), ns = p.map((v) => v[1]), [x0, x1, n0, n1] = [min(...xs), max(...xs), min(...ns), max(...ns)], c = [(x0 + x1) / 2, (n0 + n1) / 2];
    if (i < 4) t.pattern(flowers, p, ([x, n]) => [(x - c[0]) / 24 + 0.5, 0.5 - (n - c[1]) / 10].map((v) => min(0.999, max(0.001, v))), 0.12);
    else { t.drape("plain #7f8a4a", p, 0.12); const o = [...circle(c[0] + 6, c[1], 1.5, 8, -PI / 2, PI / 2), ...circle(c[0] - 6, c[1], 1.5, 8, PI / 2, (3 * PI) / 2)]; t.drape("plain #dca32a", o, 0.22); t.band(BOX, o, 0.25, 0, 0.3); }
    t.band(BOX, p, 0.28, -0.05, 0.3);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { t.yew([c[0] + a * 10, c[1] + b * 4.7], 1.5, 0.4); t.yew([c[0] + a * 11.6, c[1] + b * 2.8], 1.5, 0.4); }
  }
  for (const n of [54.9, 67.6]) { const o = box(-117, -96.5, n - 4.6, n + 4.6); t.drape(GRASS, o, 0.12); t.band(BOX, o, 0.28, -0.05, 0.3); t.turned(PALE, [-106.7, n], [[1.2, 0], [1.2, 0.2], [0.4, 0.3], [0.4, 0.9]], 12); t.vase(PALE, [-106.7, n], 0.9, 1.3); }
  for (const n of [64.9, 60.1]) t.statue([-119.6, n], n > 62 ? 0 : 2, 0, { plinth: 1.3 });
  const oct = pairs(G.octagon), o = [-38.7, 61.9]; t.pool(oct, o, 0.5, 0.4); t.turned(PALE, o, [[0.5, 0], [0.4, 0.6], [0.2, 0.8], [0.18, 1.3], [0.9, 1.6], [0.95, 1.7], [0.2, 1.7], [0.14, 2.1], [0.4, 2.3], [0.1, 2.35]], 12);
  // Tall clipped hornbeams, cut back for the benches.
  for (const r of HEDGES) t.band(BUSH, r, 2.4, -0.1, 2.7, false);
  for (let x = -62; x < -12; x += 5.6) if (x < -46 || x > -32) t.bench([x, 75.4], -PI / 2);
  void s; void k; void hypot;
  return { m, light: far(model, place, turn, D, "sides"), pictures: book.pictures };
}
