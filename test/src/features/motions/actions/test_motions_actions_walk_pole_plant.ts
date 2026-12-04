import { TestValidator } from "@nestia/e2e";

import {
  walkPoleFramePlant,
} from "../../../../../packages/motions/src/internal/pole-vault/walkPoleFramePlant";
import { nclose } from "../../internal/nclose";

/**
 * The plant places the pole's tip on the floor with a straight arm.
 *
 * Scenarios:
 *
 * 1. Known arm and pole elevations reproduce zero, acute and obtuse grip angles.
 * 2. The authored lean limits the arm even when the wrist would allow it higher.
 * 3. A vertical pole plants at the lowest grip. The adjacent shorter pole is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The plant preserves the floor, wrist and lean constraints.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the plant owner with interior, clamped and infeasible inputs.
 * @evidence contracts/development/testing.md#independent-expectations Builds the shoulder height from the vertical sides of two triangles and checks the known angles and floor residual.
 */
export function test_motions_actions_walk_pole_plant(): void {
  const radians: number = Math.PI / 180;
  const reach: number = 0.25;
  const length: number = 2;
  // These angles are specified by the fixture. The tolerance allows for
  // floating-point evaluation of its triangles and the plant geometry.
  const resolution: number = 1e-10;
  for (const [arm, pole] of [
    [-30, 30],
    [0, 30],
    [80, 85],
  ] as const) {
    const height: number = length * Math.sin(pole * radians);
    const shoulder: number = height - reach * Math.sin(arm * radians);
    const plant: ReturnType<typeof walkPoleFramePlant> = walkPoleFramePlant(
      shoulder,
      reach,
      length,
      arm + pole,
      0,
    );
    TestValidator.predicate(
      `the plant with a ${arm + pole} degree grip angle`,
      plant !== undefined &&
        nclose(plant.arm, arm, resolution) &&
        nclose(plant.pole, -pole, resolution) &&
        nclose(plant.high, height, resolution) &&
        nclose(plant.high + length * Math.sin(plant.pole * radians), 0, resolution),
    );
  }

  const leaned: ReturnType<typeof walkPoleFramePlant> = walkPoleFramePlant(
    1,
    reach,
    length,
    90,
    60,
  );
  TestValidator.predicate(
    "the pole leans sixty degrees from upright",
    leaned !== undefined &&
      nclose(leaned.arm, 0, resolution) &&
      nclose(leaned.high, 1, resolution) &&
      nclose(leaned.pole, -30, resolution),
  );

  const vertical: ReturnType<typeof walkPoleFramePlant> = walkPoleFramePlant(
    1.25,
    0.5,
    0.75,
    90,
    0,
  );
  TestValidator.predicate(
    "the shortest pole just reaches vertically at the lowest grip",
    vertical?.arm === -90 && vertical.high === 0.75 && vertical.pole === -90,
  );
  TestValidator.predicate(
    "a pole one representable length shorter misses the floor",
    walkPoleFramePlant(1.25, 0.5, 0.75 - 2 ** -53, 90, 0) === undefined,
  );
}
