import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { crcPngChunk } from "./crcPngChunk";

test("calculates the PNG CRC-32 check value and the empty checksum", () => {
  // CRC-32's standard check value for the ASCII test string.
  assert.equal(crcPngChunk(new TextEncoder().encode("123456789")), 0xcbf43926);
  assert.equal(crcPngChunk(new Uint8Array(0)), 0);
});
