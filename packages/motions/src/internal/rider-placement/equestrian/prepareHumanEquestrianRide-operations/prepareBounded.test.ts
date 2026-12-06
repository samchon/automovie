import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareBounded } from "./prepareBounded";

describe("prepareBounded", () => {
  it("adds an offset inside the range unchanged", () => {
    assert.equal(prepareBounded({ min: -10, max: 30 })(5, 7), 12);
  });

  it("clamps the sum at either bound", () => {
    const bounded = prepareBounded({ min: -10, max: 30 });
    assert.equal(bounded(25, 10), 30);
    assert.equal(bounded(-5, -20), -10);
  });

  it("leaves a missing degree of freedom or a zero offset untouched", () => {
    assert.equal(prepareBounded(undefined)(50, 10), 50);
    assert.equal(prepareBounded(null)(50, 10), 50);
    assert.equal(prepareBounded({ min: 0, max: 1 })(50, 0), 50);
  });
});
