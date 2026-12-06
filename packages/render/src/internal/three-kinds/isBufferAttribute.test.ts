import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isBufferAttribute } from "./isBufferAttribute";

describe("isBufferAttribute", (): void => {
  test("recognizes an attribute that owns its array, typed and instanced ones included", (): void => {
    for (const attribute of [
      new THREE.BufferAttribute(new Float32Array(3), 3),
      new THREE.Float32BufferAttribute([0, 0, 0], 3),
      new THREE.InstancedBufferAttribute(new Float32Array(16), 16),
    ])
      assert.equal(isBufferAttribute(attribute), true, attribute.constructor.name);
  });

  test("rejects an attribute that reads an interleaved buffer", (): void => {
    const buffer: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(new Float32Array(6), 6);
    assert.equal(isBufferAttribute(new THREE.InterleavedBufferAttribute(buffer, 3, 0)), false);
  });
});
