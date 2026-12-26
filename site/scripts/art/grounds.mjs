// Tools for putting models drawn in code on a map: things that lie on the ground, statues, and saving the result in a place's folder.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { masonry } from "./masonry.mjs";

const { PI, cos, sin, hypot, max, min, floor } = Math, KY = 111320;
const read = (f) => JSON.parse(readFileSync(f, "utf8"));

/** Everything needed to draw on one place's ground. `folder` is the place's folder, with a slash at the end. */
export function grounds(folder) {
const CENTER = read(`${folder}place.json`).center, KX = KY * cos((CENTER[0] * PI) / 180), hills = read(`${folder}scene.json`).hills;
const spotted = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX].map((v) => Math.round(v * 1e6) / 1e6);
// The ground as the viewer draws it: two triangles in every cell.
const { half, across } = hills, up = new Float32Array(hills.steps.length), cell = (2 * half) / (across - 1);
hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
const smooth = groundFrom(hills);
function ground(x, y) {
  const c = (x + half) / cell, r = (half - y) / cell, i = floor(c), j = floor(r), u = c - i, v = r - j, k = j * across + i, [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}

/** A model on its own spot, given in meters from the map's center. Everything is drawn in those same meters, with heights above the ground at the spot. */
function model(spot) {
  const at = spotted(spot), [x0, y0] = [(at[1] - CENTER[1]) * KX, (at[0] - CENTER[0]) * KY], foot = Math.round(10 * smooth([x0 * 2, y0 * 2])) / 10, k = masonry(), pictured = [], bodies = [];
  const m = {
    at, k, s: k.s, foot, pictured, bodies,
    /** How high the ground is at a point, counted from the model's own zero. */
    low: (x, y) => ground(x, y) - foot,
    /** A flat shape laid over the ground, cut where the ground bends. `uv` turns a point into a spot on a picture. */
    drape(name, ring, lift, uv, hole = []) {
      lift *= FLAT;
      const flat = ring.map((p) => new Vector2(...p));
      // A picture that repeats is cut a hair inside the edge of every copy. Copies that touch would be joined when the shape is simplified, and the picture would smear.
      const tiles = (piece) => { if (!uv) return [piece]; const q = piece.map(uv), out = [], [a, b] = [0, 1].map((j) => [floor(min(...q.map((p) => p[j])) + 1e-6), floor(max(...q.map((p) => p[j])) - 1e-6)]); for (let i = a[0]; i <= a[1]; i++) for (let j = b[0]; j <= b[1]; j++) { let r = piece; for (const f of [(p) => uv(p)[0] - i - GAP, (p) => i + 1 - GAP - uv(p)[0], (p) => uv(p)[1] - j - GAP, (p) => j + 1 - GAP - uv(p)[1]]) if (r.length) r = cut(r, f); if (r.length > 2) out.push(r); } return out; };
      for (const t of ShapeUtils.triangulateShape(flat, [])) for (const piece of cells(t.map((i) => ring[i])).flatMap((p) => less(p, hole)).flatMap(tiles)) for (let i = 1; i + 1 < piece.length; i++) {
        let three = [piece[0], piece[i], piece[i + 1]];
        const [a, b, c] = three, turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(turn) < 1e-4) continue;
        if (turn < 0) three = [a, c, b];
        const p = three.map(([x, y]) => [x, m.low(x, y) + lift, -y]);
        if (uv) pictured.push({ picture: name, p, uv: three.map(uv) }); else k.s.tri(name, ...p);
      }
    },
    /** A line on the ground with a width, such as a kerb or a band of darker stone. */
    strip(name, a, b, wide, lift) { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [((b[1] - a[1]) / l) * wide / 2, (-(b[0] - a[0]) / l) * wide / 2]; m.drape(name, [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], lift); },
    /** Turns all that was drawn so far by `turn` radians, counterclockwise seen from above, and moves it to `to`. A building can so be drawn along its own walls. */
    settle([x, y], turn) {
      const c = cos(turn), d = sin(turn);
      for (const list of k.s.sets.values()) for (let i = 0; i < list.length; i += 3) { const e = list[i], n = -list[i + 2]; list[i] = x + e * c - n * d; list[i + 2] = -(y + e * d + n * c); }
      for (const b of bodies) { const e = b.x, n = b.n; Object.assign(b, { x: x + e * c - n * d, n: y + e * d + n * c, c: b.c * c - b.d * d, d: b.d * c + b.c * d }); }
    },
    /** A block over an outline. */
    block(name, ring, y0, y1, { cap = true, base = false, top = name } = {}) { const r = turning(ring) < 0 ? [...ring].reverse() : ring; k.s.skin(name, [y0, y1].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); if (cap) k.lid(top, r, y1); if (base) k.lid(name, r, y0, true); },
    /** A statue made by `figure`, on its own spot, looking toward `facing` (counterclockwise from east). */
    body(name, part, [x, n], y, facing, size = 1) { bodies.push({ name, part, x, n, y, c: cos(facing), d: sin(facing), size }); },
    soup() {
      const out = soup(), push = (three, normals, uv, color, kind, picture = 0, flat = 0) => { three.forEach((p, i) => { out.position.push(p[0] - x0, p[1], p[2] + y0); out.normal.push(...normals[i]); out.uv.push(...(uv ? uv[i] : [0, 0])); out.color.push(color); }); out.kind.push(kind); out.under.push(kind < 10 ? kind : 1); out.picture.push(picture); out.flat.push(flat); };
      const own = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1; return n.map((v) => v / l); };
      for (const [name, list] of k.s.sets) { const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16); for (let i = 0; i < list.length; i += 9) { const three = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), n = own(three); if (Number.isFinite(n[0]) && hypot(...n) > 0.5) push(three, [n, n, n], null, color, kind); } }
      for (const { picture, p, uv } of pictured) { const n = own(p); push(p, [n, n, n], uv, 0xffffff, 11, picture.index, picture.mean); }
      for (const { name, part, x, n, y, c, d, size } of bodies) { const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16), turn = ([a, b, e]) => [a * c + e * d, b, e * c - a * d]; for (let i = 0; i < part.index.length; i += 3) { const at = part.index.slice(i, i + 3), q = (l) => at.map((j) => l.slice(j * 3, j * 3 + 3)); push(q(part.position).map((v) => { const w = turn(v); return [x + w[0] * size, y + w[1] * size, -n + w[2] * size]; }), q(part.normal).map(turn), null, color, kind); } }
      return out;
    },
  };
  return m;
}
const turning = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0);
const GAP = 0.0007;
// Layers on the ground lie this close, so that nobody who walks there sinks in to the ankles.
const FLAT = 0.5;
/** The part of a flat shape where `f` is above zero. */
const cut = (ring, f) => { const out = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b))); }); return out; };
/** Cuts one triangle along the ground's own cells, so what lies on the ground bends where it does. */
/** What is left of a flat shape after taking away an outline, given as triangles that turn left. */
const less = (piece, hole) => hole.reduce((left, t) => left.flatMap((p) => {
  const out = []; let rest = p;
  for (let i = 0; i < 3 && rest.length > 2; i++) { const [a, b] = [t[i], t[(i + 1) % 3]], f = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), off = cut(rest, (q) => -f(q)); if (off.length > 2) out.push(off); rest = cut(rest, f); }
  return rest.length > 2 ? out : [p];
}), [piece]);
const triangles = (ring) => ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), []).map((t) => { const [a, b, c] = t.map((i) => ring[i]); return (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]) ? [a, b, c] : [a, c, b]; });
function cells(three) {
  const c = three.map(([x]) => (x + half) / cell), r = three.map(([, y]) => (half - y) / cell), out = [];
  for (let i = floor(min(...c)); i <= floor(max(...c)); i++) for (let j = floor(min(...r)); j <= floor(max(...r)); j++) {
    let ring = three;
    for (const f of [([x]) => (x + half) / cell - i, ([x]) => i + 1 - (x + half) / cell, ([, y]) => (half - y) / cell - j, ([, y]) => j + 1 - (half - y) / cell]) if (ring.length) ring = cut(ring, f);
    if (ring.length < 3) continue;
    const across1 = ([x, y]) => (x + half) / cell - i + (half - y) / cell - j - 1;
    for (const f of [across1, (p) => -across1(p)]) { const piece = cut(ring, f); if (piece.length > 2) out.push(piece); }
  }
  return out;
}

/** Checks a model, saves it with its close-up versions and puts it on the map. */
async function install(id, o) {
  const json = (f) => read(`${folder}${f}`), place = json("place.json"), { m, light = m, pictures = [] } = await o.make(), s = m.soup(), { corners, faces } = await lightShape(light.soup());
  const made = { id, name: o.name, building: o.building, by: "pablo-mano", at: m.at, source: o.source, license: "ODbL-1.0", ...(!o.simple && { near: true }), ...(o.partly && { partly: true }), replaces: o.replaces ?? [], notes: o.notes, corners, faces };
  const scene = json("scene.json"), outlines = outlinesOf(scene);
  if (!outlines.has(o.building)) outlines.set(o.building, []);
  made.replaces = made.replaces.filter((r) => outlines.has(r));
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  // Every close-up version takes 5 MB of a phone's memory for its shadow, so simple shapes go without one.
  const { full, small, faces: count, smallFaces } = o.simple ? { full: "", small: "", faces: 0, smallFaces: 0 } : await packNear(s, await sheetOf(pictures));
  if (!o.simple) { mkdirSync(`${folder}near`, { recursive: true }); writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small); }
  saveModel(folder, made);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, made, place.center)));
  const facts = json("facts.json"); facts[o.building] = { ...facts[o.building], name: facts[o.building]?.name ?? o.name };
  writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${o.name}: ${s.kind.length} triangles drawn, ${count} kept, ${Math.round(full.length / 1024)} KB, on a phone ${smallFaces} and ${Math.round(small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}, ${Math.round(JSON.stringify(made).length / 1024)} KB`);
}
return { model, ground, install, CENTER, KX, KY };
}
