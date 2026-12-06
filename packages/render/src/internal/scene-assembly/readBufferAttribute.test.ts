import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readBufferAttribute } from "./readBufferAttribute";

describe("readBufferAttribute", (): void => {
  test("returns the named attribute when it owns its array", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    assert.equal(readBufferAttribute(geometry, "position"), geometry.getAttribute("position"));
  });

  test("refuses a missing attribute and one that reads an interleaved buffer", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("normal", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(6), 6), 3, 0));
    for (const name of ["position", "normal"])
      assert.throws(
        () => readBufferAttribute(geometry, name),
        new RegExp(`Geometry attribute "${name}" must be a buffer attribute owning its array`),
      );
  });
});
