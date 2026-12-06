import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkHeldLeanAmount } from "./prepareHumanTrunkHeldLeanAmount";

/** The minimum-jerk share s(u) = 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985). */
const jerk = (u: number): number => u * u * u * (10 - 15 * u + 6 * (u * u));

describe("prepareHumanTrunkHeldLeanAmount", () => {
  const lean = (extra: Partial<IAutoMovieMotionHumanTrunk.IWithinLean>): IAutoMovieMotionHumanTrunk.IWithinLean => ({
    goal: { effector: { type: "hand", side: "left" }, target: { type: "world", transform: { position: { x: 0, y: 1, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
    start: 1,
    time: 2,
    end: 4,
    ...extra,
  });

  test("rises from its start to the whole weight at its time by minimum jerk", () => {
    const amount = prepareHumanTrunkHeldLeanAmount(lean({ holdEnd: 3 }));
    assert.deepEqual([amount(0.5), amount(1), amount(1.25), amount(1.5), amount(2)], [0, 0, jerk(0.25), 0.5, 1]);
  });

  test("holds until holdEnd and falls back to none at its end", () => {
    const amount = prepareHumanTrunkHeldLeanAmount(lean({ holdEnd: 3 }));
    assert.deepEqual([amount(2.9), amount(3.5), amount(4)], [1, 0.5, 0]);
  });

  test("holds the whole weight to its end without a holdEnd", () => {
    const amount = prepareHumanTrunkHeldLeanAmount(lean({}));
    assert.deepEqual([amount(3.999), amount(4)], [1, 0]);
  });
});
