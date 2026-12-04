import { test_engine_geometry_split_fan_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_refusals.test";

/**
 * A split with further seams refuses what it cannot realize at admission.
 *
 * Fixture: `ConstructionSplitFan` (a host circle of radius R = 25 sqrt(1 - (30
 * / 80)^2) mm at z = -30, seam 0 the chord x = +8 mm, seam 1 the chord x = -8
 * mm enclosing it, three fingers of radius 7 mm, 32 columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. An outer seam that does not enclose seam 0 (phases [-t / 2, pi - t]).
 * 2. A split with two children for two seams.
 * 3. A profile reach of 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the non-enclosing seam, mismatched child count and zero reach refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Submits one invalid fan premise per construction and checks its admission failure.
 * @evidence contracts/development/testing.md#independent-expectations A farther seam must enclose the inner one. Two separators require three children. A zero reach cannot establish a positive profile span.
 */
export function test_engine_geometry_split_fan_refusals(): void {
  verify();
}
