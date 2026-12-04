import { test_engine_geometry_surface_tiers as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_surface_tiers.test";

/**
 * `mapSurfaceTier` carries a point bound to one tier's cage to another tier
 * through its surface coordinate (patch, s, t), and `locateSurfaceCoordinate`
 * admits such a coordinate.
 *
 * Fixture: the branched body's four tiers; 60 points spread over faces strictly
 * inside them (local coordinates in [0.02, 0.98]).
 *
 * Scenarios:
 *
 * 1. For every ordered pair of tiers, each point maps there and back to its own
 *    face within 1e-12, both maps reporting the same coordinate within 1e-15.
 * 2. A same-tier map is the identity, and a face's corner (1, 1) maps to its
 *    published corner coordinate.
 * 3. Tiers of different networks, a face out of range, u = 1.5, t = -0.1 and a
 *    patch the cage lacks are refused by their own diagnostics.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names transfer through the shared surface coordinate, endpoint identity and unrelated or invalid cages.
 * @evidence contracts/development/testing.md#behavioral-verification Samples all four tiers and maps interior and corner points between every ordered pair, then submits malformed coordinates and mismatched networks.
 * @evidence contracts/development/testing.md#independent-expectations A chart coordinate belongs to the same source surface across tiers, so mapping back must recover the original face coordinate. A mismatched network or out-of-domain value cannot establish that identity.
 */
export function test_engine_geometry_surface_tiers(): void {
  verify();
}
