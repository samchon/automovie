import type { IAutoMovieRegisteredPlanarCurvePiece } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countRecoveryCompactScalars } from "./countRecoveryCompactScalars";

describe("countRecoveryCompactScalars", (): void => {
  const polynomial: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "polynomial", degree: 3, domain: [0, 5],
    controls: [[0, 0], [2, 0], [4, 0], [6, 0]], maximumSampleErrorMm: 0,
  };
  const conic: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "conic", domain: [5, 20],
    controls: [[6, 0], [9, 6], [12, 0]], weight: 2, maximumSampleErrorMm: 0,
  };

  test("counts a repeated adjacent endpoint once while keeping independent piece metadata", (): void => {
    // Each piece stores two scalars per control and three of metadata.
    assert.equal(countRecoveryCompactScalars([]), 0);
    assert.equal(countRecoveryCompactScalars([polynomial]), 11);
    assert.equal(countRecoveryCompactScalars([conic]), 9);
    assert.equal(countRecoveryCompactScalars([polynomial, conic]), 18);
    assert.equal(countRecoveryCompactScalars([conic, polynomial]), 20);
  });
});
