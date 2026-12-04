import { test_engine_math_rigid_mesh_transform_admission as verify } from "../../../../../packages/engine/src/math/test_engine_math_rigid_mesh_transform_admission.test";

/**
 * Invalid correspondence cannot be laundered into a finite rigid result.
 * Scenarios:
 *
 * 1. Misaligned buffers and absent, duplicate or outside vertices refuse.
 * 2. Unrepresentable centering refuses.
 * 3. A following valid call remains usable, and unused coordinates do not enter
 *    the fit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers malformed XYZ correspondence, finite centering and a later valid fit.
 * @evidence contracts/development/testing.md#behavioral-verification Calls fitRigidMeshTransform directly on misaligned buffers, invalid vertex selections and coordinates that overflow centering. A separate valid selection skips unselected coordinates.
 * @evidence contracts/development/testing.md#independent-expectations Vertex 2 lies past a two-vertex buffer. The valid pair has target centroid (0.5, 1, 0), and selecting one vertex keeps its exact target.
 */
export function test_engine_math_rigid_mesh_transform_admission(): void {
  verify();
}
