import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { size } from "./size";

/** The identity placement. */
const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("size", () => {
  test("takes a sphere's or a capsule's diameter", () => {
    assert.equal(size({ kind: "sphere", id: "s", material: "wood", transform: AT, radius: 0.05 }), 0.1);
    assert.equal(
      size({ kind: "capsule", id: "c", material: "wood", transform: AT, radius: 0.02, halfLength: 0.4 }),
      0.04,
    );
  });

  test("takes a box's least full extent", () => {
    assert.equal(
      size({
        kind: "box",
        id: "b",
        material: "wood",
        transform: AT,
        halfExtents: { x: 0.3, y: 0.0125, z: 0.2 },
      }),
      0.025,
    );
  });
});
