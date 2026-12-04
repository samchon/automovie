import { test_engine_geometry_split_seam_curve as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_seam_curve.test";

/**
 * `AutoMovieEngineConstructionSplitSeam.create` builds a curved seam on a
 * realized host that leaves both forks along the host's own surface.
 *
 * Fixture: `ConstructionSplitSeam` (host end circle R = 25 sqrt(1 - (30 /
 * 80)^2) mm at z = -30 split along [0, pi], forks A = (R, 0, -30) and B = (-R,
 * 0, -30), seam plane y = 0, legs at y = +-0.0105 with rails 0.03 m, profile
 * knots [0.008, 0.005], [0.0232, 0.006], [0.0383, 0.005] m, corner pi / 8, 32
 * columns, 4 rows).
 *
 * Scenarios:
 *
 * 1. The seam's ends are A and B within 1e-9 mm; its tangent at A is the host's
 *    station direction out of the end read on the host's realized surface (in y
 *    = 0, within 0.05 of the closed form (r'(s), 0, -1) with r'(0.03) = -0.025
 *    (0.03 / 0.08^2) / sqrt(1 - (0.03 / 0.08)^2)), and at B the reverse of the
 *    host's, within 1e-9.
 * 2. It passes through every knot (nearest of 401 shares refined by 60
 *    golden-section steps, within 1e-6 mm), and every point lies in y = 0
 *    within 1e-9 mm.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names endpoint positions and tangents, authored knot reach and the common seam plane.
 * @evidence contracts/development/testing.md#behavioral-verification Creates the actual seam from a realized host and samples positions, endpoint directions and nearest profile knots.
 * @evidence contracts/development/testing.md#independent-expectations The known ring gives A and B. Differentiating its radius law gives the outward station direction. The listed knots and y = 0 constrain the entire seam.
 */
export function test_engine_geometry_split_seam_curve(): void {
  verify();
}
