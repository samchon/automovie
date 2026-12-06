import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { prepareHumanQuinticSegmentPosition } from "./prepareHumanQuinticSegmentPosition";

// The boundary values come from t^5 and (1 + t)^2 at 0 s and 2 s.
const segment: IHumanQuinticSegmentSegment = {
  end: 2,
  coefficients: [[0, 0, 0, 0, 0, 32], [1, 4, 4, 0, 0, 0]],
};

test("clamps position to the segment and accepts seconds in any order", () => {
  const at: (t: number) => number[] = prepareHumanQuinticSegmentPosition(segment);
  assert.deepEqual([4, 0.5, -1, 0.5].map(at), [
    [32, 9],
    [1 / 32, 9 / 4],
    [0, 1],
    [1 / 32, 9 / 4],
  ]);
});
