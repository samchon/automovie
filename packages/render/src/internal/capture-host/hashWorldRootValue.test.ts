import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hashWorldRootValue } from "./hashWorldRootValue";
import { worldRootSha256 } from "./worldRootSha256";

describe("hashWorldRootValue", (): void => {
  test("digests the value's compact JSON text", (): void => {
    // `[1,"a",null]` spelled byte by byte.
    const text: Uint8Array = new Uint8Array([
      0x5b, 0x31, 0x2c, 0x22, 0x61, 0x22, 0x2c, 0x6e, 0x75, 0x6c, 0x6c, 0x5d,
    ]);
    assert.equal(hashWorldRootValue([1, "a", null]), worldRootSha256(text));
  });

  test("tells member order apart", (): void => {
    assert.notEqual(hashWorldRootValue([1, 2]), hashWorldRootValue([2, 1]));
  });
});
