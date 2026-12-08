import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePose } from "@automovie/interface";
import { prepareHumanGripFingers } from "./prepareHumanGripFingers";

/**
 * Pin the clinical finger angles that a performed hold forwards at a cut.
 *
 * Scenarios:
 * 1. The held hand retains a bent index and a bracing thumb including their
 *    abduction and twist. A neutral clinical axis becomes numeric zero.
 * 2. The opposite hand and wrist are not grip channels. Moving the wrist
 *    before the next act does not change the retained finger angles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines which side's clinical finger channels carry through a held pose and how null axes read.
 * @evidence contracts/development/testing.md#behavioral-verification Reads explicit right thumb and index joints from one pose, changes its wrist and reads the same held side again.
 * @evidence contracts/development/testing.md#independent-expectations Typed input values yield index [35, −4, 0] and thumb [14, 8, −3]. Opposite hand and wrist are excluded independently of later wrist position.
 */
describe("prepareHumanGripFingers", () => {
  test("forwards a performed hold's clinical finger angles at a cut", () => {
    const closed: IAutoMoviePose = {
      skeleton: "grip",
      root: null,
      joints: [
        { bone: "rightIndexProximal", flexion: 35, abduction: -4, twist: null },
        { bone: "rightThumbProximal", flexion: 14, abduction: 8, twist: -3 },
        { bone: "leftIndexProximal", flexion: 20, abduction: null, twist: null },
        { bone: "rightHand", flexion: 12, abduction: null, twist: null },
      ],
    };
    const read = prepareHumanGripFingers("right");
    const expected: ReturnType<typeof read> = {
      rightIndexProximal: [35, -4, 0],
      rightThumbProximal: [14, 8, -3],
    };
    assert.deepStrictEqual(read(closed), expected, "the held hand's exact finger angles");
    assert.deepStrictEqual(read({
        ...closed,
        joints: [
          ...closed.joints.filter((joint) => joint.bone !== "rightHand"),
          { bone: "rightHand", flexion: -6, abduction: 2, twist: null },
        ],
      }), expected, "a later wrist placement keeps the grasp");
  });
});
