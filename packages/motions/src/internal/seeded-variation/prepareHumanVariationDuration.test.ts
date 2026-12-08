import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { motionVariationSource } from "../test/motions/motionVariationSource";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { prepareHumanVariationDuration } from "./prepareHumanVariationDuration";

describe("prepareHumanVariationDuration", async () => {
  const body = await humanFixtureBody("m-average");
  const context = (seed: string): IAutoMovieMotionHumanActionContext =>
    motionActionContext(body, {}, { seed });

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

  /**
   * Over a span of seconds, half the span is the room. It binds a novice's
   * truncated spread and not an elite's; on one seed the two offsets still
   * keep the ratio of their spreads.
   */
  test("keeps the novice-to-elite ratio of the offset when half the duration binds", () => {
    const novice = motionVariationSource({ seed: "duration-room", skill: 0 });
    const elite = motionVariationSource({ seed: "duration-room", skill: 1 });
    const ratio: number =
      humanVariationDrawQuantity(novice, "timing", HUMAN_VARIATION_SPREADS.duration) /
      humanVariationDrawQuantity(elite, "timing", HUMAN_VARIATION_SPREADS.duration);
    for (let i: number = 1; i <= 20; ++i) {
      const duration: number = i / 100;
      const wide: number = prepareHumanVariationDuration(novice, "prepare")(duration) - duration;
      const narrow: number = prepareHumanVariationDuration(elite, "prepare")(duration) - duration;
      assert.ok(Math.abs(wide) <= duration / 2 + 1e-12, `${duration}: ${wide}`);
      assert.ok(Math.abs(wide - ratio * narrow) <= 1e-12, `${duration}: ${wide} against ${ratio} x ${narrow}`);
    }
  });
});
