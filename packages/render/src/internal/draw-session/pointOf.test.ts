import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointOf } from "./pointOf";

describe("pointOf", (): void => {
  test("copies a point's three coordinates", (): void => {
    assert.deepEqual(pointOf({ x: 1, y: -2, z: 3.5 }), { x: 1, y: -2, z: 3.5 });
  });

  test("returns a fresh record that drops every extra field", (): void => {
    const source = { x: 1, y: 2, z: 3, w: 4 };
    const copy = pointOf(source);
    assert.notEqual(copy, source);
    assert.deepEqual(Object.keys(copy), ["x", "y", "z"]);
  });
});
