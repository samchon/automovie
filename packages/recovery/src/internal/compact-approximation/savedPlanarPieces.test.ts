import type { IAutoMovieRegisteredPlanarCurvePiece } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { countRecoveryCompactScalars } from "./countRecoveryCompactScalars";
import { evaluateRecoveryCompactCurve } from "./evaluateRecoveryCompactCurve";

describe("saved planar pieces", (): void => {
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
    assert.deepEqual(evaluateRecoveryCompactCurve(conic, 0.5), [9, 4]);
  });

  test("counts a repeated adjacent endpoint once while keeping independent piece metadata", (): void => {
    assert.equal(countRecoveryCompactScalars([]), 0);
    assert.equal(countRecoveryCompactScalars([polynomial]), 11);
    assert.equal(countRecoveryCompactScalars([conic]), 9);
    assert.equal(countRecoveryCompactScalars([polynomial, conic]), 18);
    assert.equal(countRecoveryCompactScalars([conic, polynomial]), 20);
  });
});
