/**
 * The files of one numbered picture sequence.
 *
 * File `i` is `<folder>/<prefix><first + i * step><suffix>`, the number filled
 * with leading zeros to `digits`. Every name of the sequence has the same
 * length, so the names sort in the order of the pictures.
 */
export interface IAutoMovieRenderFrameSequence {
  /** Folder of the files with forward slashes; empty for bare names. */
  folder: string;

  /** Text before the number. */
  prefix: string;

  /** Text after the number, with the extension, such as `.depth.png`. */
  suffix: string;

  /** Number of the first file, a whole number of at least zero. */
  first: number;

  /**
   * Difference between the numbers of two neighbours, at least one. FFmpeg
   * reads a pattern through consecutive numbers alone.
   */
  step: number;

  /** Number of files. */
  count: number;

  /** Digits of each number, enough for the last one. */
  digits: number;
}
