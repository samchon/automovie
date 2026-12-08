/** One chunk of a PNG file as it lies in the bytes, read without judging it. */
export interface IPngChunk {
  /** The four-letter chunk type, such as `IHDR`. */
  type: string;

  /** The data length the chunk declares. */
  length: number;

  /** The data present, shorter than `length` when the file ends inside it. */
  data: Uint8Array;

  /** The type and data bytes present, which the chunk's CRC covers. */
  checked: Uint8Array;

  /** The stored CRC, or null when the file ends before it. */
  crc: number | null;
}
