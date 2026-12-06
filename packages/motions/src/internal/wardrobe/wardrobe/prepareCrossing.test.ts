import type { IAutoMovieRigidTransform } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import type { Path } from "./Path";
import { prepareCrossing } from "./prepareCrossing";

/** A path that writes its progress, offset, into the frame's x. */
function marked(offset: number): Path {
  return (u: number): IAutoMovieRigidTransform => ({
    position: { x: offset + u, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
}

describe("prepareCrossing", () => {
  test("reaches over the arrival, then passes over the crossing", () => {
    // Arrival 2 s, crossing 4 s: the approach reads t / 2 and the pass
    // reads (t - 2) / 4 from the arrival on.
    const grip: Path = prepareCrossing(marked(0), 2, marked(10), 4);
    for (const [t, x] of [
      [0, 0],
      [1, 0.5],
      [1.5, 0.75],
      [2, 10],
      [3, 10.25],
      [6, 11],
    ] as const)
      assert.equal(grip(t).position.x, x);
  });
});
