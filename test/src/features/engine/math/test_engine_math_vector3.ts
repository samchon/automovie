import { test_engine_math_vector3 as verify } from "../../../../../packages/engine/src/math/test_engine_math_vector3.test";

/**
 * `AutoMovieEngineVector3` arithmetic, cross product, norm, normalization, distance and
 * interpolation, each against a hand-computed value.
 *
 * Scenarios:
 *
 * 1. Add (1,2,3)+(4,5,6) is (5,7,9); subtract (4,5,6)-(1,2,3) is (3,3,3); scale
 *    (1,2,3) by 2 is (2,4,6); dot is 32 and 0 for perpendicular axes;
 *    `addScaled` of (1,2,3) and (2,-3,4) by 0.5 is (2,0.5,5), a fresh record
 *    each call, and keeps all-negative-zero sums.
 * 2. The right-handed basis: X x Y = Z, Y x Z = X, Z x X = Y, Y x X = -Z; the
 *    displacement product about (1,2,3) of (4,6,3) and (1,2,5) is (8,-6,0) into
 *    a fresh target and into each of the three inputs, which leaves the other
 *    inputs unchanged.
 * 3. Length of (3,4,0) is 5 and of zero is 0; its normalization has length 1,
 *    (5,0,0) normalizes to (1,0,0) and zero stays zero.
 * 4. Extreme finite magnitudes keep their direction: axis vectors of size 1e155,
 *    1e-200, the smallest subnormal, 2^-511 and 2^511 normalize to (0,0,1) with
 *    length ratio 1; the 3-4-5 vector scaled by 1e155 and 1e-200 normalizes to
 *    (0.6,-0.8,0) with length 5 times the scale; diagonals of the largest and
 *    smallest doubles normalize to 1/sqrt(3) per axis; two largest doubles have
 *    an unrepresentable length, Infinity.
 * 5. Distance (1,2,3)-(4,6,3) is 5; one axis at 2^-600, 2^-500, 2^500, 2^600 has
 *    distance equal to that scale.
 * 6. Prepared interpolation of (0,0,0)-(2,4,6) gives the start at 0, the end at
 *    1 and (1,2,3) at 0.5. The path from (1,2,3) to (5,-2,7) gives (7,-4,9),
 *    (2,1,4), (-1,4,1), (3,0,5) at 1.5, 0.25, -0.5, 0.5 in any order.
 *    It keeps the copied endpoints when the inputs change afterwards and
 *    issues independent records. A new preparation uses the edited endpoints.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers XYZ arithmetic, right-handed products, output aliasing, extreme norms and prepared interpolation ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieEngineVector3 operations with typed literal vectors, extreme finite inputs and overlapping destinations. Prepared interpolation reads extrapolated and reordered progress after endpoint mutations.
 * @evidence contracts/development/testing.md#independent-expectations Component arithmetic, the right-handed basis and 3-4-5 geometry give exact reference values. Axis and diagonal lengths set independent scale expectations, and explicit endpoint blends give the expected interpolation and extrapolation.
 */
export function test_engine_math_vector3(): void {
  verify();
}
