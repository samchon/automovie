import type { IAutoMovieRecoveryEventCurveArc } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { evaluateRecoveryEventCurve } from "./evaluateRecoveryEventCurve";

describe("evaluateRecoveryEventCurve", (): void => {
  test("evaluates a normalized parameter and refuses one outside the arc", (): void => {
    const line: IAutoMovieRecoveryEventCurveArc = createRecoveryEventLine([1, -2, 8], [7, -2, 8], "rail");
    assert.deepEqual(evaluateRecoveryEventCurve(line, 0), [1, -2, 8]);
    assert.deepEqual(evaluateRecoveryEventCurve(line, 0.5), [4, -2, 8]);
    assert.deepEqual(evaluateRecoveryEventCurve(line, 1), [7, -2, 8]);
    assert.throws(() => evaluateRecoveryEventCurve(line, -0.125), /outside the declared arc/u);
  });
});
