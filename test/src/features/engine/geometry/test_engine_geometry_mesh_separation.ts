import { test_engine_geometry_mesh_separation as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_separation.test";

/**
 * A resident separation query (`createMeshSeparationQuery`) certifies that a
 * complete feature (point, segment or face fan) clears the resident mesh by a
 * gap, keeping the limiting triangle's original ordinal and spending one shared
 * work budget; an attachment is admitted only for its real support.
 *
 * Fixture: the resident triangle (0,0,0), (2,0,0), (0,2,0); the face above it
 * at z = 1.
 *
 * Scenarios:
 *
 * 1. The face above clears 0.5 on its bounding box alone (no limiting triangle,
 *    one unit of work); at its exact limit 1 it is not certified, with a lower
 *    bound in (1 - 1e-12, 1) at triangle 0.
 * 2. A segment crossing the triangle bounds to 0; gap 0 still certifies the face
 *    above but not a point on the triangle; a fan touching at its root and
 *    crossing elsewhere is not certified.
 * 3. Overwriting the source buffers changes nothing; a collapsed resident triangle
 *    acts as its point.
 * 4. Fourteen stacked sheets (two at z = 0) keep the lower original ordinal 0 and
 *    a lower bound in (0.5 - 1e-12, 0.5] for (0.25, 0.25, 0.5).
 * 5. Budgets 0 and 1 are exhausted ("exhausted") and stay spent at 0.
 * 6. An attachment fan around (0.5, 0.5, 0) on triangle 0 with weights (0.5, 0.25,
 *    0.25) is certified; supports naming only triangle 1, and a fan missing a
 *    point, are refused ("attachment"); with a second triangle across the edge,
 *    a fan at the shared edge's midpoint supported by both is certified.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names proof margin, complete features, ownership, ordinal ties, spent work and support admission.
 * @evidence contracts/development/testing.md#behavioral-verification Builds resident queries with real triangles, submits points or segments or fans, changes source buffers and compares support-certified or refused receipts.
 * @evidence contracts/development/testing.md#independent-expectations The parallel face is exactly 1 above the resident triangle. Touch and crossing have distance zero. The geometric support point is reconstructed from the written barycentrics.
 */
export function test_engine_geometry_mesh_separation(): void {
  verify();
}
