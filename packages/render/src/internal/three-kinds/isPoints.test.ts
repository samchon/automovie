import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isPoints } from "./isPoints";

describe("isPoints", (): void => {
  test("recognizes a point cloud", (): void => {
    assert.equal(isPoints(new THREE.Points()), true);
  });

  test("rejects a sprite, a mesh and a line", (): void => {
    for (const object of [new THREE.Sprite(), new THREE.Mesh(), new THREE.Line()])
      assert.equal(isPoints(object), false, object.type);
  });
});
