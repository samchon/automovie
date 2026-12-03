import { TestValidator } from "@nestia/e2e";

import { prepareHumanQuadraticConstraintProductRow } from "../../../../../packages/motions/src/posture/internal/prepareHumanQuadraticConstraintProductRow";
import { nclose } from "../../internal/nclose";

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
  const rows: IRows = {
    singleton: Int32Array.from([0, -1, -1]),
    start: Int32Array.from([0, 1, 3, 3]),
    cols: Int32Array.from([1, 0, 2]),
    vals: Float64Array.from([3, 1, 4]),
  };
  const x: Float64Array = Float64Array.from([1, 2, 3]);
  const transpose: Float64Array = Float64Array.from([3, 0, 0]);
  const singleton: number = prepareHumanQuadraticConstraintProductRow(rows, 0)(
    x,
    5,
    transpose,
  );
  const general: number = prepareHumanQuadraticConstraintProductRow(rows, 1)(
    x,
    -2,
    transpose,
  );
  const empty = prepareHumanQuadraticConstraintProductRow(rows, 2)(
    x,
    9,
    transpose,
  );
  TestValidator.predicate(
    "row products read A x for singleton and general rows",
    nclose(singleton, 6, 0) && nclose(general, 13, 0) && empty === 0,
  );
  TestValidator.predicate(
    "the transpose accumulates each row's scaled coefficients",
    nclose(transpose[0]!, 1, 0) &&
      nclose(transpose[1]!, 15, 0) &&
      nclose(transpose[2]!, -8, 0),
  );
}

/** The sparse row layout `constraintProductRow` reads. */
type IRows = Parameters<typeof prepareHumanQuadraticConstraintProductRow>[0];
