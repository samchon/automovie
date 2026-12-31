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

  /**
   * Parent row index for each movement when factored in branch-induced `S Lᵀ D L S` form
   * (`-1` at a tree root), or omitted for dense `S L D Lᵀ S`.
   */
  readonly parents?: Int32Array;

  /** Unscaled pivot diagonal `M_kk * D_k` for exact `zᵀ diag⁻¹ z` Delassus dot products without squaring `1 / sqrt(M_kk)`. */
  readonly diag?: Float64Array;

  /**
   * True when off-diagonal entries of `lower` already incorporate `scale` ratios
   * (`L[k, i] * scale[i] / scale[k]` for branch-induced or `L[r, k] * scale[r] / scale[k]` for dense)
   * so solves need no per-entry `scale` divisions. Omitted or false when extreme mass ratios require
   * the equilibrated `scale` path.
   */
  readonly unscaled?: boolean;
}
