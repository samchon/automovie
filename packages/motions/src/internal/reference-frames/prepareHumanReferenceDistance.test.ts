import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanReferenceDistance } from "./prepareHumanReferenceDistance";

const world = (x: number, y: number, z: number) => ({
  type: "world" as const,
  transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

describe("prepareHumanReferenceDistance", () => {
  test("measures the straight distance between two frame origins, whatever their turn", () => {
    const distance = prepareHumanReferenceDistance({} as IAutoMovieMotionHumanActionContext, {
      from: world(1, 2, 3),
      to: world(4, 6, 3),
    });
    assert.equal(distance(0), 5);
    assert.equal(distance(2.5), 5);
  });

  test("gives zero between one frame and itself", () => {
    const at = world(-1, 0.5, 9);
    assert.equal(prepareHumanReferenceDistance({} as IAutoMovieMotionHumanActionContext, { from: at, to: at })(1), 0);
  });
});
