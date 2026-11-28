import { AutoMovieEnginePopulationFormation } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../internal/predicates";

/**
 * `rotateFormationLocalOffset` turns a unit-local offset by a positive-Y
 * heading in degrees, the rotation Engine formation placement and the Motions
 * instance posture share.
 *
 * Scenarios:
 *
 * 1. A heading of 0 keeps the offset.
 * 2. At 90 degrees the unit's +x becomes world -z and its +z becomes world +x,
 *    while y is untouched.
 * 3. At 180 degrees both horizontal axes reverse.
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
        AutoMovieEnginePopulationFormation.rotateFormationLocalOffset(
          offset,
          heading,
        ),
        expected,
        1e-12,
      ),
    ),
  );
}
