// The Park of the Cichociemni Paratroopers of the Home Army in Ursynów, drawn in code and put on the map: paths, the plaza, playgrounds, footbridges, benches and trees.
// ursynow-cichociemnych.json holds paths, playgrounds, benches and bins from OpenStreetMap, and trees measured from GUGiK's 2025 surface and terrain models. Beds, wooden seats and play equipment are traced from GUGiK's open aerial photo of April 2025.
// Run with: node site/scripts/art/ursynow-cichociemnych.mjs [park trees]. Everything follows the map's ground, so run it again after the ground changes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { lightShape, packNear, sheetOf } from "../../../packages/opencities/src/builder/detail.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { inRing, left, middle, park } from "./park.mjs";

const { PI, cos, sin, hypot, max, min, floor, atan2, round } = Math;
const folder = new URL("../../../places/pl/ursynow/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(f, "utf8")), D = read(new URL("ursynow-cichociemnych.json", import.meta.url)), P = park(folder);
const COMPACT = "stone #bdb5a6", ASPHALT = "stone #a3a19c", SLABS = "stone #b3aca0", EARTH = "stone #b09c7c", PLAZA = "stone #c3beb4", SAND = "stone #cdbd9c", RUBBER = "stone #a9adb1", PEBBLE = "stone #b8ad99", MULCH = "stone #8b6552", BED = "plain #75804a";
const WOOD = "paint #b98548", PALE = "paint #c9a878", BENCH = "paint #8f4f2c", STEEL = "metal #6f757a", DARK = "metal #34383a", ROCK = "stone #b3a894", LEAF = "plain #5f7a3c";
let seed = 23;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * chance();

// Spots read from three close-ups of the aerial photo, in pixels from their top left corners.
const spots = (x, y, s) => (...p) => p.map(([u, v]) => [x + u / s, y - v / s]);
const A = spots(335, -905, 14), B = spots(395, -855, 14), C = spots(440, -930, 11), W = spots(270, -790, 6);
/** A smooth closed outline through a few corners. */
const soft = (r, n = 4) => r.flatMap((b, i) => { const a = r.at(i - 1), c = r[(i + 1) % r.length], d = r[(i + 2) % r.length]; return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }); });
const along = (line, step) => { const out = []; let rest = 0; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = rest; d < l; d += step) out.push([a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l, atan2(b[1] - a[1], b[0] - a[0])]); rest = (((rest - l) % step) + step) % step; } return out; };
const curve = (l, n = 5) => l.slice(0, -1).flatMap((b, i) => { const a = l[max(0, i - 1)], c = l[i + 1], d = l[min(l.length - 1, i + 2)]; return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)); }); }).concat([l.at(-1)]);

const PLAZAS = [
  // The large plaza, up to the sand of the playground.
  soft(left(A([-20, 800], [60, 775], [160, 730], [250, 670], [330, 600], [365, 575], [450, 610], [580, 640], [660, 690], [700, 740], [720, 800], [740, 900], [800, 950], [850, 960], [850, 1010], [740, 1060], [620, 1085], [480, 1105], [350, 1085], [220, 1055], [190, 960], [90, 925], [-20, 885])), 3),
];
const SANDS = [soft(left(A([635, 690], [650, 560], [635, 490], [660, 420], [720, 360], [770, 400], [800, 520], [870, 520], [900, 470], [960, 405], [1010, 450], [1070, 470], [1080, 600], [1060, 640], [1050, 760], [1040, 860], [980, 940], [860, 990], [740, 975], [690, 850], [670, 750])), 3)];
/** The wooden seats, as [outline, height], in the photo's own places. */
const DROPS = [[A([376, 742], [390, 736], [402, 752], [412, 762], [400, 778], [376, 774]), 0.5], [A([660, 838], [688, 834], [697, 856], [690, 876], [676, 876], [672, 856]), 0.55], [A([992, 520], [1012, 516], [1018, 530], [1008, 550], [994, 548]), 0.45], [A([1026, 530], [1044, 530], [1047, 556], [1032, 562], [1024, 552], [1034, 545]), 0.45], [A([992, 572], [1014, 570], [1020, 592], [1008, 616], [988, 612], [996, 592]), 0.55],
  [B([458, 840], [476, 828], [496, 832], [496, 850], [480, 870], [460, 866]), 0.5], [B([512, 868], [526, 866], [534, 876], [543, 882], [538, 896], [518, 894]), 0.45], [B([544, 846], [568, 840], [582, 858], [578, 886], [558, 888], [556, 866]), 0.5],
  [C([504, 742], [522, 726], [540, 730], [538, 752], [516, 762]), 0.45], [C([556, 754], [580, 748], [594, 758], [588, 778], [566, 776]), 0.45], [C([446, 714], [462, 708], [470, 722], [456, 736]), 0.4], [C([4, 740], [18, 738], [26, 756], [14, 766], [6, 760]), 0.45]];
const STUMPS = [...A([399, 715], [435, 732], [455, 792], [619, 867], [681, 921]), ...C([497, 707], [66, 768], [2, 778], [189, 502], [212, 502], [257, 521], [269, 524], [287, 529], [328, 530])];
const BEDS = [[MULCH, soft(left(A([315, 187], [340, 195], [350, 260], [345, 330], [335, 382], [312, 360], [283, 300], [280, 250])))], [MULCH, soft(left(B([655, 800], [690, 755], [735, 737], [762, 760], [755, 800], [715, 858], [670, 862])))], [BED, soft(left(B([680, 925], [740, 870], [790, 790], [825, 725], [845, 750], [835, 810], [780, 880], [720, 915])))], [MULCH, soft(left(A([1075, 620], [1160, 640], [1230, 700], [1190, 770], [1120, 850], [1060, 940], [1036, 920], [1080, 800])))], [BED, soft(left(W([480, 1170], [560, 1165], [650, 1190], [755, 1215], [750, 1255], [660, 1240], [560, 1210], [485, 1205])))], [BED, soft(left(W([360, 1085], [400, 1095], [440, 1140], [435, 1165], [400, 1145], [365, 1115])))],
  // Plants on both sides of the dry stream.
  [BED, soft(left(C([250, 375], [245, 340], [290, 255], [318, 260], [305, 320], [275, 370])))], [BED, soft(left(C([318, 290], [325, 370], [365, 440], [372, 505], [335, 510], [300, 450], [295, 390])))], [BED, soft(left(C([180, 480], [190, 400], [225, 365], [232, 420], [228, 480])))], [BED, soft(left(C([225, 560], [300, 560], [290, 610], [200, 660], [60, 710], [20, 690], [130, 640])))], [MULCH, soft(left(C([300, 620], [350, 590], [385, 620], [370, 670], [290, 700], [235, 690])))]];
/** Raised beds with wooden seats around them: the outline, and whether trees stand in it. */
const RAISED = [soft(left(A([75, 820], [100, 800], [160, 796], [215, 802], [247, 850], [238, 910], [212, 932], [175, 905], [120, 870])), 4), soft(left(A([462, 665], [520, 645], [600, 655], [665, 690], [690, 730], [685, 780], [640, 800], [560, 796], [495, 760], [465, 715])), 4)];
const SANDPIT = soft(left(B([336, 825], [385, 788], [408, 790], [430, 850], [430, 874], [370, 868], [336, 850])), 4), STREAM = [curve(C([350, -20], [332, 60], [335, 150], [335, 215], [290, 260], [245, 320], [235, 390], [235, 485], [215, 555], [170, 600], [90, 630], [0, 655], [-60, 690], [-120, 740])), curve(B([1250, 770], [1200, 820], [1150, 920], [1080, 1030], [1060, 1110]))];
const LAMPS = [...A([632, 100], [1130, 168], [1228, 365], [404, 590], [425, 945], [830, 1000], [1064, 1046], [222, 815], [592, 790], [1030, 700]), ...B([588, 710], [616, 932], [930, 1000], [1040, 775], [1160, 545]), ...C([200, 150], [112, 340], [635, 706], [806, 800], [940, 888], [1110, 975], [455, 575])];

const WIDE = { asphalt: 3.2, compacted: 3.4, fine_gravel: 3.2, paving_stones: 2.4, wood: 3.2 };
const EXACT = { 1248299874: 3, 1248299877: 4, 690063592: 3, 1248299879: 4.6, 1248299873: 4, 1248299871: 2.6, 1255414780: 4, 690063588: 1.4, 690063590: 1.2, 1248299875: 3.4, 1248299876: 4, 690066030: 4, 1248299872: 2.4, 657637354: 2, 264729392: 1.6, 899225015: 1.4, 1178646566: 3 };
/** The parts of a small path that stay off the hill's own finer ground, which kazurka.mjs makes. */
const off = (l) => { const out = [[]]; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]))); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const p = [a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]; if (D.fine.some((r) => inRing(p, r))) { if (out.at(-1).length) out.push([]); } else if (j === 0 || j === n || !out.at(-1).length || j % 4 === 0) out.at(-1).push(p); } } return out.filter((q) => q.length > 1); };
const PATHS = D.paths.map((p) => ({ ...p, p: p.k === "steps" || p.bridge ? p.p : curve(p.p, 4), w: EXACT[p.id] ?? WIDE[p.s] ?? 1.1, name: p.s === "asphalt" ? ASPHALT : /compacted|gravel/.test(p.s) ? COMPACT : p.s === "paving_stones" ? SLABS : EARTH })).flatMap((p) => (p.w >= 2.4 || p.bridge ? [p] : off(p.p).map((l) => ({ ...p, p: l }))));
const nearest = (p) => { let best = [Infinity]; for (const { p: l } of PATHS) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), q = [a[0] + dx * t, a[1] + dy * t], d = hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, q]; } return best; };

function boulder(m, [x, n], r, high, name = ROCK) {
  const k = 7, turn = chance() * PI, flat = between(0.65, 1), rough = Array.from({ length: k }, () => between(0.8, 1.15)), y = m.low(x, n);
  m.s.skin(name, [[1, -0.2], [1.02, 0.25], [0.8, 0.7], [0.42, 1]].map(([w, h]) => rough.map((q, i) => { const t = (i / k) * 2 * PI, u = r * w * q * cos(t), v = r * w * q * flat * sin(t); return [x + u * cos(turn) - v * sin(turn), y + h * high, -(n + u * sin(turn) + v * cos(turn))]; })));
}
/** A small plant: a low uneven cone. */
const plant = (m, [x, n], r, high) => { const y = m.low(x, n); m.k.turned(LEAF, x, n, [[r * 0.7, y - 0.05], [r, y + high * 0.45], [r * 0.6, y + high * 0.85], [0.01, y + high]], 5); };
const box = (r) => [0, 1].map((j) => [min(...r.map((p) => p[j])), max(...r.map((p) => p[j]))]);
const fill = (r, apart, put) => { const [[x0, x1], [y0, y1]] = box(r); for (let x = x0; x < x1; x += apart) for (let y = y0; y < y1; y += apart) { const p = [x + between(0, apart * 0.7), y + between(0, apart * 0.7)]; if (inRing(p, r)) put(p); } };
/** Points `d` meters inside an outline, each moved toward the outline's middle line. */
const inner = (r, d) => r.map((p, i) => { const a = r.at(i - 1), b = r[(i + 1) % r.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d]; });
/** A band between two outlines, with an upright side on both. */
function rim(m, name, r, wide, high) {
  const q = inner(r, wide), y = max(...r.map((p) => m.low(...p))) + high, at = (p, h) => [p[0], h, -p[1]];
  r.forEach((a, i) => { const j = (i + 1) % r.length, b = r[j], [c, d] = [q[i], q[j]], ya = m.low(...a) - 0.2; m.s.quad(name, at(a, ya), at(b, ya), at(b, y), at(a, y)); m.s.quad(name, at(a, y), at(b, y), at(d, y), at(c, y)); m.s.quad(name, at(d, ya), at(c, ya), at(c, y), at(d, y)); });
  return [q, y];
}

function draw(m) {
  const { k, s } = m, at = (p, h) => [p[0], m.low(...p) + h, -p[1]];
  // Layers on the ground lie a centimeter apart, so nobody sinks in.
  for (const [name, r] of BEDS) m.drape(name, r, 0.03);
  for (const l of STREAM) m.strip(PEBBLE, l, 2, 0.034);
  const order = [...PATHS].sort((a, b) => a.w - b.w); order.forEach((p, i) => { if (!p.bridge && p.k !== "steps") m.strip(p.name, p.p, p.w, 0.04 + (i / order.length) * 0.012); });
  for (const r of SANDS) m.drape(SAND, r, 0.056); for (const r of PLAZAS) m.drape(PLAZA, r, 0.075);
  // Where the paths meet by the small playground, one smooth slab closes the gap between them.
  { const r = [[434.8, -926], [438.8, -925], [438.8, -922], [434.8, -922.6]], y = max(...r.map((p) => m.low(...p))); m.block("stone #bcb4a5", r, y - 0.3, y + 0.08); }
  for (const a of D.areas) { const r = left(a.p.slice(0, -1)); if (a.id === 1255414784) m.drape(SAND, r, 0.056); if (a.id === 1255414782) m.drape(RUBBER, r, 0.06); if (a.id === 1335183601) m.drape(SAND, r, 0.05); if (a.k === "flowerbed") fill(r, 0.8, (p) => plant(m, p, between(0.2, 0.35), between(0.3, 0.55))); if (a.k === "hedge") m.wall(LEAF, a.p, 1.4, 1.5); }

  // Plants in the beds.
  for (const [name, r] of BEDS) fill(r, name === MULCH ? 1.5 : 1.05, (p) => plant(m, p, between(0.2, 0.42), between(0.25, 0.7)));
  // The dry stream has boulders along both banks.
  for (const l of STREAM) for (const [x, y, t] of along(l, 1.5)) for (const v of [-1, 1]) if (chance() < 0.6) boulder(m, [x - sin(t) * v * between(0.9, 1.4), y + cos(t) * v * between(0.9, 1.4)], between(0.18, 0.5), between(0.15, 0.4));

  // Raised beds with a wooden seat all around.
  for (const r of RAISED) { const [q, y] = rim(m, WOOD, r, 0.6, 0.45); k.lid(MULCH, q, y - 0.1); fill(q, 1.4, (p) => { k.turned(LEAF, p[0], p[1], [[0.25, y - 0.12], [0.35, y + 0.15], [0.01, y + 0.45]], 5); }); }
  { const [q, y] = rim(m, WOOD, SANDPIT, 0.5, 0.4); k.lid(SAND, q, y - 0.25); }
  // The long wooden steps along the plaza's north side and between plaza and sand.
  const tiers = (line, n, deep, side) => { const l = curve(line, 4); for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]), o = [(-(b[1] - a[1]) / d) * side, ((b[0] - a[0]) / d) * side]; for (let j = 0; j < n; j++) { const q = (p, e) => [p[0] + o[0] * e, p[1] + o[1] * e]; m.block(j % 2 ? PALE : WOOD, [q(a, j * deep), q(b, j * deep), q(b, n * deep), q(a, n * deep)], m.low(...a) - 0.3, m.low(...a) + 0.42 * (j + 1)); } } };
  tiers(A([335, 612], [400, 638], [470, 650], [560, 662], [650, 705]), 3, 0.8, 1);
  { const slope = left(A([735, 780], [775, 790], [822, 850], [828, 915], [790, 945], [748, 915], [738, 850])), y = m.low(...middle(slope)); m.block(PALE, slope, y - 0.3, y + 0.42); for (let i = 0; i < 4; i++) { const [a, b] = A([746 + i * 20, 800 + i * 12], [752 + i * 20, 920]); s.bar(WOOD, [a[0], y + 0.46, -a[1]], [b[0], y + 0.46, -b[1]], 0.5, 0.08); } }

  // Seats shaped like drops, and round stumps between them.
  for (const [r, h] of DROPS) { const q = soft(left(r), 4), y = m.low(...middle(q)); m.block(WOOD, q, y - 0.15, y + h, PALE); for (const e of [0.35, 0.7]) k.ledge?.(WOOD, q, [[0.02, y + h * e], [0.05, y + h * e + 0.03], [0.02, y + h * e + 0.06]]); }
  for (const [x, n] of STUMPS) { const y = m.low(x, n); k.turned(WOOD, x, n, [[0.6, y - 0.1], [0.62, y + 0.4], [0.55, y + 0.45]], 14); }

  // Footbridges of planks.
  for (const p of PATHS) if (p.bridge) { const l = curve(p.p, 3), w = p.id === 1248299881 ? 3 : p.w; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]), o = [((b[1] - a[1]) / d) * w / 2, (-(b[0] - a[0]) / d) * w / 2], ya = m.low(...a) + 0.12, yb = m.low(...b) + 0.12, e = (q, v, y) => [q[0] + o[0] * v, y, -(q[1] + o[1] * v)]; s.quad(PALE, e(a, -1, ya), e(a, 1, ya), e(b, 1, yb), e(b, -1, yb)); for (const v of [-1, 1]) s.bar(WOOD, e(a, v, ya), e(b, v, yb), 0.14, 0.2); for (const [x, y, t] of along([a, b], 0.6)) { const c = [cos(t + PI / 2) * w / 2, sin(t + PI / 2) * w / 2], h = m.low(x, y) + 0.125; s.bar("paint #a98a5c", [x - c[0], h, -(y - c[1])], [x + c[0], h, -(y + c[1])], 0.03, 0.02); } } }
  // Steps down from the street.
  for (const p of PATHS) if (p.k === "steps") { const [a, b] = [p.p[0], p.p.at(-1)], d = hypot(b[0] - a[0], b[1] - a[1]), n = max(3, round(d / 0.4)), ya = m.low(...a), yb = m.low(...b); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, q = (t, v) => [a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / d) * v, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / d) * v]; m.block(SLABS, [q(t0, -1.2), q(t1, -1.2), q(t1, 1.2), q(t0, 1.2)], min(ya, yb) - 0.4, max(ya + (yb - ya) * t0, ya + (yb - ya) * t1) + 0.06); } }

  // The round outdoor gym on its ring of paving.
  { const [[x, n]] = B([946, 344]), ring = (r) => Array.from({ length: 28 }, (_, i) => [x + r * cos((i / 28) * 2 * PI), n + r * sin((i / 28) * 2 * PI)]); const o = ring(6.9), q = ring(3.6); o.forEach((a, i) => { const j = (i + 1) % 28; m.drape("stone #b5a596", [a, o[j], q[j], q[i]], 0.05); }); for (let i = 0; i < 9; i++) { const t = (i / 9) * 2 * PI + 0.3, p = [x + 5.2 * cos(t), n + 5.2 * sin(t)], e = [cos(t + PI / 2), sin(t + PI / 2)], g = (u, h) => { const c = [p[0] + e[0] * u, p[1] + e[1] * u]; return [c[0], m.low(...p) + h, -c[1]]; }, name = i % 2 ? "metal #d9a32c" : "metal #b3372b"; s.bar(name, g(0, 0), g(0, 1.7), 0.12); s.bar(name, g(-0.6, 1.35), g(0.6, 1.35), 0.06); s.bar(DARK, g(-0.55, 0.3), g(0.55, 0.3), 0.18, 0.06); for (const v of [-0.55, 0.55]) s.bar(name, g(v, 0.3), g(v, 1.35), 0.05); } }

  // Climbing frames, as the photo shows them from above: steel tubes over the rubber, ropes and beams over the sand.
  const frame = (r, h, bars, name = STEEL) => { r.forEach((a, i) => { const b = r[(i + 1) % r.length]; s.bar(name, at(a, -0.1), at(a, h), 0.1); s.bar(name, at(a, h), at(b, h), 0.08); }); for (let i = 1; i < bars; i++) { const t = i / bars, q = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; s.bar(name, at(q(r[0], r[1]), h), at(q(r[3], r[2]), h), 0.06); } };
  frame(B([428, 745], [452, 690], [520, 676], [565, 748]), 2.5, 9); frame(B([521, 800], [572, 765], [580, 775], [532, 812]), 2.2, 3); frame(B([272, 990], [285, 902], [340, 945], [330, 1010]), 2, 6, WOOD); frame(B([340, 1008], [395, 935], [402, 950], [352, 1015]), 1.6, 5, WOOD);
  frame(A([843, 830], [880, 780], [912, 830], [868, 882]), 2.4, 6, WOOD); frame(A([850, 925], [930, 865], [975, 845], [985, 885]), 1.8, 7, WOOD); frame(A([950, 460], [1000, 440], [1010, 490], [960, 495]), 2.4, 6); frame(A([645, 590], [660, 590], [700, 625], [680, 658]), 1.4, 4, WOOD);
  { const [[x, n]] = A([950, 570]), y = m.low(x, n), hoop = (r, h) => Array.from({ length: 9 }, (_, i) => [x + r * cos((i / 9) * 2 * PI), y + h, -(n + r * sin((i / 9) * 2 * PI))]); s.bar(DARK, [x, y, -n], [x, y + 3.2, -n], 0.12); for (const [r, h] of [[1.6, 0.5], [1.15, 1.4], [0.6, 2.4]]) { const q = hoop(r, h); q.forEach((a, i) => { s.bar("paint #3f5c86", a, q[(i + 1) % 9], 0.04); s.bar("paint #3f5c86", a, [x, y + 3.1, -n], 0.03); }); } }
  // The white shell to climb on in the middle of the plaza.
  { const [[x, n]] = A([486, 982]), y = m.low(x, n), t = -0.35; s.skin("concrete #d8d6cf", [[1, -0.1], [0.96, 0.35], [0.75, 0.75], [0.4, 1]].map(([r, h]) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, u = 2.8 * r * cos(a), v = 1.45 * r * sin(a); return [x + u * cos(t) - v * sin(t), y + h, -(n + u * sin(t) + v * cos(t))]; }))); }
  // Logs piled up to climb over, beside the path.
  for (const [a, b] of [[[1200, 458], [1212, 418]], [[1218, 446], [1262, 466]], [[1235, 430], [1275, 405]], [[1225, 470], [1240, 520]], [[1262, 480], [1275, 540]]]) { const [p, q] = A(a, b); s.bar(WOOD, at(p, 0.25), at(q, between(0.3, 0.9)), 0.36); }

  // Benches look toward the nearest path.
  for (const [x, n] of D.benches) {
    const [, q] = nearest([x, n]), t = atan2(q[1] - n, q[0] - x), f = [cos(t), sin(t)], r = [-f[1], f[0]], y = m.low(x, n), g = (u, d, h) => [x + r[0] * u + f[0] * d, y + h, -(n + r[1] * u + f[1] * d)];
    for (const d of [-0.1, 0.08, 0.26]) s.bar(BENCH, g(-0.95, d, 0.44), g(0.95, d, 0.44), 0.15, 0.04); for (const h of [0.62, 0.8]) s.bar(BENCH, g(-0.95, -0.24, h), g(0.95, -0.24, h), 0.03, 0.13);
    for (const u of [-0.7, 0.7]) { s.bar(DARK, g(u, -0.14, 0), g(u, -0.28, 0.88), 0.06); s.bar(DARK, g(u, 0.26, 0), g(u, 0.26, 0.44), 0.06); }
  }
  for (const [x, n] of D.bins) { const y = m.low(x, n); k.turned(DARK, x, n, [[0.24, y], [0.24, y + 0.85], [0.27, y + 0.9], [0.2, y + 0.98]], 10); }
  for (const [x, n] of D.racks) for (let i = -2; i <= 2; i++) { const g = (u, h) => at([x + i * 0.9 + u * 0.25, n + u * 0.7], h); s.bar(STEEL, g(-0.5, 0), g(-0.5, 0.8), 0.06); s.bar(STEEL, g(0.5, 0), g(0.5, 0.8), 0.06); s.bar(STEEL, g(-0.5, 0.8), g(0.5, 0.8), 0.06); }
  for (const p of LAMPS) { s.bar(DARK, at(p, 0), at(p, 4.6), 0.11); const y = m.low(...p); k.turned(DARK, p[0], p[1], [[0.12, y + 4.55], [0.3, y + 4.62], [0.28, y + 4.7]], 10); k.turned("lamp #fff1cf", p[0], p[1], [[0.22, y + 4.5], [0.22, y + 4.6]], 10); }
}
/** What is seen from far away: the paved places and the wider paths, about a meter above the map's own ground, because the light shape is simplified by up to 0.6 m. */
function far(m) {
  for (const p of PATHS) if (p.w >= 2.4 && !p.bridge && p.k !== "steps") m.strip("plain #bdb6a8", p.p.filter((_, i, l) => i === l.length - 1 || i % 4 === 0), p.w, 0.8);
  for (const r of [...PLAZAS, ...SANDS]) m.drape("plain #c5bfb3", r.filter((_, i) => i % 2 === 0), 0.95);
  for (const a of D.areas) if (a.k === "playground" && a.id !== 1255414779) m.drape(a.id === 1255414782 ? "plain #a9adb1" : "plain #cdbd9c", left(a.p.slice(0, -1)), 0.95);
}

const chosen = process.argv.slice(2), wanted = (id) => !chosen.length || chosen.includes(id), json = (f) => read(`${folder}${f}`);
if (wanted("park")) {
  const id = "ursynow-cichociemnych", building = "w96463165", name = "Park im. Cichociemnych Spadochroniarzy AK", spot = [440, -935], m = P.model(spot), light = P.model(spot);
  draw(m); far(light);
  const s = m.soup(), { corners, faces } = await lightShape(light.soup()), place = json("place.json"), scene = json("scene.json"), outlines = outlinesOf(scene); if (!outlines.has(building)) outlines.set(building, []);
  const made = { id, name, building, by: "pablo-mano", at: m.at, source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/ursynow-cichociemnych.mjs", license: "ODbL-1.0", near: true, partly: true, replaces: [], notes: "Paths, playgrounds, benches and bins are from OpenStreetMap in December 2026. The plaza, beds, wooden seats, lamps, dry stream and play equipment are traced from GUGiK's open aerial photo of April 2025, which also gives the widths of paths. Heights of seats, frames and lamps are estimated. The bike tracks on the hill are not part of this model.", corners, faces };
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines }); if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: count, smallFaces } = await packNear(s, await sheetOf([]));
  mkdirSync(`${folder}near`, { recursive: true }); writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small); saveModel(folder, made);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, made, place.center)));
  const facts = json("facts.json"); facts[building] = { ...facts[building], name };
  writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${name}: ${s.kind.length} triangles drawn, ${count} kept, ${round(full.length / 1024)} KB, on a phone ${smallFaces} and ${round(small.length / 1024)} KB, light shape ${round(JSON.stringify(made).length / 1024)} KB`);
}
// The park's real trees, each as tall as the scan says, in place of the ones the map had put there by chance. Those on the hill belong to kazurka.mjs.
if (wanted("trees") && D.trees[0]?.length === 3) {
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [];
  const real = D.trees.flatMap(([x, y, h]) => [round(x * 2), round(y * 2), round(h * 10)]), own = new Set(D.trees.map((_, i) => real.slice(i * 3, i * 3 + 3).join()));
  // Rounding can move a tree just over the edge, so a second run looks for the park's own trees too.
  for (let i = 0; i < list.length; i += 3) { const p = [list[i] / 2, list[i + 1] / 2]; if (!own.has(list.slice(i, i + 3).join()) && (!inRing(p, D.park) || inRing(p, D.hill))) kept.push(list[i], list[i + 1], list[i + 2]); }
  writeFileSync(file, Buffer.from(Int16Array.from([...real, ...kept]).buffer));
  console.log(`Trees: ${real.length / 3} in the park, ${kept.length / 3} elsewhere, ${list.length / 3 - kept.length / 3} replaced`);
}
