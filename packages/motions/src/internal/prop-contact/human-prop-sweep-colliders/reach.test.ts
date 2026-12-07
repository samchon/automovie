import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { reach } from "./reach";

const AT = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
  position: { x, y, z },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
});

describe("humanPropSweepColliders.reach", () => {
  test("computes max(|offset| + boundingExtent) across sphere, capsule, box, and hull shapes", () => {
    assert.equal(reach([]), 0);

    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "s",
      material: "wood",
      transform: AT(0.3, 0.4, 0), // |offset| = 0.5
      radius: 0.12, // 0.62
    };
    const capsule: IAutoMoviePhysicalShape = {
      kind: "capsule",
      id: "c",
      material: "wood",
      transform: AT(0, 0, -0.2), // |offset| = 0.2
      halfLength: 0.35,
      radius: 0.05, // 0.60
    };
    const box: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "b",
      material: "wood",
      transform: AT(3, 4, 0), // |offset| = 5
      halfExtents: { x: 1, y: 2, z: 2 }, // |(1, 2, 2)| = 3 -> total 8
    };
    const hull: IAutoMoviePhysicalShape = {
      kind: "hull",
      id: "h",
      material: "wood",
      transform: AT(0, 6, 8), // |offset| = 10
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 3, z: 4 }, // |p| = 5 -> total 15
      ],
    };

    assert.ok(Math.abs(reach([sphere, capsule]) - 0.62) <= 1e-12);
    assert.ok(Math.abs(reach([sphere, capsule, box]) - 8) <= 1e-12);
    assert.ok(Math.abs(reach([sphere, box, hull]) - 15) <= 1e-12);
  });
});
