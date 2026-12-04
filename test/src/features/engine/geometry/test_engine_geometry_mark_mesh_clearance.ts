import { test_engine_geometry_mark_mesh_clearance as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mark_mesh_clearance.test";

/**
 * `markMeshClearance` draws each clearance witness as a segment from the front
 * surface to the back surface along the measured axis, flagged where the back
 * stands in front.
 *
 * Fixture: the unit right triangle at height z, measured along z against the
 * same triangle at z = 0.
 *
 * Scenarios:
 *
 * 1. Front at z = 0.1: every segment runs from z = 0.1 to z = 0 at one x and y,
 *    unflagged.
 * 2. Front at z = -0.1: every segment runs from z = -0.1 to z = 0, flagged.
 * 3. A mark carries kind `clearance`, path `lid/clearance/0` and its anchor.
 * 4. Out-of-range vertices and an unrepresentable endpoint are refused.
 * 5. Finite affine extrapolation preserves authored weights and a null anchor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names signed witness direction, marking metadata, finite extrapolation and input and endpoint refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Measures pairs of actual projected triangles and builds marks, then supplies explicit raw witnesses exercising invalid and extrapolative coordinates.
 * @evidence contracts/development/testing.md#independent-expectations Equal XY coordinates imply axis-aligned segments. The two authored front z values straddle the back's zero plane, so only the negative one is flagged.
 */
export function test_engine_geometry_mark_mesh_clearance(): void {
  verify();
}
