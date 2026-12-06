import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countEncodedFrames } from "./countEncodedFrames";

describe("encoded frame count", () => {
  test("rounds to the nearest frame and rounds a half frame up", () => {
    assert.equal(countEncodedFrames(4, 0.25), 1);
    assert.equal(countEncodedFrames(4, 0.374), 1);
    assert.equal(countEncodedFrames(4, 0.375), 2);
  });

  test("returns zero for a nonpositive grid and refuses unsafe frame counts", () => {
    assert.equal(countEncodedFrames(0, 2), 0);
    assert.equal(countEncodedFrames(4, -2), 0);
    assert.equal(
      countEncodedFrames(1, Number.MAX_SAFE_INTEGER),
      Number.MAX_SAFE_INTEGER,
    );
    assert.throws(
      () => countEncodedFrames(2, Number.MAX_SAFE_INTEGER),
      RangeError,
    );
  });
});
