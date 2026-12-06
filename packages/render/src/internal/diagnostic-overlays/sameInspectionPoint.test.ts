import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameInspectionPoint } from "./sameInspectionPoint";

test("two present points are the same only when every coordinate is equal", () => {
  assert.equal(sameInspectionPoint({ x: 1, y: -2, z: 0.5 }, { x: 1, y: -2, z: 0.5 }), true);
  assert.equal(sameInspectionPoint({ x: 1, y: -2, z: 0.5 }, { x: 1, y: -2, z: 0.50001 }), false);
  assert.equal(sameInspectionPoint({ x: 0, y: 0, z: 0 }, { x: -0, y: 0, z: 0 }), true);
});

test("an absent point is never the same as anything", () => {
  assert.equal(sameInspectionPoint(undefined, { x: 0, y: 0, z: 0 }), false);
  assert.equal(sameInspectionPoint({ x: 0, y: 0, z: 0 }, undefined), false);
  assert.equal(sameInspectionPoint(undefined, undefined), false);
});
