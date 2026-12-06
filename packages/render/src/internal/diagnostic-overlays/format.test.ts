import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { format } from "./format";

describe("format", (): void => {
  test("rounds away the binary noise of an index times a step", (): void => {
    assert.equal(format(3 * 0.1), "0.3");
    assert.equal(format(0.1 + 0.2), "0.3");
  });

  test("keeps integers and short decimals unchanged and signs negatives", (): void => {
    assert.equal(format(2), "2");
    assert.equal(format(-1.5), "-1.5");
    assert.equal(format(0), "0");
  });
});
