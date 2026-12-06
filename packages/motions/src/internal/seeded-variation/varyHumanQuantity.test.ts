import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { varyHumanQuantity } from "./varyHumanQuantity";

describe("varyHumanQuantity", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const source: IAutoMovieMotionHumanVariation.IUse["source"] = {
    type: "provisional",
    missing: "unit test",
  };

  test("returns the skill-interpolated mean exactly when scatter is absent or zero", () => {
    const range: IAutoMovieMotionHumanVariation.IRange = {
      key: "test.exact",
      novice: 1.0,
      elite: 2.0,
      unit: "m",
      source,
    };
    const novice = varyHumanQuantity(context, { range, skill: motionActionContext.skill(0, "q") });
    const mid = varyHumanQuantity(context, { range, skill: motionActionContext.skill(0.5, "q") });
    const elite = varyHumanQuantity(context, { range, skill: motionActionContext.skill(1, "q") });
    assert.ok(Math.abs(novice.value - 1.0) < 1e-12);
    assert.ok(Math.abs(mid.value - 1.5) < 1e-12);
    assert.ok(Math.abs(elite.value - 2.0) < 1e-12);
    assert.equal(mid.use.key, "test.exact");
    assert.equal(mid.use.value, mid.value);
  });

  test("scatters around the mean within +/- 2 * cv * mean and replays deterministically by repeat index", () => {
    const range: IAutoMovieMotionHumanVariation.IRange = {
      key: "test.scattered",
      novice: 10,
      elite: 10,
      scatter: { novice: 0.1, elite: 0.1 },
      unit: "m",
      source,
    };
    const first = varyHumanQuantity(context, { range, repeat: 0 });
    assert.equal(varyHumanQuantity(context, { range, repeat: 0 }).value, first.value);
    assert.notEqual(varyHumanQuantity(context, { range, repeat: 1 }).value, first.value);
    // Truncated normal lies in [-2, 2], so value lies in [10*(1-0.2), 10*(1+0.2)] = [8, 12].
    assert.ok(first.value >= 8 - 1e-12 && first.value <= 12 + 1e-12, `got ${first.value}`);
  });
});
