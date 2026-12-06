import type { IPngChunk } from "./IPngChunk";

/** The chunks of a PNG file in file order, and what was left unread. */
export interface IPngChunkWalk {
  /** Every chunk up to and including `IEND`, or up to the first one the file cuts. */
  chunks: IPngChunk[];

  /**
   * Bytes after the last chunk too few to hold another chunk's length and
   * type; 0 when the walk ended at `IEND`, at a cut chunk or at the end.
   */
  rest: number;
}
