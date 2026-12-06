import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BASE64_CHUNK_BYTES } from "./BASE64_CHUNK_BYTES";
import { encodeChunkedBase64 } from "./encodeChunkedBase64";

/** The ASCII bytes of a text. */
function ascii(text: string): Uint8Array {
  return Uint8Array.from(text, (character: string): number => character.charCodeAt(0));
}

describe("encodeChunkedBase64", (): void => {
  test("writes the RFC 4648 section 10 vectors with both padding lengths", (): void => {
    const vectors: [text: string, base64: string][] = [
      ["", ""],
      ["f", "Zg=="],
      ["fo", "Zm8="],
      ["foo", "Zm9v"],
      ["foob", "Zm9vYg=="],
      ["fooba", "Zm9vYmE="],
      ["foobar", "Zm9vYmFy"],
    ];
    for (const [text, base64] of vectors) assert.equal(encodeChunkedBase64(ascii(text)), base64, text);
  });

  test("maps the high bytes to the last letters of the alphabet", (): void => {
    // 0xff 0xee 0xdd → 111111 111110 111011 011101 → "/", "+", "7", "d".
    assert.equal(encodeChunkedBase64(new Uint8Array([0xff, 0xee, 0xdd])), "/+7d");
  });

  test("joins chunks without a seam across the chunk boundary", (): void => {
    // 10,924 "foo" triples are 32,772 bytes, four past one chunk, then "fooba".
    const triples: number = Math.ceil((BASE64_CHUNK_BYTES + 1) / 3);
    assert.ok(triples * 3 > BASE64_CHUNK_BYTES);
    const bytes: Uint8Array = ascii("foo".repeat(triples) + "fooba");
    assert.equal(encodeChunkedBase64(bytes), "Zm9v".repeat(triples) + "Zm9vYmE=");
  });
});
