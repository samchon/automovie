import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { bakeMorphShape } from "./bakeMorphShape";

function triangle(relative: boolean): THREE.BufferGeometry {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  geometry.morphAttributes.position = [
    new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2, 0, 0, 2]), 3),
  ];
  geometry.morphTargetsRelative = relative;
  return geometry;
}

describe("the shape of a crowd's member", (): void => {
  test("adds a target that is a difference", (): void => {
    const geometry: THREE.BufferGeometry = triangle(true);
    bakeMorphShape(geometry, [0.5]);
    assert.deepEqual([...geometry.getAttribute("position").array], [0, 0, 1, 1, 0, 1, 0, 1, 1]);
    assert.deepEqual(geometry.morphAttributes, {});
  });

  test("gives a whole shape its share", (): void => {
    const geometry: THREE.BufferGeometry = triangle(false);
    bakeMorphShape(geometry, [0.5]);
    assert.deepEqual([...geometry.getAttribute("position").array], [0, 0, 1, 0.5, 0, 1, 0, 0.5, 1]);
  });

  test("keeps the rest where no target acts", (): void => {
    const geometry: THREE.BufferGeometry = triangle(true);
    const rest: ArrayLike<number> = geometry.getAttribute("position").array;
    bakeMorphShape(geometry, [0]);
    assert.equal(geometry.getAttribute("position").array, rest);
    assert.deepEqual(geometry.morphAttributes, {});
  });
});
