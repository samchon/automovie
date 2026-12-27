import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareHumanPolygonFront } from "./prepareHumanPolygonFront";

describe("prepareHumanPolygonFront", (): void => {
  test("hits the inside, a shared edge and the rim of the front face, and misses beside it", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(2, 4, 2).translate(0, 0, 0.5);
    geometry.computeBoundingBox();
    const frontAt: (x: number, y: number) => number | undefined =
      prepareHumanPolygonFront(geometry, geometry.boundingBox!);
    for (const [x, y] of [[0.25, 1], [0.5, 1], [0, 0], [1, 0.5], [-1, -2]] as const)
      assert.equal(frontAt(x, y), 1.5, `(${x}, ${y})`);
    for (const [x, y] of [[0, 2.5], [1.5, 0]] as const)
      assert.equal(frontAt(x, y), undefined, `(${x}, ${y})`);
    geometry.dispose();
  });

  test("takes the front of two layers in either order of their triangles", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    // One triangle at z = 1 and one, wound the other way, at z = 3.
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 3, 1, 0, 3, 0, 1, 3], 3),
    );
    const bounds: THREE.Box3 = new THREE.Box3(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 1, 3));
    for (const index of [[0, 1, 2, 5, 4, 3], [5, 4, 3, 0, 1, 2]]) {
      geometry.setIndex(index);
      assert.equal(prepareHumanPolygonFront(geometry, bounds)(0.25, 0.25), 3, `${index}`);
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
    geometry.dispose();
  });
});
