import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMatrix } from "./isMatrix";
import { isVector } from "./isVector";

test("a vector is exactly three numeric x, y and z keys", () => {
  assert.equal(isVector({ x: 1, y: 2, z: 3 }), true);
  assert.equal(isVector({ x: 1, y: 2 }), false);
  assert.equal(isVector({ x: 1, y: 2, z: "3" }), false);
  assert.equal(isVector({ x: 1, y: 2, z: 3, w: 4 }), false);
  assert.equal(isVector(null), false);
  assert.equal(isVector([1, 2, 3]), false);
});

test("a matrix is an array of sixteen numbers", () => {
  assert.equal(isMatrix(Array.from({ length: 16 }, (_, i: number): number => i)), true);
  assert.equal(isMatrix(Array.from({ length: 15 }, (): number => 0)), false);
  assert.equal(isMatrix([...Array.from({ length: 15 }, (): number => 0), "0"]), false);
  assert.equal(isMatrix({ length: 16 }), false);
});
