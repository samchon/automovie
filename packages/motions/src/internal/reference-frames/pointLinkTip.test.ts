import type { IAutoMovieMotionHumanColliders, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointLinkTip } from "./pointLinkTip";

describe("pointLinkTip", () => {
  test("casts inward along the rest direction from one metre outside and returns the hit", () => {
    const calls: [IAutoMovieVector3, IAutoMovieVector3, number][] = [];
    const point: IAutoMovieVector3 = { x: 0, y: 0.08, z: 0 };
    const tip = pointLinkTip(
      (from, direction, reach) => {
        calls.push([from, direction, reach]);
        return { point } as IAutoMovieMotionHumanColliders.IHit;
      },
      "head",
      { x: 0, y: 0.2, z: 0 },
    );
    assert.equal(tip, point);
    assert.deepEqual(calls, [[{ x: 0, y: 1, z: 0 }, { x: -0, y: -1, z: -0 }, 1]]);
  });

  test("throws for a link whose colliders the ray never meets", () => {
    assert.throws(
      () => pointLinkTip(() => undefined, "leftToes", { x: 0, y: 0, z: 0.05 }),
      /The leftToes has no colliders to end at/,
    );
  });
});
