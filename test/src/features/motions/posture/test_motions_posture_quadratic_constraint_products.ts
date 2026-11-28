import { TestValidator } from "@nestia/e2e";

import { HumanQuadraticWorkspace } from "../../../../../packages/motions/src/posture/internal/HumanQuadraticWorkspace";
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
 */
export function test_motions_posture_quadratic_constraint_products(): void {
  const layout: Parameters<
    typeof HumanQuadraticWorkspace.constraintProductRow
  >[0] = {
    singleton: Int32Array.from([0, -1, -1]),
    start: Int32Array.from([0, 1, 3, 3]),
    cols: Int32Array.from([0, 0, 1]),
    vals: Float64Array.from([2, 3, -4]),
  };
  const x: Float64Array = Float64Array.from([2, 5]);
  const transpose: Float64Array = new Float64Array(2);
  const singleton: number = HumanQuadraticWorkspace.constraintProductRow(
    layout,
    0,
    x,
    7,
    transpose,
  );
  TestValidator.predicate(
    "2 × 2 in the row and 2 × 7 in its column",
    nclose(singleton, 4, 0) &&
      nclose(transpose[0]!, 14, 0) &&
      nclose(transpose[1]!, 0, 0),
  );
  const general: number = HumanQuadraticWorkspace.constraintProductRow(
    layout,
    1,
    x,
    -2,
    transpose,
  );
  const empty: number = HumanQuadraticWorkspace.constraintProductRow(
    layout,
    2,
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
