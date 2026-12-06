import type { IAutoMovieMotionHumanSkill, IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scatterHumanQuantity } from "./scatterHumanQuantity";

const RANGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "amplitude",
  novice: 0.3,
  elite: 0.5,
  unit: "m",
  source: { type: "provisional", missing: "a unit case" },
};

describe("scatterHumanQuantity", () => {
  test("has no scatter where the range declares none", () => {
    assert.equal(scatterHumanQuantity(motionActionContext.skill(0.5, "s"), RANGE), 0);
  });

  test("moves from the novice to the elite coefficient along the smoothstep of the path proficiency", () => {
    // Bril et al. 2010: 12 % for a novice, 3 % for an elite.
    const range: IAutoMovieMotionHumanVariation.IRange = { ...RANGE, scatter: [0.12, 0.03] };
    for (const [p, smooth] of [
      [0, 0],
      [0.5, 0.5],
      [1, 1],
      [0.25, 0.15625],
    ] as const) {
      const skill: IAutoMovieMotionHumanSkill = motionActionContext.skill(p, "s");
      assert.ok(Math.abs(scatterHumanQuantity(skill, range) - (0.12 + (0.03 - 0.12) * smooth)) < 1e-15);
    }
  });

  test("reads the proficiency of the range's own axis", () => {
    const skill: IAutoMovieMotionHumanSkill = {
      ...motionActionContext.skill(0, "s"),
      axes: { ...motionActionContext.skill(0, "s").axes, timing: 1 },
    };
    assert.equal(scatterHumanQuantity(skill, { ...RANGE, scatter: [0.12, 0.03], axis: "timing" }), 0.03);
    assert.equal(scatterHumanQuantity(skill, { ...RANGE, scatter: [0.12, 0.03] }), 0.12);
  });
});
