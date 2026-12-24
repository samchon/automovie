/** Reads the numbers of a memory in their order, and tells at the end whether they were those that were asked for. */
export interface IMemoryReader {
  /** Take some numbers. Where the memory has too few, or a count is none, it gives none and the memory does not fit. */
  readonly take: (length: number) => Float64Array;

  /** Take a count, then a row of `width` numbers for each. */
  readonly rows: (width: number) => readonly Float64Array[];

  /** Whether everything that was asked for was there and nothing is left. */
  readonly fits: () => boolean;
}
