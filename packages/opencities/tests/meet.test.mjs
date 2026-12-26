import assert from "node:assert/strict";
import test from "node:test";
import { groundOfMap, insideBy, meeting } from "../src/builder/meet.mjs";

const D = 111320, ring = [[-0.02, -0.02], [-0.02, 0.02], [0.02, 0.02], [0.02, -0.02]], inside = insideBy([ring], [0, 0]);

test("the distance to a border is more than 0 inside and less outside", () => {
  assert.ok(Math.abs(inside(0, 0) - 0.02 * D) < 1);
  assert.ok(Math.abs(inside(0, 0.03) + 0.01 * D) < 1);
});
test("a map's ground is read between its heights, and only in its square", () => {
  const at = groundOfMap({ center: [0, 0] }, { hills: { half: 100, across: 3, low: 50, steps: [0, 100, 100, -200, 100, 100, -200, 100, 100] } });
  assert.ok(Math.abs(at(0, 0).up - 60) < 0.01);
  assert.ok(Math.abs(at(0, 50 / D).up - 65) < 0.01);
  assert.equal(at(0, 101 / D), null);
});
test("the ground is a neighbor's outside the border, the map's own well inside, and never jumps between", () => {
  const ground = meeting(() => 100, inside, [() => ({ up: 107, within: 9999 })], 500);
  assert.equal(ground(0, 0.021), 107);
  assert.equal(ground(0, 0), 100);
  for (let m = -600, before = 107; m <= 600; m += 20) { const v = ground(0, 0.02 - m / D); assert.ok(Math.abs(v - before) < 0.6, `${m} m: ${before} to ${v}`); before = v; }
});
test("a neighbor's ground fades out at the end of its own square, and unknown ground stays unknown", () => {
  assert.equal(meeting(() => 100, inside, [() => ({ up: 107, within: 0 })])(0, 0.03), 100);
  assert.equal(meeting(() => null, inside, [() => ({ up: 107, within: 9999 })])(0, 0.03), null);
  assert.equal(meeting(() => 100, inside, [() => null])(0, 0.03), 100);
});
