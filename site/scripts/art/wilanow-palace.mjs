// Wilanów Palace, drawn along its own walls: x runs toward the garden and n along the front, in meters from the middle of the palace.
// Heights are meters above the lawn of the courtyard less 0.5. The plan comes from OpenStreetMap, the heights from GUGiK's open surface model and roof shapes.
import { grow, box } from "./masonry.mjs";
import { ball, egg, join, mesh, noise, rod } from "./sculpt.mjs";
import { round } from "./tools.mjs";

const { PI, cos, sin, hypot, max, min, abs, atan2, sign } = Math;
const CREAM = "paint #f5e6c0", YELLOW = "paint #eebb50", OCHRE = "paint #e6b65c", GREY = "stone #b5ad9b", PALE = "stone #cfc5ad", BASE = "stone #a8a398", RED = "stone #b5583f", TAN = "stone #a67663";
const COPPER = "copper #86a598", DEEP = "copper #648a7d", SLATE = "slate #4c5057", GOLD = "gold #d9a93c", GLASS = "glass #3c474d", SASH = "paint #e9e6da", SHUT = "paint #dcdac6", DOOR = "paint #6b4530", BRONZE = "copper #37463f", HEAD = "paint #7d4030", IRON = "metal #26282a";
export const FRAME = { at: [4.409, -2.709], turn: (2.85 * PI) / 180 };

// ---------------------------------------------------------------- statues
const cache = new Map(), once = (id, make) => { if (!cache.has(id)) cache.set(id, make()); return cache.get(id); };
/** Someone 1.8 m tall in a robe, looking toward x. `kind` changes the pose. */
export const figure = (kind, cell = 0.09) => once(`f${kind}${cell}`, () => {
  const way = kind % 2 ? -1 : 1, arm = [[0.3, 1.25, 0.1], [0.12, 1.85, 0.34], [0.26, 1.02, 0.22], [0.05, 0.92, 0.4]][kind % 4], bare = kind === 3;
  return mesh((x, y, z) => {
    const fold = 0.02 * sin(atan2(z, x) * 7 + y * 2.4) * min(1, max(0, (1.1 - y) * 2));
    let d = bare ? min(rod(x, y, z, [0, 0.05, 0.1], [0, 0.85, 0.08], 0.075, 0.1), rod(x, y, z, [0.1, 0.05, -0.12], [0, 0.85, -0.08], 0.075, 0.1)) : egg(x, y - 0.5, z - way * 0.04 * (1 - y), 0.22, 0.84, 0.26) + fold;
    d = join(d, egg(x, y - 1.16, z, 0.15, 0.36, 0.21), 0.12);
    d = join(d, egg(x - 0.02, y - 1.66, z - way * 0.02, 0.1, 0.14, 0.09), 0.06);
    d = join(d, rod(x, y, z, [0, 1.38, 0.19 * way], [0.02, 1.12, 0.32 * way], 0.07, 0.06), 0.05);
    d = join(d, rod(x, y, z, [0.02, 1.12, 0.32 * way], [arm[0], arm[1], arm[2] * way], 0.06, 0.05), 0.04);
    d = join(d, rod(x, y, z, [0, 1.38, -0.19 * way], [0.08, 1.05, -0.24 * way], 0.07, 0.05), 0.05);
    return max(d, -y);
  }, [-0.45, -0.1, -0.55, 0.5, 2, 0.55], cell);
});
/** Atlas with the world on his shoulders. The ball is drawn apart, because it is gilded. */
const atlas = () => once("atlas", () => mesh((x, y, z) => {
  let d = min(rod(x, y, z, [0.1, 0, 0.16], [0.18, 0.5, 0.18], 0.08, 0.1), rod(x, y, z, [0.18, 0.5, 0.18], [0, 0.85, 0.08], 0.1, 0.12));
  d = min(d, min(rod(x, y, z, [-0.12, 0, -0.14], [0.08, 0.45, -0.18], 0.08, 0.1), rod(x, y, z, [0.08, 0.45, -0.18], [0, 0.85, -0.08], 0.1, 0.12)));
  d = join(d, egg(x, y - 1.15, z, 0.17, 0.38, 0.22), 0.1);
  d = join(d, egg(x + 0.02, y - 1.62, z, 0.11, 0.14, 0.1), 0.05);
  for (const w of [1, -1]) { d = join(d, rod(x, y, z, [0, 1.42, 0.2 * w], [0.04, 1.62, 0.42 * w], 0.075, 0.06), 0.05); d = join(d, rod(x, y, z, [0.04, 1.62, 0.42 * w], [0, 1.95, 0.32 * w], 0.06, 0.05), 0.04); }
  return d;
}, [-0.45, -0.15, -0.65, 0.5, 2.1, 0.65], 0.09));
const bust = () => once("bust", () => mesh((x, y, z) => join(join(join(max(egg(x, y - 0.24, z, 0.17, 0.26, 0.36), -y), rod(x, y, z, [0, 0, 0], [0, 0.2, 0], 0.14, 0.18), 0.05), rod(x, y, z, [0, 0.42, 0], [0.03, 0.64, 0], 0.085), 0.05), join(egg(x - 0.05, y - 0.82, z, 0.13, 0.18, 0.115), egg(x + 0.02, y - 0.88, z, 0.14, 0.14, 0.14), 0.03), 0.03), [-0.4, -0.1, -0.5, 0.4, 1.15, 0.5], 0.065));

// ---------------------------------------------------------------- walls
/** A side that faces one of the four ways. Along it, u grows to the right for someone looking at the wall. */
const looking = { W: (p) => ({ way: PI, at: (u, y, d = 0) => [p - d, y, u], spot: (u, d) => [p - d, -u] }), E: (p) => ({ way: 0, at: (u, y, d = 0) => [p + d, y, -u], spot: (u, d) => [p + d, u] }), N: (p) => ({ way: PI / 2, at: (u, y, d = 0) => [-u, y, -(p + d)], spot: (u, d) => [-u, p + d] }), S: (p) => ({ way: -PI / 2, at: (u, y, d = 0) => [u, y, -(p - d)], spot: (u, d) => [u, p - d] }) };

/** Draws the palace into a model. `far` leaves out what can't be seen from a distance, and closes the walls. */
export function palace(m, far = false) {
  const { k, s } = m, F = far ? 0 : 1;
  const ped = (name, f, u, w, y0, y1, d) => k.block(name, f, u - w / 2, u + w / 2, y0, y1, 0, d);
  /** The big order: a pilaster or a half column from the ground up to the entablature. */
  const pilaster = (f, u, { w = 0.72, col = false, m: shaft = YELLOW, cap = GREY, top = 7.7, foot = -1.6, out = 0.13 } = {}) => {
    if (far) { k.block(shaft, f, u - w / 2, u + w / 2, foot, top - 0.85, 0, col ? 0.4 : 0.25); k.block(cap, f, u - w / 2 - 0.1, u + w / 2 + 0.1, top - 0.85, top, 0, col ? 0.5 : 0.35); return; }
    const o = col ? w * 0.55 : out;
    ped(BASE, f, u, w + 0.3, foot, 0.72, o + 0.13); ped(shaft, f, u, w + 0.2, 0.72, 1.35, o + 0.09);
    ped(GREY, f, u, w + 0.32, 1.35, 1.48, o + 0.15); ped(GREY, f, u, w + 0.16, 1.48, 1.7, o + 0.07);
    const y1 = top - 0.85;
    if (col) { const at = (r, y, a) => f.at(u - r * cos(a), y, r * sin(a) * 1.1 + 0.02); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI, b = ((i + 1) / 9) * PI; s.quad(shaft, at(w * 0.52, 1.7, a), at(w * 0.52, 1.7, b), at(w * 0.46, y1, b), at(w * 0.46, y1, a)); } }
    else k.block(shaft, f, u - w / 2, u + w / 2, 1.7, y1, 0, out);
    capital(f, u, w * (col ? 0.94 : 1), y1, top, o, cap);
  };
  /** A leafy capital that widens toward the top. */
  const capital = (f, u, w, y0, y1, d, cap) => {
    const h = y1 - y0, b = [[0, 0, 0], [0.3, 0.05, 0.05], [0.31, 0, 0.01], [0.6, 0.09, 0.09], [0.61, 0.02, 0.03], [0.86, 0.17, 0.17], [0.87, 0.2, 0.2], [1, 0.2, 0.2]];
    ped(cap, f, u, w + 0.08, y0 - 0.07, y0, d + 0.05);
    for (let i = 0; i + 1 < b.length; i++) { const [p, a, c] = b[i], [q, e, g] = b[i + 1], [r, t] = [y0 + p * h, y0 + q * h], v = w / 2; s.quad(cap, f.at(u - v - a, r, d + c), f.at(u + v + a, r, d + c), f.at(u + v + e, t, d + g), f.at(u - v - e, t, d + g)); s.quad(cap, f.at(u + v + a, r, d + c), f.at(u + v + a, r, 0), f.at(u + v + e, t, 0), f.at(u + v + e, t, d + g)); s.quad(cap, f.at(u - v - a, r, 0), f.at(u - v - a, r, d + c), f.at(u - v - e, t, d + g), f.at(u - v - e, t, 0)); }
    for (const [y, n] of [[0.08, 3], [0.38, 4]]) for (let i = 0; i < n; i++) { const c = u + (i / (n - 1) - 0.5) * (w - 0.1), z = y0 + y * h; s.quad(cap, f.at(c - 0.07, z, d + 0.03), f.at(c + 0.07, z, d + 0.03), f.at(c + 0.09, z + 0.2, d + 0.14), f.at(c - 0.09, z + 0.2, d + 0.14)); s.tri(cap, f.at(c - 0.09, z + 0.2, d + 0.14), f.at(c + 0.09, z + 0.2, d + 0.14), f.at(c, z + 0.27, d + 0.05)); }
  };
  /** Raised plaster figures inside a frame: bumps that catch the light. */
  const relief = (name, f, u0, u1, y0, y1, d, { high = 0.11, cell = 0.14, arch = false } = {}) => {
    if (far) { k.pane(name, f, u0, u1, y0, y1, d + 0.05); return; }
    const nu = max(2, Math.round((u1 - u0) / cell)), ny = max(2, Math.round((y1 - y0) / cell)), c = (u0 + u1) / 2, r = (u1 - u0) / 2, seed = u0 * 1.7 + y0;
    const at = (i, j) => { let u = u0 + ((u1 - u0) * i) / nu; const v = j / ny; if (arch) u = c + (u - c) * max(0.02, Math.sqrt(max(0, 1 - v * v))); const y = y0 + (y1 - y0) * v, edge = min(i, nu - i, j, ny - j) ? 1 : 0, crowd = max(0, noise(u * 3 + seed, y * 1.5, 3)) + 0.7 * max(0, noise(u * 6, y * 5.5 + seed, 7)) + 0.35 * max(0, 0.7 - v); return f.at(u, y, d + 0.01 + edge * high * min(1.2, crowd * 1.4)); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < ny; j++) s.quad(name, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  };
  /** A scene in relief under an arch: small figures, half sunk in the wall. */
  const scene = (name, f, u, y, r, d) => { if (far) return; k.hoop(name, f, [u, y], [[r, d + 0.012], [0.01, d + 0.012]], 12, 0, 0.5); k.block(name, f, u - r + 0.05, u + r - 0.05, y, y + 0.1, d, d + 0.16); [[-0.62, 0.36, 1], [-0.2, 0.46, 0], [0.24, 0.47, 2], [0.63, 0.35, 0]].forEach(([a, h, kind]) => { const [x, n] = f.spot(u + a * r, d + 0.07); m.body(name, figure(kind, 0.13), [x, n], y + 0.08, f.way + a * 0.8, h * r); }); };
  /** A hole for a window, and the frame, bars, hood and shutters that go with it. */
  const windows = [];
  const opening = (f, u, w, y0, y1, o = {}) => {
    const { d = 0, deep = 0.28, frame = GREY, fw = 0.17, fd = 0.08, arch = false, bars = [2, 3], sash = SASH, glass = GLASS, hood = 0, hoodm = frame, cope = COPPER, shut = 0, sill = true, door = null, gable = 0 } = o, u0 = u - w / 2, u1 = u + w / 2;
    windows.push(() => {
      const r = w / 2, spring = arch ? y1 - r * (o.flat ?? 1) : y1, rise = y1 - spring;
      const curve = (e, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [u + (r + e) * cos(a), spring + (rise + e) * sin(a)]; });
      if (far) k.pane(door ?? glass, f, u0, u1, y0, y1 - (arch ? 0.25 : 0), d + 0.12);
      else {
        const e = d - deep, b = 0.045;
        if (door) k.pane(door, f, u0, u1, y0, y1, e);
        else {
          k.pane(glass, f, u0, u1, y0, y1, e);
          for (const [a, c] of [[u0, u0 + 0.09], [u1 - 0.09, u1], [u - 0.06, u + 0.06]]) k.block(sash, f, a, c, y0, y1, e, e + 0.07);
          for (const y of [y0, ...(y1 - y0 > 2 ? [y0 + (y1 - y0) * 0.64] : []), y1 - 0.09]) k.block(sash, f, u0, u1, y, y + 0.1, e, e + 0.065);
          for (let i = 1; i < bars[1]; i++) k.pane(sash, f, u0, u1, y0 + ((y1 - y0) * i) / bars[1] - b / 2, y0 + ((y1 - y0) * i) / bars[1] + b / 2, e + 0.03);
          for (const q of [0.25, 0.75]) if (bars[0] > 1) k.pane(sash, f, u0 + w * q - b / 2, u0 + w * q + b / 2, y0, y1, e + 0.03);
        }
      }
      // The frame stands out from the wall.
      if (fw) {
        k.block(frame, f, u0 - fw, u0, y0, spring, d, d + fd); k.block(frame, f, u1, u1 + fw, y0, spring, d, d + fd);
        if (!arch) k.block(frame, f, u0 - fw, u1 + fw, y1, y1 + fw, d, d + fd);
        else if (far) k.block(frame, f, u0 - fw, u1 + fw, y1, y1 + fw, d, d + fd);
        else { const a = curve(0), c = curve(fw); for (let i = 0; i < 8; i++) { s.quad(frame, f.at(...a[i], d + fd), f.at(...a[i + 1], d + fd), f.at(...c[i + 1], d + fd), f.at(...c[i], d + fd)); s.quad(frame, f.at(...c[i], d + fd), f.at(...c[i + 1], d + fd), f.at(...c[i + 1], d), f.at(...c[i], d)); } }
      }
      if (sill && !far) k.block(frame === YELLOW ? YELLOW : GREY, f, u0 - fw - 0.05, u1 + fw + 0.05, y0 - 0.12, y0, d, d + fd + 0.06);
      if (hood) { const y = y1 + fw + 0.12, q = u0 - fw - 0.12, t = u1 + fw + 0.12; k.mould(hoodm, f, q, t, [[d + 0.02, y], [d + 0.1, y + 0.06], [d + 0.12, y + hood * 0.55], [d + 0.3, y + hood * 0.8]]); k.block(hoodm, f, q, t, y + hood * 0.6, y + hood * 0.82, d, d + 0.28); k.block(cope, f, q - 0.05, t + 0.05, y + hood * 0.82, y + hood, d, d + 0.33); }
      if (gable) { const y = y1 + fw + 0.25, q = r + fw + 0.28; k.block(hoodm, f, u - q, u + q, y - 0.13, y, d, d + 0.3); k.slab(hoodm, f, [[u - q, y], [u + q, y], [u, y + gable]], d, d + 0.14); if (!far) { k.slab(hoodm, f, [[u - q, y], [u - q + 0.32, y], [u, y + gable - 0.14], [u, y + gable]], d, d + 0.3); k.slab(hoodm, f, [[u + q - 0.32, y], [u + q, y], [u, y + gable], [u, y + gable - 0.14]], d, d + 0.3); for (const w2 of [1, -1]) { const p = [u - w2 * (q + 0.05), y], t = [u, y + gable + 0.02], l = w2 > 0 ? [p, t] : [t, p]; s.quad(cope, f.at(...l[0], d + 0.33), f.at(...l[1], d + 0.33), f.at(...l[1], d), f.at(...l[0], d)); } relief(GREY, f, u - 0.35, u + 0.35, y + 0.05, y + gable * 0.5, d + 0.14, { high: 0.12, cell: 0.12 }); } }
      if (shut && !far) for (const w2 of [-1, 1]) { const a = w2 < 0 ? u0 - fw * 0.3 - w / 2 : u1 + fw * 0.3, t = y0 + (y1 - y0) * shut; k.block(SHUT, f, a, a + w / 2, y0, t, d + fd, d + fd + 0.05); for (let y = y0 + 0.12; y < t - 0.1; y += 0.16) k.pane(PALE, f, a + 0.07, a + w / 2 - 0.07, y, y + 0.05, d + fd + 0.056); }
    });
    return { u0, u1, y0, y1, deep, arch: arch && !far };
  };
  const wall = (name, f, u0, u1, y0, y1, d, holes = []) => k.wall(name, f, u0, u1, y0, y1, d, far ? [] : holes);
  /** Architrave, frieze and cornice around a plan. */
  const entablature = (plan, { y = 7.7, frieze = CREAM, m: name = YELLOW, high = 1.9, out = 0.62, cope = COPPER } = {}) => {
    const h = high / 1.9, a = (list) => list.map(([e, q]) => [e, y + q * h]);
    if (far) { k.ledge(name, plan, a([[0.15, 0], [0.15, 0.45]])); k.ledge(frieze, plan, a([[0.12, 0.45], [0.12, 1.1]])); k.ledge(name, plan, a([[0.12, 1.1], [out, 1.5], [out, 1.78]])); k.ledge(cope, plan, a([[out, 1.78], [0, 1.95]])); return; }
    k.ledge(name, plan, a([[0, 0], [0.16, 0], [0.16, 0.16], [0.2, 0.17], [0.2, 0.34], [0.27, 0.4], [0.27, 0.47], [0.13, 0.48]]));
    k.ledge(frieze, plan, a([[0.13, 0.48], [0.13, 1.1]]));
    k.ledge(name, plan, a([[0.13, 1.1], [0.22, 1.14], [0.24, 1.26], [out - 0.12, 1.36], [out - 0.1, 1.52], [out, 1.64], [out, 1.76]]));
    k.ledge(cope, plan, a([[out + 0.03, 1.76], [out + 0.03, 1.82], [0, 1.93]]));
  };
  const urn = (x, n, y, size = 1, name = GREY) => k.turned(name, x, n, [[0.2, 0], [0.2, 0.12], [0.08, 0.2], [0.1, 0.36], [0.3, 0.6], [0.32, 0.85], [0.16, 1], [0.2, 1.1], [0.3, 1.2], [0.24, 1.42], [0, 1.52]].map(([r, h]) => [r * size, y + h * size]), far ? 5 : 9);
  const statue = (x, n, y, way, kind, size = 1, name = GREY) => { if (far) k.turned(name, x, n, [[0.26, y], [0.24, y + 1.1 * size], [0.1, y + 1.45 * size], [0.1, y + 1.75 * size]], 5); else { k.square(name, x, n, [[0.3, y], [0.3, y + 0.16]], 0); m.body(name, figure(kind), [x, n], y + 0.14, way, size); } };
  /** Balusters between two spots on a side, with a rail. */
  const balusters = (f, u0, u1, y0, y1, d, { name = GREY, rail = GREY, pitch = 0.3, cope = null } = {}) => {
    k.block(rail, f, u0, u1, y0, y0 + 0.14, d - 0.16, d + 0.16); k.block(rail, f, u0, u1, y1 - 0.15, y1, d - 0.18, d + 0.18);
    if (cope) k.block(cope, f, u0, u1, y1, y1 + 0.04, d - 0.2, d + 0.2);
    if (far) { k.pane(name, f, u0, u1, y0, y1, d); return; }
    const n = max(1, Math.round((u1 - u0) / pitch)), h = y1 - y0 - 0.29, b = y0 + 0.14;
    for (let i = 0; i < n; i++) { const [x, q] = f.spot(u0 + ((i + 0.5) * (u1 - u0)) / n, d); s.skin(name, [[0.055, 0], [0.095, h * 0.32], [0.04, h * 0.72], [0.08, h]].map(([r, y]) => round(r, b + y, 5, x, -q)), { cap: false }); }
  };
  /** A solid piece of parapet with a relief between two raised strips. */
  const attic = (f, u0, u1, y0, y1, d0, d1, { panels = 1, strip = 0.55, sunk = PALE, back = true } = {}) => {
    k.block(YELLOW, f, u0, u1, y0, y1 - 0.12, d0, d1); k.block(COPPER, f, u0 - 0.1, u1 + 0.1, y1 - 0.12, y1, d0 - (back ? 0.1 : 0), d1 + 0.14);
    const w = (u1 - u0 - strip * (panels + 1)) / panels;
    for (let i = 0; i < panels; i++) { const a = u0 + strip + i * (w + strip); k.pane(CREAM, f, a, a + w, y0 + 0.16, y1 - 0.26, d1 + 0.015); relief(sunk, f, a + 0.1, a + w - 0.1, y0 + 0.26, y1 - 0.36, d1 + 0.02); }
    if (!far) for (let i = 0; i <= panels; i++) { const a = u0 + i * (w + strip); k.block(YELLOW, f, a + 0.02, a + strip - 0.02, y0 + 0.1, y1 - 0.2, d1, d1 + 0.06); k.pane(CREAM, f, a + 0.14, a + strip - 0.14, y0 + 0.28, y1 - 0.38, d1 + 0.066); }
  };
  /** A sloped roof piece from its corners [x, n, y], with standing seams when seen up close. */
  const slope = (name, pts) => { const p = pts.map(([x, n, y]) => [x, y, -n]); for (let i = 1; i + 1 < p.length; i++) s.tri(name, p[0], p[i], p[i + 1]); };
  /** A roof over a rectangle that slopes up on all sides to a ridge. */
  const hip = (name, x0, x1, n0, n1, y0, y1, { inset = null } = {}) => {
    const w = x1 - x0, l = n1 - n0, r = inset ?? min(w, l) / 2, a = [[x0, n0, y0], [x1, n0, y0], [x1, n1, y0], [x0, n1, y0]], [p, q] = w >= l ? [[x0 + r, (n0 + n1) / 2, y1], [x1 - r, (n0 + n1) / 2, y1]] : [[(x0 + x1) / 2, n0 + r, y1], [(x0 + x1) / 2, n1 - r, y1]];
    if (w >= l) { slope(name, [a[0], a[1], q, p]); slope(name, [a[1], a[2], q]); slope(name, [a[2], a[3], p, q]); slope(name, [a[3], a[0], p]); }
    else { slope(name, [a[1], a[2], q, p]); slope(name, [a[2], a[3], q]); slope(name, [a[3], a[0], p, q]); slope(name, [a[0], a[1], p]); }
    return [p, q];
  };
  const flat = (name, x0, x1, n0, n1, y) => k.lid(name, box(x0, x1, n0, n1), y);
  const skirt = (f, u0, u1, d = 0.08) => k.block(BASE, f, u0, u1, -1.8, 0.55, -0.2, d);
  /** A painted head in a gilded ring. */
  const medal = (f, u, y, d, r = 0.42) => {
    if (far) { k.block(GOLD, f, u - r * 0.8, u + r * 0.8, y - r * 0.8, y + r * 0.8, d, d + 0.08); return; }
    k.hoop(YELLOW, f, [u, y], [[r + 0.09, d], [r + 0.07, d + 0.09], [r, d + 0.05]], 16); k.hoop(GOLD, f, [u, y], [[r, d + 0.04], [0.01, d + 0.045]], 16);
    k.slab(HEAD, f, [[-0.62, -0.72], [0.45, -0.72], [0.2, -0.3], [0.42, -0.24], [0.42, 0.02], [0.56, 0.08], [0.4, 0.34], [0.3, 0.62], [-0.1, 0.74], [-0.42, 0.5], [-0.46, 0.1], [-0.24, -0.26]].map(([a, b]) => [u + a * r, y + b * r]), d + 0.05, d + 0.1);
    for (const w of [-1, 1]) for (let i = 0; i < 4; i++) k.block(GREY, f, u + w * (r + 0.16 + i * 0.03) - 0.05, u + w * (r + 0.16 + i * 0.03) + 0.05, y - 0.1 - i * 0.17, y + 0.02 - i * 0.17, d, d + 0.07);
    k.slab(YELLOW, f, [[u - 0.3, y - r - 0.5], [u + 0.3, y - r - 0.5], [u + 0.36, y - r - 0.2], [u - 0.36, y - r - 0.2]], d, d + 0.05);
  };
  const portrait = (f, u, y, d, name = RED) => { if (far) return; const [x, n] = f.spot(u, d + 0.22); k.block(GREY, f, u - 0.26, u + 0.26, y - 0.13, y, d, d + 0.42); k.block(GREY, f, u - 0.17, u + 0.17, y - 0.38, y - 0.13, d, d + 0.3); k.block(GREY, f, u - 0.09, u + 0.09, y - 0.62, y - 0.38, d, d + 0.18); m.body(name, bust(), [x, n], y, f.way, 0.95); };
  /** Corner stones, by turns wide and narrow. */
  const quoins = (f, u0, u1, y0, y1, d) => { if (far) { k.block(YELLOW, f, u0, u1, y0, y1, d, d + 0.1); return; } k.block(YELLOW, f, u0, u1, y0, y1, d, d + 0.05); const n = Math.round((y1 - y0) / 0.4), h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const e = i % 2 ? 0.06 : -0.04; k.block(YELLOW, f, u0 + e, u1 - e, y0 + i * h + 0.05, y0 + (i + 1) * h - 0.04, d + 0.05, d + 0.13); k.pane(PALE, f, u0 + e + 0.1, u1 - e - 0.1, y0 + i * h + 0.12, y0 + (i + 1) * h - 0.11, d + 0.137); } };

  // ---- the front of the main body, between two projections
  const W = looking.W, E = looking.E, N = looking.N, S = looking.S;
  {
    const f = W(-5.7), spots = [-5.75, -2.8, 2.8, 5.75], holes = [];
    for (const u of spots) { holes.push(opening(f, u, 1.35, 1.5, 4.35, { hood: 0.42, shut: 0, bars: [2, 5] })); holes.push(opening(f, u, 0.95, 6.15, 7.3, { frame: YELLOW, fw: 0.16 })); }
    holes.push(opening(f, 0, 1.55, 0.5, 4.15, { arch: true, flat: 0.25, door: DOOR, fw: 0.28, deep: 0.45, sill: false })); holes.push(opening(f, 0, 0.95, 6.15, 7.3, { frame: YELLOW, fw: 0.16 }));
    wall(CREAM, f, -7.5, 7.5, -1.8, 7.75, 0, holes);
    for (const u of [-7.1, 7.1]) pilaster(f, u, { w: 0.6 });
    for (const u of [-4.25, -1.42, 1.42, 4.25]) pilaster(f, u, { col: true, w: 0.7 });
    // Two winged figures hold a shield over the door.
    if (!far) { relief(GREY, f, -1.35, 1.35, 4.5, 5.85, 0.05, { high: 0.42, cell: 0.15, arch: true }); for (const w of [-1, 1]) { const [x, n] = f.spot(w * 0.8, 0.35); m.body(GREY, figure(w > 0 ? 0 : 1), [x, n], 4.6, PI, 0.72); } }
    // The low terrace with its rail and steps.
    const t = W(-5.7);
    k.block(BASE, t, -7.4, 7.4, -1.8, 0.5, 0, 4.7); for (const i of [0, 1, 2]) k.block(BASE, t, -2.6 - i * 0.35, 2.6 + i * 0.35, -1.8, 0.36 - i * 0.14, 4.7, 5.05 + i * 0.35);
    for (const w of [-1, 1]) { const [a, b] = w < 0 ? [-7.2, -1.5] : [1.5, 7.2]; balusters(t, a + 0.35, (a + b) / 2 - 0.2, 0.5, 1.45, 4.45); balusters(t, (a + b) / 2 + 0.2, b - 0.35, 0.5, 1.45, 4.45); for (const u of [a + 0.17, (a + b) / 2, b - 0.17]) k.block(GREY, t, u - 0.2, u + 0.2, 0.5, 1.5, 4.25, 4.65); }
  }
  const main = box(-5.7, 10.4, -12.8, 12.8);
  // The entablature steps out over the four columns.
  entablature([[-5.7, 7.6], [-5.7, 4.75], [-6.15, 4.75], [-6.15, -4.75], [-5.7, -4.75], [-5.7, -7.6], [-4.5, -7.6], [-4.5, 7.6]]);
  for (const w of [-1, 1]) { const f = W(-5.55); attic(f, w < 0 ? -7.45 : 4.8, w < 0 ? -4.8 : 7.45, 9.6, 11.7, -0.5, 0, { strip: 0.3 }); }
  // ---- the two front projections
  for (const w of [-1, 1]) {
    const f = W(-10.35), at = (u) => u * w, holes = [];
    for (const u of [10.3, 14.75]) { holes.push(opening(f, at(u), 1.45, 1.5, 4.5, { hood: 0.45, shut: 1, bars: [2, 5] })); holes.push(opening(f, at(u), 1.1, 6.1, 7.35, { frame: YELLOW, fw: 0.2 })); }
    wall(CREAM, f, min(at(7.4), at(17.6)), max(at(7.4), at(17.6)), -1.8, 7.75, 0, holes);
    for (const u of [7.85, 12.55, 17.15]) pilaster(f, at(u), { w: 0.85 });
    skirt(f, min(at(7.4), at(17.6)), max(at(7.4), at(17.6)));
    if (!far) for (const u of [10.3, 14.75]) { k.block(YELLOW, f, at(u) - 0.85, at(u) + 0.85, 0.62, 1.32, 0, 0.05); k.pane(CREAM, f, at(u) - 0.7, at(u) + 0.7, 0.74, 1.2, 0.056); relief(GREY, f, at(u) - 0.5, at(u) + 0.5, 5.5, 5.85, 0, { high: 0.12, cell: 0.12 }); }
    // The sides that face each other.
    const g = w > 0 ? S(7.4) : N(-7.4), lo = w > 0 ? -10.35 : 5.6, hi = w > 0 ? -5.6 : 10.35;
    wall(CREAM, g, lo, hi, -1.8, 7.75, 0); pilaster(g, w > 0 ? -9.95 : 9.95, { w: 0.6 });
    const plan = w > 0 ? box(-10.35, -4, 7.4, 17.6) : box(-10.35, -4, -17.6, -7.4);
    entablature(plan);
    attic(W(-10.2), min(at(7.45), at(17.55)), max(at(7.45), at(17.55)), 9.6, 11.75, -0.5, 0, { panels: 2, strip: 0.8 });
    attic(g, w > 0 ? -10.1 : 5.6, w > 0 ? -5.6 : 10.1, 9.6, 11.75, -0.5, 0, { strip: 0.5 });
    const o = w > 0 ? N(17.45) : S(-17.45); k.block(YELLOW, o, w > 0 ? 4 : -10.2, w > 0 ? 10.2 : -4, 9.6, 11.63, -0.5, 0); k.block(COPPER, o, w > 0 ? 4 : -10.3, w > 0 ? 10.3 : -4, 11.63, 11.75, -0.6, 0.14);
    [17.0, 12.5, 8.0].forEach((u, i) => { statue(-10.45, -at(u), 11.72, PI, (i + (w > 0 ? 1 : 2)) % 3, 1.18, PALE); if (i !== 1 && !far) statue(-10.35, -at(u) + 0.55 * w, 11.72, PI, 1, 0.75, PALE); });
    hip(COPPER, -9.7, -0.2, w > 0 ? 7.9 : -17.1, w > 0 ? 17.1 : -7.9, 9.75, 12.7, { inset: 4.4 });
    flat(COPPER, -10.3, -0.4, w > 0 ? 7.4 : -17.5, w > 0 ? 17.5 : -7.4, 9.7);
    // The curved shoulders beside the middle block.
    const sh = W(-5.35), top = 14.1, pts = [[4.6, 11.6], [7.4, 11.6]]; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([7.4 - 2.8 * t, 11.65 + (top - 11.65) * t * t]); }
    k.slab(CREAM, sh, (w > 0 ? pts : pts.map(([a, b]) => [-a, b]).reverse()), -0.4, 0);
    for (let i = 0; i < 8; i++) { const [p, q] = [pts[i + 2], pts[i + 3]].map(([a, b]) => [a * w, b]), [a, b] = w > 0 ? [q, p] : [p, q]; s.quad(COPPER, sh.at(a[0], a[1], 0.12), sh.at(b[0], b[1], 0.12), sh.at(b[0], b[1] + 0.06, -0.5), sh.at(a[0], a[1] + 0.06, -0.5)); k.pane(COPPER, sh, a[0], b[0], min(a[1], b[1]) - 0.1, max(a[1], b[1]), 0.12); }
  }
  // ---- the middle block
  {
    const plan = box(-6.05, 10.35, -4.7, 4.7), bottom = 9.55, top = 15.35;
    for (const [f, front] of [[W(-6.05), true], [E(10.35), false]]) {
      const holes = [opening(f, 0, 1.75, 11, 14.85, { arch: true, frame: YELLOW, fw: 0.2, fd: 0.12, bars: [2, 6] })];
      for (const u of [-2.85, 2.85]) holes.push(opening(f, u, 1.15, 11, 13.15, { frame: YELLOW, fw: 0.3, fd: 0.12, gable: 0.55, hoodm: YELLOW, bars: [2, 4] }));
      wall(YELLOW, f, -4.7, 4.7, bottom, 10.7, 0.12); wall(CREAM, f, -4.7, 4.7, 10.7, top, 0, holes);
      if (!far) for (const [a, b] of [[-3.75, -1.95], [-0.95, 0.95], [1.95, 3.75]]) k.pane(CREAM, f, a, b, 9.95, 10.4, 0.13);
      for (const u of [-4.25, -1.45, 1.45, 4.25]) {
        k.block(YELLOW, f, u - 0.45, u + 0.45, bottom, 10.7, 0, 0.3); k.block(GREY, f, u - 0.42, u + 0.42, 10.7, 10.86, 0, 0.32);
        if (far) k.block(YELLOW, f, u - 0.3, u + 0.3, 10.86, top - 0.7, 0, 0.25); else if (front) { const p = (r, y, a) => f.at(u - r * cos(a), y, r * sin(a) * 0.9); for (let i = 0; i < 8; i++) s.quad(YELLOW, p(0.31, 10.86, (i / 8) * PI), p(0.31, 10.86, ((i + 1) / 8) * PI), p(0.27, top - 0.7, ((i + 1) / 8) * PI), p(0.27, top - 0.7, (i / 8) * PI)); } else k.block(YELLOW, f, u - 0.3, u + 0.3, 10.86, top - 0.7, 0, 0.14);
        if (far) k.block(GREY, f, u - 0.4, u + 0.4, top - 0.7, top, 0, 0.35); else capital(f, u, 0.56, top - 0.7, top, front ? 0.26 : 0.14, GREY);
      }
      for (const u of [-2.85, 2.85]) if (front) relief(PALE, f, u - 0.75, u + 0.75, 14.15, 15.05, 0.06, { high: 0.3, cell: 0.14, arch: true }); else medal(f, u, 14.8, 0.02, 0.4);
      if (front && !far) { k.hoop(GOLD, f, [0, 15.1], [[0.3, 0.2], [0.2, 0.42], [0.01, 0.48]], 12); }
      // The rail on the roof, with four figures.
      for (const [a, b] of [[-3.95, -1.75], [-1.15, 1.15], [1.75, 3.95]]) balusters(f, a, b, 17.45, 18.7, -0.25, { pitch: 0.34, name: PALE, cope: COPPER });
      [-4.25, -1.45, 1.45, 4.25].forEach((u, i) => { k.block(YELLOW, f, u - 0.32, u + 0.32, 17.45, 18.68, -0.5, 0.02); k.block(COPPER, f, u - 0.38, u + 0.38, 18.68, 18.78, -0.56, 0.08); const [x, n] = f.spot(u, -0.24); statue(x, n, 18.75, f.way, i % 3, 1.05, GREY); });
    }
    for (const w of [1, -1]) {
      const f = w > 0 ? N(4.7) : S(-4.7), at = (x) => (w > 0 ? -x : x), span = [at(-6.05), at(10.35)].sort((a, b) => a - b);
      wall(CREAM, f, ...span, bottom, top, 0); k.block(YELLOW, f, ...span, 10.4, 10.75, 0, 0.12);
      for (const x of [-5.6, -4.8, -2.2, -1.4, 1.75, 2.55, 5.6, 6.4, 9.1, 9.9]) { k.block(YELLOW, f, at(x) - 0.27, at(x) + 0.27, 10.75, top - 0.65, 0, 0.13); if (far) k.block(GREY, f, at(x) - 0.33, at(x) + 0.33, top - 0.65, top, 0, 0.22); else capital(f, at(x), 0.5, top - 0.65, top, 0.13, GREY); }
      if (!far) for (const x of [-3.5, 0.2, 4.1, 7.75]) { const c = at(x); k.block(YELLOW, f, c - 0.85, c + 0.85, 11.5, 14.5, 0, 0.05); k.pane(CREAM, f, c - 0.72, c + 0.72, 11.63, 14.37, 0.056); }
      // A closed parapet along the sides.
      const [a, b] = [at(-5.6), at(9.9)].sort((p, q) => p - q); k.block(CREAM, f, a, b, 17.45, 18.6, -0.45, -0.05); k.block(COPPER, f, a, b, 18.6, 18.7, -0.55, 0.05);
      if (!far) for (let i = 0; i <= 5; i++) { const c = a + 0.3 + (i * (b - a - 0.6)) / 5; k.block(YELLOW, f, c - 0.28, c + 0.28, 17.5, 18.5, -0.05, 0.02); }
    }
    const h = grow(plan, 0.02);
    k.ledge(YELLOW, h, [[0, top], [0.14, top], [0.16, top + 0.3], [0.24, top + 0.42], [0.08, top + 0.44]]); k.ledge(CREAM, h, [[0.08, top + 0.44], [0.08, top + 1.05]]); k.ledge(YELLOW, h, [[0.08, top + 1.05], [0.5, top + 1.2], [0.62, top + 1.3], [0.75, top + 1.7], [0.75, top + 1.82]]); k.ledge(COPPER, h, [[0.79, top + 1.82], [0.79, top + 1.9], [-0.1, top + 2.12]]);
    if (!far) for (const [f, a] of [[W(-6.05), 4.7], [E(10.35), 4.7]]) { k.row(RED, f, -a, a, 0.42, 0.17, top + 0.5, top + 1.1, 0.08, 0.36); k.row(YELLOW, f, -a, a, 0.42, 0.2, top + 1.1, top + 1.22, 0.08, 0.5); }
    if (!far) for (const [f, a, b] of [[N(4.7), -10.35, 6.05], [S(-4.7), -6.05, 10.35]]) { k.row(RED, f, a, b, 0.42, 0.17, top + 0.5, top + 1.1, 0.08, 0.36); k.row(YELLOW, f, a, b, 0.42, 0.2, top + 1.1, top + 1.22, 0.08, 0.5); }
    else k.ledge(RED, h, [[0.12, top + 0.55], [0.12, top + 0.95]]);
    hip(SLATE, -5.5, 9.8, -4.3, 4.3, 17.6, 18.45);
  }
  // ---- the garden front, between two pavilions
  const string = (f, u0, u1, y = 5.35) => { k.block(YELLOW, f, u0, u1, y, y + 0.34, 0, 0.09); if (!far) k.row(PALE, f, u0, u1, 0.3, 0.16, y + 0.09, y + 0.25, 0.09, 0.11); };
  const hook = { frame: YELLOW, fw: 0.28, fd: 0.1, hood: 0.5, hoodm: YELLOW, cope: YELLOW, bars: [2, 5], sill: false };
  {
    const f = E(10.35), spots = [-10.5, -6.6, -2.95, 2.95, 6.6, 10.5], holes = [opening(f, 0, 1.4, 0.62, 4.35, { ...hook, arch: true, flat: 0.3, shut: 0.68 })];
    for (const u of spots) holes.push(opening(f, u, 1.25, 0.62, 4.3, { ...hook, shut: 0.68 }));
    for (const u of [...spots, 0]) holes.push(opening(f, u, 1.1, 6.75, 8.05, { frame: YELLOW, fw: 0.24, bars: [2, 3] }));
    wall(CREAM, f, -12.2, 12.2, -1.8, 9, 0, holes); string(f, -12.2, 12.2);
    for (const u of [-8.55, -4.75, -1.48, 1.48, 4.75, 8.55]) medal(f, u, 7.55, 0); for (const u of [-8.55, -4.75, 4.75, 8.55]) portrait(f, u, 3.55, 0);
    relief(GOLD, f, -0.5, 0.5, 5.3, 6.65, 0.1, { high: 0.25, cell: 0.13 });
    if (!far) for (const u of [...spots, 0]) for (const y of [6.1, 8.45]) relief(PALE, f, u - 0.6, u + 0.6, y, y + 0.26, 0, { high: 0.12, cell: 0.13 });
    // The terrace.
    k.block(BASE, f, -12.05, 12.05, -1.8, 0.55, 0, 4.55); for (const i of [0, 1, 2]) k.block(BASE, f, -3.6 - i * 0.4, 3.6 + i * 0.4, -1.8, 0.42 - i * 0.14, 4.55, 4.95 + i * 0.4);
    for (const w of [-1, 1]) { const list = [1.9, 5.3, 8.6, 11.9]; list.forEach((u, i) => { k.block(GREY, f, u * w - 0.22, u * w + 0.22, 0.55, 1.6, 4.1, 4.5); if (i) { const [a, b] = [list[i - 1] * w, u * w].sort((p, q) => p - q); balusters(f, a + 0.22, b - 0.22, 0.55, 1.55, 4.3); } }); }
  }
  for (const w of [-1, 1]) {
    // The pavilion at the corner of the garden front.
    const sq = (a, b) => [a * w, b * w].sort((p, q) => p - q), plan = box(5.2, 15.05, ...sq(12.05, 17.4));
    const f = E(15.05), c = 14.72 * w, [a, b] = sq(12.05, 17.4);
    wall(CREAM, f, a, b, -1.8, 9, 0, [opening(f, c, 1.4, 0.55, 4.45, { ...hook, glass: SHUT, bars: [1, 9], sash: SHUT }), opening(f, c, 1.1, 6.75, 8.05, { frame: YELLOW, fw: 0.24 })]);
    skirt(f, a, b); string(f, a, b); for (const q of [-1, 1]) { medal(f, c + q * 1.35, 7.6, 0, 0.44); quoins(f, q < 0 ? a : b - 0.62, q < 0 ? a + 0.62 : b, 0.55, 5.35, 0); k.block(YELLOW, f, q < 0 ? a : b - 0.55, q < 0 ? a + 0.55 : b, 5.7, 9, 0, 0.07); if (!far) k.pane(PALE, f, q < 0 ? a + 0.14 : b - 0.41, q < 0 ? a + 0.41 : b - 0.14, 5.9, 8.8, 0.077); }
    relief(PALE, f, c - 1, c + 1, 5.2, 6.4, 0.08, { high: 0.45, cell: 0.16, arch: true });
    // The side toward the terrace.
    const g = w > 0 ? S(12.05) : N(-12.05), gx = (x) => (w > 0 ? x : -x), so = (p, q) => [gx(p), gx(q)].sort((i, j) => i - j);
    wall(CREAM, g, ...so(10.35, 15.05), -1.8, 9, 0, [opening(g, gx(12.6), 0.95, 0.6, 3, { door: SHUT, frame: YELLOW, fw: 0.1, hood: 0.3, hoodm: SHUT, sill: false }), opening(g, gx(13.3), 0.9, 6.75, 8.05, { frame: YELLOW, fw: 0.2 })]); string(g, ...so(10.35, 15.05)); medal(g, gx(11.7), 7.6, 0, 0.4);
    quoins(g, ...so(14.43, 15.05), 0.55, 5.35, 0); k.block(YELLOW, g, ...so(14.5, 15.05), 5.7, 9, 0, 0.07); relief(GOLD, g, gx(12.6) - 0.6, gx(12.6) + 0.6, 3.6, 5, 0.03, { high: 0.3, cell: 0.14 });
    // The outer side, with two windows under a painted curtain.
    const o = w > 0 ? N(17.4) : S(-17.4), ox = (x) => (w > 0 ? -x : x), sp = (p, q) => [ox(p), ox(q)].sort((i, j) => i - j), mid = ox(10.12), holes = [];
    for (const q of [-2.45, 2.45]) { holes.push(opening(o, mid + q, 1.35, 0.55, 4.45, { ...hook, glass: SHUT, bars: [1, 9], sash: SHUT })); holes.push(opening(o, mid + q, 1.15, 6.75, 8.05, { frame: YELLOW, fw: 0.24 })); }
    wall(CREAM, o, ...sp(5.2, 15.05), -1.8, 9, 0, holes); skirt(o, ...sp(5.2, 15.05)); string(o, ...sp(5.2, 15.05));
    for (const q of [-4.0, 4.0]) medal(o, mid + q, 7.55, 0, 0.44); relief(TAN, o, mid - 3.9, mid + 3.9, 5.3, 6.5, 0.1, { high: 0.2, cell: 0.2 }); relief(PALE, o, mid - 1.2, mid + 1.2, 6.2, 8.1, 0.05, { high: 0.4, cell: 0.16, arch: true });
    for (const [p, q] of [[5.2, 5.82], [14.43, 15.05]]) { quoins(o, ...sp(p, q), 0.55, 5.35, 0); k.block(YELLOW, o, ...sp(p, q), 5.7, 9, 0, 0.07); }
    // Its back, and the recessed walls next to it.
    const back = W(5.2); wall(CREAM, back, ...[-12.7 * w, -17.4 * w].sort((p, q) => p - q), -1.8, 9, 0); 
    const r = w > 0 ? N(12.75) : S(-12.75), holes2 = [opening(r, ox(2.4), 1.25, 0.62, 4.3, hook), opening(r, ox(2.4), 1.1, 6.75, 8.05, { frame: YELLOW, fw: 0.24 })];
    wall(CREAM, r, ...sp(-4.2, 5.2), -1.8, 9, 0, holes2); string(r, ...sp(-0.4, 5.2)); medal(r, ox(4.2), 7.55, 0, 0.4); medal(r, ox(0.7), 7.55, 0, 0.4);
    const v = E(-0.4); wall(CREAM, v, ...sq(12.7, 17.4), -1.8, 9, 0, [opening(v, 15 * w, 1.2, 6.75, 8.05, { frame: YELLOW, fw: 0.24 })]); string(v, ...sq(12.7, 17.4)); const z = w > 0 ? N(17.4) : S(-17.4); wall(CREAM, z, ...sp(-4.2, -0.4), -1.8, 9, 0);
    // Eaves and roofs.
    const eave = (p) => { k.ledge(YELLOW, p, [[0, 9], [0.1, 9.02], [0.12, 9.2], [0.3, 9.32], [0.55, 9.42], [0.55, 9.56]]); k.ledge(DEEP, p, [[0.6, 9.5], [0.64, 9.62], [0.5, 9.68]]); };
    eave(plan); eave(box(-4, -0.4, ...sq(12.7, 17.4)));
    const [p, q] = hip(COPPER, 4.75, 15.5, ...sq(11.6, 17.85), 9.62, 11.5); for (const t of [p, q]) urn(t[0], t[1], 11.35, 1.05, BRONZE);
    k.block(CREAM, f, c - 0.75, c + 0.75, 9.8, 11.9, -7.6, -6.7); k.block(YELLOW, f, c - 0.9, c + 0.9, 11.75, 12, -7.75, -6.55);
    if (!far) for (const [x, n] of [[15.6, 12], [15.6, 17.95]]) s.bar(DEEP, [x, 9.65, -n * w], [x + 0.75, 9.75, -(n + (n > 15 ? 0.75 : -0.5)) * w], 0.12);
    // The main roof leans on the middle block.
    const apex = [2.3, 4.7 * w, 14.4], q1 = [10.95, 13.3 * w, 9.62], q2 = [10.95, 4.7 * w, 9.62], q3 = [-6, 13.3 * w, 9.62], q4 = [-6, 4.7 * w, 9.62];
    slope(COPPER, w > 0 ? [q2, q1, apex] : [q1, q2, apex]); slope(COPPER, w > 0 ? [q1, q3, apex] : [q3, q1, apex]); slope(COPPER, w > 0 ? [q3, q4, apex] : [q4, q3, apex]);
    if (!far) { k.turned(BRONZE, 7.6, 7.6 * w, [[0.62, 10.2], [0.62, 11.5]], 10); const d = E(8.25); k.hoop(BRONZE, d, [7.6 * w, 11.6], [[0.78, -1.4], [0.78, 0.1], [0.5, 0.18], [0.45, 0]], 14); k.hoop(IRON, d, [7.6 * w, 11.6], [[0.46, 0], [0.01, 0]], 10); }
  }
  k.ledge(YELLOW, main, [[0, 9], [0.1, 9.02], [0.12, 9.2], [0.3, 9.32], [0.55, 9.42], [0.55, 9.56]]); k.ledge(DEEP, main, [[0.6, 9.5], [0.64, 9.62], [0.5, 9.68]]);

  // ---- arched walls of the galleries and wings, all to one beat of 5.9 m
  /** One arched bay, 2.95 m wide, with a relief under the arch. */
  const arched = (f, u, { d = 0, tone = PALE, door = false, blind = false, wide = 2.1 } = {}) => {
    const r = wide / 2, y = 6, holes = [];
    if (far) { k.block(YELLOW, f, u - r - 0.3, u + r + 0.3, 5.5, 7.4, d, d + 0.1); k.pane(tone, f, u - r + 0.1, u + r - 0.1, 5.95, 7, d + 0.14); }
    else {
      // The arch is a ring of stones standing out from the wall, on two piers.
      k.hoop(YELLOW, f, [u, y], [[r + 0.36, d], [r + 0.36, d + 0.14], [r + 0.16, d + 0.16], [r + 0.14, d + 0.1], [r, d + 0.1], [r - 0.02, d]], 18, 0, 0.5);
      scene(tone, f, u, y, r, d);
      for (const w of [-1, 1]) { const [a, b] = w < 0 ? [u - r - 0.36, u - r] : [u + r, u + r + 0.36]; k.block(YELLOW, f, a, b, 0.55, 5.72, d, d + 0.1); k.block(YELLOW, f, a - 0.04, b + 0.04, 5.72, y, d, d + 0.17); }
      k.block(YELLOW, f, u - r, u + r, 5.72, y, d, d + 0.12); k.block(YELLOW, f, u - r + 0.15, u + r - 0.15, 0.62, 1.32, d, d + 0.05); k.pane(CREAM, f, u - r + 0.32, u + r - 0.32, 0.74, 1.2, d + 0.056); k.block(PALE, f, u - 0.16, u + 0.16, 7, 7.65, d, d + 0.28);
    }
    holes.push(door ? opening(f, u, 1.3, 0.5, 3.9, { d, door: DOOR, frame: tone, fw: 0.3, fd: 0.2, gable: 0.6, hoodm: tone, cope: tone, sill: false }) : opening(f, u, 1.2, 1.5, 4.55, { d, hood: 0.5, cope: GREY, bars: [2, 5], shut: blind ? 0 : 1, ...(blind && { glass: SHUT, sash: SHUT, bars: [1, 1] }) }));
    return holes;
  };
  /** The strip between two bays: two pilasters, a bust above and a figure in a niche below. */
  const strip = (f, u, { d = 0, w = 0.62, col = false, gap = 2.95, tone = PALE, out } = {}) => {
    for (const q of [-1, 1]) pilaster({ ...f, at: (a, y, e = 0) => f.at(a, y, e + (e ? d : d)) }, u + (q * (gap - w)) / 2 - q * 0.08, { w, col, out });
    if (far) return;
    portrait(f, u, 5.55, d, tone);
    const y0 = 2, y1 = 4.7, r = 0.42; k.hoop(YELLOW, f, [u, y1 - r], [[r + 0.09, d], [r + 0.07, d + 0.07], [r, d + 0.02]], 10, 0, 0.5); for (const q of [-1, 1]) k.block(YELLOW, f, q < 0 ? u - r - 0.09 : u + r, q < 0 ? u - r : u + r + 0.09, y0, y1 - r, d, d + 0.06); k.pane(PALE, f, u - r, u + r, y0, y1 - r, d + 0.01); k.hoop(PALE, f, [u, y1 - r], [[r, d + 0.012], [0.01, d + 0.012]], 10, 0, 0.5); k.block(GREY, f, u - r - 0.12, u + r + 0.12, y0 - 0.16, y0, d, d + 0.4);
    const [x, n] = f.spot(u, d + 0.2); m.body(GREY, figure(Math.round(abs(u)) % 3), [x, n], y0, f.way, 1.12);
  };
  // ---- the galleries
  for (const w of [-1, 1]) {
    const f = W(-10.1), at = (u) => u * w, sort = (a, b) => [a, b].sort((p, q) => p - q), end = 33.95;
    const holes = [19.65, 25.7, 31.7].flatMap((u, i) => arched(f, at(u), { tone: RED, door: i === 1, blind: i !== 1 }));
    wall(YELLOW, f, ...sort(at(17.5), at(end)), -1.8, 7.75, 0, holes); skirt(f, ...sort(at(17.5), at(end)));
    for (const u of [22.65, 28.7]) strip(f, at(u), { gap: 2.7, tone: RED }); pilaster(f, at(33.5), { w: 0.6 });
    const g = E(-4.25), last = w > 0 ? 41.8 : 45.8, open = [];
    // Toward the garden, tall windows stand between grey columns with a dark painting above.
    for (const u of [19.75, 25.7, 31.6, 37.5, ...(w > 0 ? [] : [43.3])]) {
      open.push(opening(g, at(u), 1.5, 0.6, 4.5, { d: 0, deep: 0.4, frame: GREY, fw: 0.12, bars: [2, 5], sill: false }));
      k.block(YELLOW, g, at(u) - 1.2, at(u) + 1.2, 5, 7.2, 0, 0.05); k.pane(TAN, g, at(u) - 1.05, at(u) + 1.05, 5.3, 7.05, 0.06); k.block(GREY, g, at(u) - 1.2, at(u) + 1.2, 4.75, 5.05, 0, 0.42); for (const q of [-1, 1]) { const [x, n] = g.spot(at(u) + q * 1.02, 0.24); k.turned(GREY, x, n, [[0.24, 0.5], [0.24, 0.7], [0.18, 0.8], [0.155, 4.4], [0.24, 4.75]], far ? 4 : 9); }
    }
    wall(CREAM, g, ...sort(at(17.3), at(last)), -1.8, 7.75, 0, open); skirt(g, ...sort(at(17.3), at(last))); for (const u of [22.7, 28.7, 34.5, 40.4]) strip(g, at(u), { gap: 2.75, tone: RED });
    const plan = box(-10.1, -4.25, ...sort(at(17), at(last))); entablature(plan);
    // The parapet: rails with a solid piece in the middle, and vases.
    const p = W(-9.95); balusters(p, ...sort(at(17.8), at(21.2)), 9.6, 10.75, -0.25, { cope: COPPER }); balusters(p, ...sort(at(30.2), at(33.8)), 9.6, 10.75, -0.25, { cope: COPPER }); attic(p, ...sort(at(21.2), at(30.2)), 9.6, 10.9, -0.45, 0, { panels: 3, strip: 0.42 });
    for (const u of [22, 23.4, 28, 29.4]) urn(-10.15, -at(u), 10.9, 0.85);
    const e = E(-4.4); for (const [a, b] of [[17.6, 21.2], [21.8, 25.5], [26, 29.8], [30.4, 33], [33.6, 36], [36.6, 39.2]]) balusters(e, ...sort(at(a), at(b)), 9.6, 10.75, -0.25, { cope: COPPER }); for (const u of [21.5, 25.75, 30.1, 33.3, 36.3, 39.5]) k.block(YELLOW, e, at(u) - 0.3, at(u) + 0.3, 9.6, 10.85, -0.45, 0); k.block(YELLOW, e, ...sort(at(39.8), at(last)), 9.6, 10.85, -0.45, 0);
    flat(SLATE, -10.1, -4.25, ...sort(at(17), at(last)), 10.05); hip(SLATE, -9.4, -4.95, ...sort(at(17.6), at(last - 0.4)), 10.05, 11.35);
    const o = w > 0 ? N(last) : S(-last), ox = (x) => (w > 0 ? -x : x), hs = []; for (const x of w > 0 ? [-7.2] : [-13.5, -7.4]) { hs.push(opening(o, ox(x), 1.7, 0.55, 4.7, { deep: 0.5, frame: GREY, bars: [2, 5], sill: false })); hs.push(opening(o, ox(x), 1.4, 5.9, 7.1, { frame: YELLOW })); }
    wall(YELLOW, o, ...sort(ox(w > 0 ? -10.4 : -17.7), ox(-4.25)), -1.8, 7.75, 0, hs); skirt(o, ...sort(ox(w > 0 ? -10.4 : -17.7), ox(-4.25))); for (const x of w > 0 ? [-9.9, -4.75] : [-16.9, -10.9, -9.9, -4.75]) pilaster(o, ox(x), { w: 0.75 });
  }

  // ---- the wings along the courtyard
  for (const w of [-1, 1]) {
    // North: from n 33.9 to 47. South: from -33.8 to -45.8.
    const inner = 33.95, outer = w > 0 ? 46.6 : 45.75, f = w > 0 ? S(inner) : N(-inner), ux = (x) => (w > 0 ? x : -x), so = (a, b) => [ux(a), ux(b)].sort((p, q) => p - q);
    const bays = [-20.7, -26.6, -32.6, -44.9, -50.8, -56.65], holes = bays.flatMap((x, i) => arched(f, ux(x), { blind: i === 5 })); holes.push(opening(f, ux(-13), 0.8, 5.9, 7.1, { frame: YELLOW }), opening(f, ux(-13), 1.2, 0.5, 3.3, { door: DOOR, frame: GREY, fw: 0.3, fd: 0.3, gable: 0.5, hoodm: GREY, cope: GREY, sill: false })); if (!far) for (const q of [-0.75, 0, 0.75]) { const [x, n] = f.spot(ux(-13) + q, 0.3); m.body(GREY, q ? figure(q > 0 ? 1 : 0) : bust(), [x, n], q ? 3.9 : 4.6, f.way, q ? 0.62 : 0.9); }
    wall(CREAM, f, ...so(-61.05, -10.1), -1.8, 7.75, 0, holes); skirt(f, ...so(-61.05, -10.1), 0.1);
    for (const x of [-17.75, -23.65, -29.6, -47.85, -53.75, -59.55]) strip(f, ux(x), {});
    // The middle of the wing stands out, with four big columns and a carved doorway.
    const g = { ...f, at: (u, y, d = 0) => f.at(u, y, d + 0.75), spot: (u, d) => f.spot(u, d + 0.75) }, c = ux(-38.7);
    const gate = [opening(g, c, 1.5, 0.5, 4.1, { arch: true, door: DOOR, frame: PALE, fw: 0.3, fd: 0.25, deep: 0.5, sill: false })];
    wall(YELLOW, g, ...so(-43.1, -34.25), -1.8, 7.75, 0, gate); for (const x of [-43.1, -34.25]) { const q = looking[(x === -43.1) ? "W" : "E"](x); wall(YELLOW, q, ...[-(inner - 0.75) * w * (x === -43.1 ? 1 : -1), -(inner + 0.2) * w * (x === -43.1 ? 1 : -1)].sort((a, b) => a - b), -1.8, 7.75, 0); }
    for (const x of [-34.9, -36.6, -40.8, -42.45]) pilaster(g, ux(x), { col: true, w: 0.85 });
    if (!far) { k.hoop(YELLOW, g, [c, 5.9], [[1.5, 0], [1.5, 0.15], [1.28, 0.17], [1.15, 0]], 16, 0, 0.5); scene(PALE, g, c, 5.9, 1.14, 0); k.hoop(PALE, g, [c, 4.55], [[1.25, 0], [1.25, 0.3], [0.95, 0.34], [0.95, 0]], 14, 0, 0.5); for (const q of [-1, 1]) { const [x, n] = g.spot(c + q * 0.62, 0.35); m.body(PALE, figure(q > 0 ? 0 : 1), [x, n], 4.75, f.way, 0.62); } for (const h of [0, 0.32]) k.hoop(PALE, g, [c, 5.1 + h], [[0.24, 0.1], [0.2, 0.36], [0.01, 0.4]], 9); for (const q of [-1, 1]) { const [x, n] = g.spot(c + q * 1.2, 0.35); m.body(PALE, figure(q > 0 ? 1 : 0), [x, n], 2.3, f.way, 1.05); k.block(PALE, g, c + q * 1.2 - 0.28, c + q * 1.2 + 0.28, 0.5, 2.3, 0, 0.6); } for (const x of [-35.75, -41.6]) portrait(g, ux(x), 5.5, 0, PALE); }
    // The plan of the entablature follows the step.
    const q = (n) => n * w, p = [[-61.05, q(outer)], [-61.05, q(inner)], [-43.1, q(inner)], [-43.1, q(inner - 0.75)], [-34.25, q(inner - 0.75)], [-34.25, q(inner)], [-9.5, q(inner)], [-9.5, q(outer)]];
    entablature(w > 0 ? p : [...p].reverse());
    const par = { ...f, at: (u, y, d = 0) => f.at(u, y, d + 0.05) };
    attic(par, ...so(-61.05, -57.9), 9.6, 11.85, -0.5, 0, { strip: 0.6 }); attic(g, ...so(-43.05, -34.3), 9.6, 11.75, -1.2, 0.05, { strip: 1.9 }); attic(par, ...so(-54.6, -46.8), 9.6, 10.9, -0.45, 0, { panels: 3, strip: 0.5 }); attic(par, ...so(-30.6, -22.6), 9.6, 10.9, -0.45, 0, { panels: 3, strip: 0.5 });
    for (const [a, b] of [[-57.8, -54.7], [-46.7, -43.2], [-34.1, -30.7], [-22.5, -17.2]]) balusters(par, ...so(a, b), 9.6, 10.75, -0.25, { cope: COPPER });
    const line = f.spot(0, 0.05)[1]; for (const x of [-54.3, -52.9, -48.5, -47.1, -30.2, -28.9, -24.3, -23]) urn(x, line + 0.1 * w, 10.9, 1);
    [-42.2, -40.8, -36.6, -35.2].forEach((x, i) => statue(x, line - 0.75 * w, 11.72, f.way, i === 0 ? 3 : i % 3, 1.15, PALE));
    // The end toward the gate.
    const e = W(-61.05), en = (n) => -n * w, se = (a, b) => [en(a), en(b)].sort((i, j) => i - j);
    wall(CREAM, e, ...se(inner, outer), -1.8, 7.75, 0, [opening(e, en(43.2), 1.2, 1.5, 4.4, { frame: YELLOW, shut: 1, bars: [2, 5] }), opening(e, en(43.2), 1.1, 6, 7.2, { frame: YELLOW })]); skirt(e, ...se(inner, outer), 0.1);
    for (const n of [34.5, 35.6, 39.9, 41]) pilaster(e, en(n), { w: 0.7 }); const mid = en(37.75);
    if (!far) { k.hoop(YELLOW, e, [mid, 5.3], [[1.75, 0], [1.75, 0.14], [1.45, 0.16], [1.4, 0]], 18, 0, 0.5); k.block(YELLOW, e, mid - 1.8, mid + 1.8, 5, 5.3, 0, 0.16); }
    attic({ ...e, at: (u, y, d = 0) => e.at(u, y, d + 0.05) }, ...se(inner - 0.05, 41.6), 9.6, 11.85, -0.5, 0, { strip: 0.9 });
    // The back, toward the gardens.
    const o = w > 0 ? N(outer) : S(-outer), ox = (x) => (w > 0 ? -x : x), sp = (a, b) => [ox(a), ox(b)].sort((i, j) => i - j), open = [];
    if (w < 0) {
      const mids = [-45.2, -42.15, -39.05, -35.9, -32.7], right = [-29.3, -26.7, -24.1, -21.5, -18.95], left = [-48.9, -51.5, -54.1, -56.7, -59.3];
      for (const x of [...mids, ...right, ...left]) { const big = mids.includes(x); open.push(opening(o, x, 1.2, big ? 0.6 : 1.4, 4.5, { frame: YELLOW, fw: 0.2, bars: [2, 6], ...(big && { hood: 0.35, hoodm: YELLOW, cope: YELLOW, sill: false }) })); open.push(opening(o, x, 1.15, 6.1, 7.4, { arch: true, flat: 0.4, frame: YELLOW, fw: 0.2, bars: [2, 3] })); if (!far) { k.block(CREAM, o, x - 0.8, x + 0.8, 5.1, 5.85, 0, 0.03); if (big) relief(PALE, o, x - 0.6, x + 0.6, 5.2, 5.75, 0.03, { high: 0.12, cell: 0.13 }); else { k.block(OCHRE, o, x - 0.55, x + 0.55, 5.25, 5.72, 0.03, 0.07); k.pane(CREAM, o, x - 0.65, x + 0.65, 0.65, 1.15, 0.02); } } }
      wall(OCHRE, o, -61.05, -17.6, -1.8, 7.75, 0, open); skirt(o, -61.05, -17.6);
      for (const x of [-46.75, -43.7, -40.6, -37.5, -34.35, -31.2]) pilaster(o, x, { w: 0.75, m: OCHRE });
      if (!far) for (const x of [-47.6, -50.2, -52.8, -55.4, -58, -60.6, -30.6, -28, -25.4, -22.8, -20.2]) { k.block(OCHRE, o, x - 0.36, x + 0.36, 0.6, 7.7, 0, 0.06); }
      const pr = { ...o, at: (u, y, d = 0) => o.at(u, y, d + 0.02) }; attic(pr, -47.1, -30.9, 9.6, 10.8, -0.4, 0, { panels: 5, strip: 0.4 }); for (const x of [-46.8, -43.7, -40.6, -37.5, -34.35, -31.2]) urn(x, -outer - 0.02 + 0.2, 10.8, 1);
      for (const [a, b] of [[-61, -47.2], [-30.8, -17.6]]) { k.block(YELLOW, pr, a, b, 9.6, 10.65, -0.4, 0); k.block(COPPER, pr, a, b, 10.65, 10.77, -0.5, 0.12); if (!far) for (let x = a + 0.45; x < b - 0.3; x += 0.62) { k.pane(CREAM, pr, x - 0.2, x + 0.2, 9.85, 10.45, 0.02); } }
      // A terrace with stone posts, vases and steps toward the rose garden.
      k.block(BASE, o, -47.2, -30.9, -1.8, 0.5, 0, 6.4); for (const i of [0, 1, 2]) k.block(BASE, o, -41.5 - i * 0.3, -36.5 + i * 0.3, -1.8, 0.36 - i * 0.14, 6.4, 6.75 + i * 0.35);
      const posts = [-47, -44.3, -41.7, -36.3, -33.6, -31.1]; posts.forEach((x, i) => { k.block(GREY, o, x - 0.22, x + 0.22, 0.5, 1.5, 6, 6.4); const [a, b] = o.spot(x, 6.2); urn(a, b, 1.5, 0.75, BASE); if (i && i !== 3) for (const y of [0.85, 1.3]) k.block(IRON, o, posts[i - 1] + 0.22, x - 0.22, y, y + 0.05, 6.18, 6.24); });
    } else {
      for (let i = 0; i < 14; i++) { const x = -18.9 - i * 3.08; open.push(opening(o, ox(x), 1.15, 1.4, 4.3, { frame: CREAM, fw: 0.2, bars: [2, 5] })); open.push(opening(o, ox(x), 1.1, 6, 7.3, { frame: CREAM, fw: 0.18 })); }
      wall(OCHRE, o, ...sp(-61.05, -16.9), -1.8, 7.75, 0, open); skirt(o, ...sp(-61.05, -16.9)); k.block(CREAM, o, ...sp(-61.05, -16.9), 5.1, 5.35, 0, 0.08); const r = E(-16.9); wall(OCHRE, r, 41.4, outer, -1.8, 7.75, 0); skirt(r, 41.4, outer);
      entablature(box(-60, -16.9, 40, outer), { frieze: OCHRE });
    }
    flat(SLATE, -60.6, -16.9, ...[q(inner + 0.3), q(outer - 0.2)].sort((a, b) => a - b), 9.65);
    hip(SLATE, -60.4, -16.6, ...[q(inner + 0.5), q(outer + (w > 0 ? 0.5 : -0.4))].sort((a, b) => a - b), 9.7, 12.1);
    if (!far) for (const x of [-52, -27]) k.block(CREAM, f, ux(x) - 0.6, ux(x) + 0.6, 11, 13, -7.2, -6.5);

    // ---- the tower
    const [n0, n1] = w > 0 ? [34.1, 41.55] : [-41.15, -33.7], x0 = -16.55, x1 = -9.45, cx = (x0 + x1) / 2, cn = (n0 + n1) / 2, plan = box(x0, x1, n0, n1);
    for (const [way, t, c, l] of [["W", W(x0), -cn, n1 - n0], ["E", E(x1), cn, n1 - n0], ["N", N(n1), -cx, x1 - x0], ["S", S(n0), cx, x1 - x0]]) {
      const h = l / 2; wall(CREAM, t, c - h, c + h, 9.4, 15.9, 0, [opening(t, c, 1.15, 11.2, 13.3, { frame: YELLOW, fw: 0.28, fd: 0.12, gable: 0.6, hoodm: YELLOW, bars: [2, 4] })]);
      if (!far) { k.block(YELLOW, t, c - h, c + h, 9.4, 10.6, 0, 0.1); for (const q of [-1, 1]) { k.hoop(YELLOW, t, [c + q * 1.75, 13.1], [[0.5, 0], [0.48, 0.09], [0.4, 0.05], [0.01, 0.05]], 14); } }
      for (const q of [-1, 1]) { const a = c + q * (h - 0.42); k.block(YELLOW, t, a - 0.42, a + 0.42, 9.6, 15.05, 0, 0.13); if (far) k.block(RED, t, a - 0.5, a + 0.5, 15.05, 15.75, 0, 0.22); else capital(t, a, 0.8, 15.05, 15.75, 0.13, RED); }
      if (!far) { k.row(RED, t, c - h, c + h, 0.44, 0.18, 16.2, 16.72, 0.08, 0.4); k.row(YELLOW, t, c - h, c + h, 0.44, 0.2, 16.72, 16.85, 0.08, 0.55); }
      // The big round dormers, two of them with a dial, and the lantern's flat windows.
      const o = { ...t, at: (u, y, d = 0) => { const a = (u - c), e = d; return way === "W" ? [cx - e, y, -cn + a] : way === "E" ? [cx + e, y, -cn - a] : way === "N" ? [cx - a, y, -cn - e] : [cx + a, y, -cn + e]; } }, dial = way === (w > 0 ? "S" : "W") || way === (w > 0 ? "E" : "S");
      k.hoop(COPPER, o, [c, 19.75], [[1.12, 1.9], [1.12, 3.5]], far ? 6 : 16, 0, 0.5); k.block(COPPER, o, c - 1.12, c + 1.12, 18.2, 19.75, 1.9, 3.5); k.hoop(DEEP, o, [c, 19.75], [[1.12, 3.5], [1.2, 3.62], [1.05, 3.7], [0.01, 3.55]], far ? 6 : 16, 0, 0.5);
      if (far) k.block(dial ? GOLD : BRONZE, o, c - 0.5, c + 0.5, 18.9, 19.8, 3.5, 3.7);
      else {
        k.hoop(COPPER, o, [c, 19.35], [[0.86, 3.5], [0.84, 3.78], [0.7, 3.78], [0.66, 3.6]], 18); k.hoop(dial ? IRON : GLASS, o, [c, 19.35], [[0.68, 3.62], [0.01, 3.62]], 16);
        if (dial) { for (let i = 0; i < 12; i++) k.hoop(GOLD, o, [c, 19.35], [[0.62, 3.64], [0.42, 3.64]], 1, i / 12, i / 12 + 0.035); k.hoop(GOLD, o, [c, 19.35], [[0.16, 3.645], [0.01, 3.66]], 8); k.block(GOLD, o, c - 0.03, c + 0.03, 19.35, 19.9, 3.64, 3.67); k.block(GOLD, o, c, c + 0.36, 19.32, 19.38, 3.64, 3.67); } else { k.block(DEEP, o, c - 0.04, c + 0.04, 18.7, 20, 3.62, 3.68); k.block(DEEP, o, c - 0.65, c + 0.65, 19.31, 19.39, 3.62, 3.68); }
        relief(GOLD, o, c - 0.55, c + 0.55, 20.2, 20.72, 3.62, { arch: true, high: 0.3, cell: 0.13 }); for (const q of [-1, 1]) k.hoop(COPPER, o, [c + q * 1.15, 19.75], [[0.24, 3.5], [0.22, 3.72], [0.08, 3.74], [0.01, 3.78]], 9);
        k.block(COPPER, o, c - 0.72, c + 0.72, 21.75, 22.4, 1.95, 2.12); k.pane(GLASS, o, c - 0.5, c + 0.5, 21.9, 22.27, 2.13); k.pane(COPPER, o, c - 0.03, c + 0.03, 21.9, 22.27, 2.135);
      }
    }
    k.ledge(YELLOW, plan, [[0, 15.75], [0.15, 15.75], [0.17, 15.98], [0.25, 16.1], [0.08, 16.14]]); k.ledge(CREAM, plan, [[0.08, 16.14], [0.08, 16.75]]); k.ledge(YELLOW, plan, [[0.08, 16.72], [0.5, 16.85], [0.7, 16.98], [0.8, 17.2], [0.8, 17.3]]); if (far) k.ledge(RED, plan, [[0.14, 16.25], [0.14, 16.65]]);
    k.square(COPPER, cx, cn, [[4.55, 17.3], [4.55, 17.38], [4.2, 17.55], [4.28, 17.72], [4.12, 17.92], [3.5, 18.25], [2.95, 18.75], [2.5, 19.4], [2.2, 20.2], [2.05, 21], [1.98, 22.7]].slice(far ? 3 : 0));
    k.square(DEEP, cx, cn, [[2.02, 22.7], [2.08, 22.95], [2.35, 23.15], [2.5, 23.4], [2.52, 23.55]]); k.square(COPPER, cx, cn, [[2.5, 23.55], [2.0, 23.75], [1.35, 24.15], [0.85, 24.75], [0.5, 25.5], [0.32, 26.1], [0.3, 26.25]]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = cx + a * 2, n = cn + b * 2; k.square(COPPER, x, n, [[0.3, 20.8], [0.27, 22.7]]); k.square(DEEP, x, n, [[0.32, 22.7], [0.45, 23.1], [0.6, 23.4], [0.6, 23.58]]); k.turned(GOLD, x + a * 0.12, n + b * 0.12, [[0.16, 23.56], [0.07, 23.7], [0.09, 23.9], [0.24, 24.2], [0.1, 24.45], [0.13, 24.55], [0, 24.85]], far ? 4 : 8); if (!far) { for (let i = 0; i < 6; i++) { const y = 21.9 - i * 0.42, r = 2.32 + max(0, i - 2) * 0.13; k.turned(GOLD, cx + a * r, cn + b * r, [[0.05, y - 0.2], [0.16, y - 0.05], [0.13, y + 0.1], [0.04, y + 0.22]], 6); } } }
    if (far) k.turned(COPPER, cx, cn, [[0.25, 26.2], [0.2, 27.9]], 5); else m.body(COPPER, atlas(), [cx, cn], 26.2, w > 0 ? -2.3 : 2.3, 1);
    k.turned(GOLD, cx, cn, Array.from({ length: 7 }, (_, i) => [0.46 * sin((i / 6) * PI), 28.5 - 0.46 * cos((i / 6) * PI)]), far ? 6 : 12); s.bar(IRON, [cx, 28.9, -cn], [cx, 31.4, -cn], 0.06);
  }

  // ---- the baths at the end of the south wing
  {
    const x0 = -79.95, x1 = -61.4, n0 = -58.9, n1 = -40.8, plan = box(x0, x1, n0, n1);
    for (const [f, a, b, c] of [[W(x0), 40.8, 58.9, 5], [E(x1), -58.9, -45.8, 4], [N(n1), -x1, -x0, 5], [S(n0), x0, x1, 6]]) {
      const holes = []; for (let i = 0; i < c; i++) { const u = a + ((i + 0.5) * (b - a)) / c; holes.push(opening(f, u, 1.2, 1.2, 3.6, { frame: CREAM, hood: 0.35, bars: [2, 4] }), opening(f, u, 1.15, 5.6, 7.7, { frame: CREAM, bars: [2, 3] })); }
      wall(CREAM, f, a, b, -1.8, 9.1, 0, holes); skirt(f, a, b); k.block(YELLOW, f, a, b, 4.6, 4.85, 0, 0.1); for (const u of [a + 0.35, b - 0.35]) k.block(YELLOW, f, u - 0.35, u + 0.35, 0.55, 9.1, 0, 0.09);
    }
    k.ledge(YELLOW, plan, [[0, 9.1], [0.15, 9.1], [0.2, 9.5], [0.55, 9.75], [0.55, 9.95]]); k.ledge(DEEP, plan, [[0.6, 9.9], [0.62, 10.05], [0.4, 10.12]]); hip(COPPER, x0 - 0.4, x1 + 0.4, n0 - 0.4, n1 + 0.4, 10.08, 12.3, { inset: 7.4 });
    for (const [x, n] of [[-75, -46], [-66, -46], [-75, -54], [-66, -54]]) { const f = W(x); k.block(CREAM, f, -n - 0.5, -n + 0.5, 10.4, 12.7, -1.8, 0); k.block(YELLOW, f, -n - 0.6, -n + 0.6, 12.6, 12.8, -0.9, 0.1); }
  }
  for (const w of windows) w();
}
