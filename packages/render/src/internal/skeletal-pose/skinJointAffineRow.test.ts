import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { skinJointAffineRow } from "./skinJointAffineRow";

describe("skinJointAffineRow", (): void => {
  test("evaluates column-major 4x4 affine row dot product at an offset", (): void => {
    // Column-major 90-deg Z rotation + translation (10, 20, 30) stored at offset 16.
    // Col 0: (0, 1, 0, 0), Col 1: (-1, 0, 0, 0), Col 2: (0, 0, 1, 0), Col 3: (10, 20, 30, 1)
    const table: Float64Array = new Float64Array(32);
    table.set([0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 10, 20, 30, 1], 16);
    // Point (2, 3, 5) -> (-3 + 10, 2 + 20, 5 + 30) = (7, 22, 35).
    assert.equal(skinJointAffineRow(table, 16, 0, 2, 3, 5), 7);
    assert.equal(skinJointAffineRow(table, 16, 1, 2, 3, 5), 22);
    assert.equal(skinJointAffineRow(table, 16, 2, 2, 3, 5), 35);
  });
});
