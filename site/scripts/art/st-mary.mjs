// St. Mary's Basilica in Kraków: two unequal brick towers, a tall nave and choir, aisles, chapels and a Baroque porch.
// Walls and roofs follow GUGiK's open LoD2 model and laser grid (NMPT, 0.5 m). The rows of tower windows, the ledges and the stages of both helmets were measured in openly licensed photos, whose viewpoints were worked out from corners known from that model. The rest is drawn by eye from photos.
// In meters: x runs along the church from the towers to the choir, y to its left (about north), and heights count from the square.
//   node site/scripts/art/st-mary.mjs st-mary.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { gothic, ngon, sides, square } from "./gothic.mjs";

const { PI, cos, sin, max, min, abs, hypot } = Math, TURN = -2.12, START = [567187.8, 244244.3], MID = 35;
if (process.argv[2] === "--at") { const a = (TURN * PI) / 180, [lon, lat] = fromGrid(START[0] + MID * cos(a), START[1] + MID * sin(a)); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const BRICK = "brick #8c5d49", OCTAGON = "brick #a9634b", LOWER = "brick #7d5342", STONE = "stone #ded5c3", PLASTER = "paint #d3c8b2", SLATE = "slate #4a494b", LEAD = "lead #8f9596", DARK = "lead #33373a", SHINGLE = "lead #b3ac9d", SPIKE = "lead #a7a9a7", GREEN = "copper #6d9a87", RAIL = "copper #7fa594", GOLD = "gold #c29a45", BLACK = "paint #23262a", GLASS = "glass #39444c", CREAM = "paint #cdbb9b", SAND = "ashlar #d6c9ab", WOOD = "paint #4a3226";
const g = gothic(), { s, xyz } = g, LOW = -1.2;
/** A spot given in Poland's grid, minus 567100 and 244200, as the data has it. */
const L = (e, n) => { const a = (-TURN * PI) / 180, x = e - 87.8, y = n - 44.3; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; };

// The two towers. `rows` lists the center windows as [sill, tip], and `ledges` the stone lines between the floors.
const SOUTH = [0.25, -7.8], NORTH = [-0.25, 7.45];
function shaft(c, h, top, ledges, rows, niche) {
  const plan = square(c, h), low = (i) => (i === 1 ? 18 : i === (c === SOUTH ? 2 : 0) ? 26 : 0);
  for (const [i, f] of sides(plan).entries()) {
    const holes = [];
    for (const [j, [y0, y1]] of rows.entries()) {
      if (y0 < low(i)) continue;
      holes.push(g.hole(f, { u: 0, w: 1.75, y0, y1 }, 0.3, (o, d) => {
        // A splayed stone frame leads in to a narrower window. The upper ones are closed with wooden shutters.
        const q = { ...o, w: 1.15, y0: o.y0 + 0.25, y1: o.y1 - 0.55, rise: 1.05 }; g.frame(STONE, f, q, 0.32, 0.02 + d, { teeth: 0, sill: 0 });
        s.quad(STONE, f.at(-0.88, y0, d), f.at(0.88, y0, d), f.at(0.88, y1, d - 0.02), f.at(-0.88, y1, d - 0.02));
        if (j < rows.length - 2) g.glazing(f, q, d + 0.02, { lights: 2, cross: 0.9, thick: 0.1 }); else { g.face(WOOD, f, g.arched(0, q.w, q.y0, q.y1, q.rise), d + 0.02); for (const v of [-0.2, 0.2]) g.pane("metal #2c2622", f, v - 0.02, v + 0.02, q.y0, q.y1 - 0.9, d + 0.03); }
      }));
      const kind = niche(j); if (!kind) continue;
      for (const u of [-2.45, 2.45]) holes.push(g.hole(f, { u, w: 0.98, y0: y0 + 0.05, y1: y1 - 0.15, rise: 0.85 }, 0.16, (o, d) => { if (kind === "tracery") g.glazing(f, o, d, { glass: "stone #a9a396", bar: STONE, lights: 2, cross: 0 }); else g.face(kind, f, g.arched(u, o.w, o.y0, o.y1, o.rise), d); }));
    }
    // Small windows in the plain lower floors of the front.
    if (i === 3) for (const [u, y0, y1, w] of c === NORTH ? [[-1.5, 11, 13, 0.8], [1.6, 11, 13, 0.8], [0.1, 6.4, 9.2, 1.15]] : [[-1.55, 10.7, 13.4, 0.9], [1.7, 10.7, 13.4, 0.9], [0.2, 6.9, 8.8, 1], [0.2, 2.6, 4.8, 0.8]]) holes.push(g.hole(f, { u, w, y0, y1, rise: w * 0.7 }, 0.3, (o, d) => { g.glazing(f, o, d, { lights: w > 1 ? 2 : 1, cross: 0.6, ring: false }); g.block(STONE, f, u - w / 2 - 0.4, u + w / 2 + 0.4, y0 - 0.35, y0, 0, 0.1); for (const e of [-1, 1]) g.block(STONE, f, u + e * (w / 2 + 0.2) - 0.2, u + e * (w / 2 + 0.2) + 0.2, y0 + (y1 - y0) * 0.5, y0 + (y1 - y0) * 0.5 + 0.35, 0, 0.05); }));
    g.wall(BRICK, f, -f.long / 2, f.long / 2, LOW, top, 0, holes);
    for (const [y0, y1] of rows) if (y0 >= low(i)) g.frame(STONE, f, { u: 0, w: 1.75, y0, y1, rise: 1.57 }, 0.16, 0.05, { teeth: 0.24 });
    // The holes that the scaffolds left in the brick.
    for (const y of [4, 7.6, 13.9, 17.9, 23, 28, 33.4, 36.7, 43]) for (const u of [-4, -1.5, 1.5, 4]) if (y > low(i) && y < top - 0.8 && !(abs(u) < 2 && rows.some(([a, b]) => y > a - 0.5 && y < b + 0.6))) g.pane("paint #57342a", f, u + (y % 1) - 0.1, u + (y % 1) + 0.1, y, y + 0.17, 0.012);
  }
  for (const y of ledges) g.ledge(STONE, plan, [[0, y - 0.22], [0.2, y - 0.06], [0.2, y + 0.02], [0, y + 0.16]]);
  g.ledge(LOWER, plan, [[0.22, LOW], [0.22, 1.5], [0, 1.75]]);
}
shaft(SOUTH, 5.05, 45, [15.75, 20.8, 25.7, 31, 37.7], [[16.1, 19.3], [21.15, 24.6], [26.05, 30], [31.4, 35.1], [38, 41.7]], (j) => (j === 4 ? "brick #835544" : PLASTER));
shaft(NORTH, 4.9, 43.9, [15.75, 20.4, 25.7, 30.9, 36.05, 40.9], [[16.1, 19.2], [20.8, 24.2], [26.1, 29.5], [31.25, 34.9], [36.4, 39.9], [41.2, 44.7]].slice(0, 5), (j) => (j === 0 ? "tracery" : j === 4 ? "brick #835544" : PLASTER));

// The taller tower turns into an octagon above stone shoulders.
{
  const c = NORTH, h = 4.9, A = 4.42, oct = ngon(c, A, 8, 0), at = (x, y, z) => xyz([c[0] + x, c[1] + y], z), turnBy = (q, [x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][q], t = A * Math.tan(PI / 8);
  for (let q = 0; q < 4; q++) {
    const p = (x, y, z) => at(...turnBy(q, [x, y]), z), f = sides(square(c, h))[(q + 1) % 4];
    // The brick front rises to the octagon between two shoulders, with one more window in it.
    g.wall(BRICK, f, -t - 0.35, t + 0.35, 43.9, 45.75, 0, []); s.quad(STONE, p(h, -t - 0.35, 45.75), p(h, t + 0.35, 45.75), p(A, t, 46.1), p(A, -t, 46.1));
    for (const e of [-1, 1]) { const v = [p(h, e * (t + 0.35), 43.9), p(h, e * (t + 0.35), 45.75), p(A, e * t, 46.1), p(A, e * t, 43.9)]; if (e < 0) v.reverse(); s.quad(BRICK, ...v); }
    // A shoulder: a stone roof over the corner of the square, with a steep gable to each side.
    const a = p(h + 0.12, t + 0.35, 43.8), b = p(h + 0.12, h + 0.12, 43.8), d = p(t + 0.35, h + 0.12, 43.8), top = p((A + t) / 2, (A + t) / 2, 45.5), g1 = p(h + 0.05, (h + t) / 2 + 0.2, 44.5), g2 = p((h + t) / 2 + 0.2, h + 0.05, 44.5);
    s.tri(STONE, a, b, g1); s.tri(STONE, b, d, g2); s.tri(STONE, b, top, g1); s.tri(STONE, b, g2, top); s.tri(STONE, g1, top, a); s.tri(STONE, d, top, g2); s.tri(STONE, a, top, p(A, t, 43.9)); s.tri(STONE, d, p(t, A, 43.9), top);
    // The seventh window stands in the front itself.
    const o = { u: 0, w: 1.75, y0: 41.2, y1: 44.7, rise: 1.57 }; g.frame(STONE, f, o, 0.2, 0.06); g.face(STONE, f, g.arched(0, 1.75, 41.2, 44.7, 1.57), 0.025); g.face(WOOD, f, g.arched(0, 1.12, 41.45, 44.15, 1), 0.045);
  }
  for (const [i, f] of sides(oct).entries()) {
    const holes = [[46.75, 49.1], [49.65, 52.35]].map(([y0, y1]) => g.hole(f, { u: 0, w: 0.72, y0, y1, rise: 0.75 }, 0.3, (o, d) => g.glazing(f, o, d, { lights: 1, cross: 0.55 })));
    g.wall(OCTAGON, f, -f.long / 2, f.long / 2, 43.5, 53, 0, i % 2 ? [] : holes);
    // One tall stone frame holds both windows. On the slanted sides it is a blind niche.
    const o = { u: 0, w: 0.76, y0: 46.6, y1: 52.45, rise: 0.8 }; g.frame(STONE, f, o, 0.3, 0.06, { teeth: 0.2 }); if (i % 2) g.face("stone #c4bba9", f, g.arched(0, 0.76, 46.6, 52.45, 0.8), 0.02); else g.block(STONE, f, -0.4, 0.4, 49.12, 49.62, -0.2, 0.05);
    for (const e of [-1, 1]) g.quoins(STONE, f, e, 46.1, 52.9, 0.06, [0.52, 0.28], 0.46);
  }
  g.ledge(STONE, oct, [[0, 45.95], [0.25, 46.05], [0, 46.3]]); g.ledge(STONE, oct, [[0, 52.75], [0.22, 53]]);

  // The gallery of the trumpeter: a dark skirt, then a star of eight small bays in two floors with wooden lace under them.
  g.lathe(DARK, c, 8, [[4.6, 52.95], [5.05, 53.05], [5.05, 53.2], [3.75, 54.6], [3.75, 55.3]], 0, false);
  const star = (R, y) => Array.from({ length: 16 }, (_, i) => { const a = (i * PI) / 8, r = i % 2 ? R * 0.765 : R; return xyz([c[0] + r * cos(a), c[1] + r * sin(a)], y); });
  s.skin(DARK, [star(3.6, 54.4), star(4.75, 55.25)], { cap: false }); s.skin("lead #7a8080", [star(4.75, 55.25), star(4.75, 56.85)], { cap: false }); s.skin(DARK, [star(4.75, 56.8), star(4.98, 56.85), star(4.98, 57), star(4.62, 57.05)], { cap: false }); s.skin(LEAD, [star(4.62, 57), star(4.62, 58.3)], { cap: false }); s.skin(DARK, [star(4.62, 58.25), star(4.9, 58.3), star(4.9, 58.45), star(4.5, 58.55)]);
  const plan = (R) => star(R, 0).map(([x, , z]) => [x, -z]);
  for (const f of sides(plan(4.75))) {
    const l = f.long / 2;
    for (let i = 0; i < 4; i++) { const u = -l + ((i + 0.5) * 2 * l) / 4, w = l / 4; s.tri(DARK, f.at(u - w * 0.8, 55.3, 0.06), f.at(u, 54.45, 0.06), f.at(u + w * 0.8, 55.3, 0.06)); g.hoop(DARK, f, [u, 54.62], [[0.14, 0.07], [0.02, 0.07]], 6); }
    g.pane(DARK, f, -l, l, 55.25, 55.62, 0.03); for (let i = 0; i < 4; i++) g.pane("paint #c9c8c0", f, -l + ((i + 0.3) * l) / 2, -l + ((i + 0.7) * l) / 2, 55.36, 55.5, 0.04); g.pane("lead #5c6265", f, -l, l, 56.2, 56.26, 0.02); g.pane("lead #5c6265", f, -0.03, 0.03, 55.3, 56.85, 0.02);
  }
  for (const [i, f] of sides(plan(4.62)).entries()) { g.pane("lead #5c6265", f, -f.long / 2, f.long / 2, 57.62, 57.68, 0.02); if (i % 4 === 0) { g.face(BLACK, f, g.arched(0, 0.62, 57.15, 58.1, 0.31), 0.03); g.frame(LEAD, f, { u: 0, w: 0.62, y0: 57.15, y1: 58.1, rise: 0.31 }, 0.1, 0.06, { teeth: 0, sill: 0 }); } }
  // Green iron rails lean out around both floors.
  for (const [R, y] of [[4.95, 56.95], [4.88, 58.42]]) for (const f of sides(plan(R))) { const l = f.long / 2, n = 4; for (const h of [0.3, 0.62]) s.bar(RAIL, f.at(-l, y + h, 0.1 + h * 0.3), f.at(l, y + h, 0.1 + h * 0.3), 0.045); for (let i = 0; i <= n; i++) { const u = -l + (2 * l * i) / n; s.bar(RAIL, f.at(u, y, 0.05), f.at(u, y + 0.72, 0.3), 0.045); } }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4, p = (r) => [c[0] + r * cos(a), c[1] + r * sin(a)], deg = i * 45;
    for (const y of [57.55, 59]) g.turned(GOLD, ...p(5.3), [[0.02, y], [0.11, y + 0.1], [0.02, y + 0.21]], 6);
    // Eight tall spires on the bays, and a smaller one in front of each.
    g.lathe(SPIKE, p(3.45), 6, [[1, 58.4], [0.82, 58.9], [0.17, 62.1]], deg); g.lathe(DARK, p(3.45), 6, [[0.17, 62], [0.25, 62.1], [0.25, 62.2], [0.12, 62.3]], deg, false); g.ball(p(3.45), 62.2, 64.45, 0.2, 65.75, { foot: 0.13, flag: 0.42 });
    g.lathe(SPIKE, p(4.3), 6, [[0.46, 58.4], [0.36, 58.75], [0.1, 59.95]], deg); g.lathe(DARK, p(4.3), 6, [[0.1, 59.85], [0.17, 59.95], [0.08, 60.1]], deg, false); g.ball(p(4.3), 60, 61.15, 0.16, 61.6, { foot: 0.08, flag: 0 });
  }
  // The great spire with its golden crown.
  g.lathe(SHINGLE, c, 16, [[2.05, 58.4], [1.72, 59.6], [0.94, 67.9], [0.9, 68.3]], 0, false); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * PI) / 8, q = (r, y) => xyz([c[0] + r * cos(a), c[1] + r * sin(a)], y); s.bar("lead #8f897c", q(1.76, 59.6), q(0.98, 67.9), 0.07); }
  g.lathe(SHINGLE, c, 8, [[0.78, 68.2], [0.62, 69.3], [0.3, 72.05]], 0, false); g.lathe(DARK, c, 8, [[0.3, 71.95], [0.46, 72.1], [0.46, 72.25], [0.27, 72.35]], 0, false); g.lathe(SPIKE, c, 8, [[0.29, 72.3], [0.14, 74.1], [0.08, 77.6]], 0, false);
  const crown = ngon(c, 1.36, 8, 0); g.ledge(GOLD, crown, [[-0.42, 67.95], [0, 68.05], [0.12, 68.2], [0.05, 68.35], [0.12, 68.5], [0.02, 68.55], [-0.08, 68.5], [-0.1, 68.1]]);
  for (const f of sides(crown)) { const l = f.long / 2; for (const [u, h] of [[-l, 1.05], [-l / 2, 0.7], [0, 1.15], [l / 2, 0.7]]) { g.slab(GOLD, f, [[u - 0.16, 68.5], [u + 0.16, 68.5], [u + 0.1, 68.7], [u + 0.27, 68.5 + h * 0.62], [u + 0.1, 68.5 + h * 0.7], [u, 68.5 + h], [u - 0.1, 68.5 + h * 0.7], [u - 0.27, 68.5 + h * 0.62], [u - 0.1, 68.7]], 0.05, 0.1); } g.turned(GOLD, f.at(0, 0, 0.16)[0], -f.at(0, 0, 0.16)[2], [[0.02, 68.62], [0.15, 68.77], [0.02, 68.92]], 8); }
  g.turned(GOLD, ...c, [[0.03, 77.4], [0.34, 77.55], [0.45, 77.85], [0.34, 78.15], [0.03, 78.3]], 14); g.ball(c, 78.2, 79, 0.06, 81, { flag: 0.95, foot: 0.07 });
}

// The bell tower's helmet: four corner turrets around an eight-sided drum, a dome, an open lantern and an onion.
{
  const c = SOUTH, h = 5.05, Y = (y) => 45.2 + (1165 - y) * 0.0185;
  g.ledge(LEAD, square(c, h), [[0, 44.75], [0.12, 44.8], [0.4, 45.25], [0.45, 45.55], [0.1, 45.65], [-1.6, 46.8]]); g.lid(LEAD, square(c, h - 1.6), 46.8);
  for (const f of sides(square(c, h - 0.75))) for (let i = 0; i < 12; i++) { const u = -4 + (i * 8) / 11; s.bar("lead #656b6e", f.at(u, 45.67, 0.8), f.at(u, 46.78, -0.82), 0.05); }
  const dome = (m, r, y0, y1, neck, p, ribs, deg = 0) => { const n = 9, steps = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [neck + (r - neck) * cos(t * PI * 0.5) ** 0.9 * (1 + 0.03 * sin(t * PI)), y0 + (y1 - y0) * sin(t * PI * 0.5)]; }); g.lathe(m, p, 8, [[r + 0.2, y0 - (y1 - y0) * 0.08], ...steps], deg, false); if (ribs) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4 + (deg * PI) / 180, q = ([w, y]) => xyz([p[0] + (w / cos(PI / 8)) * cos(a), p[1] + (w / cos(PI / 8)) * sin(a)], y); for (let j = 0; j < n; j++) s.bar("lead #666c6f", q(steps[j]), q(steps[j + 1]), 0.09); } };
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const p = [c[0] + i * 3.6, c[1] + j * 3.6]; g.lathe(LEAD, p, 8, [[1.12, 45.6], [1.12, Y(1015)]]); g.lathe(DARK, p, 8, [[1.12, Y(1040)], [1.5, Y(1018)], [1.52, Y(1005)], [1.3, Y(1000)]]); dome(LEAD, 1.16, Y(1000), Y(905), 0.1, p, true);
    for (const f of sides(ngon(p, 1.12, 8))) g.pane("lead #5c6265", f, -0.3, 0.3, 46.4, Y(1045), 0.03);
    g.turned(LEAD, ...p, [[0.2, Y(912)], [0.1, Y(880)], [0.16, Y(850)], [0.08, Y(840)], [0.08, Y(820)]], 8); g.ball(p, Y(830), Y(813), 0.19, Y(740), { flag: 0.45, foot: 0.07 });
  }
  const drum = ngon(c, 3.45, 8); g.lathe("lead #6d7477", c, 8, [[3.45, 46.5], [3.45, Y(905)]]); for (const f of sides(drum)) { const l = f.long / 2; g.block(LEAD, f, -l, -l + 0.35, 46.8, Y(915), 0, 0.12); g.block(LEAD, f, l - 0.35, l, 46.8, Y(915), 0, 0.12); g.block(LEAD, f, -l, l, Y(940), Y(915), 0, 0.12); for (let y = 47.3; y < Y(950); y += 0.42) g.pane("lead #596063", f, -l + 0.4, l - 0.4, y, y + 0.03, 0.02); }
  g.lathe(DARK, c, 8, [[3.5, Y(920)], [3.8, Y(908)], [3.85, Y(898)], [3.5, Y(890)]], 0, false); dome(LEAD, 3.45, Y(890), Y(735), 1.35, c, true);
  g.lathe(DARK, c, 8, [[1.35, Y(745)], [1.65, Y(712)], [1.68, Y(703)], [1.35, Y(698)]]);
  // Eight posts and round arches carry the open lantern.
  for (const f of sides(ngon(c, 1.32, 8))) { const l = f.long / 2; g.wall(DARK, f, -l, l, Y(698), Y(600), 0, [{ u0: -l + 0.14, u1: l - 0.14, y0: Y(692), y1: Y(612), deep: 0.18, arch: true }]); g.wall(DARK, f, -l, l, Y(698), Y(600), -0.18, []); } g.lathe(BLACK, c, 8, [[1.08, Y(692)], [1.08, Y(605)]]);
  g.lathe(DARK, c, 8, [[1.35, Y(605)], [1.75, Y(585)], [1.78, Y(576)], [1.3, Y(555)]], 0, false); g.lathe(LEAD, c, 8, [[1.1, Y(560)], [1.1, Y(480)]]); for (const f of sides(ngon(c, 1.1, 8))) g.pane("lead #596063", f, -0.26, 0.26, Y(545), Y(495), 0.02);
  g.lathe(DARK, c, 8, [[1.12, Y(485)], [1.42, Y(470)], [1.45, Y(460)], [1.15, Y(455)]]); g.lathe(LEAD, c, 8, [[1.15, Y(456)], [1.4, Y(435)], [1.44, Y(415)], [1.32, Y(392)], [0.98, Y(370)], [0.55, Y(355)], [0.16, Y(340)]]); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, q = (r, y) => xyz([c[0] + r * 1.09 * cos(a), c[1] + r * 1.09 * sin(a)], y); for (const [r0, y0, r1, y1] of [[1.42, 435, 1.46, 415], [1.46, 415, 1.34, 392], [1.34, 392, 1, 370], [1, 370, 0.56, 355]]) s.bar("lead #666c6f", q(r0, Y(y0)), q(r1, Y(y1)), 0.07); }
  g.turned(LEAD, ...c, [[0.18, Y(342)], [0.12, Y(300)], [0.2, Y(290)], [0.12, Y(265)], [0.18, Y(255)], [0.09, Y(210)]], 8); g.ball(c, Y(215), Y(192), 0.3, Y(85), { flag: 0.6, foot: 0.08 });
}

// Between the towers: the great west window under a steep roof, and the brick gable of the nave behind it.
{
  const [f] = sides([[-4.55, 2.6], [-4.55, -2.8], [6, -2.8], [6, 2.6]]), o = { u: 0, w: 3.7, y0: 12.6, y1: 26, rise: 3.1 };
  g.wall(BRICK, f, -2.7, 2.7, LOW, 27.2, 0, [g.hole(f, o, 0.55, (q, back) => { let d = back; const J = "stone #d6cfbd", spring = 21.2, arc = (u, y, r, a0, a1, w = 0.1) => { let last = null; for (let i = 0; i <= 8; i++) { const a = a0 + ((a1 - a0) * i) / 8, c = [cos(a), sin(a)], v = [f.at(u + r * c[0], y + r * c[1], d + 0.12), f.at(u + (r - w) * c[0], y + (r - w) * c[1], d + 0.12)]; if (last) (a1 > a0 ? (p) => s.quad(J, ...p) : (p) => s.quad(J, ...p.reverse()))([last[0], v[0], v[1], last[1]]); last = v; } };
    g.glazing(f, q, d, { glass: "glass #55646f", lights: 6, cross: 1.1, thick: 0.1, ring: false, bar: J });
    // A dark ground sets off the net of stone in the head: small arches, circles over them, and a big flower in a wheel.
    g.face("glass #2f373d", f, g.arched(0, 3.68, spring, 25.98, 3.1), d + 0.13); const lift = 0.05; void lift; d += 0.05;
    for (let i = 0; i < 6; i++) arc(-1.85 + (i + 0.5) * 0.617, spring, 0.31, 0, PI); for (let i = 0; i < 5; i++) arc(-1.23 + i * 0.617, spring + 0.55, 0.31, 0, 2 * PI, 0.09); for (const u of [-1.35, 1.35]) { arc(u, 22.75, 0.42, 0, 2 * PI); arc(u, 22.75, 0.2, 0, 2 * PI, 0.07); }
    arc(0, 23.75, 1.12, 0, 2 * PI, 0.13); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; arc(0.52 * cos(a), 23.75 + 0.52 * sin(a), 0.5, 0, 2 * PI); } arc(0, 23.75, 0.22, 0, 2 * PI, 0.08); for (const u of [-0.8, 0.8]) arc(u, 24.95 - 0.35, 0.3, 0, 2 * PI, 0.08); arc(0, 25.35, 0.32, 0, 2 * PI, 0.08); })]);
  g.frame(STONE, f, o, 0.42, 0.07, { teeth: 0.22 }); g.block(STONE, f, -2.7, 2.7, 27.1, 27.35, 0, 0.3);
  s.quad(SLATE, xyz([-4.95, 2.75], 27.25), xyz([-4.95, -2.95], 27.25), xyz([4.3, -2.95], 36.7), xyz([4.3, 2.75], 36.7));
  g.block(SLATE, sides([[-1.2, 0.55], [-1.2, -0.55], [0.6, -0.55], [0.6, 0.55]])[0], -0.45, 0.45, 30.4, 31.7, -1.4, 0); g.slab(SLATE, f, [[-0.6, 31.6], [0.6, 31.6], [0, 32.5]], -4.4, -3.2); g.pane(BLACK, f, -0.25, 0.25, 30.7, 31.4, -3.33);
}
const Y0 = -7.2, Y1 = 7.45, MIDY = 0.13, EAVE = 27.1, RIDGE = 40.8, END = 69.9, APSE = [[END, Y0], [74.45, -2.55], [74.45, 3.0], [END, Y1]];
{
  const gable = sides([[4.3, 10], [4.3, -10], [9, -10], [9, 10]])[0], pts = [[-7.4, EAVE], [7.4, EAVE], [0.13, RIDGE + 0.4]].map(([u, y]) => [-u, y]);
  g.slab(BRICK, gable, [[-7.3, 26], [7.3, 26], [7.3, EAVE + 0.2], [-0.13, RIDGE + 0.6], [-7.3, EAVE + 0.2]], -0.7, 0);
  // The gable's edge climbs in small brick steps, and carries a stone cross.
  for (let i = 0; i < 26; i++) for (const e of [-1, 1]) { const t = (i + 0.5) / 26, u = -0.13 + e * 7.3 * (1 - t), y = EAVE + 0.3 + (RIDGE - EAVE + 0.4) * t; g.block(BRICK, gable, u - 0.17, u + 0.17, y - 0.4, y + 0.25, -0.75, 0.05); }
  g.block(STONE, gable, -0.45, 0.2, RIDGE + 0.3, RIDGE + 1.6, -0.7, 0); g.block("metal #3a3c3e", gable, -0.2, -0.06, RIDGE + 1.6, RIDGE + 4, -0.42, -0.28); g.block("metal #3a3c3e", gable, -0.75, 0.49, RIDGE + 3, RIDGE + 3.14, -0.42, -0.28); g.hoop("metal #3a3c3e", gable, [-0.13, RIDGE + 3.07], [[0.38, -0.33], [0.3, -0.33]], 14);
}

// The nave and choir. Bays end where the laser shows buttresses.
const body = [[4.3, Y0], ...APSE, [4.3, Y1]], [south, ea, eb, ec, north] = sides(body), bays = [5.6, 13.7, 22, 30.3, 38.6, 47.5, 55.9, 63.8, END], uS = (x) => x - south.mid[0], uN = (x) => north.mid[0] - x;
for (const [f, u, isNorth] of [[south, uS, false], [north, uN, true]]) {
  const holes = [], frames = [];
  for (let i = 0; i + 1 < bays.length; i++) {
    const choir = i >= 4, x = (bays[i] + bays[i + 1]) / 2 + (i === 7 ? -0.3 : 0), low = !choir ? 20.7 : isNorth ? (i < 6 ? 18.7 : 13.4) : 11.4, o = { u: u(x), w: choir ? 2.35 : 1.75, y0: low, y1: choir ? 25.9 : 25.7, rise: choir ? 2.1 : 1.65 };
    holes.push(g.hole(f, o, 0.5, (q, d) => g.glazing(f, q, d, { lights: choir ? 3 : 2, cross: 1.25, bar: "stone #b8ad98" }))); frames.push(o);
  }
  g.wall(BRICK, f, -f.long / 2, f.long / 2, LOW, EAVE, 0, holes); for (const o of frames) g.frame(STONE, f, o, 0.36, 0.06, { teeth: 0.28 });
  g.block(STONE, f, -f.long / 2, f.long / 2, EAVE - 0.45, EAVE - 0.05, 0, 0.28); for (let x = 7; x < END; x += 2.05) g.block(STONE, f, u(x) - 0.13, u(x) + 0.13, EAVE - 0.85, EAVE - 0.45, 0, 0.2);
  for (const x of bays.slice(1, 5)) { g.buttress(BRICK, GREEN, f, u(x), 0.95, x < 38 ? 18 : LOW, [[25.4, x < 38 ? 1.05 : 1.7]]); const p = f.at(u(x), 0, 0.55); g.pinnacle(STONE, [p[0], -p[2]], 0.26, 24.6, 2.9); }
  for (const x of bays.slice(5, 8)) { g.buttress(BRICK, STONE, f, u(x), 1.25, LOW, [[9.6, 2.35], [18.2, 2.05], [24.6, 1.75]]); const p = f.at(u(x), 0, 1); g.pinnacle(STONE, [p[0], -p[2]], 0.46, 23.6, 5.4); }
}
for (const f of [ea, eb, ec]) {
  const o = { u: 0, w: 2.7, y0: 10.6, y1: 26, rise: 2.4 }; g.wall(BRICK, f, -f.long / 2, f.long / 2, LOW, EAVE, 0, [g.hole(f, o, 0.55, (q, d) => g.glazing(f, q, d, { lights: 3, cross: 1.25, bar: "stone #b8ad98" }))]);
  g.frame(STONE, f, o, 0.42, 0.06, { teeth: 0.3 }); g.block(STONE, f, -f.long / 2, f.long / 2, EAVE - 0.45, EAVE - 0.05, 0, 0.28); for (const u of [-2, -0.7, 0.7, 2]) g.block(STONE, f, u - 0.13, u + 0.13, EAVE - 0.85, EAVE - 0.45, 0, 0.2);
}
// Four great buttresses stand out from the corners of the apse.
for (const [i, p] of APSE.entries()) { const a = ([-68, -23, 22, 67][i] * PI) / 180, d = [cos(a), sin(a)], w = [-d[1], d[0]], q = (u, v) => [p[0] + d[0] * v + w[0] * u, p[1] + d[1] * v + w[1] * u], f = sides([q(-3, 0), q(3, 0), q(3, -1), q(-3, -1)])[0]; const e = f.out[0] * d[0] + f.out[1] * d[1] > 0 ? f : sides([q(3, 0), q(-3, 0), q(-3, -1), q(3, -1)])[0]; g.buttress(BRICK, STONE, e, 0, 1.45, LOW, [[10, 2.7], [18.6, 2.35], [24.6, 1.95]]); g.pinnacle(STONE, q(0, 1.05), 0.52, 23.5, 6); }
{
  // A steep roof with a hip over the apse.
  const o = 0.42, a = [[4.5, Y0 - o], [END + 0.15, Y0 - o], [74.45 + o, -2.7], [74.45 + o, 3.15], [END + 0.15, Y1 + o], [4.5, Y1 + o]].map((p) => xyz(p, EAVE - 0.35)), w = xyz([4.3, MIDY], RIDGE), e = xyz([69.4, MIDY], RIDGE);
  s.quad(SLATE, a[0], a[1], e, w); s.tri(SLATE, a[1], a[2], e); s.tri(SLATE, a[2], a[3], e); s.tri(SLATE, a[3], a[4], e); s.quad(SLATE, a[4], a[5], w, e); for (const [p, q] of [[w, e], [a[1], e], [a[2], e], [a[3], e], [a[4], e]]) s.bar("lead #5d6062", p, q, 0.16);
  g.turned(DARK, 69.4, MIDY, [[0.3, RIDGE - 0.2], [0.22, RIDGE + 0.9], [0.3, RIDGE + 1.1], [0.1, RIDGE + 1.3]], 8); g.ball([69.4, MIDY], RIDGE + 1.2, RIDGE + 1.75, 0.36, RIDGE + 4.4, { flag: 0, foot: 0.09 }); s.bar(GOLD, xyz([69.4, MIDY - 0.75], RIDGE + 3.6), xyz([69.4, MIDY + 0.75], RIDGE + 3.6), 0.08); s.bar(GOLD, xyz([69.4, MIDY - 0.4], RIDGE + 3.1), xyz([69.4, MIDY + 0.4], RIDGE + 3.1), 0.06);
  // Small triangular hatches in the roof.
  const hatch = (p, n, t) => { const up = (q) => q[1]; const at = (u, v) => [p[0] + t[0] * u + n[0] * v, up(p) + 0.05, p[2] + t[1] * u + n[1] * v]; const l = at(-0.55, 0), r = at(0.55, 0), top = [p[0], p[1] + 0.85, p[2]], back = [p[0] - n[0] * 0.75, p[1] + 1.35, p[2] - n[1] * 0.75]; s.tri(BLACK, l, r, top); s.tri(SLATE, r, back, top); s.tri(SLATE, l, top, back); };
  for (const [y0, dir] of [[Y0 - o, 1], [Y1 + o, -1]]) for (const [t, xs] of [[0.2, [10, 19, 28, 37, 46, 55, 64]], [0.52, [14.5, 23.5, 32.5, 41.5, 50.5, 59.5]]]) for (const x of xs) { const y = y0 + (MIDY - y0) * t, h = EAVE - 0.35 + (RIDGE - EAVE + 0.35) * t; hatch([x, h + 0.02, -y + dir * 0.15], [0, dir], [dir, 0]); }
}

// The aisles: lean-to roofs over rows of tall windows.
const N = [[41, 7.45, 19.6], [41, 20.75, 12.35], [5.45, 20.35, 12.35], [5.45, 7.45, 19.6]], S = [[1.9, -18.45, 12.75], [39.7, -18.65, 12.75], [41.9, -14.4, 13.6], [40.6, -7.2, 19.2], [5.3, -7.2, 19.2], [1.9, -12.8, 16]];
const big = (f, list, m = BRICK, top = 12.2) => { const holes = [], frames = []; for (const [x, y0, y1, w] of list) { const o = { u: x, w, y0, y1, rise: w * 0.85 }; holes.push(g.hole(f, o, 0.5, (q, d) => g.glazing(f, q, d, { lights: 3, cross: 1.1, bar: "stone #a89c84" }))); frames.push(o); } g.wall(m, f, -f.long / 2, f.long / 2, LOW, top, 0, holes); for (const o of frames) g.frame("stone #bdb098", f, o, 0.3, 0.05, { teeth: 0 }); };
const portal = (f, u, w, h) => { g.block("stone #b9ab90", f, u - w * 0.95, u + w * 0.95, LOW, h + 1.6, 0, 0.35); for (const [q, d] of [[1.3, 0.4], [1.12, 0.47]]) g.frame("stone #a99b80", f, { u, w: w * q * 0.9, y0: 0, y1: h * (0.86 + q * 0.12), rise: w * 0.8 }, 0.12, d, { teeth: 0, sill: 0 }); g.face(WOOD, f, g.arched(u, w, LOW, h, w * 0.8), 0.37); g.block("stone #b9ab90", f, u - w * 1.05, u + w * 1.05, h + 1.6, h + 1.85, 0, 0.5); };
{
  const [east, out, west] = g.shed(BRICK, "copper #5f7a70", N, LOW, { skip: [1, 3] }), u = (x) => out.mid[0] - x;
  big(out, [[u(10), 2.9, 10, 2.4], [u(18.4), 2.9, 10, 2.35], [u(26.8), 5.6, 10, 2.35], [u(35.2), 2.9, 10, 2.3]]); portal(out, u(26.8), 1.8, 3.6);
  g.block("stone #b5a78d", out, -out.long / 2, out.long / 2, 2.2, 2.45, 0, 0.18); g.block(LOWER, out, -out.long / 2, out.long / 2, LOW, 1.1, 0, 0.2); g.block("stone #b5a78d", out, -out.long / 2, out.long / 2, 11.9, 12.2, 0, 0.3); g.block("metal #55524c", out, u(14.3) - 0.06, u(14.3) + 0.06, 0, 12, 0, 0.15);
  // The west end has a bronze plaque in a stone frame, and small windows.
  const o = { u: -2.5, w: 1.9, y0: 2.7, y1: 7.2, rise: 0.95 }; g.block(SAND, west, -4.1, -0.9, 1.9, 8.2, 0, 0.16); g.frame(STONE, west, o, 0.3, 0.26, { teeth: 0 }); g.face("metal #2d3230", west, g.arched(o.u, o.w, o.y0, o.y1, o.rise), 0.2); g.block(SAND, west, -4.4, -0.6, 8.2, 8.55, 0, 0.45); g.slab(SAND, west, [[-3.7, 8.55], [-1.3, 8.55], [-1.9, 9.5], [-3.1, 9.5]], 0, 0.3); for (const [a, y] of [[-1.5, 12], [1.5, 13]]) { g.block(STONE, west, a - 0.4, a + 0.4, y, y + 1.2, 0, 0.05); g.pane(BLACK, west, a - 0.2, a + 0.2, y + 0.2, y + 1, 0.06); }
  for (const a of [-4.8, -3.2]) g.block(STONE, west, a - 0.7, a + 0.7, 11.2, 11.45, 0, 0.12); for (const f of [east, west]) s.bar(STONE, f.at(-6.6, f === west ? 12.6 : 19.8, 0), f.at(6.6, f === west ? 19.8 : 12.6, 0), 0.3, 0.22);
}
{
  const [out, , , , west2, west] = g.shed(BRICK, "copper #6b9583", S, LOW, { skip: [0, 3] }), u = (x) => x - out.mid[0];
  big(out, [[u(7.3), 3.4, 10.4, 2.3], [u(15.3), 3.4, 10.4, 2.3], [u(23.3), 5.8, 10.4, 2.3], [u(32), 3.4, 10.4, 2.3]], BRICK, 12.6); portal(out, u(23.3), 1.7, 3.6);
  g.block("stone #b5a78d", out, -out.long / 2, out.long / 2, 12.3, 12.6, 0, 0.3); g.block(LOWER, out, -out.long / 2, out.long / 2, LOW, 1.2, 0, 0.2);
  // The stepped west end beside the bell tower, with its white copings and a small oriel.
  for (const [a, y] of [[-1.6, 11.4], [0.8, 9]]) { g.block(STONE, west, a - 0.4, a + 0.4, y, y + 1.2, 0, 0.05); g.pane(BLACK, west, a - 0.2, a + 0.2, y + 0.2, y + 1, 0.06); } s.bar(STONE, west.at(2.82, 13, 0), west.at(-2.82, 16.25, 0), 0.3, 0.22); s.bar(STONE, west2.at(3.27, 16.2, 0), west2.at(-3.27, 19.4, 0), 0.3, 0.22);
  const p = [38.5, -18.9]; void p;
}
// The stair turret against the taller tower, with blind arches and its own small roof.
{ const [, , w, , ] = [0, 0, 0, 0], plan = [[5.8, 11.9, 21.3], [5.8, 14.9, 19.2], [1.9, 14.9, 19.2], [1.9, 11.9, 21.3]], list = g.shed("brick #82543f", LEAD, plan, LOW, { skip: [3] }); void w; for (const f of [list[1], list[2]]) for (const u of [-1.1, -0.35, 0.4, 1.15]) { const o = { u: u * (f.long / 3.9), w: 0.5, y0: 11, y1: 16.2, rise: 0.45 }; g.face(PLASTER, f, g.arched(o.u, o.w, o.y0, o.y1, o.rise), 0.03); } for (const f of [list[1], list[2]]) { g.block(STONE, f, -0.4, 0.4, 7.5, 8.6, 0, 0.05); g.pane(BLACK, f, -0.18, 0.18, 7.65, 8.45, 0.06); } }

// Lower rooms along the choir: treasury, chapels and sacristy.
const small = (f, list, m = STONE, w = 0.9, h = 1.4) => { for (const [u, y] of list) { g.block(m, f, u - w / 2 - 0.16, u + w / 2 + 0.16, y - 0.16, y + h + 0.16, 0, 0.06); g.pane(GLASS, f, u - w / 2, u + w / 2, y, y + h, 0.07); for (const v of [-w / 6, w / 6]) g.pane("metal #2f3134", f, u + v - 0.02, u + v + 0.02, y, y + h, 0.08); } };
const arch = (f, list, m, w, y0, y1, glass = "glass #2c3338") => { for (const u of list) { g.frame(m, f, { u, w, y0, y1, rise: w / 2 }, 0.28, 0.07, { teeth: 0.06 }); g.face(glass, f, g.arched(u, w, y0, y1, w / 2), 0.03); for (let i = 1; i < 4; i++) g.pane("metal #1f2326", f, u - w / 2 + (w * i) / 4 - 0.02, u - w / 2 + (w * i) / 4 + 0.02, y0, y1 - w * 0.12, 0.045); } };
{ const l = g.shed(BRICK, "lead #5b6664", [[58.1, 7.45, 17.9], [58.1, 16.5, 12.7], [41, 18.3, 12.3], [41, 7.45, 17.9]], LOW, { skip: [3] }); small(l[1], [[-5.5, 8.6], [-1.5, 8.6], [2.5, 8.6], [6.2, 8.6]], STONE, 1.1, 1.7); arch(l[1], [-4, 1, 5.5], "stone #bdb098", 1.9, 2.2, 6.4); g.block(STONE, l[1], -l[1].long / 2, l[1].long / 2, 7.4, 7.6, 0, 0.15); }
{ const l = g.shed(SAND, "lead #5b6664", [[65.3, 7.45, 11.9], [65.3, 14.2, 7.2], [58.1, 14.8, 7.2], [58.1, 7.45, 11.9]], LOW, { skip: [3] }); arch(l[1], [-1.9, 1.9], STONE, 1.7, 1.7, 5.4); g.block(STONE, l[1], -0.5, 0.5, 2.6, 5.6, 0, 0.3); g.block(STONE, l[1], -l[1].long / 2, l[1].long / 2, 6, 6.4, 0, 0.25); g.block(STONE, l[1], -l[1].long / 2, l[1].long / 2, 1.1, 1.4, 0, 0.2); arch(l[0], [-1.4], STONE, 1.7, 1.7, 5.4); }
const Q = (list) => list.map(([e, n, h]) => [...L(e, n), h]);
{ // The cream house of the sacristy at the northeast corner.
  const p = Q([[162, 45.5, 10.2], [164.1, 46.2, 8.2], [165, 47.6, 7.8], [160, 52.8, 7.8], [157.7, 49.3, 10.2]]), l = g.shed(CREAM, "lead #5b6664", p, LOW, { skip: [4] }); for (const f of l.slice(1, 4)) { const n = f.long > 5 ? [-2, 0, 2] : [0]; arch(f, n, "stone #b3a284", 0.85, 4.6, 6.6); g.block("paint #4b4038", f, -f.long / 2, f.long / 2, 7.3, 7.55, 0, 0.22); } portal(l[2], 0, 1.4, 2.9); arch(l[2], [-2.2, 2.2], "stone #b3a284", 0.8, 0.9, 3);
}
{ // The low hall with three arches between the buttresses in the east.
  const p = Q([[162.2, 39.2, 7], [164.4, 39.2, 5.9], [164.1, 45.7, 5.9], [162, 45.5, 7]]), l = g.shed(CREAM, "lead #55605e", p, LOW, { skip: [3] }); arch(l[1], [-2, 0, 2], SAND, 1.5, 0.9, 3.1); g.block(SAND, l[1], -l[1].long / 2, l[1].long / 2, 3.7, 4, 0, 0.2); small(l[1], [[-1.9, 4.5], [1.9, 4.5]], SAND, 1.1, 0.65); g.block(SAND, l[1], -l[1].long / 2, l[1].long / 2, 0.3, 0.6, 0, 0.2);
}
{ const p = Q([[158.1, 35, 10.1], [160, 31.8, 7.9], [165.1, 37.5, 7.9], [164, 38.6, 8.6], [162.2, 39.2, 10]]), l = g.shed(CREAM, "lead #5b6664", p, LOW, { skip: [4] }); small(l[1], [[-1.8, 4.6], [1.8, 4.6]], SAND, 0.9, 1.3); arch(l[1], [0], SAND, 1.6, 0, 3); small(l[2], [[0, 3]], SAND, 0.6, 0.6); }
{ const p = [[46.9, -11.15, 8.9], [69.4, -10.6, 8.6], [69.9, -7.2, 10.2], [47.2, -7.2, 10.2]], l = g.shed(CREAM, "lead #5b6664", p, LOW, { skip: [2] }); small(l[0], [-9, -5.4, -1.8, 1.8, 5.4, 9].map((u) => [u, 5.2]), SAND, 1, 1.5); arch(l[0], [-7.2, 0, 7.2], SAND, 1.5, 0.2, 3.2); }

// The Baroque porch: a stone hall with columns, and a green tabernacle on its roof.
{
  const c = [-7.5, -0.35], p = [[-4.6, 4.3], [-7.4, 4.05], [-10.9, 1.75], [-10.9, -2], [-7.6, -4.4], [-4.6, -4.2]], list = sides(p), H = 6.9;
  for (const [i, f] of list.entries()) {
    if (i === 5) continue; const l = f.long / 2, w = i === 2 ? 1.9 : 1.5, o = { u: 0, w, y0: LOW, y1: 5, rise: w / 2 };
    g.wall(SAND, f, -l, l, LOW, H, 0, [g.hole(f, o, 0.45, (q, d) => { g.face("paint #5a2a22", f, g.arched(0, w, LOW, 5, w / 2), d); for (let y = 0.4; y < 3.6; y += 1.1) for (const u of [-w / 4, w / 4]) { g.block("paint #6b352b", f, u - w * 0.19, u + w * 0.19, y, y + 0.9, d, d + 0.05); } g.pane("metal #2a1a16", f, -0.02, 0.02, LOW, 4.4, d + 0.06); })]);
    g.frame(STONE, f, o, 0.24, 0.1, { teeth: 0, sill: 0 }); for (const u of [-l + 0.34, l - 0.34]) { g.block(SAND, f, u - 0.32, u + 0.32, LOW, 0.9, 0, 0.62); const q = f.at(u, 0, 0.34); g.turned(SAND, q[0], -q[2], [[0.3, 0.9], [0.27, 1.1], [0.25, 3], [0.21, 5.1], [0.32, 5.35], [0.32, 5.5]], 10); g.block(SAND, f, u - 0.34, u + 0.34, 5.5, 6, 0, 0.64); }
  }
  g.ledge(SAND, p, [[0.05, 5.7], [0.45, 5.85], [0.45, 6.1], [0.3, 6.15], [0.3, 6.6], [0.85, 7], [0.9, 7.25], [0, 7.5]]); g.lid("lead #4f5a56", p, 7.5);
  // Stone urns at the corners, and a green railing between them.
  for (const [i, q] of p.entries()) { if (i === 0 || i === 5) continue; g.square(SAND, ...q, [[0.32, 7.3], [0.32, 8.3], [0.4, 8.35], [0.4, 8.5]]); g.turned(SAND, ...q, [[0.12, 8.5], [0.3, 8.85], [0.32, 9.1], [0.12, 9.35], [0.16, 9.6], [0.02, 9.9]], 8); }
  for (const [i, f] of list.entries()) if (i !== 5) { for (const y of [7.7, 8.35]) g.block(GREEN, f, -f.long / 2, f.long / 2, y, y + 0.08, -0.05, 0.03); for (let u = -f.long / 2 + 0.3; u < f.long / 2 - 0.1; u += 0.24) g.block(GREEN, f, u - 0.02, u + 0.02, 7.5, 8.4, -0.03, 0.01); }
  const m = "copper #5f907b", d = "copper #3f6656"; g.lathe(m, c, 6, [[2.6, 7.4], [2.5, 8.4], [2.1, 8.6], [2, 10.2], [2.25, 10.35], [2.25, 10.6], [1.7, 10.7]], 30); g.lathe(d, c, 6, [[0.95, 10.6], [0.95, 15.2]], 30);
  for (const q of ngon(c, 2.55, 6, 30)) { g.lathe(m, q, 4, [[0.3, 7.4], [0.3, 9.2], [0.36, 9.3], [0.22, 9.5], [0.05, 12]], 30); g.turned(GOLD, ...q, [[0.02, 12], [0.11, 12.1], [0.02, 12.22]], 6); }
  for (const q of ngon(c, 1.72, 6, 30)) g.turned(m, ...q, [[0.24, 10.7], [0.16, 10.95], [0.15, 14.4], [0.25, 14.7], [0.25, 14.9]], 8);
  for (const f of sides(ngon(c, 1.72, 6, 30))) { const l = f.long / 2 - 0.12; for (let i = 0; i < 6; i++) { const a = (i * PI) / 6, b = ((i + 1) * PI) / 6; s.quad(m, f.at(-l * cos(a), 13.9 + 0.8 * sin(a), 0.05), f.at(-l * cos(b), 13.9 + 0.8 * sin(b), 0.05), f.at(-l * cos(b), 14.9, 0.05), f.at(-l * cos(a), 14.9, 0.05)); } }
  g.lathe(m, c, 6, [[1.6, 14.85], [1.95, 14.95], [2, 15.3], [2.45, 15.6], [2.5, 15.8], [1.8, 16]], 30); g.lathe("copper #6ea68c", c, 12, [[1.75, 15.95], [1.72, 16.5], [1.5, 17.2], [1.1, 17.8], [0.6, 18.15], [0.25, 18.3]], 0); for (const q of ngon(c, 2.25, 6, 30)) g.turned(GOLD, ...q, [[0.02, 15.8], [0.14, 16], [0.02, 16.2]], 6);
  g.turned(GOLD, ...c, [[0.25, 18.3], [0.14, 18.6], [0.3, 18.9], [0.3, 19.1], [0.05, 19.4], [0.04, 20.3]], 8);
  g.turned("copper #35564a", ...c, [[0.3, 10.7], [0.42, 11.5], [0.28, 12.6], [0.16, 12.8], [0.2, 13], [0.05, 13.3]], 8);
}
g.place(-MID, 0, TURN);
let n = 0, top = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) top = max(top, p[i]); }
writeFileSync(process.argv[2] ?? "st-mary.glb", g.save()); console.log(`${n} triangles, ${top.toFixed(1)} m tall`); void [min, abs, hypot];
