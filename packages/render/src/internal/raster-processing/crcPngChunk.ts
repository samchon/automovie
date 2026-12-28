import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { CRC32_TABLE } from "./CRC32_TABLE";

/**
 * The CRC-32 a PNG chunk carries, over the chunk's type and data bytes.
 *
 * PNG's CRC is the ISO 3309 / ITU-T V.42 polynomial `0xedb88320` (reflected),
 * initial value and final XOR `0xffffffff`, which the PNG specification's
 * section 5.5 gives with this table method. Uses an injected host `crc32` when
 * supplied and the built-in table otherwise.
 */
export function crcPngChunk(
  bytes: Uint8Array,
  host?: Pick<IAutoMovieRenderRasterHost, "crc32">,
): number {
  if (host?.crc32 !== undefined) return host.crc32(bytes) >>> 0;
  let crc: number = 0xffffffff;
  for (let index: number = 0; index < bytes.length; index++)
    crc = CRC32_TABLE[(crc ^ bytes[index]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
