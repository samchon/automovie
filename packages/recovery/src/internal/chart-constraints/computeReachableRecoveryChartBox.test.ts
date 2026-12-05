import type { IAutoMovieAffineBoxBound } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { computeReachableRecoveryChartBox } from "./computeReachableRecoveryChartBox";

test("rounds a reachable dyadic midpoint outwards and admits equality at the exact tolerance", (): void => {
  const step: number = Number.EPSILON;
  const input: IAutoMovieAffineBoxBound.IInput = {
    constantMm: [1, 0, 0],
    lowerMm: [1, 0, 0],
    upperMm: [1, 0, 0],
    terms: [{ id: 0, weight: step / 2 }],
    maxTerms: 1,
    targetMm: [1, 0, 0],
    toleranceMm: step / 2,
  };

  // The exact singleton lies halfway between adjacent binary64 coordinates.
  const equal = computeReachableRecoveryChartBox(input);
  assert.deepEqual(equal.lowerMm, [1, 0, 0]);
  assert.deepEqual(equal.upperMm, [1 + step, 0, 0]);
  assert.equal(equal.minimumDistanceMm, step / 2);
  assert.equal(equal.infeasibleAtTolerance, false);

  const outside = computeReachableRecoveryChartBox({
    ...input,
    targetMm: [1 - step, 0, 0],
  });
  assert.equal(outside.minimumDistanceMm, 3 * step / 2);
  assert.equal(outside.infeasibleAtTolerance, true);
});
