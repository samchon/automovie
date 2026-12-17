import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoModelFile } from "./IPhotoModelFile";
import { verifyPhotoModelFile } from "./verifyPhotoModelFile";

// FIPS 180-2, appendix B.1: SHA-256("abc").
const ABC: IPhotoModelFile = {
  name: "abc",
  bytes: 3,
  sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
};

function bytes(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer as ArrayBuffer;
}

describe("verifyPhotoModelFile", () => {
  it("accepts the pinned bytes", async () => {
    assert.equal(await verifyPhotoModelFile(ABC, bytes("abc")), true);
  });

  it("refuses a changed byte or length", async () => {
    assert.equal(await verifyPhotoModelFile(ABC, bytes("abd")), false);
    assert.equal(await verifyPhotoModelFile(ABC, bytes("abcd")), false);
  });
});
