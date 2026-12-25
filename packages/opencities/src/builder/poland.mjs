// Buildings measured from the air by Poland's survey office (GUGiK), which anyone may use for any purpose if they name the source.
// One file covers a county, such as Warsaw. Each building is a block with a flat top, at the middle height of the laser points on its roof.
import { inflateRawSync } from "node:zlib";
import { readHeights } from "./australia.mjs";
import { boxOf } from "./geo.mjs";
import { getBytes } from "./net.mjs";

/** Halls, silos and churches are far taller than their floors say. */
const HALL = /^(industrial|warehouse|silo|storage_tank|hangar|power|works|church|cathedral|chapel|stadium|sports_hall|sports_centre|train_station|transportation|theatre)$/;
/** Whether the floors on the map are a better guide than the laser's middle roof height. A tower on a wide base reads as low as the base, a garage drawn together with the tower beside it reads as high as the tower, and a building finished after the flight reads as its building site. */
export function doubtful(tags, m, flown = 2023) {
  if (Number(tags?.start_date?.match(/^\d{4}/)?.[0]) >= flown) return true;
  const said = parseFloat(tags?.["building:levels"]) * 3.3;
  if (!(said > 0) || Math.abs(said - m) <= 8) return false;
  return m < said * 0.75 || (m > said * 1.7 && !HALL.test(tags.building ?? ""));
}

/** The address that the survey office's own map gives for a county, by its official number. The first two digits are its province. */
const fileOf = (county) => `https://opendata.geoportal.gov.pl/InneDane/Budynki3D/LOD1/2024/${county.slice(0, 2)}/${county}.zip`;

/** Poland's own grid (EPSG:2180), in meters east and north, as [longitude, latitude]. A transverse Mercator around 19° east on the GRS 80 ellipsoid. */
export function fromGrid(east, north) {
  const F = 1 / 298.257222101, N = F / (2 - F), A = (6378137 / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64), K = 0.9993, deg = 180 / Math.PI;
  const x = (north + 5300000) / (K * A), y = (east - 500000) / (K * A);
  const back = [N / 2 - (2 * N ** 2) / 3 + (37 * N ** 3) / 96, N ** 2 / 48 + N ** 3 / 15, (17 * N ** 3) / 480], up = [2 * N - (2 * N ** 2) / 3 - 2 * N ** 3, (7 * N ** 2) / 3 - (8 * N ** 3) / 5, (56 * N ** 3) / 15];
  let u = x, v = y;
  back.forEach((b, i) => { const j = 2 * (i + 1); u -= b * Math.sin(j * x) * Math.cosh(j * y); v -= b * Math.cos(j * x) * Math.sinh(j * y); });
  const w = Math.asin(Math.sin(u) / Math.cosh(v));
  const lat = up.reduce((s, d, i) => s + d * Math.sin(2 * (i + 1) * w), w), lon = Math.atan2(Math.sinh(v), Math.cos(u));
  return [19 + lon * deg, lat * deg].map((d) => Math.round(d * 1e7) / 1e7);
}

/** Every building in one file: its height in meters above the lowest ground it touches, its outline, and the year of the laser scan. */
export function readBlocks(text) {
  const out = [];
  for (const [b] of text.matchAll(/<bldg:Building [\s\S]*?<\/bldg:Building>/g)) {
    const m = Number(b.match(/<bldg:measuredHeight[^>]*>([^<]+)</)?.[1]), year = Number(b.match(/name="aktZrodla">\s*<gen:value>(\d{4})/)?.[1]), list = b.match(/<gml:exterior>\s*<gml:LinearRing>\s*<gml:posList[^>]*>([^<]+)</)?.[1];
    if (!(m >= 2 && m <= 350) || !list) continue;
    // East, north and height, over and over. The first surface is the floor, and its last corner repeats the first.
    const n = list.trim().split(/\s+/).map(Number), ring = [];
    for (let i = 0; i + 5 < n.length; i += 3) ring.push(fromGrid(n[i], n[i + 1]));
    if (ring.length > 2) out.push({ m, ring, year });
  }
  return out;
}

/** The files in a zip, each with a way to unpack it. Unpacked, a county can be over a gigabyte, so its files are opened one at a time. */
export function filesIn(zip) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("The survey office's file isn't a zip file");
  const out = [];
  for (let i = zip.readUInt16LE(end + 10), at = zip.readUInt32LE(end + 16); i > 0; i--) {
    const how = zip.readUInt16LE(at + 10), size = zip.readUInt32LE(at + 20), long = zip.readUInt16LE(at + 28), head = zip.readUInt32LE(at + 42);
    const from = head + 30 + zip.readUInt16LE(head + 26) + zip.readUInt16LE(head + 28), piece = zip.subarray(from, from + size);
    out.push({ name: zip.toString("utf8", at + 46, at + 46 + long), read: () => (how ? inflateRawSync(piece) : piece) });
    at += 46 + long + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return out;
}

/** Every measured building of these counties that touches a box of [south, west, north, east]. */
export async function polandBlocks(counties, [s, w, n, e], say = () => {}) {
  const out = [];
  for (const county of counties) {
    say(`Reading buildings that Poland's survey office measured from the air, county ${county}...`);
    for (const { name, read } of filesIn(await getBytes(fileOf(county), { timeout: 900_000 }))) {
      if (!name.endsWith(".gml")) continue;
      for (const q of readBlocks(read().toString("utf8"))) { const b = boxOf(q.ring); if (b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s) out.push(q); }
    }
  }
  return out;
}

/** The other way around: [longitude, latitude] as meters east and north in Poland's own grid. */
export function toGrid(lon, lat) {
  const F = 1 / 298.257222101, N = F / (2 - F), A = (6378137 / (1 + N)) * (1 + N ** 2 / 4 + N ** 4 / 64), K = 0.9993, rad = Math.PI / 180, c = (2 * Math.sqrt(N)) / (1 + N);
  const sin = Math.sin(lat * rad), l = (lon - 19) * rad, t = Math.sinh(Math.atanh(sin) - c * Math.atanh(c * sin)), u = Math.atan2(t, Math.cos(l)), v = Math.atanh(Math.sin(l) / Math.hypot(1, t));
  const up = [N / 2 - (2 * N ** 2) / 3 + (5 * N ** 3) / 16, (13 * N ** 2) / 48 - (3 * N ** 3) / 5, (61 * N ** 3) / 240];
  const north = up.reduce((s, a, i) => s + a * Math.sin(2 * (i + 1) * u) * Math.cosh(2 * (i + 1) * v), u), east = up.reduce((s, a, i) => s + a * Math.cos(2 * (i + 1) * u) * Math.sinh(2 * (i + 1) * v), v);
  return [500000 + K * A * east, K * A * north - 5300000];
}

export const POLAND_GROUND = { name: "Główny Urząd Geodezji i Kartografii (GUGiK), Numeryczny Model Terenu (1 m)", license: "Free for any use, with the source named", url: "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-terenu-nmt/", used: "Ground heights" };
const TERRAIN = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF";

/** Reads the bare ground inside a box of [south, west, north, east], one height every 10 m, and returns a way to ask for it in meters above the sea. The answer is undefined where the survey has none, such as abroad, so the world's heights stay there. */
export async function polandGround([s, w, n, e], say = () => {}) {
  say("Reading bare ground heights from Poland's survey office...");
  // The service leaves whole sheets blank when one request covers many of them, so the map is read in pieces of 2 km. It also drops many requests, so each is tried often.
  const STEP = 10, SIDE = 200, WIDE = STEP * SIDE, corners = [[w, s], [e, s], [w, n], [e, n]].map(([x, y]) => toGrid(x, y)), edge = (k, pick, by) => Math.floor((pick(...corners.map((c) => c[k])) + by) / WIDE);
  const [i0, j0] = [0, 1].map((k) => edge(k, Math.min, -50)), [i1, j1] = [0, 1].map((k) => edge(k, Math.max, 50)), across = (i1 - i0 + 1) * SIDE, down = (j1 - j0 + 1) * SIDE, x0 = i0 * WIDE, y1 = (j1 + 1) * WIDE, up = new Float32Array(across * down).fill(NaN), queue = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) queue.push([i, j]);
  await Promise.all(Array.from({ length: 2 }, async () => {
    for (let q; (q = queue.pop()); ) {
      const [x, y] = q.map((v) => v * WIDE), piece = readHeights(await getBytes(`${TERRAIN}?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=DTM_PL-KRON86-NH_TIFF&FORMAT=image/tiff&SUBSET=x(${x},${x + WIDE})&SUBSET=y(${y},${y + WIDE})&SCALESIZE=x(${SIDE}),y(${SIDE})`, { timeout: 20_000, tries: 12 }));
      if (piece.width !== SIDE || piece.height !== SIDE) throw new Error("The ground heights came back in another size.");
      // Zero stands for no height.
      piece.up.forEach((v, k) => { if (v) up[((j1 - q[1]) * SIDE + Math.floor(k / SIDE)) * across + (q[0] - i0) * SIDE + (k % SIDE)] = v; });
    }
  }));
  return (lat, lon) => {
    const [x, y] = toGrid(lon, lat), a = (x - x0) / STEP - 0.5, b = (y1 - y) / STEP - 0.5, i = Math.floor(a), j = Math.floor(b);
    let z = 0, all = 0;
    // A single missing height is filled from the ones beside it.
    for (const [c, r] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) {
      const v = c >= 0 && r >= 0 && c < across && r < down ? up[r * across + c] : NaN, k = (1 - Math.abs(a - c)) * (1 - Math.abs(b - r));
      if (!Number.isNaN(v)) { z += v * k; all += k; }
    }
    return all > 0.01 ? z / all : undefined;
  };
}
