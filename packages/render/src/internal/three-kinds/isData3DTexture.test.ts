import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isData3DTexture } from "./isData3DTexture";

describe("isData3DTexture", (): void => {
  test("recognizes a volume data texture", (): void => {
    assert.equal(isData3DTexture(new THREE.Data3DTexture()), true);
  });

  test("rejects 2D and layered data textures", (): void => {
    for (const texture of [new THREE.DataTexture(), new THREE.DataArrayTexture()])
      assert.equal(isData3DTexture(texture), false, texture.constructor.name);
  });
});
