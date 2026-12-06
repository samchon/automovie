import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parseInspectionRequestFloor } from "./parseInspectionRequestFloor";

describe("parseInspectionRequestFloor", (): void => {
  test("reads the four corner numbers and no options", (): void => {
    const floor = parseInspectionRequestFloor("-1,-2,3,4", ["step"]);
    assert.deepEqual(floor?.min, { x: -1, z: -2 });
    assert.deepEqual(floor?.max, { x: 3, z: 4 });
    assert.equal(floor?.options.size, 0);
  });

  test("reads each named option once, in text order", (): void => {
    const floor = parseInspectionRequestFloor("0,0,1,1@step=0.5@height=2", ["step", "height"]);
    assert.deepEqual([...(floor?.options ?? [])], [["step", 0.5], ["height", 2]]);
  });

  test("refuses a wrong corner count or a non-numeric corner", (): void => {
    assert.equal(parseInspectionRequestFloor("0,0,1", []), null);
    assert.equal(parseInspectionRequestFloor("0,0,1,1,1", []), null);
    assert.equal(parseInspectionRequestFloor("0,0,1,x", []), null);
  });

  test("refuses an unknown, repeated or malformed option", (): void => {
    assert.equal(parseInspectionRequestFloor("0,0,1,1@size=1", ["step"]), null);
    assert.equal(parseInspectionRequestFloor("0,0,1,1@step=1@step=2", ["step"]), null);
    assert.equal(parseInspectionRequestFloor("0,0,1,1@step", ["step"]), null);
    assert.equal(parseInspectionRequestFloor("0,0,1,1@step=x", ["step"]), null);
  });
});
