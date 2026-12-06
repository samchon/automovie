import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { environmentColorSpace } from "./environmentColorSpace";

describe("environmentColorSpace", (): void => {
  test("reads unsigned-byte storage as sRGB", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    texture.type = THREE.UnsignedByteType;
    assert.equal(environmentColorSpace(texture), THREE.SRGBColorSpace);
  });

  test("reads every other component type as linear sRGB", (): void => {
    for (const type of [THREE.FloatType, THREE.HalfFloatType]) {
      const texture: THREE.Texture = new THREE.Texture();
      texture.type = type;
      assert.equal(environmentColorSpace(texture), THREE.LinearSRGBColorSpace);
    }
  });
});
