import { encodeChunkedBase64 } from "./encodeChunkedBase64";
import type { IByteArrayBase64 } from "./IByteArrayBase64";

/**
 * Encode resolved draw bytes as standard padded Base64.
 *
 * A byte array with the native `toBase64` encodes itself in one call, as
 * three.js/utils/generatePMREM.js encodes its packed faces in its
 * `page.evaluate` callback. A host without it takes `encodeChunkedBase64`.
 * Both give the same text, so the Draw wire format does not depend on the host.
 */
export function encodeDrawBase64(
  bytes: Uint8Array & IByteArrayBase64,
): string {
  if (bytes.toBase64 !== undefined) return bytes.toBase64();
  return encodeChunkedBase64(bytes);
}
