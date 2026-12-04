import { test_engine_geometry_conic_fidelity as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_conic_fidelity.test";

/**
 * `AutoMovieEngineViewSection` keeps a generic thin ellipse's source section:
 * the ellipse shoulder (the circle's, sqrt 2 - 1) does not turn concave in a
 * fixed polar approximation.
 *
 * Scenarios:
 *
 * 1. Boxes of half extents a and b with aspect 1, 2, 4, 8, 16, 32 and 64, both
 *    orientations and scales 0.001, 1 and 1000: all 512 interior angles read;
 *    the radius equals the exact ellipse's 1 / hypot(cos / a, sin / b) within
 *    1e-7 of the short half extent, satisfies the implicit equation (r cos /
 *    a)^2 + (r sin / b)^2 = 1 within 3e-7, and its polar curvature numerator
 *    r^2 + 2 r'^2 - r r'' is nonnegative to 64 epsilon of its size (the exact
 *    ellipse has rho^6 / (a^2 b^2) > 0).
 * 2. The four extreme guides read the half extents a, b, a, b within 64 epsilon of
 *    the larger, and the input box and shoulders are unchanged.
 * 3. For the support family [1, 1 + s, 1, 1] the interior radius at pi / 16, minus
 *    its exact conic, has equal one-sided station derivatives at s = 0 (steps
 *    1e-7, 5e-8, 2.5e-8, within 256 epsilon / step + 32 step^2).
 * 4. A section of half extents 20 with shoulders 0.55, 0.4, 0.35, 0.25 read at
 *    tiny negative phases 1e-20, 1e-30 and 1e-100 gives the limit jet (20, 0,
 *    20 - 400 kappa), with kappa the smaller of 1 / (40 w^2) over the two end
 *    weights w = 0.55 / 0.45 and 0.25 / 0.75, each component within 1e-6 x 20.
 * 5. A bare section admits geometry with its girth unmeasured. Measured
 *    admission requires a finite positive girth on the same source.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names ellipse scale and ratio coverage, extremal guides, support-station derivative and the small negative-phase limit.
 * @evidence contracts/development/testing.md#behavioral-verification Reads actual radial jets from prepared sections and checks implicit geometry, signed curvature, input preservation and one-sided differences.
 * @evidence contracts/development/testing.md#independent-expectations Solving the ellipse equation on a radial ray gives 1 over the norm of (cos φ/a, sin φ/b). Exact curvature is positive. The station comparison and endpoint curvature use their stated independent tolerances.
 */
export function test_engine_geometry_conic_fidelity(): void {
  verify();
}
