import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRefuseHumanMountCycle } from "./prepareRefuseHumanMountCycle";

type Visit = IAutoMovieMotionHumanPerformanceState.IMountVisit;
const visit = (subject: string, time: number): Visit => ({ subject, time }) as Visit;

describe("prepareRefuseHumanMountCycle", () => {
  const refuse = prepareRefuseHumanMountCycle("horse");

  it("refuses a chain that reads the same prop again at the same second", () => {
    assert.throws(
      () => refuse(2, [visit("cart", 2), visit("horse", 2)]),
      AutoMovieMotionHumanRefusal,
    );
  });

  it("admits the same prop at another second and other props at that second", () => {
    refuse(2, [visit("horse", 1.5), visit("cart", 2)]);
    refuse(2, []);
  });
});
