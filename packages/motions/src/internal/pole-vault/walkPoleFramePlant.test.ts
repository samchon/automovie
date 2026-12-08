import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareAngle } from "./walk-pole-frame-plant/prepareAngle";
import { walkPoleFramePlant } from "./walkPoleFramePlant";
import { assertDeepClose } from "../test/motions/assertDeepClose";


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

test("limits the arm by the authored lean even where the wrist allows it higher", () => {
  // A 2 m pole leaned 60 degrees from upright stands 30 degrees above the floor;
  // its grip at 1 m meets a level arm from a shoulder at 1 m.
  const plant = walkPoleFramePlant(1, 0.25, 2, 90, 60)!;
  assert.ok(Math.abs(plant.arm) < 1e-10);
  assert.ok(Math.abs(plant.high - 1) < 1e-10);
  assert.ok(Math.abs(plant.pole + 30) < 1e-10);
});

test("plants a vertical pole exactly at the lowest grip and refuses one an ulp shorter", () => {
  // The arm hangs 0.5 m below a shoulder at 1.25 m: the grip is 0.75 m up.
  const plant = walkPoleFramePlant(1.25, 0.5, 0.75, 90, 0)!;
  assertDeepClose([plant.arm, plant.high, plant.pole], [-90, 0.75, -90]);
  assert.equal(walkPoleFramePlant(1.25, 0.5, 0.75 - 2 ** -53, 90, 0), undefined);
});
