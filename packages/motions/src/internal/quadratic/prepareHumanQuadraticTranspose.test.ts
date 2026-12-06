import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticTranspose } from "./prepareHumanQuadraticTranspose";

describe("prepareHumanQuadraticTranspose", () => {
  test("gathers each column's rows and CSR positions in row order, duplicates kept", () => {
    // Rows: 0 -> cols [2, 0], 1 -> cols [0, 0], 2 -> cols [1].
    const t = prepareHumanQuadraticTranspose(3, Int32Array.of(0, 2, 4, 5), Int32Array.of(2, 0, 0, 0, 1));
    assert.deepEqual([...t.start], [0, 3, 4, 5]);
    assert.deepEqual([...t.rows], [0, 1, 1, 2, 0]);
    assert.deepEqual([...t.entries], [1, 2, 3, 4, 0]);
  });

  test("leaves an empty column an empty range", () => {
    const t = prepareHumanQuadraticTranspose(3, Int32Array.of(0, 1), Int32Array.of(2));
    assert.deepEqual([...t.start], [0, 0, 0, 1]);
  });
});
