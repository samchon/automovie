import assert from "node:assert/strict";
import { Bone, Quaternion } from "three";
import { test } from "vitest";

import { DualQuaternionSkeleton } from "./DualQuaternionSkeleton";

test("packs two texels per joint after its matrix in one allocation across poses", (): void => {
  // The last pair in a ten-joint palette nearly touches the matrices (61 of 64 texels).
  for (const count of [5, 10]) {
    const bones: Bone[] = Array.from({ length: count }, (): Bone => new Bone());
    const skeleton: DualQuaternionSkeleton = new DualQuaternionSkeleton(bones);
    const data: Float32Array = skeleton.boneMatrices!;
    skeleton.update();
    skeleton.computeBoneTexture();
    try {
      assert.equal(data.length / 4, 64);
      for (const side of [1, -1, 1]) {
        for (const [index, bone] of bones.entries()) {
          bone.quaternion.set(0, 0, side * Math.SQRT1_2, Math.SQRT1_2);
          bone.position.set(0, 0, index + 1);
          bone.updateMatrixWorld();
        }
        skeleton.update();
        assert.equal(skeleton.boneTexture!.image.data, data);
        assert.deepEqual([...data.slice(-4)], [1, 0, 0, 2]);
        for (const [index, bone] of bones.entries()) {
          const at: number = data.length - 8 * (index + 1);
          const turn: Quaternion = new Quaternion().fromArray(data, at);
          const dual: Quaternion = new Quaternion().fromArray(data, at - 4);
          assert.ok(turn.angleTo(bone.quaternion) < 1e-3);
          assert.ok(Math.abs(dual.z - (index + 1) * turn.w / 2) < 1e-6);
          assert.ok(Math.abs(dual.w + (index + 1) * turn.z / 2) < 1e-6);
          assert.equal(data[16 * index + 14], index + 1);
          assert.equal(data[16 * index + 15], 1);
        }
      }
    } finally {
      skeleton.dispose();
    }
  }
});
