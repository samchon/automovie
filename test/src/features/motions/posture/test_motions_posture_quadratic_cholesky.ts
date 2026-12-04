import { test_motions_posture_quadratic_cholesky as verify } from "../../../../../packages/motions/src/internal/quadratic/test_motions_posture_quadratic_cholesky.test";

/**
 * `HumanQuadraticCholesky` factors a symmetric positive-definite banded matrix
 * K = UᵀU in place (the triangular recurrence, LAPACK DPBTF2's upper-band
 * storage), copying each off-diagonal factor entry into its packed forward row;
 * with `dependent`, a radicand that has lost every digit to cancellation takes
 * the huge pivot of Wright's (1999) modified factorisation instead.
 *
 * The Cholesky factor with a positive diagonal is unique, so a K built as UᵀU
 * from a chosen U factors back to that U.
 *
 * Scenarios:
 *
 * 1. The tridiagonal [[4, 2, 0], [2, 5, 2], [0, 2, 5]] factors exactly to the
 *    bidiagonal U with diagonal 2 and superdiagonal 1, in place.
 * 2. A five-row K of half-bandwidth 2 built from a chosen U factors back to it
 *    within rounding, and each forward row holds U(t, i) for t from max(0, i −
 *    2) up to i, the same numbers as the band.
 * 3. The singular [[1, 1], [1, 1]] leaves a zero radicand on its second row: the
 *    1e-300 floor gives the pivot 1e-150, and `dependent` the pivot 1e32.
 * 4. A factor with zeros inside its band, whose terms the factor skips, is the
 *    textbook recurrence's over every term to the bit. In [[4, -2, 0], [-2, 5,
 *    -0], [0, -0, 3]] the entry U(1, 2) is (-0 - (-1)(+0)) / 2 = +0, the sign
 *    only the full sum gives.
 * 5. A diagonally dominant wide band with a contiguous run starting at offset 2
 *    gives the same factor and forward copies as the full recurrence.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines in-place upper-band factorization, packed forward rows and dependent-pivot behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Factors exact tridiagonal, chosen half-bandwidth and singular matrices under ordinary and dependent modes.
 * @evidence contracts/development/testing.md#independent-expectations The unique positive factor has known 2 and 1 bidiagonal entries. A constructed UᵀU recovers U, and the singular fixture distinguishes pivots 1e-150 and 1e32.
 */
export function test_motions_posture_quadratic_cholesky(): void {
  verify();
}
