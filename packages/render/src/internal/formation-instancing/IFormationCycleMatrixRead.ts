/**
 * One rigid part's sample read from a baked cycle table: three rows of four
 * values per part, `samples` samples per row, optionally blended with an
 * adjacent sample.
 */
export interface IFormationCycleMatrixRead {
  /** The baked table of every part's 3x4 rows across its samples. */
  readonly matrices: ArrayLike<number>;

  /** Zero-based rigid part. */
  readonly part: number;

  /** Samples per row in the table. */
  readonly samples: number;

  /** Zero-based sample read, or blended from. */
  readonly sample: number;

  /** The adjacent sample and its weight, or absent for an exact read. */
  readonly blend?: IFormationCycleMatrixRead.IBlend;
}
export namespace IFormationCycleMatrixRead {
  /** An adjacent sample mixed into the read. */
  export interface IBlend {
    /** Zero-based adjacent sample. */
    readonly second: number;

    /** Weight of the adjacent sample, in [0, 1]. */
    readonly share: number;
  }
}
