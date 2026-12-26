// Lightens Kraków's lawns, whose outlines made up most of the longest freeze while the map opens. The map draws them into one picture of the ground with a dot every 3 m, so corners within 2 m of a straight line can't be seen. Every lawn stays.
// Run it again after `npm run new` or `refresh` rebuilds places/pl/krakow/scene.json.
//   node site/scripts/art/krakow-lawns.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { simplify, tidy } from "../../../packages/opencities/src/builder/geo.mjs";

// Half meters, as in the file.
const OFF = 4, url = new URL("../../../places/pl/krakow/scene.json", import.meta.url), scene = JSON.parse(readFileSync(url, "utf8"));
const count = () => scene.green.reduce((n, r) => n + r.length / 2, 0), before = count();
scene.green = scene.green.map((flat) => {
  const ring = Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
  // The two halves are done apart, because a ring has no ends. They meet at the corner farthest from the first one.
  const far = ring.reduce((m, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[m][0] - ring[0][0], ring[m][1] - ring[0][1]) ? i : m), 0);
  const light = tidy([...simplify(ring.slice(0, far + 1), OFF).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], OFF).slice(0, -1)]);
  return light && light.length > 2 ? light.flat() : flat;
});
writeFileSync(url, JSON.stringify(scene));
console.log(`${scene.green.length} lawns, ${before} corners before, ${count()} now`);
