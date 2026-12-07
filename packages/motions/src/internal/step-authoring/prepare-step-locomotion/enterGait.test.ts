import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { enterGait } from "./enterGait";

describe("prepare-step-locomotion/enterGait", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const baseEntry = motionActionContext(body, {}).entry;
  const entry = {
    ...baseEntry,
    pose: {
      ...baseEntry.pose,
      joints: [
        { bone: "head" as const, flexion: 15, abduction: 0, twist: 0 },
        { bone: "leftUpperArm" as const, flexion: 40, abduction: 0, twist: 0 },
      ],
    },
  };
  const planPosture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {
      head: [0, 0, 0],
      leftUpperArm: [0, 0, 0],
    },
    limbs: {},
  };
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: 2,
    events: [{ name: "leftToeOff1", time: 1.0 }],
    contacts: [],
    posture: () => planPosture,
  };

  test("holds passive head posture throughout and blends arms from entry to plan before first toe-off", () => {
    const entered = enterGait(plan, entry);
    // At t = 0, both head and leftUpperArm start at the entry angles.
    assert.deepEqual(entered.posture(0).joints.head, [15, 0, 0]);
    assert.ok(Math.abs(entered.posture(0).joints.leftUpperArm![0] - 40) < 1e-12);
    // At t = 0.5 (halfway to toeOff at 1.0), minimum-jerk share is 0.5 => arm at 20 deg.
    assert.ok(Math.abs(entered.posture(0.5).joints.leftUpperArm![0] - 20) < 1e-12);
    // Past toeOff (t = 1.5), arm follows plan (0 deg) while passive head still holds 15 deg.
    assert.deepEqual(entered.posture(1.5).joints.head, [15, 0, 0]);
    assert.deepEqual(entered.posture(1.5).joints.leftUpperArm, [0, 0, 0]);
  });

  test("leaves unrelated channels untouched when preparePosture requests legs only", () => {
    const entered = enterGait(plan, entry);
    const legsOnly = entered.preparePosture!(["leftLeg"]);
    assert.equal(legsOnly(0), planPosture);
  });
});
