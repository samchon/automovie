import { test_engine_geometry_hermite_derivative_range as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_hermite_derivative_range.test";

/**
 * `viewHermiteDerivativeRange` bounds the derivative of a prepared Hermite
 * curve from its actual coefficients and tells positive, negative and mixed
 * speed apart.
 *
 * Scenarios, each a span with a closed-form derivative:
 *
 * 1. A constant scalar (7, 7) has derivative 0; a linear one (0 to 1) has 1.
 * 2. The cubic x + x^3 over [0, 1] (values 0 and 2, endpoint derivatives 1 and 4,
 *    bends 0 and 6) has derivative 1 + 3 x^2, from 1 to 4 and 7/4 at 1/2; its
 *    enclosure keeps a positive margin (lower above 0.5, upper below 5).
 * 3. The reversed line -x (values 0 and -1) has derivative -1 and a negative upper
 *    bound.
 * 4. Equal large endpoint values 1e20 with endpoint derivatives 1 and bends 0 give
 *    the increment x - 10 x^3 + 15 x^4 - 6 x^5, whose derivative reaches -7/8
 *    at 1/2 although the authored endpoint derivatives are positive: the range
 *    is mixed (lower below 0, upper above 0).
 * 5. Physical knots 1 and 1.2 have the encoded span 0.19999999999999996, so a
 *    normalized derivative 1 reads as 1 / span rather than 1.
 * 6. Every derivative probe equals its closed form within 65536 epsilon of its
 *    size; the range contains the stated extrema, and for a constant derivative
 *    its width is at most 65536 epsilon of its size; bounding leaves the
 *    prepared curve unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the constant, positive, negative and mixed derivative enclosures, encoded width and input ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the Hermite derivative-range owner on scalar source spans and checks actual bounds, sampled derivatives and source preservation.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating the closed polynomials gives extrema and sample values. The equal-height quintic has derivative −7/8 at its midpoint, distinguishing mixed speed from positive endpoint derivatives alone.
 */
export function test_engine_geometry_hermite_derivative_range(): void {
  verify();
}
