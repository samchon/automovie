/** A symmetric matrix as `S L D Lᵀ S`, with `S` the roots of its diagonal. */
export interface ISymmetricFactor {
  /** Number of rows. */
  readonly size: number;

  /** `L` below the diagonal and `D` on it, row by row. */
  readonly lower: Float64Array;

  /** The diagonal of `S`. */
  readonly scale: Float64Array;

  /** First row whose pivot is no more than rounding, or -1. The factor ends there. */
  readonly broken: number;
}
