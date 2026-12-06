import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { prepareHumanQuinticSegmentState } from "./prepareHumanQuinticSegmentState";

// The boundary values come from t^5 and (1 + t)^2 at 0 s and 2 s.
const segment: IHumanQuinticSegmentSegment = {
  end: 2,
  coefficients: [[0, 0, 0, 0, 0, 32], [1, 4, 4, 0, 0, 0]],
};

test("returns derivatives in seconds instead of normalized interval units", () => {
  assert.deepEqual(prepareHumanQuinticSegmentState(segment)(0.5), {
    position: [1 / 32, 9 / 4],
    velocity: [5 / 16, 3],
    acceleration: [5 / 2, 2],
    jerk: [15, 0],
  });
});
