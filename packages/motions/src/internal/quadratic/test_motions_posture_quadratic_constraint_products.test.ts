import { assert } from "../../../../../test/src/support/unit";

import { prepareHumanQuadraticConstraintProductRow } from "./prepareHumanQuadraticConstraintProductRow";
import { nclose } from "../../../../../test/src/features/internal/predicates";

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
  assert.ok(
    nclose(singleton, 4, 0) &&
    nclose(transpose[0]!, 14, 0) &&
    nclose(transpose[1]!, 0, 0),
    "2 × 2 in the row and 2 × 7 in its column",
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
  assert.ok(
    nclose(general, -14, 0) &&
    nclose(empty, 0, 0) &&
    nclose(transpose[0]!, 8, 0) &&
    nclose(transpose[1]!, 8, 0),
    "3 × 2 − 4 × 5 with transpose contributions −6 and 8",
  );
}
