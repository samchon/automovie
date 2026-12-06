import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { distinctCapturePlanItems } from "./distinctCapturePlanItems";

describe("distinctCapturePlanItems", (): void => {
  test("returns distinct items in their order", (): void => {
    const values: string[] = ["b", "a", "c"];
    assert.equal(distinctCapturePlanItems("views", "b;a;c", values), values);
    assert.deepEqual(values, ["b", "a", "c"]);
  });

  test("refuses the first item given twice", (): void => {
    assert.throws(
      (): string[] =>
        distinctCapturePlanItems("passes", "depth,normal,depth", [
          "depth",
          "normal",
          "depth",
        ]),
      { message: 'Capture passes "depth,normal,depth" names "depth" twice' },
    );
  });
});
