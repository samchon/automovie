import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { isPosture } from "./isPosture";

test("isPosture", async (t) => {
  await t.test("tells a posture writer from a goal closure", () => {
    const goals: IAutoMovieMotionHumanPreparedTrack = {
      type: "goals",
      of: "stand",
      slot: 0,
      start: 0,
      end: 1,
    };
    const posture: IAutoMovieMotionHumanPreparedTrack = {
      type: "posture",
      name: "stand",
      slot: 0,
      over: false,
      channels: [],
      driven: [],
      start: 0,
      end: 1,
      read: () => ({
        root: { x: 0, y: 0.9, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      }),
    };
    assert.equal(isPosture(goals), false);
    assert.equal(isPosture(posture), true);
  });
});
