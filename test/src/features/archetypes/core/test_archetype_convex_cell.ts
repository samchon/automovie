import { test_archetype_convex_cell as verify } from "../../../../../packages/archetypes/src/core/test_archetype_convex_cell.test";

/**
 * Declared convex cells own their visible closed solids, mass and colliders.
 *
 * Scenarios:
 *
 * 1. An off-origin 2 by 3 by 4 metre box cell, rotated 30 degrees about Z and
 *    translated, retains its analytic centroid and full inertia tensor.
 * 2. Two separated wall cells with unequal thickness allocate mass by their own
 *    volumes and retain two hulls with a two-metre empty interval.
 * 3. Mutating the caller's points after build changes neither mesh nor hull.
 * 4. Empty, singleton and coplanar point sets and repeated part ids refuse through
 *    the public builder rather than returning a proxy solid.
 * 5. One admitted box cell serves moving and fixed rigid instances. They retain
 *    shared mesh identity and separately placed colliders through articulation,
 *    explicit repose and prefixed placed assemblies.
 * 6. Fracturing one wall cell preserves each piece's actual mesh, hull and
 *    analytic mass properties, with total mass conserved across both pieces.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes local and world hull corners, transferred mass properties, safely reused geometry, caller mutations and cell conservation after fracture.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises public convex-cell and builder calls, reads world and local shapes and moments, and verifies a detached cell's actual geometry. It also checks caller mutation, malformed and duplicate cells, geometry reuse, repose and placed articulation.
 * @evidence contracts/development/testing.md#independent-expectations A rectangular solid has volume given by the product of its sides and central moments given by each perpendicular pair of squared sides times mass over twelve. The authored rotation and translation give the eight world corners. Volume weights and the parallel-axis theorem give the separated body tensor.
 */
export function test_archetype_convex_cell(): void {
  verify();
}
