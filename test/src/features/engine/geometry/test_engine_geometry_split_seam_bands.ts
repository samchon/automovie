import { test_engine_geometry_split_seam_bands as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_seam_bands.test";

/**
 * A split with a curved seam realizes its two bands along the seam and the
 * host's arcs.
 *
 * Fixture: `ConstructionSplitSeam` (host end circle R = 25 sqrt(1 - (30 /
 * 80)^2) mm at z = -30 split along [0, pi], forks A = (R, 0, -30) and B = (-R,
 * 0, -30), seam plane y = 0, legs at y = +-0.0105 with rails 0.03 m, profile
 * knots [0.008, 0.005], [0.0232, 0.006], [0.0383, 0.005] m, corner pi / 8, 32
 * columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. No diagnostic; the faces are the host, both legs and both bands.
 * 2. Arc columns outside the corner window (2 <= k <= 14): the band copies the
 *    host's 2-jet (point within 1e-6 mm of the host's circle, cross direction
 *    and `uu / |u|^2` within 1e-9).
 * 3. Seam columns (17 <= k <= 31): the point lies in y = 0 within 1e-9 mm and on
 *    the seam within 1e-6 mm of `seam.at` at its arclength share; for 19 <= k
 *    <= 29 the cross direction is (0, 1, 0) for band a and (0, -1, 0) for band
 *    b within 1e-9 and the second derivative vanishes.
 * 4. Band a's chord column k is band b's 48 - k in the start cycles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names host arc jets, seam-plane rulings, reversed band correspondence and face population.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a curved-seam split and reads both band jets and start cycles against its host and seam curves.
 * @evidence contracts/development/testing.md#independent-expectations The authored host circle determines arc points. Straight cross-seam rulings have opposite y directions and zero second derivatives, and the reversed seam column is 48−k.
 */
export function test_engine_geometry_split_seam_bands(): void {
  verify();
}
