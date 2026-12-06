import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GUIDE_PASSES } from "./GUIDE_PASSES";
import { readCaptureGuidePasses } from "./readCaptureGuidePasses";

describe("readCaptureGuidePasses", (): void => {
  test("returns the ordered admitted registry without copying it", (): void => {
    assert.equal(readCaptureGuidePasses(), GUIDE_PASSES);
  });

  test("lists each pass once", (): void => {
    const passes: readonly string[] = readCaptureGuidePasses();
    assert.equal(new Set(passes).size, passes.length);
  });
});
