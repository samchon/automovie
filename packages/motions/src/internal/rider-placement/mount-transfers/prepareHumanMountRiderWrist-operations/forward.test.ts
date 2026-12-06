import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { forward } from "./forward";

function posture(yaw: number, pitch: number): IAutoMovieMotionHumanPosture {
  return { root: { x: 3, y: 1, z: -2 }, yaw, pitch, roll: 0, joints: {}, limbs: {} };
}

function close(p: IAutoMovieVector3, q: IAutoMovieVector3): boolean {
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= 1e-12;
}

describe("forward", () => {
  test("points the posture's facing, +Z turned by its yaw about +Y", () => {
    assert.ok(close(forward(posture(0, 0)), { x: 0, y: 0, z: 1 }));
    assert.ok(close(forward(posture(90, 0)), { x: 1, y: 0, z: 0 }));
    assert.ok(close(forward(posture(-30, 0)), { x: -0.5, y: 0, z: Math.sqrt(3) / 2 }));
  });

  test("stays a unit direction wherever the root stands", () => {
    const facing = forward({ ...posture(47, 0), root: { x: -40, y: 9, z: 12 } });
    assert.ok(Math.abs(Math.hypot(facing.x, facing.y, facing.z) - 1) <= 1e-12);
  });
});
