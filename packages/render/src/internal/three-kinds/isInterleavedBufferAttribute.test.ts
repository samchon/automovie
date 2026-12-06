import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isInterleavedBufferAttribute } from "./isInterleavedBufferAttribute";

describe("isInterleavedBufferAttribute", (): void => {
  test("recognizes an attribute that reads an interleaved buffer", (): void => {
    const buffer: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(new Float32Array(6), 6);
    assert.equal(isInterleavedBufferAttribute(new THREE.InterleavedBufferAttribute(buffer, 3, 3)), true);
  });

  test("rejects attributes that own their arrays", (): void => {
    for (const attribute of [
      new THREE.BufferAttribute(new Float32Array(3), 3),
      new THREE.InstancedBufferAttribute(new Float32Array(16), 16),
    ])
      assert.equal(isInterleavedBufferAttribute(attribute), false, attribute.constructor.name);
  });
});
