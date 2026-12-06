import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTrunkPoseBendRoom } from "./prepareHumanTrunkPoseBendRoom";
import { prepareHumanTrunkPoseRoom } from "./prepareHumanTrunkPoseRoom";

describe("prepareHumanTrunkPoseBendRoom", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const neutral: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };

  test("sums only positively weighted spinal joints' flexion rooms and reduces room as joints flex", () => {
    const room = prepareHumanTrunkPoseBendRoom(body, 0, {
      lumbar: 0.5,
      thoracic: 0.5,
      cervical: 0,
    });
    const spineMax = prepareHumanTrunkPoseRoom(body, "spine", 0)(0, 1);
    const chestMax = prepareHumanTrunkPoseRoom(body, "chest", 0)(0, 1);
    assert.ok(Math.abs(room(neutral, 1) - (spineMax + chestMax)) < 1e-12);

    // Pre-flexing spine by 10 deg reduces forward flexion room by 10 deg (when 10 <= spineMax).
    const flexed: IAutoMovieMotionHumanPosture = {
      ...neutral,
      joints: { spine: [10, 0, 0] },
    };
    assert.ok(Math.abs(room(flexed, 1) - (spineMax - 10 + chestMax)) < 1e-12);
  });

  test("inverts side-bend sign for lateral axis (axis = 1)", () => {
    const lateral = prepareHumanTrunkPoseBendRoom(body, 1, {
      lumbar: 1,
      thoracic: 0,
      cervical: 0,
    });
    const spineAbduct = prepareHumanTrunkPoseRoom(body, "spine", 1);
    // Left bend (+1) reads negative abduction (-1).
    assert.ok(Math.abs(lateral(neutral, 1) - spineAbduct(0, -1)) < 1e-12);
    assert.ok(Math.abs(lateral(neutral, -1) - spineAbduct(0, 1)) < 1e-12);
  });
});
