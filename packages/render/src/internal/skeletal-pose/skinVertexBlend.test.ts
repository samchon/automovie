import { Matrix4 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { blendDualSkinVertex } from "./blendDualSkinVertex";
import { blendLinearSkinVertex } from "./blendLinearSkinVertex";

describe("skin vertex blending", () => {
  test("aligns equivalent quaternion signs and translates only points", () => {
    const table = new Float64Array(2 * SKIN_JOINT_STRIDE);
    table[19] = 1;
    // Negative encoding of the identity rotation and a two-unit +X shift.
    table[SKIN_JOINT_STRIDE + 19] = -1;
    table[SKIN_JOINT_STRIDE + 20] = -1;
    const out = new Float64Array(3);

    blendDualSkinVertex(
      table, 0, SKIN_JOINT_STRIDE, 0, 0, 0.25, 0.75, 0, 0, 1, 2, 3, true, out, 0,
    );
    assert.deepEqual(Array.from(out), [2.5, 2, 3]);

    blendDualSkinVertex(
      table, 0, SKIN_JOINT_STRIDE, 0, 0, 0.25, 0.75, 0, 0, 1, 2, 3, false, out, 0,
    );
    assert.deepEqual(Array.from(out), [1, 2, 3]);
  });

  test("combines affine influences and writes only the selected output vertex", () => {
    const table = new Float64Array(2 * SKIN_JOINT_STRIDE);
    table.set(new Matrix4().makeScale(2, 1, 1).elements);
    table.set(new Matrix4().makeTranslation(0, 4, 0).elements, SKIN_JOINT_STRIDE);
    const out = new Float32Array([9, 9, 9, 9, 9, 9]);

    blendLinearSkinVertex(
      table, 0, SKIN_JOINT_STRIDE, 0, 0, 0.5, 0.5, 0, 0, 2, 3, 4, out, 3,
    );

    assert.deepEqual(Array.from(out), [9, 9, 9, 3, 5, 4]);
  });
});
