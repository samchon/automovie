import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chooseHumanVariation } from "./chooseHumanVariation";

const choice = (weights: readonly number[]): IAutoMovieMotionHumanVariation.IChoice => ({
  key: "stance",
  options: weights.map((weight: number, value: number) => ({ value, weight })),
  source: { type: "provisional", missing: "a unit case" },
});

describe("chooseHumanVariation", async () => {
  const body = await humanFixtureBody("m-average");
  const context = (seed: string): IAutoMovieMotionHumanActionContext => motionActionContext(body, {}, { seed });

  test("picks the option whose running weight first passes the seeded draw scaled to the total", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const c: IAutoMovieMotionHumanActionContext = context(seed);
      const u: number = c.random("variation/stance/choice").float(0) * 6;
      const expected: number = u < 1 ? 0 : u < 3 ? 1 : 2;
      assert.equal(chooseHumanVariation(c, choice([1, 2, 3])).value, expected);
    }
  });

  test("replays its pick for the same seed and key, and reports the use", () => {
    const first = chooseHumanVariation(context("same"), choice([1, 1, 1]));
    const again = chooseHumanVariation(context("same"), choice([1, 1, 1]));
    assert.deepEqual(first, again);
    assert.equal(first.use.key, "stance");
    assert.equal(first.use.value, first.value);
  });

  test("always picks a lone option, and refuses no options or a non-positive weight", () => {
    assert.equal(chooseHumanVariation(context("x"), choice([0.5])).value, 0);
    for (const weights of [[], [1, 0], [1, -1]])
      assert.throws(() => chooseHumanVariation(context("x"), choice(weights)), AutoMovieMotionHumanRefusal);
  });
});
