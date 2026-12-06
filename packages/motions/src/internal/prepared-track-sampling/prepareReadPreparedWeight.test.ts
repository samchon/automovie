import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/** A scalar line from `a` at 0 to `b` at 1. */
function line(a: number, b: number): IAutoMovieMotionHumanPreparedCurve {
  return { times: [0, 1], width: 1, degree: 1, coefficients: [a, b - a] };
}

test("weighs a track fully without a weight or a mask", () => {
  assert.equal(prepareReadPreparedWeight({})(0.3), 1);
});

test("multiplies the weight by the mask", () => {
  const read = prepareReadPreparedWeight({ weight: line(0, 1), mask: line(1, 0) });
  // u (1 − u) at u = 0.5.
  assert.equal(read(0.5), 0.25);
  assert.equal(prepareReadPreparedWeight({ weight: line(0, 1) })(0.5), 0.5);
  assert.equal(prepareReadPreparedWeight({ mask: line(0, 1) })(0.25), 0.25);
});
