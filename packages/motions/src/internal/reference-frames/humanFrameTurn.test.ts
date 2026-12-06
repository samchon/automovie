import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFrameTurn } from "./humanFrameTurn";

describe("humanFrameTurn", () => {
  test("is the unit quaternion (0, sin(yaw/2), 0, cos(yaw/2)) about +Y", () => {
    for (const yaw of [0, Math.PI / 2, -Math.PI / 3, Math.PI, 2.5]) {
      const q: IAutoMovieQuaternion = humanFrameTurn(yaw);
      assert.ok(Math.abs(q.x) < 1e-15 && Math.abs(q.z) < 1e-15);
      assert.ok(Math.abs(q.y - Math.sin(yaw / 2)) < 1e-15);
      assert.ok(Math.abs(q.w - Math.cos(yaw / 2)) < 1e-15);
    }
  });
});
