import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

describe("squareHumanFrameVector", () => {
  test("removes the vector's component along a unit axis, leaving it square to the axis", () => {
    const axis: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0.8 };
    const v: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const squared: IAutoMovieVector3 = squareHumanFrameVector(v, axis);
    // v . axis = 1.2 + 2.4 = 3.6; v - 3.6 axis = (1, -0.16, 0.12).
    assert.ok(Math.abs(squared.x - 1) < 1e-15);
    assert.ok(Math.abs(squared.y + 0.16) < 1e-15);
    assert.ok(Math.abs(squared.z - 0.12) < 1e-15);
    assert.ok(Math.abs(squared.y * axis.y + squared.z * axis.z) < 1e-15);
  });

  test("leaves a vector already square to the axis unchanged and zeroes one along it", () => {
    assert.deepEqual(squareHumanFrameVector({ x: 2, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), { x: 2, y: 0, z: 0 });
    assert.deepEqual(squareHumanFrameVector({ x: 0, y: 3, z: 0 }, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 0 });
  });
});
