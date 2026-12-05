import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

test("readEnvironmentColorSpace tells byte environments from float ones", (): void => {
  function read(
    type: THREE.TextureDataType,
  ): ReturnType<typeof readEnvironmentColorSpace> {
    const texture: THREE.Texture = new THREE.Texture();
    texture.type = type;
    return readEnvironmentColorSpace(texture);
  }
  assert.deepEqual(read(THREE.UnsignedByteType), "srgb", "bytes");
  assert.deepEqual(read(THREE.HalfFloatType), "linear-environment", "half");
  assert.deepEqual(read(THREE.FloatType), "linear-environment", "float");
});
