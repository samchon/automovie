import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareHumanPolygonFront } from "./prepareHumanPolygonFront";
import { readHumanPolygonFront } from "./readHumanPolygonFront";

describe("prepareHumanPolygonFront", (): void => {
  test("matches readHumanPolygonFront bit-for-bit across interior hits, shared edges, misses and nonfinite coordinates", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.2, 0.3, 0.25).translate(0.03, 0.05, -0.02);
    geometry.computeBoundingBox();
    const bounds: THREE.Box3 = geometry.boundingBox!;
    const frontAt: (y: number, z: number) => number | undefined =
      prepareHumanPolygonFront(geometry, bounds);

    const queries: readonly (readonly [number, number])[] = [
      [0.05, -0.02],
      [0.2, -0.02],
      [-0.1, 0.105],
      [0.05, -0.145],
      [0.12, 0.03],
      [0.5, 0.0],
      [0.05, 0.5],
      [Number.NaN, 0],
      [0.05, Number.POSITIVE_INFINITY],
    ];
    for (const [y, z] of queries) {
      const prepared: number | undefined = frontAt(y, z);
      const direct: number | undefined = readHumanPolygonFront(geometry, bounds, y, z);
      assert.equal(prepared, direct, `mismatch at (${y}, ${z})`);
    }
    geometry.dispose();
  });

  test("reads geometry attributes only during preparation across repeated, reversed and shuffled queries", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2).translate(0.5, 0, 0);
    geometry.computeBoundingBox();
    const bounds: THREE.Box3 = geometry.boundingBox!;

    let attributeReads: number = 0;
    let indexReads: number = 0;
    const countedGeometry: THREE.BufferGeometry = Object.create(geometry) as THREE.BufferGeometry;
    countedGeometry.getAttribute = (
      name: string,
    ): THREE.BufferAttribute | THREE.InterleavedBufferAttribute => {
      ++attributeReads;
      return geometry.getAttribute(name);
    };
    countedGeometry.getIndex = (): THREE.BufferAttribute | null => {
      ++indexReads;
      return geometry.getIndex();
    };

    const frontAt: (y: number, z: number) => number | undefined =
      prepareHumanPolygonFront(countedGeometry, bounds);
    assert.equal(attributeReads, 1);
    assert.equal(indexReads, 1);

    const queries: readonly (readonly [number, number])[] = [
      [0.25, -0.5],
      [-0.5, 0.75],
      [0, 0],
      [0, 3],
    ];
    for (const [y, z] of [...queries, ...[...queries].reverse(), [0.25, -0.5] as const]) {
      const hit: number | undefined = frontAt(y, z);
      assert.equal(hit, z === 3 ? undefined : 1.5);
    }
    // Work-count guard: zero attribute or index reads after preparation.
    assert.equal(attributeReads, 1);
    assert.equal(indexReads, 1);

    // Controlled reproduction: the one-shot reader reads geometry on every call.
    readHumanPolygonFront(countedGeometry, bounds, 0.25, -0.5);
    assert.equal(attributeReads, 2);
    assert.equal(indexReads, 2);
    geometry.dispose();
  });
});
