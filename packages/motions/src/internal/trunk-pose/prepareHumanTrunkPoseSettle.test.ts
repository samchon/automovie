import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTrunkPoseSettle } from "./prepareHumanTrunkPoseSettle";

describe("prepareHumanTrunkPoseSettle", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry.posture;
  const settle = prepareHumanTrunkPoseSettle(body);

  test("translates root horizontally in the performer's yaw frame while ignoring shift.y", () => {
    // At yaw = 90 deg, local +Z (forward) maps to world +X.
    const turned = { ...entry, yaw: 90 };
    const moved = settle(turned, { x: 0, y: 5, z: 0.1 });
    assert.ok(Math.abs(moved.root.x - (turned.root.x + 0.1)) < 1e-9);
    assert.ok(Math.abs(moved.root.z - turned.root.z) < 1e-9);
    // y=5 in shift is ignored; root.y stays at standing height (not raised by 5 m).
    assert.ok(moved.root.y < turned.root.y + 0.05);
  });
});
