import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isIdentity } from "./isIdentity";

const matrix: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

test("a projection identity is exactly a raster, two matrices and a layer mask", () => {
  assert.equal(
    isIdentity({ width: 640, height: 360, worldToView: matrix, viewToClip: matrix, layers: 1 }),
    true,
  );
});

test("a missing, mistyped or extra field is not a projection identity", () => {
  assert.equal(isIdentity({ width: 640, height: 360, worldToView: matrix, layers: 1 }), false);
  assert.equal(
    isIdentity({ width: "640", height: 360, worldToView: matrix, viewToClip: matrix, layers: 1 }),
    false,
  );
  assert.equal(
    isIdentity({ width: 640, height: 360, worldToView: matrix, viewToClip: matrix.slice(1), layers: 1 }),
    false,
  );
  assert.equal(
    isIdentity({ width: 640, height: 360, worldToView: matrix, viewToClip: matrix, layers: 1, near: 0.1 }),
    false,
  );
  assert.equal(isIdentity(null), false);
});
