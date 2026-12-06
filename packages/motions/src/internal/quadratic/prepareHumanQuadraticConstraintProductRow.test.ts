import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanQuadraticConstraintProductRow } from "./prepareHumanQuadraticConstraintProductRow";

const constraints: Parameters<typeof prepareHumanQuadraticConstraintProductRow>[0] = {
  singleton: Int32Array.of(0, -1, -1),
  start: Int32Array.of(0, 1, 3, 3),
  cols: Int32Array.of(0, 0, 1),
  vals: Float64Array.of(2, 3, -4),
};

describe("prepareHumanQuadraticConstraintProductRow", () => {
  test("reads a singleton and adds its scaled coefficient to the existing column", () => {
    const transpose: Float64Array = Float64Array.of(3, 1);
    const read = prepareHumanQuadraticConstraintProductRow(constraints, 0);
    assert.equal(read(Float64Array.of(2, 5), 7, transpose), 4);
    assert.deepEqual(transpose, Float64Array.of(17, 1));
  });

  test("reads signed terms and adds both contributions to separate columns", () => {
    const transpose: Float64Array = Float64Array.of(14, 0);
    const read = prepareHumanQuadraticConstraintProductRow(constraints, 1);
    assert.equal(read(Float64Array.of(2, 5), -2, transpose), -14);
    assert.deepEqual(transpose, Float64Array.of(8, 8));
  });

  test("an empty row has no product and leaves its accumulator alone", () => {
    const transpose: Float64Array = Float64Array.of(8, 9);
    const read = prepareHumanQuadraticConstraintProductRow(constraints, 2);
    assert.equal(read(Float64Array.of(2, 5), 9, transpose), 0);
    assert.deepEqual(transpose, Float64Array.of(8, 9));
  });
});
