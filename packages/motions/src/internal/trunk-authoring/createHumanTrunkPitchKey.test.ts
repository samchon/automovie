import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanTrunkPitchKey } from "./createHumanTrunkPitchKey";

describe("createHumanTrunkPitchKey", async () => {
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const entry: IAutoMovieMotionHumanPosture = { ...base.entry.posture, pitch: 4, roll: -2, yaw: 30 };
  const context: IAutoMovieMotionHumanActionContext = { ...base, entry: { ...base.entry, posture: entry } };

  test("keys the entry's own pitch, roll and joints, unturned and unlifted, when no pitch is asked", (): void => {
    assert.deepEqual(createHumanTrunkPitchKey(context), { joints: entry.joints, pitch: 4, roll: -2, yaw: 0, lift: 0 });
  });

  test("adds a forward pitch to the entry's and takes a backward one from it", (): void => {
    assert.equal(createHumanTrunkPitchKey(context, { direction: "forward", degrees: 15 }).pitch, 19);
    assert.equal(createHumanTrunkPitchKey(context, { direction: "backward", degrees: 15 }).pitch, -11);
  });
});
