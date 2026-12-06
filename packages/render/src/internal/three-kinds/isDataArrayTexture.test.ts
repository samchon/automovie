import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isDataArrayTexture } from "./isDataArrayTexture";

describe("isDataArrayTexture", (): void => {
  test("recognizes a layered data texture", (): void => {
    assert.equal(isDataArrayTexture(new THREE.DataArrayTexture()), true);
  });

  test("rejects 2D and volume data textures and a compressed array texture", (): void => {
    for (const texture of [new THREE.DataTexture(), new THREE.Data3DTexture(), new THREE.CompressedArrayTexture([], 1, 1, 1, THREE.RGBA_S3TC_DXT5_Format)])
      assert.equal(isDataArrayTexture(texture), false, texture.constructor.name);
  });
});
