import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { safeCoordinates } from "./safeCoordinates";

test("admits coordinates up to two to the 240th in magnitude on every axis", () => {
  assert.equal(safeCoordinates({ x: 2 ** 240, y: -(2 ** 240), z: 0 }), true);
  assert.equal(safeCoordinates({ x: 1.5, y: -3, z: 1e70 }), true);
});

test("refuses any axis beyond the limit and non-finite coordinates", () => {
  assert.equal(safeCoordinates({ x: 2 ** 241, y: 0, z: 0 }), false);
  assert.equal(safeCoordinates({ x: 0, y: -(2 ** 241), z: 0 }), false);
  assert.equal(safeCoordinates({ x: 0, y: 0, z: Infinity }), false);
  assert.equal(safeCoordinates({ x: NaN, y: 0, z: 0 }), false);
});
