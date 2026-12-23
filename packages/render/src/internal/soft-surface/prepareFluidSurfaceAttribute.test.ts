import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareFluidSurfaceAttribute } from "./prepareFluidSurfaceAttribute";

describe("prepareFluidSurfaceAttribute", (): void => {
  function read(
    geometry: THREE.BufferGeometry,
    name: string,
  ): THREE.BufferAttribute {
    const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute(name);
    assert.ok(attribute instanceof THREE.Float32BufferAttribute);
    return attribute;
  }

  test("rewrites the storage it installed while the length is unchanged", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const upload: (source: number[] | null) => void =
      prepareFluidSurfaceAttribute(geometry, "flow", 2);
    upload([1, 2, 3, 4]);
    const attribute: THREE.BufferAttribute = read(geometry, "flow");
    const storage: THREE.TypedArray = attribute.array;
    const version: number = attribute.version;
    attribute.addUpdateRange(0, 1);
    upload([5, 6, 7, 8]);
    assert.equal(geometry.getAttribute("flow"), attribute);
    assert.equal(attribute.array, storage);
    assert.deepEqual(Array.from(storage), [5, 6, 7, 8]);
    assert.equal(attribute.version, version + 1);
    assert.equal(attribute.updateRanges.length, 0);
  });

  test("installs fresh Float32 storage for a new length or a replaced attribute", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const upload: (source: number[] | null) => void =
      prepareFluidSurfaceAttribute(geometry, "position", 3);
    upload([1, 2, 3]);
    upload([1, 2, 3, 4, 5, 6]);
    assert.equal(read(geometry, "position").array.length, 6);
    // A borrowed interleaved buffer is replaced, never written through.
    const borrowed: Float32Array = new Float32Array(16).fill(9);
    geometry.setAttribute(
      "position",
      new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(borrowed, 4), 3, 0),
    );
    upload([6, 5, 4, 3, 2, 1]);
    assert.deepEqual(
      Array.from(read(geometry, "position").array),
      [6, 5, 4, 3, 2, 1],
    );
    assert.ok(borrowed.every((value: number): boolean => value === 9));
    upload(null);
    assert.equal(read(geometry, "position").array.length, 0);
  });
});
