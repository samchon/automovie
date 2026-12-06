import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareTurn } from "./prepareTurn";

describe("prepareTurn", () => {
  it("writes one coordinate into a fresh row and keeps the others", () => {
    const row: readonly [number, number, number] = [1, 2, 3];
    const joints = { spine: row };
    prepareTurn("spine", 1)(joints, 9);
    assert.deepEqual(joints.spine, [1, 9, 3]);
    assert.deepEqual(row, [1, 2, 3]);
  });

  it("starts a missing row from zero", () => {
    const joints: { chest?: readonly [number, number, number] } = {};
    prepareTurn("chest", 2)(joints, -5);
    assert.deepEqual(joints.chest, [0, 0, -5]);
  });
});
