import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";

describe("readPackedSkinAttribute", (): void => {
  test("borrows the backing array of a tightly packed, unnormalized attribute of the asked size", (): void => {
    const array: Uint16Array = new Uint16Array(8);
    assert.equal(readPackedSkinAttribute(new THREE.BufferAttribute(array, 4), 4), array);
  });

  test("returns null for another size, a normalized attribute or an interleaved one", (): void => {
    assert.equal(readPackedSkinAttribute(new THREE.BufferAttribute(new Float32Array(9), 3), 4), null);
    assert.equal(readPackedSkinAttribute(new THREE.BufferAttribute(new Uint8Array(8), 4, true), 4), null);
    const buffer: THREE.InterleavedBuffer = new THREE.InterleavedBuffer(new Float32Array(8), 4);
    assert.equal(readPackedSkinAttribute(new THREE.InterleavedBufferAttribute(buffer, 4, 0), 4), null);
  });
});
