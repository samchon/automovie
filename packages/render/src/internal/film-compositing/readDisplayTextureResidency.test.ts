import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readDisplayTextureResidency } from "./readDisplayTextureResidency";

describe("readDisplayTextureResidency", (): void => {
  test("reports the current extent with three resident copies", (): void => {
    assert.deepEqual(readDisplayTextureResidency({ width: 1920, height: 1080 }), { width: 1920, height: 1080, copies: 3 });
  });
});
