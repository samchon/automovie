import type { IAutoMovieMotionEvent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { byShare } from "./byShare";

describe("byShare", () => {
  test("orders support events by time and keeps simultaneous ones in place", () => {
    const events: IAutoMovieMotionEvent[] = [
      { name: "rightPlant", time: 0.6 },
      { name: "leftLift", time: 0.2 },
      { name: "leftPlant", time: 0.6 },
      { name: "rightLift", time: 0 },
    ];
    assert.deepEqual(
      [...events].sort(byShare).map((e: IAutoMovieMotionEvent): string => e.name),
      ["rightLift", "leftLift", "rightPlant", "leftPlant"],
    );
  });
});
