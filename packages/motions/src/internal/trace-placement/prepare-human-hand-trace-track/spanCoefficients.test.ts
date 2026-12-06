import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { spanCoefficients } from "./spanCoefficients";

describe("spanCoefficients", () => {
  test("slices one segment's coefficients for every channel", () => {
    // Three channels of a cubic: 3 · 4 = 12 coefficients per segment.
    const coefficients: number[] = Array.from({ length: 36 }, (_, i: number): number => i);
    const curve = { width: 3, degree: 3, coefficients } as unknown as IAutoMovieMotionHumanPreparedCurve;
    assert.deepEqual(spanCoefficients(curve, 0), coefficients.slice(0, 12));
    assert.deepEqual(spanCoefficients(curve, 2), coefficients.slice(24, 36));
  });

  test("has no coefficients past the last segment", () => {
    const curve = { width: 1, degree: 1, coefficients: [1, 2] } as unknown as IAutoMovieMotionHumanPreparedCurve;
    assert.deepEqual(spanCoefficients(curve, 1), []);
  });
});
