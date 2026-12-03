import { AutoMovieEnginePhysics } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Measure a point against a finite rectangle in its local XZ plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers both sides of the plane and a diagonal miss beyond its finite corner.
 * @evidence contracts/development/testing.md#behavioral-verification Reuses the public prepared distance query for interior, edge and corner projections.
 * @evidence contracts/development/testing.md#independent-expectations The corner offsets in micrometres are 1, 2 and 2, giving a length of 3.
 */
export function test_engine_physics_finite_face_distance(): void {
  const distance = AutoMovieEnginePhysics.prepareFiniteFaceDistance(0.1, 0.02);
  TestValidator.equals("on face", distance({ x: 0.09, y: 0, z: 0.01 }), 0);
  TestValidator.equals(
    "behind face",
    distance({ x: 0, y: -0.003, z: 0 }),
    0.003,
  );
  TestValidator.predicate(
    "past edge",
    nclose(distance({ x: 0, y: 0, z: -0.021 }), 0.001, 1e-15),
  );
  TestValidator.predicate(
    "diagonal corner miss",
    nclose(
      distance({ x: -0.100001, y: 0.000002, z: 0.020002 }),
      0.000003,
      1e-15,
    ),
  );
  const tiny = AutoMovieEnginePhysics.prepareFiniteFaceDistance(1e-13, 1e-13);
  TestValidator.predicate(
    "sub-picometre corner miss",
    nclose(tiny({ x: 2e-13, y: -2e-13, z: 3e-13 }), 3e-13, 1e-27),
  );
}
