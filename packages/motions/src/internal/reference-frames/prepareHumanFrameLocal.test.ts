import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFrameLocal } from "./prepareHumanFrameLocal";

describe("prepareHumanFrameLocal", () => {
  test("reads a world point in a frame whose yaw is given in degrees", () => {
    const local: IAutoMovieVector3 = prepareHumanFrameLocal({ origin: { x: 1, y: 0, z: 1 }, yaw: 90 })({ x: 2, y: 1, z: 1 });
    // At 90 degrees world +X from the origin reads local +Z.
    assert.ok(Math.abs(local.x) < 1e-15);
    assert.equal(local.y, 1);
    assert.ok(Math.abs(local.z - 1) < 1e-15);
  });

  test("leaves offsets unturned at yaw 0", () => {
    assert.deepEqual(prepareHumanFrameLocal({ origin: { x: 1, y: 2, z: 3 }, yaw: 0 })({ x: 1.5, y: 2, z: 2 }), { x: 0.5, y: 0, z: -1 });
  });
});
