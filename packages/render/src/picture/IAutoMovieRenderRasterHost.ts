/**
 * Optional host-supplied binary codec and digest primitives for PNG encoding,
 * decoding and content hashing.
 *
 * When omitted, `@automovie/render` uses its built-in web and pure-JavaScript
 * implementations (`CompressionStream`, `DecompressionStream`, IEEE 802.3
 * CRC-32 table, and `@automovie/geometry` FIPS 180-4 SHA-256), never reaching
 * Node built-ins directly.
 */
export interface IAutoMovieRenderRasterHost {
  /** Compute FIPS 180-4 SHA-256 as lowercase hexadecimal (without `sha256:` prefix). */
  readonly digestSha256?: (bytes: Uint8Array) => string;

  /** Compress bytes into an RFC 1950 zlib stream. */
  readonly deflate?: (bytes: Uint8Array) => Uint8Array | Promise<Uint8Array>;

  /** Inflate an RFC 1950 zlib stream. */
  readonly inflate?: (bytes: Uint8Array) => Uint8Array | Promise<Uint8Array>;

  /** Compute an IEEE 802.3 / ISO 3309 CRC-32 checksum. */
  readonly crc32?: (bytes: Uint8Array) => number;
}
