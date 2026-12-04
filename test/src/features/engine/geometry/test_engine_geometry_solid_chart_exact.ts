import { test_engine_geometry_solid_chart_exact as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_solid_chart_exact.test";

/**
 * Exact chart predicates preserve signs across binary64 scales.
 *
 * Scenarios:
 *
 * 1. Squares at subnormal, unit and extreme scales give the same positive
 *    orientation, positive centre sign and zero sign at the fourth corner.
 * 2. A nearly collinear subnormal pair gives a nonzero orientation sign.
 * 3. Diagonal determinants survive an underflowed or overflowed intermediate.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes finite exact signs and the extreme determinant fallback.
 * @evidence contracts/development/testing.md#behavioral-verification Observes the public Construction sign results and the Math determinant result on the original coordinate and matrix inputs.
 * @evidence contracts/development/testing.md#independent-expectations The square's centre and fourth corner are respectively inside and on the circle. The subnormal lattice determinant is 3 times the squared scale. Two equal powers of two and their inverse multiply to the repeated power on the diagonal.
 */
export function test_engine_geometry_solid_chart_exact(): void {
  verify();
}
