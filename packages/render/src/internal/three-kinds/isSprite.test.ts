import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSprite } from "./isSprite";

describe("isSprite", (): void => {
  test("recognizes a sprite", (): void => {
    assert.equal(isSprite(new THREE.Sprite()), true);
  });

  test("rejects a point cloud and a mesh", (): void => {
    for (const object of [new THREE.Points(), new THREE.Mesh()]) assert.equal(isSprite(object), false, object.type);
  });
});
