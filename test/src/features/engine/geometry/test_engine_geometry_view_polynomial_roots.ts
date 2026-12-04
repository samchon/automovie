import { test_engine_geometry_view_polynomial_roots as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_view_polynomial_roots.test";

/**
 * `rootsViewPolynomial(coefficients)` lists the roots inside (0, 1) of a
 * polynomial of degree at most nine, and `rootsViewSinPolynomial` those of P(t)
 * + a sin(offset + span t) on a subinterval.
 *
 * Scenarios:
 *
 * 1. (t - 0.2)(t - 0.5)(t - 0.9) gives 0.2, 0.5, 0.9 within 1e-12; 2t - 1 gives
 *    0.5; t - 2 none; a constant and zero none.
 * 2. The double root (t - 0.4)^2 is kept as an observation near 0.4 within 1e-7.
 * 3. Eleven coefficients are refused (RangeError).
 * 4. -0.5 + sin(pi t) on [0, 1] (offset 0, span pi) is zero at 1/6 and 5/6 within
 *    1e-12; on the subinterval [0, 0.5] only 1/6. The tangent of sin(pi t) - 1
 *    is at the only interior derivative zero, exactly t=1/2.
 * 5. With no sine it is the polynomial's roots inside the interval; a span past pi
 *    and a reversed interval are refused with the premise message.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names isolated and repeated polynomial roots, the bounded sine interval, tangent extremum and inadmissible search space.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the polynomial and mixed sine root owners on explicit coefficients and subintervals and measures returned roots or refusals.
 * @evidence contracts/development/testing.md#independent-expectations The written factored polynomial fixes its roots. Sine of πt equals one half at 1/6 and 5/6, while its interior maximum gives the tangent root at 1/2.
 */
export function test_engine_geometry_view_polynomial_roots(): void {
  verify();
}
