import type { IPngColourType } from "./IPngColourType";

/** The checked fields of a PNG file's header chunk. */
export interface IPngHeader {
  /** Columns, at least one. */
  width: number;

  /** Rows, at least one. */
  height: number;

  /** Bits a sample, or a palette index, takes. */
  depth: number;

  /** The number of the colour type. */
  colour: number;

  /** What that colour type stores. */
  form: IPngColourType;

  /** Whether the rows are stored in the seven passes of Adam7. */
  interlaced: boolean;
}
