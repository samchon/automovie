import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFluidSurfaceAttribute } from "./prepareFluidSurfaceAttribute";

describe("prepareFluidSurfaceAttribute", (): void => {
  test("rewrites the storage it installed while the length is unchanged", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const reserve = prepareFluidSurfaceAttribute(geometry, "flow", 2);
    const storage: THREE.TypedArray = reserve([1, 2, 3, 4]);
    const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute("flow");
    assert.ok(attribute instanceof THREE.Float32BufferAttribute);
    const version: number = attribute.version;
    attribute.addUpdateRange(0, 1);
    assert.equal(reserve([5, 6, 7, 8]), storage);
    assert.deepEqual(Array.from(storage), [5, 6, 7, 8]);
    assert.equal(geometry.getAttribute("flow"), attribute);
    assert.equal(attribute.version, version + 1);
    assert.equal(attribute.updateRanges.length, 0);
    // A reserved length hands back the same storage for the caller to fill.
    assert.equal(reserve(4), storage);
  });

  test("installs fresh Float32 storage for a new length or a replaced attribute", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const reserve = prepareFluidSurfaceAttribute(geometry, "position", 3);
    const first: THREE.TypedArray = reserve(3);
    const longer: THREE.TypedArray = reserve(6);
    assert.notEqual(longer, first);
    assert.ok(longer instanceof Float32Array && longer.length === 6);
    // A borrowed interleaved buffer is replaced, never written through.
    const borrowed: Float32Array = new Float32Array(16).fill(9);
    geometry.setAttribute(
      "position",
      new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(borrowed, 4), 3, 0),
    );
    const owned: THREE.TypedArray = reserve([1, 2, 3, 4, 5, 6]);
    assert.notEqual(owned, longer);
    assert.deepEqual(Array.from(owned), [1, 2, 3, 4, 5, 6]);
    assert.ok(borrowed.every((value: number): boolean => value === 9));
    assert.equal(reserve(null).length, 0);
  });
});
