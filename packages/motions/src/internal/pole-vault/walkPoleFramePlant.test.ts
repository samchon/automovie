import { prepareAngle } from "./walk-pole-frame-plant/prepareAngle";
import { walkPoleFramePlant } from "./walkPoleFramePlant";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const DEG: number = Math.PI / 180;

test("meets the pole at the neutral angle when an interior elevation reaches it", () => {
  const plant = walkPoleFramePlant(1.4, 0.6, 4, 90, 20)!;
  assert.ok(Math.abs(prepareAngle(1.4, 0.6, 4)(plant.arm * DEG) - 90 * DEG) < 1e-12);
  // The grip lies on the straight arm and on the pole that reaches the floor.
  assert.ok(Math.abs(plant.high - (1.4 + 0.6 * Math.sin(plant.arm * DEG))) < 1e-12);
  assert.ok(Math.abs(Math.sin(-plant.pole * DEG) * 4 - plant.high) < 1e-12);
});

test("raises the arm fully when even the highest grip stays under the neutral angle", () => {
  // At e = 90° the grip is 2 m up a 4 m pole: 30° below horizontal, 120° to the arm.
  const plant = walkPoleFramePlant(1.4, 0.6, 4, 170, 20)!;
  assert.ok(Math.abs(plant.arm - 90) < 1e-12);
  assert.ok(Math.abs(plant.high - 2) < 1e-12);
  assert.ok(Math.abs(plant.pole + 30) < 1e-12);
});

test("refuses a pole too short to reach the floor from the lowest grip", () => {
  assert.equal(walkPoleFramePlant(1.4, 0.6, 0.5, 90, 0), undefined);
});
