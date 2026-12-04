import { test_engine_math_quaternion_non_finite as verify } from "../../../../../packages/engine/src/math/test_engine_math_quaternion_non_finite.test";

/**
 * `AutoMovieEngineQuaternion.rotateVector` gives a non-finite input the direct
 * formula's IEEE 754 result instead of recursing on it until the stack
 * overflows: its overflow recovery rescales only finite inputs, since no
 * rescaling makes a NaN or an infinity finite.
 *
 * Scenarios:
 *
 * 1. A quaternion with a NaN component returns, every component NaN: each
 *    output sums a product with that component.
 * 2. A vector with an infinite x returns, every component NaN: the half-angle
 *    quaternion of 30 degrees about Y has zero x and z, and each output sums a
 *    product `0 · ∞`.
 * 3. A finite vector that overflows the direct product is still recovered: a
 *    half turn about Y of `(MAX_VALUE, 0, 0)` is `(-MAX_VALUE, 0, 0)`.
 */
export function test_engine_math_quaternion_non_finite(): void {
  verify();
}
