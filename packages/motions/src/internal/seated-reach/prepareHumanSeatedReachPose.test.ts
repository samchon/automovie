import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanSeatedReachPose } from "./prepareHumanSeatedReachPose";

describe("prepareHumanSeatedReachPose", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanPosture = {
    ...motionActionContext(body, {}).entry.posture,
    joints: { spine: [4, 2, -1], chest: [3, 0, 1] },
  };

  test("returns the input posture untouched when no joints are supplied or ratio is zero", () => {
    assert.equal(prepareHumanSeatedReachPose(body, [])(base, 0.5), base);
    assert.equal(
      prepareHumanSeatedReachPose(body, [{ bone: "spine", room: 12 }])(base, 0),
      base,
    );
  });

  test("adds each spine joint's scaled flexion room while preserving abduction, twist, and hip pivot", () => {
    const pose = prepareHumanSeatedReachPose(body, [
      { bone: "hips", room: 20 },
      { bone: "spine", room: 10 },
      { bone: "chest", room: 8 },
    ]);
    const leaned = pose(base, 0.5);
    // Hips pitch advances by 0.5 * 20 = 10 deg.
    assert.ok(Math.abs(leaned.pitch - (base.pitch + 10)) < 1e-9);
    // Spine flexion advances by 5 deg, chest by 4 deg; abduction & twist stay intact.
    assert.ok(Math.abs(leaned.joints.spine![0] - 9) < 1e-12);
    assert.equal(leaned.joints.spine![1], 2);
    assert.equal(leaned.joints.spine![2], -1);
    assert.ok(Math.abs(leaned.joints.chest![0] - 7) < 1e-12);
    assert.equal(leaned.joints.chest![1], 0);
    assert.equal(leaned.joints.chest![2], 1);
  });
});
