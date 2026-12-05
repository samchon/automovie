import { test_engine_geometry_construction_rollback as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_rollback.test";

/**
 * A join that breaks a premise leaves its part's whole subtree out and its host
 * exactly as the host realizes alone (`IAutoMovieConstructionDiagnostic`): the
 * same chains and skin, bit for bit, with only the join's diagnostic added.
 *
 * Fixture: a beam (radius 0.03 m, length 0.2 m along +z from x = -0.1) and a
 * post (radius 0.015 m, length 0.08 m along +y from y = y0) merged by point
 * seeds as `blend.post`.
 *
 * Scenarios:
 *
 * 1. The post at y0 = 0.2 meets nothing: a diagnostic on `blend.post`, no join,
 *    the beam's chain alone, and skin owners, positions and indices identical
 *    to the beam's realized alone.
 * 2. The post at y0 = 0 meets the beam and its skin's indices differ.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the rejected join's diagnostic, host preservation, subtree omission and successful-join contrast.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes the beam alone and with separated or intersecting posts, then compares diagnostic IDs, chains, positions, owners and indices.
 * @evidence contracts/development/testing.md#independent-expectations The offset post is disjoint from the beam, so its failed join adds only a diagnostic. An intersecting post changes the host's skin topology.
 */
export function test_engine_geometry_construction_rollback(): void {
  verify();
}
