import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IColliders } from "./IColliders";
import { nearest } from "./nearest";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A segment of unit spheres at the given X offsets, posed at `x`. */
function segment(x: number, offsets: Record<string, number>): IColliders {
  return {
    pose: { ...STILL, position: { x, y: 0, z: 0 } },
    shapes: Object.entries(offsets).map(([id, offset]) => ({
      kind: "sphere",
      id,
      material: "solid",
      radius: 0.1,
      transform: { ...STILL, position: { x: offset, y: 0, z: 0 } },
    })) as IColliders["shapes"],
  };
}

test("names the closest pair of shapes in the segments' poses", () => {
  const a: IColliders = segment(0, { a0: 0, a1: 1 });
  const b: IColliders = segment(1, { b0: 2, b1: 0.5 });
  assert.deepEqual(nearest(a, b), ["a1", "b1"]);
  assert.deepEqual(nearest(b, a), ["b1", "a1"]);
});

test("keeps the first of equally near pairs", () => {
  const a: IColliders = segment(0, { left: -1, right: 1 });
  const b: IColliders = segment(0, { middle: 0 });
  assert.deepEqual(nearest(a, b), ["left", "middle"]);
});
