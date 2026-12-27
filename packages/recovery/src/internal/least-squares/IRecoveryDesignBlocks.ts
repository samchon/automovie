/** Rows with common leading columns followed by one private block each. */
export interface IRecoveryDesignBlocks {
  /** Width with all private blocks side by side. */
  readonly width: number;

  /** Number of leading columns that every row uses. */
  readonly shared: number;

  /** First column of each row's private block in the full design. */
  readonly offsets: readonly number[];
}
