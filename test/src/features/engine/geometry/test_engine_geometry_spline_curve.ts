import { test_engine_geometry_spline_curve as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_spline_curve.test";

/**
 * `AutoMovieEngineSplineCurve` is a closed planar uniform periodic cubic
 * B-spline of N control points, coefficients [x_0..x_{N-1}, z_0..z_{N-1}],
 * phase t mapped to u = N t / 2 pi: `evaluate` and `jet` read it with phase
 * derivatives, `interpolate` finds the controls through N points at phases 2 pi
 * m / N, and `project` fits samples by least squares, optionally penalized.
 *
 * Fixture: N = 8 points of the ellipse (3 cos, 2 sin) at its knot phases.
 *
 * Scenarios:
 *
 * 1. At a knot the curve is (P_{i-1} + 4 P_i + P_{i+1}) / 6 of its controls.
 * 2. `interpolate` meets all 8 points within 1e-9, and the controls' mean is the
 *    curve's mean, 0.
 * 3. The phase derivatives equal central differences of `jet` within 1e-6, and
 *    `evaluate` agrees with `jet`; t and t + 2 pi read the same.
 * 4. `project` of 32 samples of the interpolated curve onto 8 controls recovers
 *    those controls within 1e-9; a cutoff smooths but still keeps the mean; a
 *    wave of 3 cycles fitted with cutoff 3 keeps exactly half the unpenalized
 *    controls; 30 samples are refused.
 * 5. `width` is N.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names periodic interpolation, phase derivatives, recovered controls, independent smoothing and inadmissible sample count.
 * @evidence contracts/development/testing.md#behavioral-verification Interpolates eight ellipse samples, reads and differentiates the spline at known phases, and projects fixed sample sets under several penalties.
 * @evidence contracts/development/testing.md#independent-expectations The periodic cubic knot stencil is (1,4,1)/6. Central differences supply derivative references. A pure retained harmonic at the cutoff has half the unpenalized controls under the documented rule.
 */
export function test_engine_geometry_spline_curve(): void {
  verify();
}
