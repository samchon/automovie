import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPositiveInspectionNumber } from "./readPositiveInspectionNumber";

test("reads a positive number and leaves an absent key absent", () => {
  assert.equal(readPositiveInspectionNumber("stroke", "2.5"), 2.5);
  assert.equal(readPositiveInspectionNumber("stroke", null), null);
  assert.equal(readPositiveInspectionNumber("stroke", undefined), null);
});

test("refuses zero, negative and non-numeric text by key", () => {
  for (const text of ["0", "-1", "wide"])
    assert.throws(() => readPositiveInspectionNumber("stroke", text), {
      message: `Inspection stroke "${text}" is not a positive number`,
    });
});
