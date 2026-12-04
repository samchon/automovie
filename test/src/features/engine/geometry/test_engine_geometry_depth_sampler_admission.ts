import { test_engine_geometry_depth_sampler_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_depth_sampler_admission.test";

/**
 * A mesh depth sampler indexes its copied triangle projection and refuses only
 * unrepresentable projected arithmetic.
 *
 * Oppositely wound affine sheets supply distinct depths at one point. Mutating
 * the original mesh leaves that answer intact. An uncovered finite query or
 * zero-area projection returns null. Overflowing projected arithmetic receives
 * an explicit refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the depth interval, snapshot, finite misses and the separate mesh, query and arithmetic refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Creates the public sampler with typed flat triangle arrays, mutates the original mesh and reads the actual envelope. Submits malformed coordinates and finite geometry with overflowing projections.
 * @evidence contracts/development/testing.md#independent-expectations The two affine Z depths are x + 2y and x + 2y + 4, giving 0.75 and 4.75 at (0.25,0.25). A point at (1,1) is outside both projected triangles. Opposite extreme projected bounds overflow only their total span.
 */
export function test_engine_geometry_depth_sampler_admission(): void {
  verify();
}
