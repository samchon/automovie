import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readStrikingRollHandGrid } from "./readStrikingRollHandGrid";

test("samples the untilted axis once around and each 10-degree tilt at eight bearings, twelve turns each", () => {
  // Tilt 0 has no bearing, so it takes one bearing: 12 turns. A 20-degree cone
  // adds tilts 10 and 20 at 8 bearings x 12 turns each.
  const grid = readStrikingRollHandGrid(20);
  assert.equal(grid.length, 12 + 2 * 8 * 12);
  assert.equal(grid.filter(([tilt]) => tilt === 0).length, 12);
  assert.ok(grid.every(([tilt, around, turn]) => tilt! <= 20 && around! < 360 && turn! < 360));
});

test("keeps a cone edge that falls on the grid despite rounding", () => {
  assert.ok(readStrikingRollHandGrid(30 - 1e-12).some(([tilt]) => tilt === 30));
  assert.equal(readStrikingRollHandGrid(0).length, 12);
});
