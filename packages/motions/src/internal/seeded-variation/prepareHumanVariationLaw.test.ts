import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanVariationLaw } from "./prepareHumanVariationLaw";

const range = (key: string, novice: number, elite: number): IAutoMovieMotionHumanVariation.IRange => ({
  key,
  novice,
  elite,
  unit: "s",
  source: { type: "provisional", missing: "a unit case" },
});

describe("prepareHumanVariationLaw", () => {
  // Fitts (1954) in Shannon's form (MacKenzie 1992): T = a + b log2(D / W + 1).
  const mechanisms: IAutoMovieMotionHumanVariation.IMechanisms = {
    intercept: range("intercept", 0.2, 0.1),
    slope: range("slope", 0.15, 0.1),
  };

  test("times a movement by Fitts' law with the skill's intercept and slope", () => {
    const fitts = prepareHumanVariationLaw(mechanisms, motionActionContext.skill(0, "s"));
    // a = 0.2, b = 0.15: D = 0.3, W = 0.1 gives log2(4) = 2, so T = 0.5 s.
    assert.ok(Math.abs(fitts.prepareDuration(0.1)(0.3) - 0.5) < 1e-15);
    const elite = prepareHumanVariationLaw(mechanisms, motionActionContext.skill(1, "s"));
    assert.ok(Math.abs(elite.prepareDuration(0.1)(0.3) - 0.3) < 1e-15);
  });

  test("takes the intercept alone for no distance, and grows with distance", () => {
    const duration = prepareHumanVariationLaw(mechanisms, motionActionContext.skill(0, "s")).prepareDuration(0.05);
    assert.equal(duration(0), 0.2);
    assert.ok(duration(0.4) > duration(0.2));
  });

  test("floors the target width at 10 mm, matching Shannon's form at zero width", () => {
    const fitts = prepareHumanVariationLaw(mechanisms, motionActionContext.skill(0, "s"));
    const expected: number = 0.2 + 0.15 * Math.log2(0.5 / 0.01 + 1);
    assert.equal(fitts.prepareDuration(0)(0.5), fitts.prepareDuration(1e-9)(0.5));
    assert.ok(Math.abs(fitts.prepareDuration(0)(0.5) - expected) < 1e-12);
  });

  test("reports the intercept and slope it used under their keys", () => {
    const fitts = prepareHumanVariationLaw(mechanisms, motionActionContext.skill(0, "s"));
    assert.deepEqual(
      fitts.uses.map(({ key, value }) => [key, value]),
      [["intercept", 0.2], ["slope", 0.15]],
    );
  });
});
