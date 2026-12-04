import { test_engine_math_quaternion as verify } from "../../../../../packages/engine/src/math/test_engine_math_quaternion.test";

/**
 * `AutoMovieEngineQuaternion` composes, inverts, interpolates and applies
 * rotations; each case is a hand-computed rotation of a unit axis.
 *
 * Scenarios:
 *
 * 1. `multiply` follows Hamilton's rule: i * j = k, j * i = -k, i * i = -1.
 * 2. A prepared +Z axis at 90 degrees gives (0, 0, sqrt(1/2), sqrt(1/2)).
 * 3. `rotateVector` turns (1, 0, 0) into (0, 1, 0) by that quarter turn, and
 *    `rotateVectorY` reads the y component. A half turn keeps representable
 *    coordinates across an overflowing intermediate and retains a subnormal
 *    axial coordinate. An unrepresentable rotated component still overflows.
 * 4. `inverse` of the quarter turn composed with it gives the identity.
 * 5. `slerp` halfway between the identity and the quarter turn is 45 degrees about
 *    z: (0, 0, sin 22.5, cos 22.5).
 * 6. `angle` between the identity and the quarter turn is pi / 2 either way, and
 *    `angleAfterNormalize` agrees for unit inputs.
 * 7. `normalize` scales (0, 0, 0, 2) to the identity.
 * 8. The zero axis gives the identity. Y90 composes with itself to give Y180,
 *    and multiplication preserves the unit norm and associates on i, j, k.
 * 9. The inverse reverses the Y90 turn, normalizes non-unit inputs across
 *    extreme scales and returns the identity for zero.
 * 10. Normalization preserves direction across extreme scales and returns the
 *     identity for zero.
 * 11. Prepared interpolation reaches its ends with the selected signs, takes
 *     the short turn toward Y200 through Y-80, and bisects a 0.4-degree turn.
 * 12. A prepared Z120 arc agrees with half-angle values for both endpoint
 *     signs, including extrapolation and reordered reads. The near-parallel
 *     path follows the normalized chord, and output records are independent.
 * 13. For 256 fixed-seed unit quaternions, products and interpolates stay unit,
 *     interpolation reaches both endpoints up to sign, normalization is
 *     idempotent and multiplication associates.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers Hamilton products, axis turns, interpolation, inverse, normalization, numerical limits and fixed-seed invariants.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AutoMovieEngineQuaternion operations directly with basis quaternions, signed endpoints, extreme components and a fixed-seed sweep. Prepared interpolation is read at several shares and after a result changes.
 * @evidence contracts/development/testing.md#independent-expectations Hamilton basis products, analytic half-angle values and independent vector turns give exact references. Unit norm, composition order, endpoint equivalence up to sign and rotation limits distinguish wrong order, long arcs and overflow or underflow errors.
 */
export function test_engine_math_quaternion(): void {
  verify();
}
