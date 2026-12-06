import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isCompressedArrayTexture } from "./isCompressedArrayTexture";

describe("isCompressedArrayTexture", (): void => {
  test("recognizes a layered compressed texture", (): void => {
    assert.equal(isCompressedArrayTexture(new THREE.CompressedArrayTexture([], 4, 4, 2, THREE.RGBA_S3TC_DXT5_Format)), true);
  });

  test("rejects its 2D compressed base and an uncompressed layered texture", (): void => {
    for (const texture of [new THREE.CompressedTexture([], 4, 4), new THREE.DataArrayTexture()])
      assert.equal(isCompressedArrayTexture(texture), false, texture.constructor.name);
  });
});
