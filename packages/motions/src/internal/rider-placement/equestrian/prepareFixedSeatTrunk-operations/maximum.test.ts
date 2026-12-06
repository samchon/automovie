import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { maximum } from "./maximum";

describe("maximum", () => {
  it("ranks a pair by its farther shoulder", () => {
    assert.equal(maximum([1, 4]), 4);
    assert.equal(maximum([9, 4]), 9);
  });
});
