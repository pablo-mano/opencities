// The Wawel Dragon in Kraków, a bronze statue by Bronisław Chromy (made 1969, here since 1972), on its limestone rock below Wawel Hill, breathing fire.
// It stands 6 m tall, as OpenStreetMap and Wikipedia say. The pose, the rock and the flame are drawn by eye from openly licensed photos on Wikimedia Commons, and the spot comes from GUGiK's laser surface model (NMPT).
// In meters, y up, facing +z, with its left hand at +x. 0 is the top of the rock.
//   node site/scripts/art/wawel-dragon.mjs wawel-dragon.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { abs, box, cos, cut, egg, hypot, join, lighten, max, mesh, min, noise, PI, rod, sin } from "./sculpt.mjs";
import { groundAt } from "./lod2.mjs";
import { glb, shape } from "./tools.mjs";

const BRONZE = "metal #66705c", ROCK = "stone #cfc09c", FIRE = "lamp #ff8a1f";
const EAST = 566811.2, NORTH = 243286.05, TOP = 2.3, FACING = 258, ROCK_FACES = 210;
// The square is at 207.3 m above the sea. The map's own ground is higher here, and the `pits` in place.json bring it down.
const SINK = 207.3 - groundAt("pl/krakow")(EAST, NORTH);

/** A thick line through points, each [x, y, z, half its thickness]. */
const tube = (points, k = 0.08) => (x, y, z) => { let d = 99; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i]; d = join(d, rod(x, y, z, a, b, a[3], b[3]), k); } return d; };
/** Thorns and claws: cones from a thick foot to a sharp tip. */
const thorns = (list) => { const all = list.map(([a, b, r]) => ({ a, b, r, c: a.map((v, i) => (v + b[i]) / 2), far: hypot(...a.map((v, i) => v - b[i])) / 2 + r })); return (x, y, z) => { let d = 99; for (const t of all) if (hypot(x - t.c[0], y - t.c[1], z - t.c[2]) - t.far < min(d, 0.6)) d = min(d, rod(x, y, z, t.a, t.b, t.r, 0.012)); return d; }; };
const spikes = [];
/** Thorns along a limb, pointing away from it in direction `to`. */
const along = (points, to, size) => { for (const [x, y, z, r] of points) spikes.push([[x + to[0] * r * 0.4, y + to[1] * r * 0.4, z + to[2] * r * 0.4], [x + to[0] * (r + size), y + to[1] * (r + size), z + to[2] * (r + size)], r * 0.55]); };

// Two splayed legs, each on a foot like a small table with four claws, and the tail that comes down between them.
const FEET = [[0.98, 0.32], [-0.98, -0.02]], limbs = [];
for (const [i, [x, z]] of FEET.entries()) {
  const e = i ? -1 : 1, leg = [[e * 0.2, 2.15, 0, 0.32], [e * 0.6, 2.0, 0.08, 0.27], [e * 0.82, 1.35, z * 0.6 + 0.08, 0.2], [x, 0.62, z - 0.04, 0.17], [x, 0.46, z, 0.17]];
  limbs.push(tube(leg, 0.12), tube([[x - e * 0.1, 0.4, z - 0.38, 0.1], [x, 0.48, z, 0.15], [x + e * 0.08, 0.42, z + 0.42, 0.11]], 0.1));
  along([leg[1], leg[2], [e * 0.92, 0.98, z * 0.8, 0.18], leg[3]], [e * 0.85, 0.25, 0.45], 0.1);
  along([[e * 0.72, 1.7, 0.1, 0.22], leg[2], leg[3]], [e * 0.4, 0.2, -0.85], 0.08);
  for (const [a, b] of [[-0.1, -0.4], [0.13, -0.3], [-0.1, 0.42], [0.16, 0.4]]) spikes.push([[x + a, 0.42, z + b], [x + a * 1.5, -0.12, z + b * 1.12], 0.1]);
}
limbs.push(tube([[0, 2.2, -0.12, 0.36], [0.03, 1.5, -0.38, 0.25], [-0.04, 0.75, -0.5, 0.18], [0.05, -0.1, -0.52, 0.15]], 0.14));

// Six arms that end in claws like small heads: one pair reaches out, one hugs the chest and one hangs down.
const ARMS = [
  [[0.22, 3.95, 0.12, 0.2], [0.42, 4.05, 0.62, 0.15], [0.44, 3.82, 1.05, 0.13], [0.42, 3.52, 1.3, 0.15]],
  [[-0.22, 3.92, 0.1, 0.2], [-0.66, 4.02, 0.42, 0.15], [-0.98, 3.76, 0.72, 0.13], [-1.02, 3.44, 0.92, 0.15]],
  [[0.36, 3.5, 0.16, 0.18], [0.52, 3.38, 0.5, 0.14], [0.2, 3.25, 0.72, 0.12], [-0.06, 3.32, 0.78, 0.12]],
  [[-0.36, 3.45, 0.16, 0.18], [-0.52, 3.2, 0.48, 0.14], [-0.22, 3.0, 0.68, 0.12], [0.06, 2.92, 0.7, 0.12]],
  [[0.4, 3.12, 0.12, 0.19], [0.74, 3.05, 0.38, 0.15], [0.86, 2.6, 0.66, 0.12], [0.86, 2.3, 0.86, 0.15]],
  [[-0.4, 3.1, 0.12, 0.19], [-0.76, 2.98, 0.3, 0.15], [-0.92, 2.5, 0.46, 0.12], [-0.94, 2.2, 0.6, 0.15]],
];
for (const arm of ARMS) {
  limbs.push(tube(arm, 0.08));
  const [, elbow, wrist, hand] = arm, d = [0, 1, 2].map((i) => hand[i] - wrist[i]), l = hypot(...d), u = d.map((v) => v / l), side = [u[2], 0, -u[0]], w = hypot(...side) || 1;
  along([elbow, wrist], [0, 0.95, -0.2], 0.12); along([arm[0]], [0, 0.8, 0.5], 0.06);
  for (const [o, y] of [[-0.12, 0.05], [0, 0.12], [0.12, 0.05], [0, -0.12]]) { const p = [0, 1, 2].map((i) => hand[i] + (side[i] / w) * o + (i === 1 ? y : 0)); spikes.push([p, p.map((v, i) => v + u[i] * 0.27 - (i === 1 ? 0.07 : 0)), 0.075]); }
}

// The neck leans back and carries a head thrown open: a lower jaw with teeth, and an upper jaw that points at the sky.
const NECK = [[0, 3.7, -0.02, 0.4], [0, 4.15, 0.02, 0.29], [0, 4.6, -0.06, 0.21], [0, 5.0, -0.14, 0.19], [0, 5.3, -0.1, 0.2]];
limbs.push(tube(NECK, 0.14), tube([[0, 5.24, -0.1, 0.19], [0, 5.2, 0.22, 0.14], [0, 5.32, 0.5, 0.09], [0, 5.42, 0.58, 0.05]], 0.08), tube([[0, 5.28, -0.16, 0.18], [0, 5.62, -0.14, 0.15], [0, 5.8, 0.06, 0.12], [0, 5.78, 0.24, 0.06]], 0.08));
spikes.push([[0, 5.76, 0.2], [0, 5.6, 0.32], 0.05], [[0.07, 5.78, -0.06], [0.13, 6.0, -0.14], 0.06], [[-0.07, 5.78, -0.06], [-0.13, 6.0, -0.14], 0.06], [[0, 5.25, -0.2], [0, 5.2, -0.42], 0.08]);
for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const z = 0.14 + i * 0.11; spikes.push([[e * 0.075, 5.28 + i * 0.025, z], [e * 0.085, 5.42 + i * 0.025, z], 0.03]); if (i < 3) spikes.push([[e * 0.07, 5.72, z - 0.1], [e * 0.07, 5.59, z - 0.06], 0.028]); }
for (const [y, z] of [[4.2, 0.28], [4.45, 0.18], [4.7, 0.1], [4.95, 0.04]]) spikes.push([[0, y, z - 0.12], [0, y + 0.03, z + 0.1], 0.09]);
const thorn = thorns(spikes);

/** The sail on its back is a thin fan with a ragged edge. */
const sail = (x, y, z) => { const a = Math.atan2(y - 3.05, -z), r = hypot(y - 3.05, z), teeth = abs(((a * 3.1 + 40) % 1) - 0.5) * 2; return max(abs(x) - 0.1 + 0.06 * r - 0.02 * sin(a * 19), r - 0.95 - 0.32 * teeth ** 1.6, z - 0.1) * 0.55; };
const dragon = (x, y, z) => {
  let d = join(egg(x, y - 3.4, z, 0.54, 0.78, 0.46), egg(x, y - 2.5, z - 0.02, 0.42, 0.75, 0.34), 0.25);
  // Ribs run down the belly.
  d -= 0.022 * sin(x * 34) * (z > 0 ? 1 : 0.3);
  for (const f of limbs) d = join(d, f(x, y, z), 0.1);
  d = join(d, sail(x, y, z), 0.08);
  d = join(d, thorn(x, y, z), 0.04);
  // The bronze is rough, as if it had dripped.
  return d - 0.02 * noise(x * 7, y * 4, z * 7) - 0.01 * noise(x * 17, y * 11, z * 17);
};
/** One long limestone block that overhangs all round. */
const rock = (x, y, z) => {
  const w = 0.62 + 0.38 * min(1, max(0, (y + TOP) / 1.35)), u = x / w, v = z / w, r = noise(x * 0.8 + 3, y * 1.1, z * 0.9) * 0.3 + noise(x * 2.3, y * 2.6, z * 2.3) * 0.17 + noise(x * 6, y * 6, z * 6) * 0.05;
  const body = box(u + 0.25 * noise(1, y, z * 0.7), y + 1.3 + 0.02 * x * x, v, 3.15, 1.28, 1.6, 0.75);
  return cut(body - r * min(1, 0.35 + abs(y) * 0.9), abs(noise(x * 1.3 + 9, y * 0.9, z * 1.3)) * 0.35 + 0.06, 0.05) * 0.6;
};
/** Tongues of fire that leave the mouth forward and upward. */
const FLAMES = [tube([[0, 5.44, 0.2, 0.05], [0, 5.62, 0.6, 0.15], [0.03, 5.85, 1.05, 0.24], [0, 6.12, 1.5, 0.19], [0.05, 6.45, 1.95, 0.02]]), tube([[0, 5.6, 0.6, 0.1], [-0.16, 5.7, 1.1, 0.17], [-0.24, 5.86, 1.55, 0.02]]), tube([[0, 5.7, 0.7, 0.1], [0.12, 6.05, 1.0, 0.15], [0.16, 6.45, 1.25, 0.02]]), tube([[0.03, 5.85, 1.05, 0.15], [0.24, 5.95, 1.5, 0.12], [0.3, 6.12, 1.85, 0.02]])];
const flame = (x, y, z) => FLAMES.reduce((d, f) => join(d, f(x, y, z), 0.1), 99) - 0.035 * noise(x * 5, y * 5, z * 4);

if (process.argv[2] === "--at") { const [lon, lat] = fromGrid(EAST, NORTH); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); }
else {
  const all = shape(); all.normals = new Map();
  /** Meshes one solid, turns it to a compass direction and sets it on the rock. */
  const add = async (m, f, bounds, cell, error, faces) => {
    const net = mesh(f, bounds, cell), part = await lighten({ ...net, name: "part", color: Array.from({ length: net.position.length / 3 }, () => [1, 1, 1]) }, error), a = ((180 - faces) * PI) / 180, c = cos(a), s = sin(a), pos = [], nor = [];
    const turn = (list, i, up) => [list[i] * c + list[i + 2] * s, list[i + 1] + up, list[i + 2] * c - list[i] * s];
    for (const i of part.index) { pos.push(...turn(part.position, i * 3, TOP + SINK)); nor.push(...turn(part.normal, i * 3, 0)); }
    all.sets.set(m, pos); all.normals.set(m, nor); console.log(m, pos.length / 9);
  };
  await add(ROCK, rock, [-3.9, -TOP - 0.4, -2.4, 3.9, 0.4, 2.4], 0.06, 0.01, ROCK_FACES);
  await add(BRONZE, dragon, [-1.6, -0.2, -1.35, 1.6, 6.15, 1.75], 0.03, 0.005, FACING);
  await add(FIRE, flame, [-0.6, 5.2, 0, 0.7, 6.7, 2.2], 0.035, 0.008, FACING);
  const file = process.argv[2] ?? "wawel-dragon.glb"; writeFileSync(file, glb(all));
  let n = 0, high = 0, wrong = 0; for (const [m, p] of all.sets) { n += p.length / 9; for (let i = 0; i < p.length; i++) { if (!Number.isFinite(p[i])) wrong++; if (m === BRONZE && i % 3 === 1) high = max(high, p[i] - SINK); } }
  console.log(`${file}: ${n} triangles, the dragon's top is ${high.toFixed(2)} m above the ground, ${wrong} bad numbers`);
}
