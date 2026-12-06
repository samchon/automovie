import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isUint16Array } from "./isUint16Array";

describe("isUint16Array", (): void => {
  test("recognizes unsigned 16-bit storage", (): void => {
    assert.equal(isUint16Array(new Uint16Array(3)), true);
  });

  test("rejects the signed 16-bit, 32-bit index and float arrays", (): void => {
    for (const array of [new Int16Array(1), new Uint32Array(1), new Uint8Array(1), new Float32Array(1)])
      assert.equal(isUint16Array(array), false, array.constructor.name);
  });
});
