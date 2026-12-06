import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BASE64_CHUNK_BYTES } from "./BASE64_CHUNK_BYTES";
import { encodeDrawBase64 } from "./encodeDrawBase64";

/**
 * A byte array carrying the native method, as on a browser engine with
 * `Uint8Array.prototype.toBase64`. It encodes one byte per character through
 * `btoa`, as three.js/src/nodes/core/NodeUtils.js:arrayBufferToBase64 does, and
 * counts its own encodes.
 */
class NativeBytes extends Uint8Array<ArrayBuffer> {
  public encodes: number = 0;

  public toBase64(): string {
    ++this.encodes;
    let text: string = "";
    for (const byte of this) text += String.fromCharCode(byte);
    return btoa(text);
  }
}

/** The ASCII bytes of a text in a new buffer. */
function ascii(text: string): ArrayBuffer {
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(text.length);
  for (let i: number = 0; i < text.length; ++i) bytes[i] = text.charCodeAt(i);
  return bytes.buffer;
}

describe("encodeDrawBase64", (): void => {
  test("encodes a byte array with the native method in one call", (): void => {
    // The chunked path never calls `toBase64`, so it would leave the count at 0.
    const bytes: NativeBytes = new NativeBytes(ascii("foobar"));
    assert.equal(encodeDrawBase64(bytes), "Zm9vYmFy");
    assert.equal(bytes.encodes, 1);
  });

  test("gives the native and the chunked path the same text", (): void => {
    // Padding of two, one and none, and a length past one chunk.
    const triples: number = Math.ceil((BASE64_CHUNK_BYTES + 1) / 3);
    const cases: [text: string, base64: string][] = [
      ["f", "Zg=="],
      ["fooba", "Zm9vYmE="],
      ["foobar", "Zm9vYmFy"],
      ["foo".repeat(triples) + "fo", "Zm9v".repeat(triples) + "Zm8="],
    ];
    for (const [text, base64] of cases) {
      const native: NativeBytes = new NativeBytes(ascii(text));
      assert.equal(encodeDrawBase64(native), base64, `native ${text.length}`);
      assert.equal(native.encodes, 1);
      assert.equal(encodeDrawBase64(new Uint8Array(ascii(text))), base64, `plain ${text.length}`);
    }
  });
});
