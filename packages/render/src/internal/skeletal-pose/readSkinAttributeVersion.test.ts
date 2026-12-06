import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";

describe("readSkinAttributeVersion", (): void => {
  test("reads an attribute's own version", (): void => {
    const attribute: THREE.BufferAttribute = new THREE.BufferAttribute(new Float32Array(4), 4);
    attribute.needsUpdate = true;
    attribute.needsUpdate = true;
    assert.equal(readSkinAttributeVersion(attribute), 2);
  });

  test("reads an interleaved attribute's buffer version, which every view of it shares", (): void => {
    const buffer: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(new Float32Array(8), 8);
    const weights: THREE.InterleavedBufferAttribute = new THREE.InterleavedBufferAttribute(buffer, 4, 0);
    const indices: THREE.InterleavedBufferAttribute = new THREE.InterleavedBufferAttribute(buffer, 4, 4);
    buffer.needsUpdate = true;
    assert.deepEqual([readSkinAttributeVersion(weights), readSkinAttributeVersion(indices)], [1, 1]);
  });
});
