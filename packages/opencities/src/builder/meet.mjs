// Brings a map's own ground to its neighbors' where they meet, when a neighbor was made from coarser heights. Without this, a road drops several meters where the map changes.
import { existsSync, readFileSync } from "node:fs";
import { zeroOf } from "../engine/sea.mjs";
import { METERS } from "./geo.mjs";

const PLACES = new URL("../../../../places/", import.meta.url), json = (path) => JSON.parse(readFileSync(new URL(path, PLACES), "utf8"));
const soft = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** A map's own ground at any latitude and longitude, and how far inside its square that is, in meters. */
export function groundOfMap(place, { hills }) {
  const { half, across, steps } = hills, [lat0, lon0] = place.center, kx = METERS * Math.cos((lat0 * Math.PI) / 180), cell = (2 * half) / (across - 1), low = zeroOf(hills, place), up = new Float32Array(across * across);
  for (let i = 0, h = 0; i < up.length; i++) up[i] = low + (h += steps[i]) / 10;
  return (lat, lon) => {
    const x = (lon - lon0) * kx, y = (lat - lat0) * METERS, within = half - Math.max(Math.abs(x), Math.abs(y));
    if (within <= 0) return null;
    const c = (x + half) / cell, r = (half - y) / cell, i = Math.min(across - 2, Math.floor(c)), j = Math.min(across - 2, Math.floor(r)), u = c - i, v = r - j, at = (a, b) => up[b * across + a];
    return { up: (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v, within };
  };
}

/** Meters from a spot to a border, more than 0 inside it. `rings` are [lat, lon] lists. */
export function insideBy(rings, [lat0]) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), sides = rings.flatMap((ring) => ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return [p[1] * kx, p[0] * METERS, q[1] * kx, q[0] * METERS]; }));
  return (lat, lon) => {
    const x = lon * kx, y = lat * METERS;
    let near = Infinity, inside = false;
    for (const [a, b, c, d] of sides) {
      const dx = c - a, dy = d - b, t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
      near = Math.min(near, Math.hypot(a + dx * t - x, b + dy * t - y));
      if (b > y !== d > y && x < a + (dx * (y - b)) / dy) inside = !inside;
    }
    return inside ? near : -near;
  };
}

/** `ground` inside the border, turning into the neighbors' own ground over the last `ramp` meters before it, and staying theirs outside. */
export function meeting(ground, inside, neighbors, ramp = 500) {
  return (lat, lon) => {
    const own = ground(lat, lon);
    if (own === null || own === undefined) return own;
    const theirs = neighbors.map((n) => n(lat, lon)).filter(Boolean);
    if (!theirs.length) return own;
    const share = 1 - soft(inside(lat, lon) / ramp);
    if (!share) return own;
    // Near the edge of a neighbor's square its ground fades out, so there is no step where it ends.
    const weights = theirs.map((t) => soft(t.within / ramp)), sum = weights.reduce((a, b) => a + b, 0);
    return sum ? own + share * Math.min(1, sum) * (theirs.reduce((s, t, i) => s + t.up * weights[i], 0) / sum - own) : own;
  };
}

/** The same for a place in this repository, with those neighbors that are there. */
export function meetNeighbors(ground, id, neighbors) {
  if (!existsSync(new URL(`${id}/border.json`, PLACES))) return ground;
  const { rings } = json(`${id}/border.json`), maps = neighbors.filter((n) => existsSync(new URL(`${n}/scene.json`, PLACES))).map((n) => [json(`${n}/place.json`), json(`${n}/scene.json`)]).filter(([, s]) => s.hills);
  return meeting(ground, insideBy(rings, rings[0][0]), maps.map(([p, s]) => groundOfMap(p, s)));
}
