import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVariation } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { prepareHumanVariationDuration } from "./prepareHumanVariationDuration";

let context: (seed: string) => IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  context = (seed: string): IAutoMovieMotionHumanActionContext => motionActionContext(body, {}, { seed });
});

/** A variation source over a context's skill and series. */
function source(seed: string, variation: number): IAutoMovieMotionHumanVariation.ISource {
  const { skill, series } = context(seed);
  return { skill, variation, series };
}

test("keeps the duration without a variation source", () => {
  const vary = prepareHumanVariationDuration(undefined, "reach");
  for (const duration of [0, 0.4, 2]) assert.equal(vary(duration), duration);
});

test("keeps the duration under a zero variation", () => {
  assert.equal(prepareHumanVariationDuration(source("a", 0), "reach")(0.8), 0.8);
});

test("varies the duration within half of itself, the same way for the same seed", () => {
  for (const seed of ["a", "b", "c", "d", "e", "f"]) {
    const varied: number = prepareHumanVariationDuration(source(seed, 1), "reach")(0.8);
    assert.ok(varied >= 0.4 - 1e-12 && varied <= 1.2 + 1e-12, `${seed}: ${varied}`);
    assert.equal(prepareHumanVariationDuration(source(seed, 1), "reach")(0.8), varied);
  }
});
