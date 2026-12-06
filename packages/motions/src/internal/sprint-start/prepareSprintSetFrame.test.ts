import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareSprintSetFrame } from "./prepareSprintSetFrame";

describe("prepareSprintSetFrame", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const restMidZ: number =
    (body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z +
      body.rest[AutoMovieEngineBoneIndex.rightFoot]!.z) /
    2;

  test("aligns the frame origin on the floor to the ankles midpoint less the rotated rest midpoint", () => {
    const frame0 = prepareSprintSetFrame(
      body,
      {
        left: { ankle: { x: 1.1, y: 0.08, z: 2.0 } },
        right: { ankle: { x: 0.9, y: 0.08, z: 2.0 } },
      },
      0,
    );
    assert.equal(frame0.yaw, 0);
    assert.equal(frame0.origin.y, 0);
    assert.ok(Math.abs(frame0.origin.x - 1.0) < 1e-4);
    assert.ok(Math.abs(frame0.origin.z - (2.0 - restMidZ)) < 1e-9);

    // At yaw = 90 deg, local +Z maps to world +X, so origin.x shifts by -restMidZ.
    const frame90 = prepareSprintSetFrame(
      body,
      {
        left: { ankle: { x: 1.0, y: 0.08, z: 2.1 } },
        right: { ankle: { x: 1.0, y: 0.08, z: 1.9 } },
      },
      90,
    );
    assert.equal(frame90.yaw, 90);
    assert.ok(Math.abs(frame90.origin.x - (1.0 - restMidZ)) < 1e-4);
    assert.ok(Math.abs(frame90.origin.z - 2.0) < 1e-4);
  });
});
