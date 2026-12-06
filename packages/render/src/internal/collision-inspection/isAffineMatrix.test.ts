import { Matrix4 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isAffineMatrix } from "./isAffineMatrix";

describe("isAffineMatrix", (): void => {
  test("accepts the identity and a composed rigid-and-scale matrix", (): void => {
    assert.equal(isAffineMatrix(new Matrix4()), true);
    assert.equal(isAffineMatrix(new Matrix4().makeTranslation(1, 2, 3).multiply(new Matrix4().makeScale(2, 2, 2))), true);
  });

  test("refuses a projective bottom row", (): void => {
    assert.equal(isAffineMatrix(new Matrix4().makePerspective(-1, 1, 1, -1, 1, 10)), false);
    assert.equal(isAffineMatrix(new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 2)), false);
  });
});
