/**
 * Bytes `encodeChunkedBase64` turns into one binary string per
 * `String.fromCharCode` call, so one spread call never carries a whole raster
 * as arguments. three.js/tsl/js/utils/GuideUtils.js:compressString splits the
 * same way at 8,192 bytes. A 1920×1080 RGBA result of 8,294,400 bytes takes
 * 254 calls.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the division into chunks
 */
export const BASE64_CHUNK_BYTES: number = 0x8000;
