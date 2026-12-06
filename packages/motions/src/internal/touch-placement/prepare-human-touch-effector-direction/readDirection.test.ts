import type { IAutoMovieMotionHumanTouchEffector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { readDirection } from "./readDirection";

describe("readDirection", () => {
  test("reads an axis name as the axis form", () => {
    assert.deepEqual(readDirection("palmar" as IAutoMovieMotionHumanTouchEffector.Direction), {
      type: "axis",
      axis: "palmar",
    });
  });

  test("keeps a tagged choice and tags flat weights", () => {
    const tagged = { type: "axis", axis: "distal" } as unknown as IAutoMovieMotionHumanTouchEffector.Direction;
    assert.equal(readDirection(tagged), tagged);
    const weights = { palmar: 1, distal: 0.5 } as unknown as IAutoMovieMotionHumanTouchEffector.Direction;
    assert.deepEqual(readDirection(weights), { type: "weights", weights });
  });
});
