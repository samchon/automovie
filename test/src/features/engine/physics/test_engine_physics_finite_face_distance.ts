import { test_engine_physics_finite_face_distance as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_finite_face_distance.test";

/**
 * Measure a point against a finite rectangle in its local XZ plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers both sides of the plane and a diagonal miss beyond its finite corner.
 * @evidence contracts/development/testing.md#behavioral-verification Reuses the public prepared distance query for interior, edge and corner projections.
 * @evidence contracts/development/testing.md#independent-expectations The corner offsets in micrometres are 1, 2 and 2, giving a length of 3.
 */
export function test_engine_physics_finite_face_distance(): void {
  verify();
}
