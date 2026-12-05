import { test_engine_geometry_conic_projective as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_conic_projective.test";

/**
 * A positive rational clock cannot change the geometric curve or its polar jet.
 *
 * Fixture: a degree-elevated exact ellipse quarter of half extents a and b, as
 * a rational cubic with end weights 1 and k^3, inner weights u k and u k^2,
 * where w = sqrt(1/2), u = (1 + 2 w) / 3 and q = 2 w / (1 + 2 w); weight i
 * scaled by k^i is exactly the reparametrization t = k v / (1 - v + k v), so
 * the curve does not move.
 *
 * Scenarios:
 *
 * 1. For aspects 1 to 64, both orientations, scales 0.001, 1 and 1000, and k from
 *    1e-100 to 1e100, the radius and its two angular derivatives at the ends,
 *    near both ends and at 33 interior shares equal the independent implicit
 *    ellipse's within 2e-9 (the oracle's comparison); a made 0.01 slope error
 *    is rejected by the same comparison.
 * 2. G2 preparations (`AutoMovieEngineConicHermite.create(1, 1, sqrt 2 - 1, tau)`)
 *    with tau from 1e-12 to 1e-240 give a circle: the radius within 1e-7 of 1,
 *    and the polar curvature numerator nonnegative to 256 epsilon of its size,
 *    at seven shares of the arc.
 * 3. The projective readings (`AutoMovieEngineConicHermiteField.projective`) of a
 *    patch at clocks -700, 0 and 700 in the plain and the source-Hessian
 *    algebras: the clocked logarithms equal log w_i + i clock (plus log 3 on
 *    the two inner controls) minus the logarithm of the sum of their
 *    exponentials, computed independently with the largest subtracted, within
 *    1e-9 of their size; at most four primal reads are spent; two queries share
 *    no result array.
 * 4. Raw rays (`AutoMovieEngineConicArc.locate`) at aspects and scales 0.001, 1
 *    and 1000, shoulders 1e-12 to 1 - epsilon and six phases are found with a
 *    native parameter; at shoulder sqrt 2 - 1 (the exact ellipse) the point,
 *    the unit tangent and the radial jet equal the implicit ellipse's within
 *    2e-9 of the larger of the scale and the value; two queries share no result
 *    array.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the rational clock fixtures, extreme scales, angular derivatives, normalized log weights and freshness checks.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the public Hermite and arc owners at extreme positive and negative clocks, observing radial jets, ray results, log weights and output ownership.
 * @evidence contracts/development/testing.md#independent-expectations Multiplying control weight i by k to power i reparametrizes the same conic. The implicit ellipse yields its point, tangent and radial jet. Independent log-sum-exp gives normalized weights.
 */
export function test_engine_geometry_conic_projective(): void {
  verify();
}
