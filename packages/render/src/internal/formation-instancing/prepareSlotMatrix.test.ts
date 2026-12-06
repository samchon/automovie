import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSlotMatrix } from "./prepareSlotMatrix";

function forward(facingDeg: number): number[] {
  return new THREE.Vector3(0, 0, 1)
    .applyMatrix4(prepareSlotMatrix(facingDeg))
    .toArray()
    .map((value: number): number => Math.round(value * 1e12) / 1e12 + 0);
}

describe("prepareSlotMatrix", (): void => {
  test("turns a slot about +Y by its facing, counter-clockwise seen from above", (): void => {
    assert.deepEqual(forward(0), [0, 0, 1]);
    assert.deepEqual(forward(90), [1, 0, 0]);
    assert.deepEqual(forward(180), [0, 0, -1]);
    assert.deepEqual(forward(-90), [-1, 0, 0]);
  });

  test("holds a pure rotation with no translation, which the instance writer supplies", (): void => {
    const matrix: THREE.Matrix4 = prepareSlotMatrix(37);
    const position: THREE.Vector3 = new THREE.Vector3();
    const scale: THREE.Vector3 = new THREE.Vector3();
    matrix.decompose(position, new THREE.Quaternion(), scale);
    assert.deepEqual(position.toArray(), [0, 0, 0]);
    assert.ok(scale.distanceTo(new THREE.Vector3(1, 1, 1)) < 1e-12);
  });
});
