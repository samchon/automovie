import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { nearest } from "./nearest";

describe("human-trace-path-layout/nearest", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const root = context.entry.posture.root;

  test("returns the azimuth atan2(local.z, local.x) of the entry root in the target frame", () => {
    // Target at (root.x - 1, root.y, root.z) with identity rotation => root is at local (+1, 0, 0) => angle 0.
    const angle0 = nearest(context, {
      type: "world",
      transform: {
        position: { x: root.x - 1, y: root.y, z: root.z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    });
    assert.ok(Math.abs(angle0 - 0) < 1e-12);

    // Target rotated +90 deg about +Y sends local +Z to world +X, so world +X maps to local +Z => angle +pi/2.
    const quarterY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const angle90 = nearest(context, {
      type: "world",
      transform: {
        position: { x: root.x - 1, y: root.y, z: root.z },
        rotation: quarterY,
      },
    });
    assert.ok(Math.abs(angle90 - Math.PI / 2) < 1e-12);
  });
});
