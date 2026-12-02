import { AutoMovieEnginePopulationFormation } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../internal/predicates";

/**
 * `prepareRotateFormationLocalOffset` turns a unit-local offset by a positive-Y
 * heading in degrees, the rotation Engine formation placement and the Motions
 * instance posture share.
 *
 * Scenarios:
 *
 * 1. A heading of 0 keeps the offset.
 * 2. At 90 degrees the unit's +x becomes world -z and its +z becomes world +x,
 *    while y is untouched.
 * 3. At 180 degrees both horizontal axes reverse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the unit-local offset, the positive Y axis and the heading in degrees.
 * @evidence contracts/development/testing.md#behavioral-verification Binds each heading and reads the same authored offset through the public rotation.
 * @evidence contracts/development/testing.md#independent-expectations A quarter turn swaps the horizontal components with one sign change, a half turn reverses both, and Y stays fixed.
 */
export function test_engine_space_formation_local_offset(): void {
  const offset: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const cases: [number, IAutoMovieVector3][] = [
    [0, { x: 1, y: 2, z: 3 }],
    [90, { x: 3, y: 2, z: -1 }],
    [180, { x: -1, y: 2, z: -3 }],
  ];
  TestValidator.predicate(
    "the heading turns offsets about +Y",
    cases.every(([heading, expected]: [number, IAutoMovieVector3]): boolean =>
      vclose(
        AutoMovieEnginePopulationFormation.prepareRotateFormationLocalOffset(
          heading,
        )(offset),
        expected,
        1e-12,
      ),
    ),
  );
}
