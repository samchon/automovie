import { test_engine_geometry_spatial_query_candidates as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_spatial_query_candidates.test";

/**
 * `collectSpatialQueryCandidates(tree, subject, cell, population)` returns the
 * entries whose boxes overlap the subject's ("overlap", boundaries included) or
 * share a grid cell of width `cell` with it ("shared-cell"), sorted by their
 * first shared cell in x, y, z, then by ordinal.
 *
 * Fixture: unit cubes along x with lows 0 (ordinal 3), 1.5 (ordinal 0), 2.2
 * (ordinal 1) and 5 (ordinal 2); the subject [1, 2] x [0, 1] x [0, 1]; cell 1.
 *
 * Scenarios:
 *
 * 1. Overlap: the cubes at 1.5 and at 0 (touching at x = 1) qualify; both first
 *    share cell 1, so ordinal orders them: [0, 3], by reference.
 * 2. Shared cell: the cube at 2.2 also shares cell 2 and sorts after them by its
 *    first shared cell: [0, 3, 1].
 * 3. An infinite cell puts every coordinate in cell 0: all four, by ordinal.
 * 4. Cell widths 0 and -1 are refused ("positive cell width").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names closed overlap, shared-cell order and identity, infinite cell and invalid widths.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the actual spatial tree in overlap and shared-cell modes and reads ordering and original object identities.
 * @evidence contracts/development/testing.md#independent-expectations The written intervals meet at x = 1 and share cell 2 with the next cube only in shared-cell mode. Ties use ordinal, and infinite width maps all positions to cell zero.
 */
export function test_engine_geometry_spatial_query_candidates(): void {
  verify();
}
