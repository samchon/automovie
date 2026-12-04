import { test_engine_math_singular_matrix as verify } from "../../../../../packages/engine/src/math/test_engine_math_singular_matrix.test";

/**
 * `decomposeSingularMatrix` is a one-sided Jacobi singular value decomposition:
 * singular values in descending order, unit left and right columns whose
 * largest right entry is positive, the numerical rank, and the sweeps it took,
 * refusing malformed input or an exhausted budget.
 *
 * Budget: 16 entries, 30 sweeps, 1e-12 orthogonality.
 *
 * Scenarios:
 *
 * 1. Diag(3, 4) needs no rotation: values (4, 3), its columns swapped in the
 *    factors, rank 2, one sweep to see it is already orthogonal.
 * 2. [[1, 0], [0, 1], [1, 1]] has AᵀA = [[2, 1], [1, 2]], eigenvalues 3 and 1:
 *    values (sqrt 3, 1), right columns (1, 1)/sqrt 2 and (1, -1)/sqrt 2, the
 *    tie in the second broken toward its first entry, and U Σ Vᵀ = A.
 * 3. [[1, 1], [1, 1]] has values (2, 0) and rank 1.
 * 4. The zero matrix has values (0, 0), rank 0 and no sweep.
 * 5. Ragged rows, a zero sweep budget, too few entries, and a single sweep for a
 *    matrix that needs a rotation, are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers sorted factors, sign ties, reconstruction, numerical rank and malformed or exhausted work budgets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls decomposeSingularMatrix on diagonal, tall, repeated-row and zero matrices. Direct calls also exercise malformed rows and entry or sweep limits.
 * @evidence contracts/development/testing.md#independent-expectations The tall fixture has Gram eigenvalues three and one with explicit orthogonal directions. Multiplying the returned factors must rebuild the inputs within 1e-12. The diagonal, dependent and zero matrices have independently known ranks.
 */
export function test_engine_math_singular_matrix(): void {
  verify();
}
