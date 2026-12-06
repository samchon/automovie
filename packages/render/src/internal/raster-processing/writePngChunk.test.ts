import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writePngChunk } from "./writePngChunk";

describe("writePngChunk", (): void => {
  test("writes the empty IEND chunk every PNG ends with", (): void => {
    assert.deepEqual(
      [...writePngChunk("IEND", new Uint8Array(0))],
      [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82],
    );
  });

  test("writes the IHDR chunk of a one-pixel 8-bit RGB image", (): void => {
    const header: Uint8Array = new Uint8Array([
      0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0,
    ]);
    assert.deepEqual(
      [...writePngChunk("IHDR", header)],
      [
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
        0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0,
        0x90, 0x77, 0x53, 0xde,
      ],
    );
  });
});
