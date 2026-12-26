// Shapes Kraków's tall chimneys and cooling towers from flat pieces, and writes them to places/pl/krakow/buildings/. Otherwise they would get rows of windows.
// Plans and heights come from OpenStreetMap. The landmarks have scripts of their own, which krakow-models.mjs runs.
//   node site/scripts/art/krakow.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { fromGrid, toGrid } from "../../../packages/opencities/src/builder/poland.mjs";

const { PI, cos, sin, min, max, round, abs } = Math, W = new URL("../../../places/pl/krakow/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, W), "utf8"));
const { center } = json("place.json"), scene = json("scene.json"), ground = groundFrom(scene.hills), LON = 222640 * cos((center[0] * PI) / 180), o = toGrid(center[1], center[0]), r1 = (v) => round(v * 100) / 100;

/** How high above the sea the map's ground is on average along a building's outline, which is where its sections start. */
function footOf(id) {
  const rings = [...scene.buildings.filter((b) => b[0] === id).map((b) => b.slice(2)), ...scene.parts.filter((p) => p[9] === id && !p[1]).map((p) => p.slice(10))], up = rings.flatMap((r) => Array.from({ length: r.length / 2 }, (_, i) => ground([r[i * 2], r[i * 2 + 1]])));
  return scene.hills.low + up.reduce((a, b) => a + b, 0) / up.length;
}
/** A spot of the map in Poland's grid, minus the origin, and back to latitude and longitude. */
const spotOf = ([x, y]) => { const [e, n] = toGrid(center[1] + x / LON, center[0] + y / 222640); return [e - o[0], n - o[1]]; }, at = ([e, n]) => { const [lon, lat] = fromGrid(o[0] + e, o[1] + n); return [lat, lon]; };

const CONCRETE = "#bdb9b0", RED = "#b4483a", WHITE = "#e8e5de";
mkdirSync(new URL("buildings/", W), { recursive: true });
for (const [id, name, tall, bands] of [["w295851817", "Chimney of the Kraków power station", 260, 7], ["w1083492175", "Smaller chimney of the Kraków power station", 120, 5], ["w155475479", "Chimney in Bonarka", 100, 5], ["w81050247", "Cooling tower of the Kraków power station", 95], ["w672922900", "Second cooling tower of the Kraków power station", 93]]) {
  const b = scene.buildings.find((q) => q[0] === id)?.slice(2) ?? scene.parts.find((q) => q[9] === id).slice(10), ring = Array.from({ length: b.length / 2 }, (_, i) => spotOf([b[i * 2], b[i * 2 + 1]])), sections = [];
  const x = ring.map((q) => q[0]), y = ring.map((q) => q[1]), c = [(min(...x) + max(...x)) / 2, (min(...y) + max(...y)) / 2], r = (max(...x) - min(...x) + max(...y) - min(...y)) / 4, foot = footOf(id), n = bands ? 14 : 12, N = bands ? 16 : 32;
  for (let i = 0; i < n; i++) {
    // A chimney narrows evenly and has red and white bands near its top. A cooling tower has a waist at three quarters of its height.
    const t = (i + 0.5) / n, wide = r * (bands ? 1 - 0.45 * t : 0.62 + 0.38 * (abs(t - 0.75) / 0.75) ** 1.7), wall = bands && i >= n - bands ? ((n - 1 - i) % 2 ? WHITE : RED) : CONCRETE;
    const outline = Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * PI; return at([c[0] + wide * cos(a), c[1] + wide * sin(a)]); }), base = r1(foot + (tall * i) / n - foot);
    sections.push({ outline, ...(base && { base }), top: r1(foot + (tall * (i + 1)) / n - foot), windows: "none", wall, roofColor: i === n - 1 ? "#4a4846" : wall });
  }
  const head = { id, name, by: "pablo-mano", shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`], notes: `The place, the width at the foot and the height of ${tall} m follow OpenStreetMap. The taper${bands ? " and the number of bands are" : " is"} estimated.` };
  writeFileSync(new URL(`buildings/${id}.json`, W), `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "sections": [\n${sections.map((q) => `    ${JSON.stringify(q)}`).join(",\n")}\n  ]\n}\n`);
  console.log(`${name}: ${sections.length} sections, ${tall} m tall, foot at ${foot.toFixed(1)} m`);
}
