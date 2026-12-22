import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRegisteredPlanarCurvePiece } from "@automovie/interface";

import { countRecoveryCompactScalars } from "./countRecoveryCompactScalars";

describe("countRecoveryCompactScalars", (): void => {
  const cubic: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "polynomial", degree: 3, domain: [0, 5],
    controls: [[0, 0], [2, 0], [4, 0], [6, 0]], maximumSampleErrorMm: 0,
  };
  const quartic: IAutoMovieRegisteredPlanarCurvePiece = {
    kind: "polynomial", degree: 4, domain: [5, 20],
    controls: [[6, 0], [8, 4], [9, 6], [10, 4], [12, 0]], maximumSampleErrorMm: 0,
  };

  test("counts a repeated adjacent endpoint once while keeping independent piece metadata", (): void => {
    // Each piece stores two scalars per control and three of metadata.
    assert.equal(countRecoveryCompactScalars([]), 0);
    assert.equal(countRecoveryCompactScalars([cubic]), 11);
    assert.equal(countRecoveryCompactScalars([quartic]), 13);
    assert.equal(countRecoveryCompactScalars([cubic, quartic]), 22);
    assert.equal(countRecoveryCompactScalars([quartic, cubic]), 24);
  });
});
