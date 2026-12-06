import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticSystem } from "./prepareHumanQuadraticSystem";

/*
 * A band-1 matrix of 3 rows, stored by upper rows (P(i, i + j) at p[i][j]), with
 * a signed zero off the diagonal of row 1.
 */
const BANDED = {
  n: 3,
  band: 1,
  p: [new Float64Array([2, 1]), new Float64Array([3, -0]), new Float64Array([4])],
};

test("adds the diagonal shift to each row's first entry only", () => {
  const system = prepareHumanQuadraticSystem(BANDED, 0.5)();
  assert.deepEqual(
    system.system.map((row: Float64Array): number[] => [...row]),
    [[2.5, 1], [3.5, -0], [4.5]],
  );
});

test("lays the strict lower band out row by row", () => {
  // Rows 0 and 1 hold 0 entries below the diagonal and row 2 holds 1. The
  // starts are i (i - 1) / 2 for i <= band (row 0 gives 0 * -1 / 2, an IEEE
  // -0) and band (band + 1) / 2 + band (i - band - 1) after.
  const system = prepareHumanQuadraticSystem(BANDED, 0)();
  assert.deepEqual([...system.forwardStart], [-0, 0, 1, 2]);
  assert.equal(system.forward.length, 2);
});

test("flags a signed zero off the diagonal", () => {
  assert.equal(prepareHumanQuadraticSystem(BANDED, 0)().mayHaveNegativeZero, true);
  assert.equal(
    prepareHumanQuadraticSystem(
      { ...BANDED, p: [new Float64Array([2, 1]), new Float64Array([3, 0]), new Float64Array([4])] },
      0,
    )().mayHaveNegativeZero,
    false,
  );
});

test("hands out fresh rows and restores a reused workspace to the shifted matrix", () => {
  const prepare = prepareHumanQuadraticSystem(BANDED, 0.5);
  const first = prepare();
  first.system[0]![0] = 99;
  assert.equal(prepare().system[0]![0], 2.5);
  const restored = prepare(first);
  assert.equal(restored, first);
  assert.equal(restored.system[0]![0], 2.5);
});
