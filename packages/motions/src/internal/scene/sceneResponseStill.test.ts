import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { sceneResponseStill } from "./sceneResponseStill";

describe("sceneResponseStill", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("holds the entered stand for the authored duration and yields upper-body channels", () => {
    const plan: IAutoMovieMotionHumanPrepared = sceneResponseStill(
      motionActionContext(body, { hold: 1.25 }),
    );
    assert.ok(Math.abs(plan.end - 1.25) < 1e-12);
    assert.deepEqual(plan.interrupts.any?.[0]?.window, { start: 0, end: 1 });
    assert.equal(plan.interrupts.any?.[0]?.kind, "inertialize");
    assert.deepEqual(plan.yields, [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ]);
    const settled = plan.events.find(({ name }) => name === "settled");
    assert.ok(settled !== undefined);
    assert.ok(settled.time > 0 && settled.time < plan.end);
  });

  test("refuses non-positive hold durations on the hold axis", () => {
    for (const bad of [0, -0.5]) {
      assert.throws(
        () => sceneResponseStill(motionActionContext(body, { hold: bad })),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "hold" &&
          error.value === bad,
      );
    }
  });
});
