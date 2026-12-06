import type { IAutoMovieRegisteredPlanarCurvePiece } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateRecoveryCompactCurve } from "./evaluateRecoveryCompactCurve";

describe("evaluateRecoveryCompactCurve", (): void => {
  const polynomial: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "polynomial", degree: 3, domain: [0, 5],
    controls: [[0, 0], [2, 0], [4, 0], [6, 0]], maximumSampleErrorMm: 0,
  };
  const conic: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "conic", domain: [5, 20],
    controls: [[6, 0], [9, 6], [12, 0]], weight: 2, maximumSampleErrorMm: 0,
  };

  test("evaluates each saved piece at its own normalized local phase", (): void => {
    assert.deepEqual(evaluateRecoveryCompactCurve(polynomial, 0.25), [1.5, 0]);
    // The rational midpoint weighs the shoulder by 2: (6 + 2 * 2 * 9 + 12) / 6 and (2 * 2 * 6) / 6.
    assert.deepEqual(evaluateRecoveryCompactCurve(conic, 0.5), [9, 4]);
  });

  test("passes through both end controls", (): void => {
    for (const piece of [polynomial, conic]) {
      assert.deepEqual(evaluateRecoveryCompactCurve(piece, 0), piece.controls[0]);
      assert.deepEqual(evaluateRecoveryCompactCurve(piece, 1), piece.controls.at(-1));
    }
  });
});
