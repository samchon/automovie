import { test_motions_posture_quadratic_constraint_products as verify } from "../../../../../packages/motions/src/internal/quadratic/test_motions_posture_quadratic_constraint_products.test";

/**
 * The sparse constraint product calculates a row dot and scatters its
 * contribution into the shared transpose product.
 *
 * Scenarios:
 *
 * 1. A singleton contributes 2x to its row and 2y to its column.
 * 2. A general row accumulates both signed coefficients in entry order.
 * 3. An empty row leaves the transpose accumulators intact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fused row and transpose products and the singleton, signed and empty row cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each row from the typed sparse layout through the same producer used by the solver, then reads each row with its multiplier and the shared accumulator.
 * @evidence contracts/development/testing.md#independent-expectations The singleton gives 2 × 2 and scatters 2 × 7. The general row gives 3 × 2 − 4 × 5 and scatters −6 and 8. The empty row contributes zero to both products.
 */
export function test_motions_posture_quadratic_constraint_products(): void {
  verify();
}
