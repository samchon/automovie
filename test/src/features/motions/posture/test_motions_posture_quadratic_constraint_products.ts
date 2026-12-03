import { TestValidator } from "@nestia/e2e";

import { prepareHumanQuadraticConstraintProductRow } from "../../../../../packages/motions/src/posture/internal/prepareHumanQuadraticConstraintProductRow";
import { nclose } from "../../internal/predicates";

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
  const layout: Parameters<typeof prepareHumanQuadraticConstraintProductRow>[0] =
    {
      singleton: Int32Array.from([0, -1, -1]),
      start: Int32Array.from([0, 1, 3, 3]),
      cols: Int32Array.from([0, 0, 1]),
      vals: Float64Array.from([2, 3, -4]),
    };
  const x: Float64Array = Float64Array.from([2, 5]);
  const transpose: Float64Array = new Float64Array(2);
  const singleton: number = prepareHumanQuadraticConstraintProductRow(
    layout,
    0,
  )(x, 7, transpose);
  TestValidator.predicate(
    "2 × 2 in the row and 2 × 7 in its column",
    nclose(singleton, 4, 0) &&
      nclose(transpose[0]!, 14, 0) &&
      nclose(transpose[1]!, 0, 0),
  );
  const general: number = prepareHumanQuadraticConstraintProductRow(layout, 1)(
    x,
    -2,
    transpose,
  );
  const empty: number = prepareHumanQuadraticConstraintProductRow(layout, 2)(
    x,
    9,
    transpose,
  );
  TestValidator.predicate(
    "3 × 2 − 4 × 5 with transpose contributions −6 and 8",
    nclose(general, -14, 0) &&
      nclose(empty, 0, 0) &&
      nclose(transpose[0]!, 8, 0) &&
      nclose(transpose[1]!, 8, 0),
  );
}
