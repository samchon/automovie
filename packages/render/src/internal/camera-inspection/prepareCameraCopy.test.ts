import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { prepareCameraCopy } from "./prepareCameraCopy";

describe("prepareCameraCopy", (): void => {
  test("stands where a camera on a moving car stands, with the picture's aspect, and leaves the source its own", (): void => {
    const car: THREE.Object3D = new THREE.Object3D();
    const source: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    source.position.set(0, 1, 0);
    source.add(new THREE.PointLight());
    car.add(source);
    const projection: number[] = [...source.projectionMatrix.elements];
    const copy: ReturnType<typeof prepareCameraCopy> = prepareCameraCopy();
    const held: Set<THREE.Camera> = new Set();
    for (const x of [0, 3]) {
      car.position.x = x;
      car.rotation.y = x;
      const made: THREE.Camera = copy(source, 2);
      held.add(made);
      assert.equal(made.children.length, 0);
      assert.deepEqual(made.matrixWorld.elements, source.matrixWorld.elements);
      assert.deepEqual(made.matrixWorldInverse.elements, source.matrixWorldInverse.elements);
      assert.deepEqual(
        new THREE.Vector3().setFromMatrixPosition(made.matrixWorld).toArray(),
        [x, 1, 0],
      );
      const { elements } = made.projectionMatrix;
      assert.ok(Math.abs(elements[5]! / elements[0]! - 2) < 1e-12);
      // The renderer settles a camera without a parent once more.
      made.updateMatrixWorld();
      assert.deepEqual(made.matrixWorld.elements, source.matrixWorld.elements);
    }
    assert.equal(held.size, 1);
    assert.equal(source.aspect, 1);
    assert.deepEqual(source.projectionMatrix.elements, projection);
    assert.equal(source.children.length, 1);
  });

  test("keeps a projection of no kind and takes a camera of its own for another class", (): void => {
    const copy: ReturnType<typeof prepareCameraCopy> = prepareCameraCopy();
    const custom: THREE.Camera = new THREE.Camera();
    custom.projectionMatrix.makePerspective(-1, 2, 1, -1, 1, 10);
    const first: THREE.Camera = copy(custom, 2);
    assert.deepEqual(first.projectionMatrix.elements, custom.projectionMatrix.elements);
    const second: THREE.Camera = copy(new THREE.OrthographicCamera(), 2);
    assert.notEqual(second, first);
    assert.ok(second instanceof THREE.OrthographicCamera);
  });
});
