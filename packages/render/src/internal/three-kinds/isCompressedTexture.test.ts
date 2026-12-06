import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isCompressedTexture } from "./isCompressedTexture";

describe("isCompressedTexture", (): void => {
  test("recognizes a compressed texture and the compressed array texture that derives from it", (): void => {
    assert.equal(isCompressedTexture(new THREE.CompressedTexture([], 4, 4)), true);
    assert.equal(isCompressedTexture(new THREE.CompressedArrayTexture([], 4, 4, 2, THREE.RGBA_S3TC_DXT5_Format)), true);
  });

  test("rejects uncompressed textures", (): void => {
    for (const texture of [new THREE.DataTexture(), new THREE.Texture()])
      assert.equal(isCompressedTexture(texture), false, texture.constructor.name);
  });
});
