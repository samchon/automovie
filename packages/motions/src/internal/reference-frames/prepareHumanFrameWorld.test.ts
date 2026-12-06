import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFrameWorld } from "./prepareHumanFrameWorld";

describe("prepareHumanFrameWorld", () => {
  test("adds a heading-turned local offset to the origin: unturned, the offset as it is", () => {
    assert.deepEqual(prepareHumanFrameWorld(1, 0)({ x: 1, y: 2, z: 3 }, { x: 0.5, y: -1, z: 2 }), { x: 1.5, y: 1, z: 5 });
  });

  test("turns local +Z to world +X and local +X to world -Z at a quarter turn about +Y", () => {
    const world = prepareHumanFrameWorld(0, 1);
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.deepEqual(world(origin, { x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 });
    assert.deepEqual(world(origin, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: -1 });
  });
});
