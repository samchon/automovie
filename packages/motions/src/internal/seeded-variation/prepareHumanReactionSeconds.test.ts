import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_VARIATION_MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { prepareHumanReactionSeconds } from "./prepareHumanReactionSeconds";

describe("prepareHumanReactionSeconds", () => {
  const skill = motionActionContext.skill(0.5, "reaction");
  // A range whose mean is 0.3 s at every proficiency.
  const flat: IAutoMovieMotionHumanVariation.IRange = {
    ...HUMAN_VARIATION_MECHANISMS.anticipation,
    novice: 0.3,
    elite: 0.3,
  };
  const { scatter: _scatter, ...unscattered } = flat;

  test("reads the mean at every draw when the range does not scatter", () => {
    const seconds = prepareHumanReactionSeconds(skill, unscattered);
    for (const z of [-2, 0, 1.5]) assert.equal(seconds(z), 0.3);
  });

  test("draws a log-normal whose mean stays the range's mean", () => {
    // A coefficient of variation of 0.2 gives the log a spread of
    // sqrt(ln(1.04)); the median sits half its square below the mean.
    const seconds = prepareHumanReactionSeconds(skill, {
      ...flat,
      scatter: [0.2, 0.2],
    });
    const spread: number = Math.sqrt(Math.log(1.04));
    assert.ok(Math.abs(seconds(0) - 0.3 * Math.exp(-(spread * spread) / 2)) < 1e-15);
    assert.ok(Math.abs(seconds(1) / seconds(0) - Math.exp(spread)) < 1e-12);
    // The mean of the draw over a standard normal, by Gauss-Hermite nodes.
    const nodes: readonly (readonly [number, number])[] = [
      [-2.0201828704560856, 0.01995324205904591],
      [-0.9585724646138185, 0.3936193231522412],
      [0, 0.9453087204829419],
      [0.9585724646138185, 0.3936193231522412],
      [2.0201828704560856, 0.01995324205904591],
    ];
    let mean: number = 0;
    for (const [x, w] of nodes) mean += w * seconds(Math.SQRT2 * x);
    mean /= Math.sqrt(Math.PI);
    assert.ok(Math.abs(mean - 0.3) < 1e-6, `${mean}`);
  });
});
