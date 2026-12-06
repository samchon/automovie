import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shapeOf } from "./shapeOf";

test("rests the hand flat on a surface, in a fist under the chin and relaxed under an elbow", () => {
  for (const place of ["pocket", "hip", "claspedFront", "claspedBehind", "behindHead"] as const)
    assert.equal(shapeOf(place), "flat", place);
  assert.equal(shapeOf("chinRest"), "fist");
  assert.equal(shapeOf("elbowSupport"), "relaxed");
});
