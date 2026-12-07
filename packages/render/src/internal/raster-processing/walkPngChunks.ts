import type { IPngChunk } from "./IPngChunk";
import type { IPngChunkWalk } from "./IPngChunkWalk";

/**
 * Walk the chunks of a PNG file after its eight-byte signature, which the
 * caller checks, reporting each chunk as the bytes hold it.
 *
 * Each chunk is a big-endian 32-bit data length, a four-letter type, the data
 * and a CRC of type and data (PNG specification, third edition, §5.3). The walk
 * judges nothing: it neither checks a CRC nor refuses a cut chunk, so each
 * reader applies its own policy. It stops after `IEND` or after the first chunk
 * the file cuts, and reports how many bytes were left too few for a chunk
 * header.
 */
export function walkPngChunks(bytes: Uint8Array): IPngChunkWalk {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const chunks: IPngChunk[] = [];
  let at: number = 8;
  while (at + 8 <= bytes.length) {
    const length: number = view.getUint32(at);
    const type: string = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const end: number = at + 8 + length;
    const crc: number | null =
      end + 4 <= bytes.length ? view.getUint32(end) : null;
    chunks.push({
      type,
      length,
      data: bytes.subarray(at + 8, end),
      checked: bytes.subarray(at + 4, end),
      crc,
    });
    if (crc === null || type === "IEND") return { chunks, rest: 0 };
    at = end + 4;
  }
  return { chunks, rest: Math.max(0, bytes.length - at) };
}
