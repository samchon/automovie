import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { encodeFlowFile } from "./encodeFlowFile";

const LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

describe("encodeFlowFile", (): void => {
  test("encodes flow subarrays byte-for-byte without per-element DataView writes on little-endian hosts", (): void => {
    const backing: Float32Array = Float32Array.from(
      { length: 70 },
      (_, i): number => (i - 35) * 0.25,
    );
    const flow: Float32Array = backing.subarray(2, 66);
    const setFloat32 = vi.spyOn(DataView.prototype, "setFloat32");
    let encoded: Uint8Array;
    try {
      encoded = encodeFlowFile(flow, 8, 4);
      if (LITTLE_ENDIAN) assert.equal(setFloat32.mock.calls.length, 1);
    } finally {
      setFloat32.mockRestore();
    }
    const reference: Uint8Array = new Uint8Array(12 + flow.length * 4);
    const view: DataView = new DataView(reference.buffer);
    view.setFloat32(0, 202021.25, true);
    view.setInt32(4, 8, true);
    view.setInt32(8, 4, true);
    for (let i: number = 0; i < flow.length; ++i)
      view.setFloat32(12 + i * 4, flow[i]!, true);
    assert.deepEqual(encoded, reference);
  });
});
