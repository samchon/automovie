import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dualSkinHemisphereSign } from "./dualSkinHemisphereSign";

function palette(first: readonly number[], second: readonly number[]): Float64Array {
  const data: Float64Array = new Float64Array(40);
  data.set(first, 16);
  data.set(second, 36);
  return data;
}

describe("dualSkinHemisphereSign", (): void => {
  test("keeps aligned quaternion halves in one hemisphere", (): void => {
    assert.equal(dualSkinHemisphereSign(palette([0, 0, 0, 1], [0, 0, 0, 1]), 0, 20), 1);
  });

  test("flips a half whose dot product with the anchor is negative", (): void => {
    assert.equal(dualSkinHemisphereSign(palette([0, 0, 0, 1], [0, 0, 0, -1]), 0, 20), -1);
  });

  test("treats an orthogonal pair as aligned", (): void => {
    assert.equal(dualSkinHemisphereSign(palette([1, 0, 0, 0], [0, 1, 0, 0]), 0, 20), 1);
  });
});
