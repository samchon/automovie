import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IStep } from "./IStep";
import { foot } from "./foot";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function hold(type: "hand" | "foot", side: "left" | "right", site: string): IAutoMovieMotionHumanBase.IHold {
  return { effector: { type, side }, target: { type: "site", entity: "rope", site } };
}

test("finds the stance's hold of the requested foot only", () => {
  const left: IAutoMovieMotionHumanBase.IHold = hold("foot", "left", "a");
  const step: IStep = {
    stance: { time: "lock", holds: [hold("hand", "left", "h"), left, hold("hand", "right", "h")] },
    duration: 1,
  };
  assert.equal(foot(step, "left"), left);
  assert.equal(foot(step, "right"), undefined);
});
