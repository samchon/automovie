import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import { rememberSkinPoseMatrix } from "./rememberSkinPoseMatrix";

describe("rememberSkinPoseMatrix", (): void => {
  test("stores the elements at the offset and reports whether any differed", (): void => {
    const pose: Pick<ISkinPose, "matrices"> = { matrices: new Float64Array(32) };
    const matrix: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(1, 2, 3);
    assert.equal(rememberSkinPoseMatrix(pose, matrix, 16), true);
    assert.deepEqual([...pose.matrices.subarray(16)], matrix.elements);
    assert.deepEqual([...pose.matrices.subarray(0, 16)], new Array(16).fill(0));
    assert.equal(rememberSkinPoseMatrix(pose, matrix, 16), false);
    matrix.elements[13] = 2.5;
    assert.equal(rememberSkinPoseMatrix(pose, matrix, 16), true);
    assert.equal(pose.matrices[29], 2.5);
  });
});
