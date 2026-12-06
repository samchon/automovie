import type { IAutoMovieMotionHumanEffector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanTrunkWithinWristGoal } from "./IHumanTrunkWithinWristGoal";
import { readHumanTrunkWithinArmSide } from "./readHumanTrunkWithinArmSide";

describe("readHumanTrunkWithinArmSide", () => {
  const goal = (effector: IAutoMovieMotionHumanEffector, held?: IHumanTrunkWithinWristGoal["held"]): IHumanTrunkWithinWristGoal => ({
    lean: {
      goal: { effector, target: { type: "world", transform: { position: { x: 0, y: 1, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
      start: 0,
      time: 1,
      end: 2,
    },
    reach: 0.6,
    ...(held === undefined ? {} : { held }),
  });

  test("reads a hand's own side", () => {
    assert.equal(readHumanTrunkWithinArmSide(goal({ type: "hand", side: "left" })), "left");
  });

  test("reads the holding arm of a held prop over any other side", () => {
    const read: IHumanTrunkWithinWristGoal["held"] = { side: "left", read: (() => undefined) as never };
    assert.equal(readHumanTrunkWithinArmSide(goal({ type: "hand", side: "right" }, read)), "left");
  });

  test("falls back to the right arm for a head point", () => {
    assert.equal(readHumanTrunkWithinArmSide(goal({ type: "head" })), "right");
  });
});
