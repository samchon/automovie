import { BASE64_CHUNK_BYTES } from "./BASE64_CHUNK_BYTES";

/**
 * Encode bytes as standard padded Base64 through `btoa`, building its binary
 * string `BASE64_CHUNK_BYTES` bytes per `String.fromCharCode` call.
 *
 * The chunked binary string follows
 * three.js/tsl/js/utils/GuideUtils.js:compressString. It is the path for hosts
 * without `Uint8Array.prototype.toBase64`.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the text joined by chunks
 */
export function encodeChunkedBase64(bytes: Uint8Array): string {
  let text: string = "";
  for (
    let offset: number = 0;
    offset < bytes.length;
    offset += BASE64_CHUNK_BYTES
  )
    text += String.fromCharCode(
      ...bytes.subarray(offset, offset + BASE64_CHUNK_BYTES),
    );
  return btoa(text);
}
