import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readInspectionVector } from "./readInspectionVector";

describe("readInspectionVector", (): void => {
  test("reads three comma-separated numbers, spaced or not", (): void => {
    assert.deepEqual(readInspectionVector("1,-2.5,3e1"), { x: 1, y: -2.5, z: 30 });
    assert.deepEqual(readInspectionVector(" 0 , 0x10 , .5 "), { x: 0, y: 16, z: 0.5 });
  });

  test("refuses any other count of parts or any unreadable part", (): void => {
    for (const text of ["1,2", "1,2,3,4", "", "1,,3", "1,two,3", "1,2,9007199254740993"])
      assert.equal(readInspectionVector(text), null, JSON.stringify(text));
  });
});
