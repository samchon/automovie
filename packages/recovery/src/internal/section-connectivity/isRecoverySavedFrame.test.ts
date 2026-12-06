import type { IAutoMoviePlaneFrame, IAutoMovieRecoverySections } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRecoverySavedFrame } from "./isRecoverySavedFrame";

describe("isRecoverySavedFrame", (): void => {
  const frame: IAutoMoviePlaneFrame = { origin: [1, 2, 3], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] };
  const saved: IAutoMovieRecoverySections.IFrame = { originMm: [1, 2, 3], n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] };

  test("accepts a saved frame equal coordinate for coordinate", (): void => {
    assert.equal(isRecoverySavedFrame(saved, frame), true);
  });

  test("rejects a one-ulp difference in any origin or axis coordinate", (): void => {
    const next: number = 1 + Number.EPSILON;
    const variants: IAutoMovieRecoverySections.IFrame[] = [
      { ...saved, originMm: [next, 2, 3] },
      { ...saved, n: [0, next, 0] },
      { ...saved, u: [next, 0, 0] },
      { ...saved, v: [0, 0, -next] },
    ];
    for (const variant of variants) assert.equal(isRecoverySavedFrame(variant, frame), false);
  });
});
