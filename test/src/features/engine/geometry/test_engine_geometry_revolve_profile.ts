import { test_engine_geometry_revolve_profile as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_revolve_profile.test";

/**
 * `revolveProfile` turns a radius profile about the y axis into a
 * closed-seam ring mesh.
 *
 * Fixture: the profile (0,-1), (1,-1), (1,1), (0,1) at 8 segments.
 *
 * Scenarios:
 *
 * 1. 9 rings (the seam repeated) of 4 points, 8 x 3 x 2 triangles, and the 8 x 2
 *    triangles at the two poles reported degenerate; the same input revolves
 *    to the same mesh.
 * 2. One point ("needs at least two points"), 2 segments ("a safe integer >= 3")
 *    and a negative radius ("profile[0] radius must be >= 0") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shared seam rings, pole triangles, deterministic output and malformed profiles.
 * @evidence contracts/development/testing.md#behavioral-verification Revolves a four-point radius profile, inspects emitted indices and degenerate triangle receipts, and varies the point, segment and radius inputs.
 * @evidence contracts/development/testing.md#independent-expectations Eight segments plus the repeated seam give nine rings. Three bands with two triangles per segment give 48 faces. Collapsed poles give the stated degeneracies.
 */
export function test_engine_geometry_revolve_profile(): void {
  verify();
}
