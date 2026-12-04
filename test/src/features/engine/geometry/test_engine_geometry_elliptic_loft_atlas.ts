import { test_engine_geometry_elliptic_loft_atlas as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_elliptic_loft_atlas.test";

/**
 * `createEllipticLoftAtlas` turns cubic ellipse profiles into an open bicubic
 * atlas whose patches share their boundary controls, outward facing.
 *
 * Fixture: two 0.05 m spans of the constant ellipse of half axes 0.02 (x) and
 * 0.01 (z), analytic-cylinder domain, tolerance 1e-4. The cubic quarter arc
 * departs from the circle by at most 0.000273 of its radius.
 *
 * Scenarios:
 *
 * 1. Four patches per span; each quarter's last control column is the next
 *    quarter's first, and each first span's last row the second's first.
 * 2. The arc deviation bound is 0.000273 x 0.02.
 * 3. Realized, the mesh completes and qualifies; every vertex lies on the ellipse
 *    within that bound, between y 0 and 0.1 (no cap), its normal outward.
 * 4. The second span's x radius rising (0.02, 0.025, 0.025, 0.03) creases the seam
 *    at y = 0.05: at (0.02, 0.05, 0) both normal limits appear (y components 0
 *    and below -0.1).
 * 5. A zero radius control, a gap between spans, a reversed interval, unequal z
 *    radii at the seam and a zero vertex budget are refused; one cell of budget
 *    realizes incomplete.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names angular and axial coefficient sharing, ellipse fit and normals, crease limits and incomplete work or refused recipes.
 * @evidence contracts/development/testing.md#behavioral-verification Creates and realizes the two-span atlas, examining control IDs, retained metre vertices, crease normals, malformed spans and exhausted work.
 * @evidence contracts/development/testing.md#independent-expectations Four quarter arcs cover every span. The independent cubic circle-arc bound scaled by 0.02 constrains radial error. A changed x-radius slope at the shared layer gives two normal limits.
 */
export function test_engine_geometry_elliptic_loft_atlas(): void {
  verify();
}
