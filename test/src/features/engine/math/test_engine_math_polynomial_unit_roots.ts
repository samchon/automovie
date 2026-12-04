import { test_engine_math_polynomial_unit_roots as verify } from "../../../../../packages/engine/src/math/test_engine_math_polynomial_unit_roots.test";

/**
 * `polynomialUnitRoots` finds the real roots on [0, 1] of a polynomial given by
 * ascending coefficients.
 *
 * Scenarios:
 *
 * 1. A constant and the zero polynomial have none.
 * 2. 2x - 1 has the root 1/2; x^2 - 1/4 has only 1/2 on the interval (-1/2 lies
 *    outside).
 * 3. X^2 - x + 3/16 = (x - 1/4)(x - 3/4) has both roots, ascending.
 * 4. X^2 - x has the roots 0 and 1 at the ends.
 * 5. A rounded critical value can be on either side of an exact tangent.
 * 6. A perturbation of that tangent admits two nearby roots or none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers constant and zero polynomials, linear and quadratic roots, endpoint inclusion and out-of-interval filtering.
 * @evidence contracts/development/testing.md#behavioral-verification Passes ascending coefficient arrays directly to polynomialUnitRoots and compares the ordered result arrays.
 * @evidence contracts/development/testing.md#independent-expectations Factoring gives the ordered simple, endpoint and tangent roots. Perturbing (5x - 1)^2 by a signed exact square separates a split from a positive minimum.
 */
export function test_engine_math_polynomial_unit_roots(): void {
  verify();
}
