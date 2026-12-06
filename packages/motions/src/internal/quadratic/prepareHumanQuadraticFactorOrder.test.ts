import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticFactorOrder } from "./prepareHumanQuadraticFactorOrder";

describe("prepareHumanQuadraticFactorOrder", () => {
  test("is absent when every row already has the factor order", () => {
    assert.equal(
      prepareHumanQuadraticFactorOrder(Int32Array.of(0, 2), Int32Array.of(0, 1), Uint8Array.of(1)),
      undefined,
    );
  });

  test("orders the unordered rows' entries by column, ties by CSR position", () => {
    // Row 0 is ordered; row 1 holds columns 3, 1, 3, 0 at CSR positions 2..5.
    const order = prepareHumanQuadraticFactorOrder(
      Int32Array.of(0, 2, 6),
      Int32Array.of(0, 2, 3, 1, 3, 0),
      Uint8Array.of(1, 0),
    )!;
    assert.deepEqual([...order.start], [0, 0, 4]);
    assert.deepEqual([...order.entries], [5, 3, 2, 4]);
  });
});
