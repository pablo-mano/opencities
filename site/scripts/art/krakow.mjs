// Shapes four landmarks of Kraków, and its tall chimneys and cooling towers, from flat pieces, and writes them to places/pl/krakow/buildings/.
// Roof planes come from GUGiK's open LoD2 models, tower heights from its open surface model (NMPT, 0.5 m), and plans from OpenStreetMap.
// Windows, colors and the stages of the helmets are drawn by eye from the openly licensed photos listed in each file.
//   node site/scripts/art/krakow.mjs [mary cathedral barbican castle chimneys]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { fromGrid, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { PI, cos, sin, hypot, atan2, min, max, round, abs } = Math, W = new URL("../../../places/pl/krakow/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, W), "utf8"));
const data = JSON.parse(readFileSync(new URL("krakow.json", import.meta.url), "utf8")), { center } = json("place.json"), scene = json("scene.json"), ground = groundFrom(scene.hills);
const CHECKED = "2026-12-25", LOD2 = "https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD2/1261_gml.zip", NMPT = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", photo = (f) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replaceAll(" ", "_")).replace(/%2C/g, ",")}`;

/** How high above the sea the map's ground is on average along a building's outline, which is where its sections start. */
function footOf(id) {
  const rings = [...scene.buildings.filter((b) => b[0] === id).map((b) => b.slice(2)), ...scene.parts.filter((p) => p[9] === id && !p[1]).map((p) => p.slice(10))], up = rings.flatMap((r) => Array.from({ length: r.length / 2 }, (_, i) => ground([r[i * 2], r[i * 2 + 1]])));
  return scene.hills.low + up.reduce((a, b) => a + b, 0) / up.length;
}

/** Collects sections. Spots are meters east and north from `origin` in Poland's grid, and heights are meters above the sea. */
function sheet(origin, foot) {
  const list = [], at = ([e, n]) => { const [lon, lat] = fromGrid(origin[0] + e, origin[1] + n); return [lat, lon]; }, r1 = (v) => round(v * 100) / 100;
  const size = (r) => abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0)) / 2;
  const s = {
    list,
    add(ring, base, top, o = {}) { if (size(ring) < 0.03) return; const low = max(0, r1(base - foot)), high = r1(top - foot); if (high > low) list.push({ outline: ring.map(at), ...(low && { base: low }), top: high, windows: "none", ...o, ...(o.roofHeight && { roofHeight: r1(o.roofHeight) > high - low ? Math.floor((high - low) * 100 - 0.01) / 100 : r1(o.roofHeight) }) }); },
    /** A flat roof plane that reaches down to `base`. */
    plane(ring, base, wall, roofColor) {
      const z = ring.map((c) => c[2]), hi = max(...z), lo = min(...z), n = [0, 0, 0];
      ring.forEach(([x, y, h], i) => { const [a, b, c] = ring[(i + 1) % ring.length]; n[0] += (y - b) * (h + c); n[1] += (h - c) * (x + a); n[2] += (x - a) * (y + b); });
      const k = n[2] < 0 ? -1 : 1, flat = ring.map(([x, y]) => [x, y]);
      if (hi - lo < 0.08) return s.add(flat, base, hi, { wall, roofColor });
      s.add(flat, base, hi, { roof: "slope", roofHeight: hi - lo, slopeToward: (round((atan2(n[0] * k, n[1] * k) * 180) / PI) + 360) % 360, wall, roofColor });
    },
    /** A round or square stage with n sides, r meters from its middle to its corners. */
    stage([x, y], r, n, turn, base, top, o) { s.add(Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + (i / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a)]; }), base, top, o); },
    /** A block on a wall that runs from a to b: u0 to u1 along it and standing out by d. The outside is on the right. */
    on(a, b, u0, u1, base, top, d, o) { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (u, v) => [a[0] + t[0] * u + t[1] * v, a[1] + t[1] * u - t[0] * v]; s.add([p(u0, -0.3), p(u1, -0.3), p(u1, d), p(u0, d)], base, top, o); },
    /** Pointed windows, n of them, with a pale frame. */
    lancets(a, b, n, w, base, top, { glass = "#39414a", frame = "#d9d0bd", blind = false } = {}) {
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * l, tip = w * 0.9; if (frame) s.on(a, b, u - w / 2 - 0.25, u + w / 2 + 0.25, base - 0.25, top + 0.3, 0.1, { roof: "gable", roofHeight: tip, ridge: "short", wall: frame, roofColor: frame }); if (!blind) s.on(a, b, u - w / 2, u + w / 2, base, top, 0.18, { roof: "gable", roofHeight: tip, ridge: "short", wall: glass, roofColor: glass }); }
    },
    /** `height` is null when no source gives one. */
    save(id, name, height, photos, notes, { source = NMPT, models = [LOD2, NMPT] } = {}) {
      const file = { id, name, by: "pablo-mano", ...(height && { facts: { height: { value: height, source, checked: CHECKED } } }), shapeSources: [`https://www.openstreetmap.org/${id[0] === "w" ? "way" : "relation"}/${id.slice(1)}`, ...models, ...photos.map(photo)], notes, sections: list };
      mkdirSync(new URL("buildings/", W), { recursive: true });
      const { sections, ...head } = file; writeFileSync(new URL(`buildings/${id}.json`, W), `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "sections": [\n${sections.map((q) => `    ${JSON.stringify(q)}`).join(",\n")}\n  ]\n}\n`);
      console.log(`${name}: ${sections.length} sections, ${max(...sections.map((q) => q.top)).toFixed(1)} m tall, foot at ${foot.toFixed(1)} m`);
    },
  };
  return s;
}
/** A spot of the map in Poland's grid, minus the origin, and the ground's height above the sea at a spot of the grid. */
const LON = 222640 * cos((center[0] * PI) / 180), spotOf = (o, [x, y]) => { const [e, n] = toGrid(center[1] + x / LON, center[0] + y / 222640); return [e - o[0], n - o[1]]; };
const heightAt = (o, [e, n]) => { const [lon, lat] = fromGrid(o[0] + e, o[1] + n); return scene.hills.low + ground([(lon - center[1]) * LON, (lat - center[0]) * 222640]); };
const middle = (r) => [0, 1].map((k) => r.reduce((s, c) => s + c[k], 0) / r.length), near = (r, [x, y], d) => { const [a, b] = middle(r); return hypot(a - x, b - y) < d; };
/** The corners of a square, counterclockwise from the southwest. */
const square = ([x, y], half, turn) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const a = (turn * PI) / 180; return [x + half * (i * cos(a) - j * sin(a)), y + half * (i * sin(a) + j * cos(a))]; });
const ROUND = { roof: "pointed" }, SHAPES = {};

SHAPES.mary = () => {
  const BRICK = "#a3573f", STONE = "#d6cab4", SLATE = "#4c4a4b", LEAD = "#5a5853", GOLD = "#c9a24a", COPPER = "#6f9c84", id = "w26195267", foot = footOf(id), s = sheet(data.mary.origin, foot), T = -2, north = [88.1, 52], south = [88.2, 36.2];
  for (const r of data.mary.roofs) { const m = middle(r); if (near(r, north, 7.2) || near(r, south, 7.2)) continue; s.plane(r, 0, BRICK, m[0] < 82.5 ? COPPER : SLATE); }
  /** One brick tower with rows of windows, each between two blind niches, and stone ledges. */
  const shaft = (c, half, top, rows) => {
    const q = square(c, half, T); s.add(q, 0, top, { wall: BRICK, roofColor: LEAD });
    for (const z of rows) { s.add(square(c, half + 0.14, T), z - 0.9, z - 0.6, { wall: STONE, roofColor: STONE }); for (const k of [3, 0, 1, 2]) { const [a, b] = [q[k], q[(k + 1) % 4]], l = half * 2, w = 1.05; for (const u of [0.24, 0.76]) { const o = { roof: "gable", roofHeight: 0.8, ridge: "short", wall: STONE, roofColor: STONE }; s.on(a, b, u * l - w / 2, u * l + w / 2, z + 0.5, z + 4, 0.08, o); } s.on(a, b, l / 2 - 0.9, l / 2 + 0.9, z, z + 4.6, 0.09, { roof: "gable", roofHeight: 1.3, ridge: "short", wall: STONE, roofColor: STONE }); s.on(a, b, l / 2 - 0.6, l / 2 + 0.6, z + 0.3, z + 4.3, 0.17, { roof: "gable", roofHeight: 1.1, ridge: "short", wall: "#343a42", roofColor: "#343a42" }); } }
  };
  // The laser missed the thin tip of the great spire, so its height is the one the city gives.
  const Z = data.mary.street, tip = foot + 81;
  // The taller tower turns from a square into an octagon, and carries a gallery with a ring of small spires around the great one.
  shaft(north, 5, Z + 46, [16, 22.3, 28.6, 34.9, 41].map((h) => Z + h));
  s.stage(north, 5.35, 8, 22.5 + T, Z + 46, Z + 55.5, { wall: BRICK, roofColor: LEAD });
  for (let i = 0; i < 8; i++) { const a = ((i * 45 + T) * PI) / 180, c = [north[0] + 4.95 * cos(a), north[1] + 4.95 * sin(a)], t = [-sin(a) * 0.55, cos(a) * 0.55]; for (const [w, y0, y1, d, m] of [[1.55, 46.8, 54.8, 0.1, STONE], [1, 47.4, 50.2, 0.2, "#343a42"], [1, 51, 54.2, 0.2, "#343a42"]]) { const p = (u, v) => [c[0] + t[0] * u * w + cos(a) * v, c[1] + t[1] * u * w + sin(a) * v]; s.add([p(-0.9, -0.3), p(-0.9, d), p(0.9, d), p(0.9, -0.3)], Z + y0, Z + y1, { wall: m, roofColor: m }); } }
  s.stage(north, 5.9, 8, 22.5 + T, Z + 55.5, Z + 56.6, { wall: LEAD, roofColor: LEAD }); s.stage(north, 5.5, 8, 22.5 + T, Z + 56.6, Z + 58.6, { wall: SLATE, roofColor: SLATE }); s.stage(north, 6, 8, 22.5 + T, Z + 58.6, Z + 59.4, { wall: LEAD, roofColor: LEAD });
  for (let i = 0; i < 8; i++) { const a = ((i * 45 + 22.5 + T) * PI) / 180, c = [north[0] + 4.7 * cos(a), north[1] + 4.7 * sin(a)]; s.stage(c, 0.85, 6, 0, Z + 59.4, Z + 61.2, { wall: LEAD, roofColor: LEAD }); s.stage(c, 0.95, 6, 0, Z + 61.2, Z + 66.4, { ...ROUND, roofHeight: 5.2, wall: SLATE, roofColor: SLATE }); }
  // A cone cut off under the golden crown, drawn as rings.
  for (let i = 0; i < 7; i++) { const t = i / 7; s.stage(north, 3.5 - 2.5 * t ** 0.8, 8, 22.5 + T, Z + 59.4 + 12.6 * t, Z + 59.4 + (12.6 * (i + 1)) / 7, { wall: "#6a665d", roofColor: "#6a665d" }); }
  s.stage(north, 1.35, 12, 0, Z + 71.6, Z + 73, { wall: GOLD, roofColor: GOLD }); s.stage(north, 0.55, 8, 0, Z + 73, tip, { ...ROUND, roofHeight: tip - Z - 73, wall: "#6a665d", roofColor: "#6a665d" }); s.stage(north, 0.5, 8, 0, Z + 77.6, Z + 78.5, { roof: "dome", roofHeight: 0.5, wall: GOLD, roofColor: GOLD });
  // The bell tower has a low helmet with a lantern and four small domes at its corners.
  shaft(south, 5, Z + 49, [16, 22.3, 28.6, 34.9, 41.8].map((h) => Z + h));
  s.add(square(south, 5.25, T), Z + 49, Z + 49.8, { wall: STONE, roofColor: LEAD });
  for (const c of square(south, 4, T)) { s.stage(c, 1.25, 8, 0, Z + 49.8, Z + 51.4, { wall: SLATE, roofColor: SLATE }); s.stage(c, 1.45, 8, 0, Z + 51.4, Z + 53, { roof: "dome", roofHeight: 1.6, wall: SLATE, roofColor: SLATE }); s.stage(c, 0.22, 6, 0, Z + 53, Z + 55.6, { ...ROUND, roofHeight: 2.6, wall: GOLD, roofColor: GOLD }); }
  s.stage(south, 3.7, 8, 22.5 + T, Z + 49.8, Z + 52.6, { wall: SLATE, roofColor: SLATE }); s.stage(south, 4.1, 12, 0, Z + 52.6, Z + 56, { roof: "dome", roofHeight: 3.4, wall: LEAD, roofColor: LEAD });
  s.stage(south, 1.7, 8, 0, Z + 55.4, Z + 59.6, { wall: SLATE, roofColor: SLATE }); s.stage(south, 2.05, 12, 0, Z + 59.6, Z + 61.8, { roof: "dome", roofHeight: 2, wall: LEAD, roofColor: LEAD }); s.stage(south, 0.32, 8, 0, Z + 61.6, data.mary.tops[1], { ...ROUND, roofHeight: 3, wall: GOLD, roofColor: GOLD });
  // The front between the towers: the great window over the porch.
  s.on([83.6, 47], [83.6, 41.2], 1, 4.8, Z + 12.5, Z + 25, 0.15, { roof: "gable", roofHeight: 3, ridge: "short", wall: STONE, roofColor: STONE }); s.on([83.6, 47], [83.6, 41.2], 1.4, 4.4, Z + 13, Z + 24.4, 0.25, { roof: "gable", roofHeight: 2.6, ridge: "short", wall: "#39414a", roofColor: "#39414a" });
  // Tall windows along the choir, on both sides.
  s.lancets([127.5, 35.2], [156, 34.2], 5, 2, Z + 9, Z + 22); s.lancets([156.5, 49.1], [131, 50.1], 5, 2, Z + 14, Z + 23); s.lancets([95, 36.2], [126, 35.4], 5, 1.8, Z + 17.5, Z + 23.5); s.lancets([128, 50.2], [95, 51.2], 5, 1.8, Z + 17.5, Z + 23.5);
  s.save(id, "St. Mary's Basilica", 81, ["2017-05-31 Bazylika Mariacka 2.jpg", "2018-07-04 Saint Mary Basilica on Old Town Market Square in Kraków.jpg"], "Roofs follow the survey office's LoD2 model, and the lower tower's top its laser grid. The city gives 81 m for the taller tower; the laser found 79.4 m above the street, as it can miss a thin tip. The stages of both helmets, the windows and the colors are estimated from photos. The porch is a plain block.", { source: "https://krakow.pl/turystyka/1699,artykul,wieza-mariacka.html" });
};

SHAPES.cathedral = () => {
  const BRICK = "#a05a45", STONE = "#d9d2c3", LEAD = "#59635f", DARK = "#3f4345", COPPER = "#7fb09a", GOLD = "#cfa442", id = "w85151350", foot = footOf(id), o = data.cathedral.origin, s = sheet(o, foot), T = 14;
  const clock = [19.8, 70.4], silver = [29.9, 43.8], bell = [55.3, 90.3], vasa = [37.3, 44.8], golden = [50.2, 48.2], tower = sheet(o, footOf("w396000369"));
  for (const r of data.cathedral.roofs) {
    const m = middle(r);
    if (near(r, clock, 9.5) || near(r, silver, 6)) continue;
    if (near(r, bell, 9.6)) { tower.plane(r, 0, m[1] && max(...r.map((c) => c[2])) > 262 && near(r, bell, 5.2) ? COPPER : BRICK, COPPER); continue; }
    // The wing east of the bell tower is a building of its own on the map.
    if (m[1] > 85 && m[0] > 60) continue;
    const dome = near(r, golden, 4.6) ? GOLD : near(r, vasa, 5) ? DARK : null, small = !dome && r.length < 5 && [[41.5, 74], [37, 75], [45.3, 77], [78, 61.5], [22, 42.5], [62, 52], [72.3, 54.5]].some((c) => near(r, c, 3.6));
    s.plane(r, 0, STONE, dome ?? (small ? COPPER : LEAD));
  }
  // The clock tower: brick, then a green helmet in three stages with statues at its corners.
  const Z = 223.5, top = data.cathedral.tops[0];
  s.add(square(clock, 5.9, T), 0, Z + 15, { wall: STONE, roofColor: STONE }); s.add(square(clock, 5.8, T), Z + 15, 267, { wall: BRICK, roofColor: COPPER }); s.add(square(clock, 6.2, T), 266, 267.4, { wall: STONE, roofColor: COPPER });
  { const q = square(clock, 5.8, T); for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]]; s.on(a, b, 4.9, 6.7, 254, 260, 0.12, { roof: "gable", roofHeight: 1.2, ridge: "short", wall: "#343a42", roofColor: "#343a42" }); s.on(a, b, 4.2, 7.4, 261.6, 264.8, 0.18, { wall: "#2f3336", roofColor: GOLD }); s.on(a, b, 4.5, 7.1, 261.9, 264.5, 0.26, { wall: "#e2d9c2", roofColor: GOLD }); } }
  for (let i = 0; i < 4; i++) s.add(square(clock, 5.9 - i * 0.42, T), 267.4 + i, 268.4 + i, { wall: COPPER, roofColor: COPPER });
  s.add(square(clock, 4.3, T), 271.4, 277.4, { wall: COPPER, roofColor: COPPER }); s.add(square(clock, 4.8, T), 277.4, 278.2, { wall: "#6a9c87", roofColor: COPPER });
  { const q = square(clock, 4.3, T); for (let k = 0; k < 4; k++) s.on(q[k], q[(k + 1) % 4], 3.3, 5.3, 272.2, 276.4, 0.12, { roof: "gable", roofHeight: 0.8, ridge: "short", wall: "#2f3b3a", roofColor: "#2f3b3a" }); }
  for (const c of square(clock, 5, T)) { s.stage(c, 0.8, 6, 0, 267.4, 271, { wall: COPPER, roofColor: COPPER }); s.stage(c, 0.45, 6, 0, 271, 273.4, { ...ROUND, roofHeight: 1, wall: "#6a9c87", roofColor: "#6a9c87" }); }
  for (const c of square(clock, 4.1, T)) s.stage(c, 0.5, 6, 0, 278.2, 280, { ...ROUND, roofHeight: 0.8, wall: "#6a9c87", roofColor: "#6a9c87" });
  s.stage(clock, 3.9, 8, 22.5 + T, 278.2, 281, { roof: "dome", roofHeight: 2.8, wall: COPPER, roofColor: COPPER }); s.stage(clock, 2.4, 8, 22.5 + T, 280, 286.6, { wall: COPPER, roofColor: COPPER });
  for (let i = 0; i < 8; i++) { const a = ((i * 45 + T) * PI) / 180, c = [clock[0] + 2.22 * cos(a), clock[1] + 2.22 * sin(a)]; s.stage(c, 0.5, 4, T + 45 + i * 45, 281.2, 285.4, { wall: "#2f3b3a", roofColor: "#2f3b3a" }); }
  s.stage(clock, 2.8, 8, 22.5 + T, 286.6, 287.2, { wall: "#6a9c87", roofColor: COPPER }); s.stage(clock, 2.4, 12, 0, 287.2, 289.6, { roof: "dome", roofHeight: 2.4, wall: COPPER, roofColor: COPPER }); s.stage(clock, 1, 8, 0, 289, 291.4, { wall: COPPER, roofColor: COPPER }); s.stage(clock, 1.15, 8, 0, 291.4, top, { ...ROUND, roofHeight: top - 291.4, wall: COPPER, roofColor: COPPER });
  // The Tower of Silver Bells: pale stone, brick, a brick octagon and a slender lead cone.
  s.add(square(silver, 4.3, T + 3), 0, Z + 14, { wall: STONE, roofColor: STONE }); s.add(square(silver, 4.2, T + 3), Z + 14, 258.4, { wall: BRICK, roofColor: LEAD }); s.add(square(silver, 4.45, T + 3), 258.4, 259, { wall: STONE, roofColor: LEAD });
  { const q = square(silver, 4.2, T + 3); for (let k = 0; k < 4; k++) for (const [y0, y1] of [[241, 244], [247, 250], [252.6, 256.2]]) { s.on(q[k], q[(k + 1) % 4], 3.3, 5.1, y0 - 0.3, y1 + 0.4, 0.1, { roof: "gable", roofHeight: 0.9, ridge: "short", wall: STONE, roofColor: STONE }); s.on(q[k], q[(k + 1) % 4], 3.6, 4.8, y0, y1, 0.18, { roof: "gable", roofHeight: 0.8, ridge: "short", wall: "#343a42", roofColor: "#343a42" }); } }
  s.stage(silver, 4, 8, 22.5 + T + 3, 259, 265, { wall: BRICK, roofColor: LEAD });
  for (let i = 0; i < 8; i++) { const a = ((i * 45 + T + 3) * PI) / 180, p = (u, v) => [silver[0] + (3.7 + v) * cos(a) - u * sin(a), silver[1] + (3.7 + v) * sin(a) + u * cos(a)]; for (const [w, y0, y1, d, m] of [[0.75, 259.8, 264.2, 0.1, STONE], [0.42, 260.3, 263.7, 0.2, "#343a42"]]) s.add([p(-w, -0.3), p(-w, d), p(w, d), p(w, -0.3)], y0, y1, { wall: m, roofColor: m }); }
  s.stage(silver, 4.5, 8, 22.5 + T + 3, 265, data.cathedral.tops[2], { ...ROUND, roofHeight: data.cathedral.tops[2] - 265, wall: LEAD, roofColor: LEAD });
  // Lanterns on the two great chapels, and tall windows in the choir.
  for (const [c, m] of [[golden, GOLD], [vasa, DARK]]) { const z = max(...data.cathedral.roofs.filter((r) => near(r, c, 4.6)).flat().map((q) => q[2])); s.stage(c, 0.95, 8, 0, z - 1, z + 1.8, { wall: STONE, roofColor: m }); s.stage(c, 1.1, 8, 0, z + 1.8, z + 4, { ...ROUND, roofHeight: 2.2, wall: m, roofColor: m }); }
  s.lancets([47.5, 53.6], [77, 60.4], 5, 2, 240, 246.5, { frame: null }); s.lancets([72, 79.6], [42.5, 72.7], 5, 2, 240, 246.5, { frame: null });
  s.save(id, "Wawel Cathedral", round((top - foot) * 10) / 10, ["Krakow - Wawel Cathedral from balloon - 1.jpg", "Krakow Wawel 2.jpg"], "Roofs and domes follow the survey office's LoD2 model, and the tops of the towers its laser grid. The height is to the top of the clock tower, above the average ground around the cathedral. The stages of the helmets, the windows and the colors are estimated from photos.");
  // Sigismund's bell tower.
  tower.stage(bell, 0.5, 8, 0, 283, data.cathedral.tops[1], { ...ROUND, roofHeight: data.cathedral.tops[1] - 283, wall: GOLD, roofColor: GOLD });
  tower.save("w396000369", "Sigismund Tower", round((data.cathedral.tops[1] - footOf("w396000369")) * 10) / 10, ["Krakow - Wawel Cathedral from balloon - 1.jpg"], "The shape follows the survey office's LoD2 model, and the top its laser grid. Colors are estimated from a photo.");
};

SHAPES.barbican = () => {
  const BRICK = "#9c5a43", DARK = "#2f2a29", STONE = "#cfc3ab", TILE = "#b5533a", COPPER = "#7fae93", id = "r13562708", foot = footOf(id), s = sheet(toGrid(data.barbican.middle[1], data.barbican.middle[0]), foot), H = (z) => foot + z, R = data.barbican.radius, rad = (d) => (d * PI) / 180, at = (r, d) => [r * cos(rad(d)), r * sin(rad(d))];
  const { gate, neck } = data.barbican, IN = R - 3.6, N = 40, step = 360 / N;
  /** A piece of the ring between two angles. */
  const arc = (r0, r1, a, b) => [at(r0, a), at(r1, a), at(r1, b), at(r0, b)];
  /** A stretch of wall with its gallery: stone corbels, a row of small openings, and loopholes in two rows below. The outside is on the right. */
  const wall = (a, b, eaves, out) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 1.15)), hole = { wall: DARK, roofColor: DARK };
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * l; s.on(a, b, u - 0.2, u + 0.2, H(eaves - 4.3), H(eaves - 3.3), out, { wall: STONE, roofColor: STONE }); s.on(a, b, u - 0.25, u + 0.25, H(eaves - 1.35), H(eaves - 0.6), out + 0.08, hole); }
  };
  const loop = (a, b, u, z) => s.on(a, b, u - 0.4, u + 0.4, H(z), H(z + 0.95), 0.06, { wall: DARK, roofColor: DARK });
  for (let i = 0; i < N; i++) {
    const a = i * step, b = a + step, mid = a + step / 2, open = abs(((mid - neck.facing + 540) % 360) - 180) < 14, front = abs(((mid - gate + 540) % 360) - 180) < 15;
    s.add(arc(IN, R, a, b), 0, H(6.7), { wall: BRICK, roofColor: BRICK }); s.add(arc(IN, R + 0.55, a, b), H(6.7), H(10), { wall: BRICK, roofColor: BRICK });
    s.add(arc(IN, R + 0.8, a, b), H(10), H(11.9), { roof: "slope", roofHeight: 1.9, slopeToward: (round(90 - mid) + 360) % 360, wall: TILE, roofColor: TILE });
    if (open || front) continue;
    wall(at(R, a), at(R, b), 10, 0.55); if (i % 3 === 0) { const l = 2 * R * sin(rad(step / 2)); loop(at(R, a), at(R, b), l / 2, 4.4); loop(at(R, a), at(R, b), l / 2, 1.2); }
  }
  // Seven turrets stand on the wall, evenly around the ring, with two beside the gate.
  for (let i = 0; i < 7; i++) {
    const c = at(R - 0.75, gate + ((i + 0.5) * 360) / 7);
    s.stage(c, 1.25, 12, 0, H(9.4), H(14.4), { wall: BRICK, roofColor: BRICK }); s.stage(c, 1.6, 12, 0, H(14.4), H(15.3), { ...ROUND, roofHeight: 0.8, wall: COPPER, roofColor: COPPER }); s.stage(c, 0.95, 8, 0, H(14.9), H(19.1), { ...ROUND, roofHeight: 4.2, wall: COPPER, roofColor: COPPER });
    s.stage(c, 0.2, 6, 0, H(18.7), H(19.2), { wall: "#b08a45", roofColor: "#b08a45" }); s.stage(c, 0.06, 4, 0, H(19.2), H(20), { wall: DARK, roofColor: DARK });
  }
  // The gate toward Kleparz: a deep arch in a block that stands out of the ring.
  const g = rad(gate), G = (u, v) => [v * cos(g) + u * sin(g), v * sin(g) - u * cos(g)], F = R + 1.4, W2 = 4.6, box = (u0, u1, v0, v1, z0, z1, o) => s.add([G(u0, v0), G(u1, v0), G(u1, v1), G(u0, v1)], z0, z1, o);
  for (const k of [-1, 1]) box(min(k * 2.9, k * W2), max(k * 2.9, k * W2), R - 2, F, 0, H(10), { wall: BRICK, roofColor: BRICK });
  for (const [w, z] of [[2.4, 8.7], [1.7, 9.1]]) { box(-2.9, -w + 0.01, R - 2, F, H(z - 0.6), H(10), { wall: BRICK, roofColor: BRICK }); box(w - 0.01, 2.9, R - 2, F, H(z - 0.6), H(10), { wall: BRICK, roofColor: BRICK }); }
  box(-2.9, 2.9, R - 2, F, H(9), H(10), { wall: BRICK, roofColor: BRICK }); box(-W2 - 0.2, W2 + 0.2, R - 3.6, F + 0.25, H(10), H(12), { roof: "slope", roofHeight: 2, slopeToward: (round(90 - gate) + 360) % 360, wall: TILE, roofColor: TILE });
  { const a = G(-2.9, R + 0.15), b = G(2.9, R + 0.15); s.on(b, a, 0, 5.8, 0, H(6.6), 0.1, { wall: STONE, roofColor: STONE }); s.on(b, a, 1.1, 4.7, 0, H(5.6), 0.2, { roof: "gable", roofHeight: 2.4, ridge: "short", wall: "#4a3527", roofColor: "#4a3527" }); }
  // The neck toward St. Florian's Gate: two walls and an end, a little lower than the ring.
  const line = (a, b, thick) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (q, v) => [q[0] + t[1] * v, q[1] - t[0] * v], ring = (o) => [p(a, -thick), p(b, -thick), p(b, o), p(a, o)]; s.add(ring(0), 0, H(5.7), { wall: BRICK, roofColor: BRICK }); s.add(ring(0.5), H(5.7), H(9), { wall: BRICK, roofColor: BRICK }); s.add(ring(0.7), H(9), H(10.4), { roof: "slope", roofHeight: 1.4, slopeToward: (round((atan2(t[1], -t[0]) * 180) / PI) + 360) % 360, wall: TILE, roofColor: TILE }); wall(a, b, 9, 0.5); for (let u = 1.8; u < l - 1; u += 3) { loop(a, b, u, 3.6); loop(a, b, u, 1); } };
  const [w0, w1, e0, e1] = neck.corners; line(w0, w1, 2.6); line(e0, e1, 2.6); line(w1, e0, 2.2);
  s.save(id, "Barbican", null, data.barbican.photos, "The plan follows OpenStreetMap. No source for the height was found, so the walls use OpenStreetMap's 10 m, and the turrets, about 19 m to their tips, are estimated from photos. Openings, corbels and colors are drawn by eye.", { models: [] });
};

/** Whether a spot lies in a ring. */
const within = (r, [x, y]) => r.reduce((on, [a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b) ? !on : on; }, false);
/** How high the roof is over a spot, or null beside it. */
function roofAt(roofs, p) {
  const r = roofs.find((q) => within(q, p)); if (!r) return null;
  const n = [0, 0, 0]; r.forEach(([x, y, h], i) => { const [a, b, c] = r[(i + 1) % r.length]; n[0] += (y - b) * (h + c); n[1] += (h - c) * (x + a); n[2] += (x - a) * (y + b); });
  const m = [0, 1, 2].map((k) => r.reduce((s, c) => s + c[k], 0) / r.length); return m[2] - (n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1])) / n[2];
}

SHAPES.castle = () => {
  const d = data.castle, id = "r2270819", s = sheet(d.origin, footOf(id)), CREAM = "#d8c6a6", PALE = "#e3d6bc", STONE = "#d8d0c0", SHADE = "#a89a84", DARK = "#454a50", TILE = "#b5523b", COPPER = "#7fae93", GREY = "#7d897f", WOOD = "#5a4030";
  const jordan = [177.5, 26.5], taken = scene.buildings.concat(scene.parts.map((p) => [p[9], 0, ...p.slice(10)])).filter((b) => ["w201556905", "w295393288", "w85151348"].includes(b[0])).map((b) => { const q = []; for (let i = 2; i < b.length; i += 2) q.push(spotOf(d.origin, [b[i], b[i + 1]])); return q; });
  // Three pieces of the model stand on the map as buildings of their own.
  for (const part of [d.west, d.main]) part.roofs = part.roofs.filter((r) => !taken.some((q) => within(q, middle(r))));
  for (const [part, wall] of [[d.west, PALE], [d.main, CREAM]]) for (const r of part.roofs) {
    const m = middle(r), top = max(...r.map((c) => c[2]));
    if (r.every(([x, y]) => hypot(x - jordan[0], y - jordan[1]) < 7.5) && top > 254) s.plane(r, 255.4, COPPER, COPPER);
    else if (m[0] > 172 && m[1] > 60) s.plane(r, 0, STONE, GREY);
    // The sides of a roof are tile too, or its seams show as pale cracks. Only the west wing ends in a gable wall.
    else if (m[0] < 86 && m[1] < 38) s.plane(r, 0, wall, TILE);
    else { const eave = min(...r.map((c) => c[2])); s.add(r.map(([x, y]) => [x, y]), 0, eave, { wall, roofColor: TILE }); s.plane(r, eave, TILE, TILE); }
  }
  // Two towers of the north front and the one at the east, each with a copper helmet in stages.
  for (const t of [d.northwest, d.northeast]) { const eave = min(...t.roofs.flat().map((c) => c[2])); s.add(t.foot[0], 0, eave, { wall: CREAM, roofColor: COPPER }); s.add(t.foot[0], eave - 0.5, eave + 0.1, { wall: STONE, roofColor: COPPER }); for (const r of t.roofs) s.plane(r, eave, COPPER, COPPER); }
  s.stage(jordan, 5.6, 8, 22.5, 0, 255.4, { wall: CREAM, roofColor: COPPER });
  for (const c of d.chimneys) { s.add(square(c, 0.85, 3), 248, 264.6, { wall: PALE, roofColor: PALE }); s.add(square(c, 1, 3), 264.6, 265.2, { roof: "gable", roofHeight: 0.6, wall: PALE, roofColor: PALE }); }
  const box = (a, b, u0, u1, z0, z1, out, color) => s.on(a, b, u0, u1, z0, z1, out, { wall: color, roofColor: color });
  /** Walks along the walls of a wing and gives each long, free stretch to `draw`. */
  const walls = (wing, least, draw) => {
    for (const ring of wing.foot) for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < least) continue;
      const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (u, v) => [a[0] + t[0] * u + t[1] * v, a[1] + t[1] * u - t[0] * v];
      draw(a, b, l, p, (u) => roofAt(wing.roofs, p(u, -0.6)), (u) => ![...d.west.foot, ...d.main.foot, d.northwest.foot[0], d.northeast.foot[0], d.senators.foot[0], ...taken].some((q) => within(q, p(u, 0.9))));
    }
  };
  const inCourt = ([x, y]) => x > 104 && x < 157 && y > 6 && y < 79;
  /** Plain stone-framed windows in rows. */
  const windows = (rows, w, h, gap) => (a, b, l, p, eave, free) => {
    if (rows.arcade && inCourt(p(l / 2, 2))) return rows.arcade(a, b, l, p, eave);
    const n = max(1, Math.floor(l / gap));
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * l, top = eave(u), low = heightAt(d.origin, p(u, 1)); if (!top || !free(u)) continue; for (const z of rows) if (z > low + 1.2 && z + h < top - 0.9) { box(a, b, u - w / 2 - 0.22, u + w / 2 + 0.22, z - 0.22, z + h + 0.3, 0.08, STONE); box(a, b, u - w / 2, u + w / 2, z, z + h, 0.15, DARK); } }
  };
  // The courtyard: two floors of round arches, and a third of slender columns that carry the eaves.
  const main = [229.8, 235.4, 241.2, 246.8];
  main.arcade = (a, b, l, p, eave) => {
    const n = max(1, round(l / 3.7)), w = l / n, tops = [0.1, 0.5, 0.9].map((k) => eave(k * l)).filter(Boolean); if (!tops.length) return; const top = min(...tops) - 0.4;
    for (const [z, h] of [[228.2, 5.2], [234.2, 4.9]]) for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w, r = w / 2 - 0.3; box(a, b, u - r, u + r, z, z + h - r * 0.9, 0.1, SHADE); box(a, b, u - r * 0.86, u + r * 0.86, z + h - r * 0.9, z + h - r * 0.45, 0.1, SHADE); box(a, b, u - r * 0.5, u + r * 0.5, z + h - r * 0.45, z + h, 0.1, SHADE);
      if (i % 2) box(a, b, u - 0.6, u + 0.6, z + 1.1, z + 3.1, 0.16, DARK);
    }
    box(a, b, 0.1, l - 0.1, 240.3, top, 0.1, SHADE); box(a, b, 0.1, l - 0.1, top - 3.2, top - 1.1, 0.14, "#b08f6c"); box(a, b, 0, l, top - 1.1, top, 0.7, WOOD);
    for (const z of [233.7, 239.6]) box(a, b, 0, l, z, z + 0.5, 0.3, PALE);
    box(a, b, 0, l, 240.1, 241, 0.32, PALE); box(a, b, 0, l, 234.2, 235, 0.2, PALE);
    for (let i = 0; i <= n; i++) { const u = min(l - 0.2, max(0.2, i * w)); box(a, b, u - 0.17, u + 0.17, 241, top - 1.1, 0.42, PALE); if (i < n && i % 2) box(a, b, u + w / 2 - 0.6, u + w / 2 + 0.6, 241.2, 243.6, 0.2, DARK); }
  };
  walls(d.main, 4.2, windows(main, 1.5, 2.5, 5)); walls(d.west, 4.2, windows([229.8, 234.2, 238.6], 1.05, 1.7, 4)); for (const t of [d.northwest, d.northeast]) walls(t, 3.4, windows([230.5, 238, 245.5], 1.3, 2.2, 5));
  s.save(id, "Wawel Castle", null, d.photos, "Walls and roofs follow the survey office's LoD2 model. The windows, the arcades of the courtyard, the chimneys and the colors are drawn by eye from photos, and the arcades are shallow panels on the wall.", { models: [LOD2] });
  // The Senators' Tower at the south, round and of brick.
  const BRICK = "#a5634c", tower = sheet(d.origin, footOf("w85151348")), c = [137, -12.5];
  for (const r of d.senators.roofs) tower.plane(r, 0, BRICK, TILE);
  for (const [i, z] of [231, 238, 245, 252, 259].entries()) for (let k = 0; k < 8; k++) { const a = (k * 45 + (i % 2) * 22.5) * PI / 180, ring = d.senators.foot[0], reach = Array.from({ length: 120 }, (_, j) => j / 10).findLast((v) => within(ring, [c[0] + v * cos(a), c[1] + v * sin(a)])), at = (u, v) => [c[0] + (reach + v) * cos(a) - u * sin(a), c[1] + (reach + v) * sin(a) + u * cos(a)]; tower.add([at(-0.45, -0.5), at(-0.45, 0.2), at(0.45, 0.2), at(0.45, -0.5)].reverse(), z, z + 1.3, { wall: DARK, roofColor: DARK }); }
  tower.save("w85151348", "Senators' Tower", null, ["Krakow - Wawel from balloon - 2.jpg"], "The shape follows the survey office's LoD2 model. Windows and colors are drawn by eye from a photo.", { models: [LOD2] });
};

/** Chimneys and cooling towers, which would otherwise get rows of windows. Heights are OpenStreetMap's. */
SHAPES.chimneys = () => {
  const o = toGrid(center[1], center[0]), CONCRETE = "#bdb9b0", RED = "#b4483a", WHITE = "#e8e5de";
  for (const [id, name, tall, bands] of [["w295851817", "Chimney of the Kraków power station", 260, 7], ["w1083492175", "Smaller chimney of the Kraków power station", 120, 5], ["w155475479", "Chimney in Bonarka", 100, 5], ["w81050247", "Cooling tower of the Kraków power station", 95], ["w672922900", "Second cooling tower of the Kraków power station", 93]]) {
    const b = scene.buildings.find((q) => q[0] === id)?.slice(2) ?? scene.parts.find((q) => q[9] === id).slice(10), ring = Array.from({ length: b.length / 2 }, (_, i) => spotOf(o, [b[i * 2], b[i * 2 + 1]]));
    const x = ring.map((q) => q[0]), y = ring.map((q) => q[1]), c = [(min(...x) + max(...x)) / 2, (min(...y) + max(...y)) / 2], r = (max(...x) - min(...x) + max(...y) - min(...y)) / 4, foot = footOf(id), s = sheet(o, foot), n = bands ? 14 : 12, N = bands ? 16 : 32;
    for (let i = 0; i < n; i++) {
      // A chimney narrows evenly and has red and white bands near its top. A cooling tower has a waist at three quarters of its height.
      const t = (i + 0.5) / n, wide = bands ? 1 - 0.45 * t : 0.62 + 0.38 * (abs(t - 0.75) / 0.75) ** 1.7, color = bands && i >= n - bands ? ((n - 1 - i) % 2 ? WHITE : RED) : CONCRETE;
      s.stage(c, r * wide, N, 0, foot + (tall * i) / n, foot + (tall * (i + 1)) / n, { wall: color, roofColor: i === n - 1 ? "#4a4846" : color });
    }
    s.save(id, name, null, [], `The place, the width at the foot and the height of ${tall} m follow OpenStreetMap. The taper${bands ? " and the number of bands are" : " is"} estimated.`, { models: [] });
  }
};

const wanted = process.argv.slice(2);
for (const [k, draw] of Object.entries(SHAPES)) if (!wanted.length || wanted.includes(k)) draw();
