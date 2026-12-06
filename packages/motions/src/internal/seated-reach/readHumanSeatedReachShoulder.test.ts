import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanSeatedReachShoulder } from "./readHumanSeatedReachShoulder";

describe("readHumanSeatedReachShoulder", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;
  const display = motionActionContext.prepareDisplay(body)(entry.posture);
  const original: IAutoMovieVector3 =
    display.bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const role: IAutoMovieMotionMeetingRole = {
    name: "giver",
    subject: "a",
    body,
    posture: { root: entry.posture.root, yaw: 0 },
    bones: display.bones,
    seated: true,
    entry: { posture: entry.posture, pose: entry.pose },
  };
  const joints = [{ bone: "spine" as const, room: 20 }];

  test("returns the original shoulder at ratio 0 and moves it forward along +Z as ratio grows", () => {
    const read = readHumanSeatedReachShoulder(role, joints, original, "rightUpperArm");
    assert.equal(read(0), original);
    const leaned = read(1);
    assert.ok(leaned.z > original.z + 0.02);
    assert.ok(leaned.y < original.y);
  });

  test("falls back to kinematic arc rotation when no shoulder bone or entry is provided", () => {
    const read = readHumanSeatedReachShoulder(
      { ...role, entry: undefined },
      joints,
      original,
    );
    const atZero = read(0);
    assert.ok(Math.hypot(atZero.x - original.x, atZero.y - original.y, atZero.z - original.z) < 1e-12);
    const atOne = read(1);
    assert.ok(atOne.z > original.z + 0.02);
  });
});
