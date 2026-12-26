// Kazurka, the Hill of Three Peaks in Ursynów, and its bike tracks: the downhill lines, the jumps and the two pump tracks.
// The map's own ground has a height every 20 m, which is too coarse for a jump. `kazurka.json` holds the same scan by GUGiK at under a meter, as triangles, and the bare earth, paving and trees read from GUGiK's aerial photo.
// Run with: node site/scripts/art/kazurka.mjs. The rim lies on the map's ground, so make `kazurka.json` again after that ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { grounds } from "./grounds.mjs";

const { floor, hypot, max, min, round } = Math, folder = new URL("../../../places/pl/ursynow/", import.meta.url).pathname, { model, ground, install, CENTER, KX, KY } = grounds(folder);
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kazurka.mjs", D = JSON.parse(readFileSync(new URL("kazurka.json", import.meta.url), "utf8"));
const SEA = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")).hills.low, SAND = "ground #cbb48e", STEEP = "ground #9c8260", PAVED = "ground #c9c5ba", WOOD = "wood #8a6443", DARK = "metal #3a3d3e", CELL = 4;

const inside = (ring, x, y) => ring.reduce((is, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is; }, false);
/** The part of a flat shape on the left of the line from `a` to `b`. */
const cut = (shape, a, b) => { const f = ([x, y]) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]), out = []; shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], u = f(p), v = f(q); if (u >= 0) out.push(p); if (u >= 0 !== v >= 0) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]); }); return out; };
const left = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]) ? [a, b, c] : [a, c, b]);

// Every triangle of the fine ground, sorted into squares.
const squares = new Map(), each = (ring, f) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); for (let i = floor(min(...xs) / CELL); i <= floor(max(...xs) / CELL); i++) for (let j = floor(min(...ys) / CELL); j <= floor(max(...ys) / CELL); j++) f(`${i},${j}`); };
for (const { points, faces } of D.park) for (const f of faces) { const t = f.map((i) => points[i]); each(t, (k) => squares.get(k)?.push(t) ?? squares.set(k, [t])); }
const levelOf = ([a, b, c]) => { const [ux, uy, uz] = b.map((v, i) => v - a[i]), [vx, vy, vz] = c.map((v, i) => v - a[i]), w = ux * vy - uy * vx; return ([x, y]) => a[2] + ((x - a[0]) * (uz * vy - vz * uy) + (y - a[1]) * (vz * ux - uz * vx)) / w; };
/** The height above the sea of the ground at a spot. */
const high = (p) => { const t = (squares.get(`${floor(p[0] / CELL)},${floor(p[1] / CELL)}`) ?? []).find((q) => inside(q, ...p)); return t ? levelOf(t)(p) : ground(...p) + SEA; };

/** How steep a triangle of the ground is: meters up for each meter along. */
const slope = (t) => { const f = levelOf(t), z = f([0, 0]); return hypot(f([1, 0]) - z, f([0, 1]) - z); };
/** Lays a flat shape with holes on the fine ground, bent wherever that bends. The steep sides of jumps are darker, freshly cut soil. */
function lay(m, name, [outer, ...holes], lift) {
  const v = (r) => r.map((p) => new Vector2(...p)), all = [outer, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
    const flat = left(t.map((i) => all[i])), seen = new Set();
    each(flat, (k) => { for (const under of squares.get(k) ?? []) {
      if (seen.has(under)) continue; seen.add(under);
      let piece = flat; for (let i = 0; i < 3 && piece.length > 2; i++) piece = cut(piece, under[i], under[(i + 1) % 3]);
      if (piece.length < 3) continue;
      const level = levelOf(under), tone = name === SAND && slope(under) > 0.55 ? STEEP : name, at = piece.map((p) => [p[0], level(p) - SEA - m.foot + lift, -p[1]]);
      for (let i = 1; i + 1 < at.length; i++) m.k.s.tri(tone, at[0], at[i], at[i + 1]);
    } });
  }
}

const top = D.paved.reduce((a, b) => (a[0][0][0] < b[0][0][0] ? a : b)), middle = top[0].reduce(([x, y], p) => [x + p[0] / top[0].length, y + p[1] / top[0].length], [0, 0]);
function bench(m, [x, n], turn) {
  const y = high([x, n]) - SEA - m.foot, c = Math.cos(turn), d = Math.sin(turn), p = (u, v, h) => [x + u * c - v * d, y + h, -(n + u * d + v * c)], s = m.k.s;
  for (const v of [-0.17, 0, 0.17]) s.bar(WOOD, p(-1, v, 0.45), p(1, v, 0.45), 0.13, 0.06);
  for (const u of [-0.75, 0.75]) s.bar(DARK, p(u, 0, -0.2), p(u, 0, 0.42), 0.3, 0.08);
}
function hill(far) {
  const m = model(middle);
  // From far away only the lookout is a shape. The whole hill as one shape would be a block that people bump into.
  lay(m, PAVED, far ? [top[0]] : top, 0.05);
  if (far) return m;
  for (const s of D.sand) lay(m, SAND, s, 0.03);
  for (const s of D.paved) if (s !== top) lay(m, PAVED, s, 0.05);
  bench(m, [middle[0] + 1, middle[1] - 1], 0.9);
  return m;
}

const spotted = ([x, y, ...up]) => [CENTER[0] + y / KY, CENTER[1] + x / KX].map((v) => round(v * 1e7) / 1e7).concat(up);
// The fine ground takes the place of the coarse one, as a "pit" that goes up.
{
  const file = `${folder}place.json`, text = readFileSync(file, "utf8"), others = (JSON.parse(text).pits ?? []).filter((p) => !D.park.some((q) => q.name === p.name)), own = D.park.map(({ name, edge, points, faces }) => ({ name, edge: edge.map(spotted), points: points.map(spotted), floor: faces }));
  const line = `  "pits": [\n${[...others, ...own].map((p) => `    ${JSON.stringify(p)}`).join(",\n")}\n  ],\n`;
  writeFileSync(file, text.replace(/ {2}"pits": \[\n[^]*?\n {2}\],\n/, "").replace(/^ {2}"sources"/m, () => `${line}  "sources"`));
  console.log(`Ground: ${own.map((p) => `${p.name}, ${p.floor.length} triangles`).join("; ")}`);
}
await install("n38449976", {
  make: () => ({ m: hill(false), light: hill(true) }), source: SELF, name: "Wzgórze Trzech Szczytów (Kazurka)", building: "n38449976",
  notes: "The hill, its jumps and its banked turns are the ground itself, from GUGiK's laser scan. Bare earth, the asphalt pump track, the paved lookout and the trees are traced from GUGiK's aerial photo. Tracks under trees are left out where the photo doesn't show them. The bench is placed by eye.",
});
// The hill's real trees, in place of the ones that the map had spread over the park.
{
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [];
  for (let i = 0; i < list.length; i += 3) if (!inside(D.area, list[i] / 2, list[i + 1] / 2)) kept.push(list[i], list[i + 1], list[i + 2]);
  const real = D.trees.flatMap(([x, y, h]) => [round(x * 2), round(y * 2), round(h * 10)]);
  writeFileSync(file, Buffer.from(Int16Array.from([...real, ...kept]).buffer));
  console.log(`Trees: ${real.length / 3} on the hill, ${(list.length - kept.length) / 3} taken away`);
}
