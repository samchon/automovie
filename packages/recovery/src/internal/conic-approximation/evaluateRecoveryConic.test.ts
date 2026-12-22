import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRegisteredConicArc } from "@automovie/interface";

import { evaluateRecoveryConic } from "./evaluateRecoveryConic";

describe("evaluateRecoveryConic", (): void => {
  test("weights only the middle projective control and keeps original endpoints", (): void => {
    const arc: IAutoMovieRegisteredConicArc = {
      domain: [10, 20], controls: [[0, 0], [3, 6], [6, 0]], weight: 2, maximumSampleErrorMm: 0,
    };
    // At the midpoint the weighted Bernstein coefficients are 1/4, 1, 1/4.
    assert.deepEqual(evaluateRecoveryConic(arc, 0.5), [3, 4]);
    assert.deepEqual(evaluateRecoveryConic(arc, 0), [0, 0]);
    assert.deepEqual(evaluateRecoveryConic(arc, 1), [6, 0]);
  });
});
