import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { INTERRUPTS } from "./INTERRUPTS";
import { rest } from "./rest";

test("each layered part count composes the same overlay policy and shares the rest cuts", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // No reach, one reach with its akimbo report, and one reach with both closures.
  for (const params of [
    {},
    { left: "hip" },
    { left: "crossed", right: "crossed" },
  ] satisfies IAutoMovieMotionHumanRest.IParams[]) {
    const plan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(rest(motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, params)));
    assert.equal(plan.overlay, true, JSON.stringify(params));
    assert.equal(plan.decisive, "placed", JSON.stringify(params));
    assert.equal(plan.interrupts, INTERRUPTS, JSON.stringify(params));
  }
});
