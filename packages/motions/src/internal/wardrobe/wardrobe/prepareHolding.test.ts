import type { IAutoMovieRigidTransform } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import type { Path } from "./Path";
import { prepareHolding } from "./prepareHolding";

/** A path that writes its progress, offset, into the frame's x. */
function marked(offset: number): Path {
  return (u: number): IAutoMovieRigidTransform => ({
    position: { x: offset + u, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
}

describe("prepareHolding", () => {
  test("brings over the arrival and returns over the interval after wear", () => {
    // Arrival 2 s, worn at 5 s, returned by 9 s: the bringing reads t / 2
    // until the wear starts, then the return reads (t - 5) / 4.
    const grip: Path = prepareHolding(marked(0), 2, marked(10), {
      start: 5,
      end: 9,
    });
    for (const [t, x] of [
      [0, 0],
      [1, 0.5],
      [4, 2],
      [5, 10],
      [7, 10.5],
      [9, 11],
    ] as const)
      assert.equal(grip(t).position.x, x);
  });
});
