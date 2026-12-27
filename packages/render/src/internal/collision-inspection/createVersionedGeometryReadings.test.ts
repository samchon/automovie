import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createVersionedGeometryReadings } from "./createVersionedGeometryReadings";

describe("createVersionedGeometryReadings", (): void => {
  test("renews a resident geometry and forgets it after an absent placement", () => {
    const mesh = new THREE.BoxGeometry();
    const readings = createVersionedGeometryReadings();
    const first = readings.readRigid!(mesh);
    for (let i: number = 0; i < 8; ++i) {
      readings.begin!();
      assert.equal(readings.readRigid!(mesh), first);
    }
    readings.begin!();
    readings.begin!();
    const again = readings.readRigid!(mesh);
    assert.notEqual(again, first);
    assert.deepEqual(again.topology?.triangles, first.topology?.triangles);
    mesh.dispose();
  });

  test("caches unbound rigid geometry across reads until buffer version or draw range changes", (): void => {
    const geometry: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(
      0.2,
      1,
    );
    const positions = geometry.getAttribute("position");
    assert.ok(positions instanceof THREE.BufferAttribute);
    let arrayReads: number = 0;
    const raw: THREE.TypedArray = positions.array;
    Object.defineProperty(positions, "array", {
      get: (): THREE.TypedArray => {
        ++arrayReads;
        return raw;
      },
      configurable: true,
    });
    try {
      const readings = createVersionedGeometryReadings();
      const first = readings.readRigid!(geometry);
      const readsAfterFirst: number = arrayReads;
      const second = readings.readRigid!(geometry);
      const third = readings.readRigid!(geometry);
      assert.equal(second, first);
      assert.equal(third, first);
      // Repeated reads inspect only the header reference, never re-extracting vertices.
      assert.equal(arrayReads - readsAfterFirst, 2);

      // Mutating a vertex and bumping version invalidates immediately.
      positions.setX(0, positions.getX(0) + 0.5);
      positions.needsUpdate = true;
      const moved = readings.readRigid!(geometry);
      assert.notEqual(moved, first);
      assert.ok(moved.topology !== null);
      assert.ok(moved.topology.bounds.max.x > first.topology!.bounds.max.x);

      // Changing drawRange invalidates immediately.
      geometry.setDrawRange(0, 12);
      const ranged = readings.readRigid!(geometry);
      assert.notEqual(ranged, moved);
      assert.equal(ranged.topology?.triangles.length, 12);
    } finally {
      geometry.dispose();
    }
  });
});
