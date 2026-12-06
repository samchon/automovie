import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import { writeSkinJoint } from "./writeSkinJoint";

function mesh(method: ISkinPoseMesh["method"], bones: THREE.Bone[], inverses: THREE.Matrix4[]): ISkinPoseMesh {
  for (const bone of bones) bone.updateMatrixWorld(true);
  return {
    geometry: new THREE.BufferGeometry(),
    skeleton: new THREE.Skeleton(bones, inverses),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  };
}

describe("writeSkinJoint", (): void => {
  test("writes K_j, the bone world times its inverse conjugated by the bind matrices, and reports a change once", (): void => {
    const bone: THREE.Bone = new THREE.Bone();
    bone.position.set(1, 2, 3);
    const skin: ISkinPoseMesh = mesh("linear", [bone], [new THREE.Matrix4().makeTranslation(0, -2, 0)]);
    skin.bindMatrix.makeTranslation(0, 0, 5);
    skin.bindMatrixInverse.copy(skin.bindMatrix).invert();
    const out: Float64Array = new Float64Array(30);
    assert.equal(writeSkinJoint(skin, 0, out, 4), true);
    const expected: THREE.Matrix4 = new THREE.Matrix4()
      .makeTranslation(1, 0, 3)
      .premultiply(skin.bindMatrixInverse)
      .multiply(skin.bindMatrix);
    assert.deepEqual([...out.subarray(4, 20)], expected.elements);
    assert.deepEqual([...out.subarray(20, 28)], [0, 0, 0, 0, 0, 0, 0, 0]);
    assert.equal(writeSkinJoint(skin, 0, out, 4), false);
  });

  test("reads a missing bone and a missing inverse as identity", (): void => {
    const out: Float64Array = new Float64Array(24);
    assert.equal(writeSkinJoint(mesh("linear", [], []), 3, out, 0), true);
    assert.deepEqual([...out.subarray(0, 16)], new THREE.Matrix4().elements);
  });

  test("adds the rotation and the dual part of a dual-quaternion joint", (): void => {
    const bone: THREE.Bone = new THREE.Bone();
    bone.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    bone.position.set(2, 0, 0);
    const out: Float64Array = new Float64Array(24);
    writeSkinJoint(mesh("dual-quaternion", [bone], [new THREE.Matrix4()]), 0, out, 0);
    const [x = NaN, y = NaN, z = NaN, w = NaN] = out.subarray(16, 20);
    assert.ok(Math.abs(x) < 1e-12 && Math.abs(y) < 1e-12);
    assert.ok(Math.abs(z - Math.SQRT1_2) < 1e-12 && Math.abs(w - Math.SQRT1_2) < 1e-12);
    // The dual part is half the translation quaternion times the rotation.
    const expected: number[] = [0.5 * 2 * w, -0.5 * 2 * z, 0.5 * 2 * y, -0.5 * 2 * x];
    for (const [i, value] of expected.entries()) assert.ok(Math.abs((out[20 + i] ?? NaN) - value) < 1e-12, `${i}`);
  });
});
