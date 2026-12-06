import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readWorldRootObject } from "./readWorldRootObject";

describe("readWorldRootObject", (): void => {
  test("reads a UTF-8 JSON object", (): void => {
    assert.deepEqual(
      readWorldRootObject(new TextEncoder().encode('{"version":1,"name":"é"}')),
      { version: 1, name: "é" },
    );
  });

  test("returns null for malformed UTF-8, malformed JSON and non-objects", (): void => {
    assert.equal(readWorldRootObject(new Uint8Array([0x7b, 0xff, 0x7d])), null);
    assert.equal(readWorldRootObject(new TextEncoder().encode("{")), null);
    assert.equal(readWorldRootObject(new TextEncoder().encode("[1]")), null);
    assert.equal(readWorldRootObject(new TextEncoder().encode("null")), null);
    assert.equal(readWorldRootObject(new TextEncoder().encode("7")), null);
  });
});
