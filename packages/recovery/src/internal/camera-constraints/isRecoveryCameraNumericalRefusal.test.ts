import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRecoveryCameraNumericalRefusal } from "./isRecoveryCameraNumericalRefusal";

test("recognizes declared numerical prefixes only on plain errors that begin with them", (): void => {
  for (const message of ["camera-pose: degenerate", "singular-matrix: rank 2", "matrix3: zero"])
    assert.equal(isRecoveryCameraNumericalRefusal(new Error(message)), true);
  const unrelated: readonly unknown[] = [
    new RangeError("camera-pose: x"),
    new Error("unexpected"),
    new Error("wrapped camera-pose: x"),
    new Error("camera-poset: x"),
    "camera-pose: x",
    { name: "Error", message: "camera-pose: x" },
  ];
  for (const cause of unrelated)
    assert.equal(isRecoveryCameraNumericalRefusal(cause), false);
});
