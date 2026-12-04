import { test_motions_posture_quadratic_constraint_product as verify } from "../../../../../packages/motions/src/internal/quadratic/test_motions_posture_quadratic_constraint_product.test";

/**
 * `constraintProductRow` is the fused sparse `A x` and `Aᵀ y` pass the
 * quadratic polish and residual checks share.
 *
 * Scenarios:
 *
 * 1. A singleton row 3 x1 reads 3 · 2 = 6 and scatters 3 · 5 = 15 into column 1.
 * 2. A general row 1 x0 + 4 x2 reads 1 · 1 + 4 · 3 = 13 and scatters 1 · -2 and 4
 *    · -2 into columns 0 and 2.
 * 3. Rows accumulate into a nonzero transpose, and an empty row leaves all columns unchanged.
 */
export function test_motions_posture_quadratic_constraint_product(): void {
  verify();
}
