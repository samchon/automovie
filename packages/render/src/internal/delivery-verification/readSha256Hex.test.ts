import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSha256Hex } from "./readSha256Hex";

describe("readSha256Hex", (): void => {
  test("drops the sha256: prefix and keeps the hex digits", (): void => {
    const hex: string = "0123456789abcdef".repeat(4);
    assert.equal(readSha256Hex(`sha256:${hex}`), hex);
  });
});
