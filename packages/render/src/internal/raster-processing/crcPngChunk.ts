import { CRC32_TABLE } from "./CRC32_TABLE";
import type { INodeZlib } from "./INodeZlib";
import { readNodeZlib } from "./readNodeZlib";

/**
 * The CRC-32 a PNG chunk carries, over the chunk's type and data bytes.
 *
 * PNG's CRC is the ISO 3309 / ITU-T V.42 polynomial `0xedb88320` (reflected),
 * initial value and final XOR `0xffffffff`, which the PNG specification's
 * section 5.5 gives with this table method. On Node hosts, `zlib.crc32`
 * computes the same IEEE 802.3 / ISO 3309 checksum natively. The encoder
 * writes it and the decoder checks it, so both share this one implementation.
 */
export function crcPngChunk(bytes: Uint8Array): number {
  const zlib: INodeZlib | undefined = readNodeZlib();
  if (zlib?.crc32 !== undefined) return zlib.crc32(bytes) >>> 0;
  let crc: number = 0xffffffff;
  for (let index: number = 0; index < bytes.length; index++)
    crc = CRC32_TABLE[(crc ^ bytes[index]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
