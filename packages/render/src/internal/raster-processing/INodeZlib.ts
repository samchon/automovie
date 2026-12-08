/**
 * Subset of Node's `node:zlib` module used by raster PNG codecs when running
 * on Node.js without importing a Node built-in.
 */
export interface INodeZlib {
  /** Compress bytes into a RFC 1950 zlib stream synchronously. */
  deflateSync(
    buffer: Uint8Array,
    options?: {
      /** Deflate compression level (`1` = `Z_BEST_SPEED`). */
      readonly level?: number;
    },
  ): Uint8Array;

  /** Inflate a RFC 1950 zlib stream synchronously. */
  inflateSync(buffer: Uint8Array): Uint8Array;

  /** Compute an IEEE 802.3 / ISO 3309 CRC-32 checksum. */
  crc32?(data: Uint8Array, value?: number): number;
}
