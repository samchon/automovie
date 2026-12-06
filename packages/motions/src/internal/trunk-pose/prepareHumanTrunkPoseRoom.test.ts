import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieBone, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

describe("prepareHumanTrunkPoseRoom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const twist = AutoMovieEngineKinematics.getConstraint(
    "spine",
    body.skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === "spine")?.constraint ?? null,
  )!.twist!;
  const room = prepareHumanTrunkPoseRoom(body, "spine", 2);

  test("measures the room left to the range's end in the asked direction", () => {
    assert.equal(room(5, 1), twist.max - 5);
    assert.equal(room(5, -1), 5 - twist.min);
  });

  test("leaves no negative room past an end", () => {
    assert.equal(room(twist.max + 10, 1), 0);
    assert.equal(room(twist.min - 10, -1), 0);
  });
});
