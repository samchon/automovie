import { Vector2 } from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signedTriangleArea2 } from "./signedTriangleArea2";

describe("signedTriangleArea2", (): void => {
  const a: Vector2 = new Vector2(0, 0);
  const b: Vector2 = new Vector2(2, 0);
  const c: Vector2 = new Vector2(0, 3);

  test("is twice the area, positive for a counter-clockwise triangle", (): void => {
    assert.equal(signedTriangleArea2(a, b, c), 6);
  });

  test("changes sign when the winding reverses and vanishes for a collinear triple", (): void => {
    assert.equal(signedTriangleArea2(a, c, b), -6);
    assert.equal(signedTriangleArea2(a, new Vector2(1, 1), new Vector2(2, 2)), 0);
  });
});
