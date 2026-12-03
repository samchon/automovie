import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineRigidTransform` carries points and directions between a frame
 * and its parent.
 *
 * Scenarios: the frame stands at (1, 2, 3), turned 90 degrees about +Y, which
 * takes +X to -Z.
 *
 * 1. Its point (2, 0, 0) is the parent's (1, 2, 1).
 * 2. The parent's (1, 2, 1) is its point (2, 0, 0).
 * 3. Its direction (2, 0, 0) is the parent's (0, 0, -2), without the position.
 * 4. The parent's direction (0, 0, -2) is its direction (2, 0, 0).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Gives the frame, its rotation convention and the point and direction results in each frame.
 * @evidence contracts/development/testing.md#behavioral-verification Binds the same rigid frame to the four public readers and supplies literal points and directions.
 * @evidence contracts/development/testing.md#independent-expectations The positive Y quarter turn sends positive X to negative Z. Translation changes the point by (1, 2, 3), while the direction only rotates.
 */
export function test_engine_math_rigid_transform_points(): void {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  };
  TestValidator.predicate(
    "a point is placed in the parent",
    vclose(
      AutoMovieEngineRigidTransform.preparePoint(frame)({ x: 2, y: 0, z: 0 }),
      { x: 1, y: 2, z: 1 },
      1e-12,
    ),
  );
  TestValidator.predicate(
    "a parent's point is read in the frame",
    vclose(
      AutoMovieEngineRigidTransform.prepareLocalPoint(frame)({ x: 1, y: 2, z: 1 }),
      { x: 2, y: 0, z: 0 },
      1e-12,
    ),
  );
  TestValidator.predicate(
    "a direction is turned into the parent",
    vclose(
      AutoMovieEngineRigidTransform.prepareDirection(frame)({ x: 2, y: 0, z: 0 }),
      { x: 0, y: 0, z: -2 },
      1e-12,
    ),
  );
  TestValidator.predicate(
    "a parent's direction is read in the frame",
    vclose(
      AutoMovieEngineRigidTransform.prepareLocalDirection(frame)({
        x: 0,
        y: 0,
        z: -2,
      }),
      { x: 2, y: 0, z: 0 },
      1e-12,
    ),
  );
}
