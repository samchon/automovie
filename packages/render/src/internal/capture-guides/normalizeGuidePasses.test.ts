import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeGuidePasses } from "./normalizeGuidePasses";

describe("guide pass normalization", () => {
  test("keeps each pass in first occurrence order", () => {
    assert.deepEqual(normalizeGuidePasses(["depth", "beauty", "depth", "mask"]), [
      "depth", "beauty", "mask",
    ]);
    assert.deepEqual(normalizeGuidePasses([]), []);
  });

  test("refuses an unknown pass", () => {
    assert.throws(() => normalizeGuidePasses(["sketch"]), /unknown guide pass "sketch"/u);
  });
});
