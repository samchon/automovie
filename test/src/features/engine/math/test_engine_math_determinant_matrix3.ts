import { test_engine_math_determinant_matrix3 as verify } from "../../../../../packages/engine/src/math/test_engine_math_determinant_matrix3.test";

/**
 * `determinantMatrix3` is the determinant of a row-major 3 by 3
 * matrix, exactly zero for a singular one.
 *
 * Scenarios:
 *
 * 1. The identity is 1 and diag(2, 3, 4) is 24.
 * 2. A row-major 1..9 matrix is singular: exactly 0.
 * 3. A matrix of eight entries is refused.
 * 4. Cancellation: [1,1,1, 1,1+d,1, 1,1,1+d] with d = 2^-40 has determinant d^2,
 *    its row permutation is negative, and dependent rows [1,2,3,1,2,3,4,5,6]
 *    are exactly 0. Intermediate products past the double range: diag(2^800,
 *    2^800, 2^-1000) is 2^600; an underflowing a*e term gives exactly 2^-601
 *    and its row permutation -(2^-601); diag(2^-400 x3) has an unrepresentable
 *    determinant and is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers determinant sign and magnitude, singularity, cancellation, intermediate overflow and underflow, and admission failures.
 * @evidence contracts/development/testing.md#behavioral-verification Calls determinantMatrix3 on explicit row-major matrices. It tests exact or bounded results and invokes the same operation for malformed size and unrepresentable determinants.
 * @evidence contracts/development/testing.md#independent-expectations Row dependence and row permutation establish zero and sign. Subtracting the first row in the cancellation fixture yields delta squared. The diagonal and sparse matrices reduce to powers of two even when evaluation intermediates exceed binary64 range.
 */
export function test_engine_math_determinant_matrix3(): void {
  verify();
}
