import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isFloat32Array } from "./isFloat32Array";

describe("isFloat32Array", (): void => {
  test("recognizes 32-bit float storage, including a view onto a shared buffer", (): void => {
    assert.equal(isFloat32Array(new Float32Array(3)), true);
    assert.equal(isFloat32Array(new Float32Array(new ArrayBuffer(16), 4, 2)), true);
  });

  test("rejects every other typed array three accepts as attribute storage", (): void => {
    for (const array of [
      new Float64Array(1),
      new Uint16Array(1),
      new Uint32Array(1),
      new Int16Array(1),
      new Int32Array(1),
      new Uint8Array(1),
      new Int8Array(1),
      new Uint8ClampedArray(1),
    ])
      assert.equal(isFloat32Array(array), false, array.constructor.name);
  });
});
