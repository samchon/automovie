import { Matrix4 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { drawable } from "./drawable";

describe("drawable", (): void => {
  test("accepts an affine matrix for a mesh without reading its determinant", (): void => {
    assert.equal(drawable(new Matrix4().makeScale(0, 1, 1), false), true);
  });

  test("refuses a camera whose affine matrix is singular", (): void => {
    assert.equal(drawable(new Matrix4().makeScale(0, 1, 1), true), false);
    assert.equal(drawable(new Matrix4().makeScale(2, 1, 1), true), true);
  });

  test("refuses a projective matrix whatever the kind", (): void => {
    const projective: Matrix4 = new Matrix4().makePerspective(-1, 1, 1, -1, 1, 10);
    assert.equal(drawable(projective, false), false);
    assert.equal(drawable(projective, true), false);
  });
});
