import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createClosedSphereGeometry } from "./createClosedSphereGeometry";

describe("createClosedSphereGeometry", (): void => {
  test("welds each row's seam vertex to its first vertex exactly, keeping the seam's distinct UVs", (): void => {
    const geometry: THREE.SphereGeometry = createClosedSphereGeometry(2, 12, 6);
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("position");
    const normal: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("normal");
    const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("uv");
    for (let row: number = 0; row <= 6; ++row) {
      const first: number = row * 13;
      const last: number = first + 12;
      for (const attribute of [position, normal])
        assert.deepEqual(
          [attribute.getX(last), attribute.getY(last), attribute.getZ(last)],
          [attribute.getX(first), attribute.getY(first), attribute.getZ(first)],
        );
      // three offsets the pole rows' u by half a segment; the seam still spans one full turn.
      assert.ok(Math.abs(uv.getX(last) - uv.getX(first) - 1) < 1e-6);
    }
    // Every vertex lies on the requested radius.
    for (let i: number = 0; i < position.count; ++i)
      assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(position, i).length() - 2) < 1e-6);
  });

  test("floors fractional segment counts and keeps three's minimums, as SphereGeometry does", (): void => {
    const geometry: THREE.SphereGeometry = createClosedSphereGeometry(1, 2.7, 1.2);
    // max(3, floor(2.7)) × max(2, floor(1.2)) → (3 + 1) × (2 + 1) vertices.
    assert.equal(geometry.getAttribute("position").count, 12);
  });

  test("refuses a non-positive radius and a radius too small for nondegenerate Float32 triangles", (): void => {
    assert.throws((): unknown => createClosedSphereGeometry(0), /positive radius/u);
    assert.throws((): unknown => createClosedSphereGeometry(-1), /positive radius/u);
    assert.throws((): unknown => createClosedSphereGeometry(1e-45), /nondegenerate triangles/u);
  });
});
