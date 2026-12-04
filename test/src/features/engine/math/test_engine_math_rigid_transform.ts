import { test_engine_math_rigid_transform as verify } from "../../../../../packages/engine/src/math/test_engine_math_rigid_transform.test";

/**
 * `AutoMovieEngineRigidTransform` composes rigid frames, reads one in
 * another's frame and finds the parent that places a held child.
 *
 * Scenarios:
 *
 * 1. A child 1 m along a parent's +X, the parent at (0, 1, 0) turned 90
 *    degrees about +Y, stands at (0, 1, -1), turned the parent's 90 degrees
 *    and its own.
 * 2. Reading that world frame relative to the parent returns the child's own
 *    frame.
 * 3. The parent that places the child at that world frame is the parent.
 * 4. A resolved bone's frame is its world position and rotation.
 * 5. A frame composed with its inverse is the identity.
 */
export function test_engine_math_rigid_transform(): void {
  verify();
}
