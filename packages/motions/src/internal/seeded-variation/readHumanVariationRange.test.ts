import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanVariationRange } from "./readHumanVariationRange";

const RANGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "reaction",
  novice: 0.3,
  elite: 0.18,
  unit: "s",
  source: { type: "provisional", missing: "a unit case" },
};

describe("readHumanVariationRange", () => {
  test("reads the novice value at proficiency 0, the elite at 1 and their mean at one half", () => {
    assert.equal(readHumanVariationRange(motionActionContext.skill(0, "s"), RANGE), 0.3);
    assert.equal(readHumanVariationRange(motionActionContext.skill(1, "s"), RANGE), 0.18);
    assert.ok(Math.abs(readHumanVariationRange(motionActionContext.skill(0.5, "s"), RANGE) - 0.24) < 1e-15);
  });

  test("defaults to the path axis and reads a declared one", () => {
    const skill = { ...motionActionContext.skill(0, "s"), axes: { ...motionActionContext.skill(0, "s").axes, reaction: 1 } };
    assert.equal(readHumanVariationRange(skill, RANGE), 0.3);
    assert.equal(readHumanVariationRange(skill, { ...RANGE, axis: "reaction" }), 0.18);
  });
});
