import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDataTexture } from "./isDataTexture";

describe("isDataTexture", (): void => {
  test("recognizes a 2D data texture", (): void => {
    assert.equal(isDataTexture(new THREE.DataTexture()), true);
  });

  test("rejects layered and volume data textures and an image texture", (): void => {
    for (const texture of [new THREE.DataArrayTexture(), new THREE.Data3DTexture(), new THREE.Texture()])
      assert.equal(isDataTexture(texture), false, texture.constructor.name);
  });
});
