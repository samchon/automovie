import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareHumanPolygonFront } from "./prepareHumanPolygonFront";
import { readHumanPolygonFront } from "./readHumanPolygonFront";

describe("prepareHumanPolygonFront", (): void => {
  test("matches readHumanPolygonFront bit-for-bit across interior hits, shared edges, and misses", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.25, 0.3, 0.2).translate(-0.02, 0.05, 0.03);
    geometry.computeBoundingBox();
    const bounds: THREE.Box3 = geometry.boundingBox!;
    const frontAt: (x: number, y: number) => number | undefined =
      prepareHumanPolygonFront(geometry, bounds);

    const queries: readonly (readonly [number, number])[] = [
      [-0.02, 0.05],
      [-0.02, 0.2],
      [0.105, -0.1],
      [-0.145, 0.05],
      [0.03, 0.12],
      [0.0, 0.5],
      [0.5, 0.05],
    ];
    for (const [x, y] of queries) {
      const prepared: number | undefined = frontAt(x, y);
      const direct: number | undefined = readHumanPolygonFront(geometry, bounds, x, y);
      assert.equal(prepared, direct, `mismatch at (${x}, ${y})`);
    }
    geometry.dispose();
  });

  test("reads geometry attributes only during preparation across repeated, reversed and shuffled queries", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2).translate(0, 0, 0.5);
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

    const frontAt: (x: number, y: number) => number | undefined =
      prepareHumanPolygonFront(countedGeometry, bounds);
    assert.equal(attributeReads, 1);
    assert.equal(indexReads, 1);

    const queries: readonly (readonly [number, number])[] = [
      [-0.5, 0.25],
      [0.75, -0.5],
      [0, 0],
      [3, 0],
    ];
    for (const [x, y] of [...queries, ...[...queries].reverse(), [-0.5, 0.25] as const]) {
      const hit: number | undefined = frontAt(x, y);
      assert.equal(hit, x === 3 ? undefined : 1.5);
    }
    // Work-count guard: zero attribute or index reads after preparation.
    assert.equal(attributeReads, 1);
    assert.equal(indexReads, 1);

    // Controlled reproduction: the one-shot reader reads geometry on every call.
    readHumanPolygonFront(countedGeometry, bounds, -0.5, 0.25);
    assert.equal(attributeReads, 2);
    assert.equal(indexReads, 2);
    geometry.dispose();
  });
});
