import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { boxFaces } from "./boxFaces";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12;
}

describe("boxFaces", () => {
  test("turns the box's three face normals by its pose and then its own turn", () => {
    const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const shape: IAutoMoviePhysicalShape = {
      kind: "box",
      id: "deck",
      material: "wood",
      transform: { position: { x: 1, y: 2, z: 3 }, rotation: quarter(60) },
      halfExtents: { x: 0.2, y: 0.1, z: 0.3 },
    };
    // 30 degrees from the pose and 60 from the shape: a quarter turn about +Y,
    // which takes +X to -Z and +Z to +X; the offsets play no part.
    const faces = boxFaces({
      pose: { position: { x: 5, y: 0, z: 5 }, rotation: quarter(30) },
      shape,
    });
    assert.ok(faces !== undefined && faces.length === 3);
    assert.ok(close(faces[0]!, { x: 0, y: 0, z: -1 }), JSON.stringify(faces[0]));
    assert.ok(close(faces[1]!, { x: 0, y: 1, z: 0 }), JSON.stringify(faces[1]));
    assert.ok(close(faces[2]!, { x: 1, y: 0, z: 0 }), JSON.stringify(faces[2]));
  });

  test("has no face axes for a shape that is not a box", () => {
    const shape: IAutoMoviePhysicalShape = {
      kind: "sphere",
      id: "knob",
      material: "wood",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      radius: 0.1,
    };
    assert.equal(boxFaces({ pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, shape }), undefined);
  });
});
