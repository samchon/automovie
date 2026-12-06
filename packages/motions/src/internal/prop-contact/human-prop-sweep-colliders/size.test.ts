import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { size } from "./size";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("humanPropSweepColliders.size", () => {
  test("returns diameters for round shapes, minimum full extent for boxes, inscribed centroid-ball diameter for 3D hulls, and Infinity for flat hulls", () => {
    const sphere: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "s",
      material: "wood",
      transform: ORIGIN,
      radius: 0.14,
    };
    const capsule: IAutoMoviePhysicalShape = {
      kind: "capsule",
      id: "c",
      material: "wood",
      transform: ORIGIN,
      halfLength: 0.45,
      radius: 0.035,
    };
    const box: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "b",
      material: "wood",
      transform: ORIGIN,
      halfExtents: { x: 0.2, y: 0.04, z: 0.12 },
    };

    assert.ok(Math.abs(size(sphere) - 0.28) <= 1e-12);
    assert.ok(Math.abs(size(capsule) - 0.07) <= 1e-12);
    assert.ok(Math.abs(size(box) - 0.08) <= 1e-12);

    // Regular octahedron of semi-axis r = 0.3 has face plane x + y + z = r, so
    // centroid distance to each face is r / sqrt(3) and inscribed ball diameter is 2r / sqrt(3).
    const r = 0.3;
    const rotatedTransform: IAutoMovieRigidTransform = {
      position: { x: 1.2, y: -0.4, z: 0.75 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
        x: 0,
        y: 1,
        z: 0,
      })(37),
    };
    const octahedron: IAutoMoviePhysicalShape = {
      kind: "hull",
      id: "oct",
      material: "wood",
      transform: rotatedTransform,
      points: [
        { x: r, y: 0, z: 0 },
        { x: -r, y: 0, z: 0 },
        { x: 0, y: r, z: 0 },
        { x: 0, y: -r, z: 0 },
        { x: 0, y: 0, z: r },
        { x: 0, y: 0, z: -r },
      ],
    };
    assert.ok(Math.abs(size(octahedron) - (2 * r) / Math.sqrt(3)) <= 1e-9);

    // Coplanar hull has centroid on its surface (depth = 0), so it is excluded (Infinity).
    const flatHull: IAutoMoviePhysicalShape = {
      kind: "hull",
      id: "flat",
      material: "wood",
      transform: ORIGIN,
      points: [
        { x: -0.1, y: -0.1, z: 0 },
        { x: 0.1, y: -0.1, z: 0 },
        { x: 0.1, y: 0.1, z: 0 },
        { x: -0.1, y: 0.1, z: 0 },
      ],
    };
    assert.equal(size(flatHull), Infinity);
  });
});
