import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCaptureArguments } from "./readCaptureArguments";

describe("readCaptureArguments", (): void => {
  test("reads a value after =, from the next argument, or as empty before another option or the end", (): void => {
    assert.deepEqual(
      [...readCaptureArguments(["--rate=2", "--at", "1,2", "--follow", "--views=", "--stages"])],
      [
        ["rate", "2"],
        ["at", "1,2"],
        ["follow", ""],
        ["views", ""],
        ["stages", ""],
      ],
    );
  });

  test("keeps every = after the first and a value that starts with a single hyphen", (): void => {
    assert.deepEqual(
      [...readCaptureArguments(["--color=a=ff0000", "--section", "-1,0,0:0,1,0"])],
      [
        ["color", "a=ff0000"],
        ["section", "-1,0,0:0,1,0"],
      ],
    );
  });

  test("reads no arguments as no values", (): void => {
    assert.equal(readCaptureArguments([]).size, 0);
  });

  test("refuses an argument that is not an option and an option given twice", (): void => {
    assert.throws((): unknown => readCaptureArguments(["rate"]), /^Error: Capture argument "rate" is not an option --<key>$/);
    assert.throws((): unknown => readCaptureArguments(["--"]), /^Error: Capture argument "--" is not an option --<key>$/);
    // A second bare value has no option to belong to.
    assert.throws((): unknown => readCaptureArguments(["--at", "1", "2"]), /^Error: Capture argument "2" is not an option --<key>$/);
    assert.throws((): unknown => readCaptureArguments(["--rate=1", "--rate", "2"]), /^Error: Capture option --rate is given twice$/);
  });
});
