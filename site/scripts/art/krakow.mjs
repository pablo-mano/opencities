// Shapes landmarks of Kraków, and its tall chimneys and cooling towers, from flat pieces, and writes them to places/pl/krakow/buildings/.
// Roof planes come from GUGiK's open LoD2 models, tower heights from its open surface model (NMPT, 0.5 m), and plans from OpenStreetMap.
// Windows, colors and the stages of the helmets are drawn by eye from the openly licensed photos listed in each file.
//   node site/scripts/art/krakow.mjs [barbican chimneys]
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
