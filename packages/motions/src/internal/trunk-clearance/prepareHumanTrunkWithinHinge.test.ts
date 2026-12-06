import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkWithinHinge } from "./prepareHumanTrunkWithinHinge";

describe("prepareHumanTrunkWithinHinge", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const hinge = (effector: IAutoMovieMotionHumanEffector) =>
    prepareHumanTrunkWithinHinge(context, {
      lean: {
        goal: { effector, target: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0.7 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        start: 0,
        time: 1,
        end: 2,
      },
      reach: 0.6,
    });

  test("carries a hand's own shoulder", () => {
    assert.equal(hinge({ type: "hand", side: "left" }).arm, "left");
  });

  test("carries no shoulder for a head, chest or back point", () => {
    for (const type of ["head", "chest", "back"] as const) assert.equal(hinge({ type } as IAutoMovieMotionHumanEffector).arm, null);
  });

  test("reads the goal at a second through its wrist", () => {
    const wrist = hinge({ type: "hand", side: "right" }).wrist(context.entry.posture, 1);
    assert.deepEqual(wrist.point, { x: 0, y: 1.2, z: 0.7 });
    assert.equal(wrist.reach, 0.6);
  });
});
