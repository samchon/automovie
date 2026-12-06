import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readDisplayedBox } from "./readDisplayedBox";

describe("readDisplayedBox", (): void => {
  test("reads the bounds of a stock indexed box and of the same box moved off the origin", (): void => {
    const box: THREE.Box3 | null = readDisplayedBox(new THREE.BoxGeometry(2, 4, 6));
    assert.deepEqual([box?.min.toArray(), box?.max.toArray()], [
      [-1, -2, -3],
      [1, 2, 3],
    ]);
    const moved: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2).translate(5, 0, 0);
    assert.deepEqual(readDisplayedBox(moved)?.min.toArray(), [4, -1, -1]);
  });

  test("reads the non-indexed form of a box", (): void => {
    assert.deepEqual(readDisplayedBox(new THREE.BoxGeometry(2, 2, 2).toNonIndexed())?.max.toArray(), [1, 1, 1]);
  });

  test("refuses shapes and layouts that are not exactly a box", (): void => {
    const dented: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2);
    dented.getAttribute("position").setX(0, 0.5);
    const clipped: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2);
    clipped.setDrawRange(0, 30);
    const flipped: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2).scale(-1, 1, 1);
    const morphed: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2);
    morphed.morphAttributes.position = [new THREE.Float32BufferAttribute(new Float32Array(72), 3)];
    const flat: THREE.BufferGeometry = new THREE.BoxGeometry(2, 0, 2);
    for (const geometry of [new THREE.SphereGeometry(), new THREE.PlaneGeometry(), dented, clipped, flipped, morphed, flat])
      assert.equal(readDisplayedBox(geometry), null);
  });
});
