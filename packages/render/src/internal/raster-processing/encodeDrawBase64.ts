import type { IByteArrayBase64 } from "./IByteArrayBase64";
import type { INodeBufferConstructor } from "./INodeBufferConstructor";
import { encodeChunkedBase64 } from "./encodeChunkedBase64";
import { readNodeBuffer } from "./readNodeBuffer";

/**
 * Encode resolved draw bytes as standard padded Base64.
 *
 * A byte array with the native `toBase64` encodes itself in one call, as
 * three.js/utils/generatePMREM.js encodes its packed faces in its
 * `page.evaluate` callback. Node hosts without `toBase64` use `Buffer.from`,
 * and older browser hosts fall back to `encodeChunkedBase64`. All paths give
 * the same text, so the Draw wire format does not depend on the host.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the encoding by one call
 */
export function encodeDrawBase64(
  bytes: Uint8Array & IByteArrayBase64,
): string {
  if (bytes.toBase64 !== undefined) return bytes.toBase64();
  const buffer: INodeBufferConstructor | undefined = readNodeBuffer();
  if (buffer !== undefined)
    return buffer
      .from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      .toString("base64");
  return encodeChunkedBase64(bytes);
}
