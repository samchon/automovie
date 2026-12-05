import { test_engine_geometry_conic_field as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_conic_field.test";

/**
 * `AutoMovieEngineViewSectionField.prepare` and `read` carry a station's scalar
 * 2-jets (value, first and second derivative along the station) into the radial
 * six-jet `[R, R_s, R_phi, R_ss, R_s phi, R_phi phi]` without reinterpolating
 * them; `AutoMovieEngineConicFieldJet.AD` is the bivariate second-order algebra
 * they run in.
 *
 * Tolerance: a component agrees within `budget * scale + 256 epsilon` of the
 * larger magnitude, the budget 1e-7 unless named.
 *
 * Scenarios:
 *
 * 1. AD on the polynomial jet of (s, p) = (0.3, 0.4): product, sqrt, cbrt and
 *    quotient give the closed square, value, value and value; exp of the linear
 *    jet [0.7, 1, 2, 0, 0, 0] gives e^0.7 [1, 1, 2, 1, 2, 4] and log inverts
 *    it, all within 1e-12.
 * 2. Ellipses of half extents (scale aspect, scale) and reversed, for scales
 *    0.001, 1 and 1000 and aspects 1 to 64, with shoulders sqrt 2 - 1: at
 *    eleven phases from -0.17 to 2 pi + 0.13 the reading equals the implicit
 *    ellipse's six-jet, and its [R, R_phi, R_phi phi] equals the NUMBER
 *    algebra's `AutoMovieEngineViewConic.radius` exactly.
 * 3. Outline sources on one mm, a = scale (1 + s^2) and b = scale (2 + s), read at
 *    s = 0, 0.25, 0.5, 0.75 and 1: their station jets equal the closed
 *    polynomials, their ellipse satisfies scenario 2, and the square of four
 *    equal extents with shoulder 0.3 + 0.05 s reads the square diagonal
 *    identity at the four diagonals.
 * 4. Homothety in an active G2 end: extents (3, 2, 4, 1) times h(s) = 1 + s + s^2
 *    with shoulders (0.2, 0.4, 0.6, 0.3) read [h R, h' R, h R_phi, h'' R, h'
 *    R_phi, h R_phi phi] of the static curve, at s = 0, 0.5 and 1, inside every
 *    active end and at 0.13 and -0.21; at least one end is active.
 * 5. The curvature-owner tie and the moving G2 boundaries
 *    (`ConstructionConicFieldBoundary`) agree with their limits.
 * 6. Structured and JSON copies read the same jet; the geometry reads a ray at
 *    0.37; mutating a returned reading does not change the next; a stale copy
 *    (overwritten quarter extents) and a broken source are refused, the latter
 *    naming its failure; empty and malformed stations are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names scalar jet propagation, ellipse and polynomial checks, active G2 ends, copy behavior and input refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and reads radial fields at sampled stations and phases, observes all six jet components and exercises altered copies and malformed inputs.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating the implicit ellipse and station polynomials gives independent jets. Homothety scales the radius and angular jets by h, and uses h′ or h″ for the corresponding station derivatives.
 */
export function test_engine_geometry_conic_field(): void {
  verify();
}
