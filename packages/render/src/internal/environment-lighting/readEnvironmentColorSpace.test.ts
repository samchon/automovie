import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readEnvironmentColorSpace } from "./readEnvironmentColorSpace";

describe("readEnvironmentColorSpace", (): void => {
  test("reads unsigned bytes as sRGB and every other component type as linear", (): void => {
    const cases: readonly (readonly [THREE.TextureDataType, string])[] = [
      [THREE.UnsignedByteType, "srgb"],
      // A signed byte is not the decoder's sRGB byte image.
      [THREE.ByteType, "linear-environment"],
      [THREE.HalfFloatType, "linear-environment"],
      [THREE.FloatType, "linear-environment"],
    ];
    for (const [type, space] of cases) {
      const texture: THREE.Texture = new THREE.Texture();
      texture.type = type;
      assert.equal(readEnvironmentColorSpace(texture), space, String(type));
    }
  });
});
