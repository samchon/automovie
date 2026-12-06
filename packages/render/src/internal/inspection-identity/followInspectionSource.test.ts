import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { followInspectionSource } from "./followInspectionSource";

function close(actual: THREE.Matrix4, expected: THREE.Matrix4): void {
  const wanted: readonly number[] = expected.elements;
  for (const [index, value] of actual.elements.entries())
    assert.ok(Math.abs(value - (wanted[index] ?? NaN)) < 1e-12, `element ${index}: ${value} vs ${wanted[index]}`);
}

function source(): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.position.set(1, 2, 3);
  object.rotation.set(0.2, 0.4, 0);
  object.scale.set(2, 2, 2);
  object.updateMatrixWorld(true);
  return object;
}

describe("followInspectionSource", (): void => {
  test("gives a detached object the source's world matrix", (): void => {
    const from: THREE.Object3D = source();
    const mark: THREE.Object3D = new THREE.Object3D();
    mark.matrixAutoUpdate = false;
    followInspectionSource(mark, from);
    close(mark.matrixWorld, from.matrixWorld);
  });

  test("cancels the parent's placement so the world matrix still equals the source's", (): void => {
    const from: THREE.Object3D = source();
    const overlay: THREE.Group = new THREE.Group();
    overlay.position.set(-5, 0, 0);
    overlay.rotation.y = 1;
    overlay.updateMatrixWorld(true);
    const mark: THREE.Object3D = new THREE.Object3D();
    mark.matrixAutoUpdate = false;
    overlay.add(mark);
    followInspectionSource(mark, from);
    close(mark.matrixWorld, from.matrixWorld);
  });

  test("applies a local matrix inside the source's space, as for one instance", (): void => {
    const from: THREE.Object3D = source();
    const local: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(0, 1, 0);
    const mark: THREE.Object3D = new THREE.Object3D();
    mark.matrixAutoUpdate = false;
    followInspectionSource(mark, from, local);
    close(mark.matrixWorld, from.matrixWorld.clone().multiply(local));
  });

  test("updates the object's children with it", (): void => {
    const from: THREE.Object3D = source();
    const mark: THREE.Object3D = new THREE.Object3D();
    mark.matrixAutoUpdate = false;
    const tip: THREE.Object3D = new THREE.Object3D();
    tip.position.set(0, 0, 1);
    mark.add(tip);
    followInspectionSource(mark, from);
    close(tip.matrixWorld, from.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 1)));
  });
});
