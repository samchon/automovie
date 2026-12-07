/**
 * Owned storage for successive systems and Cholesky factors. Upper row i has
 * min(band+1,n-i) entries; forward row i has min(band,i) exact copies.
 */
export interface IHumanQuadraticWorkspaceFactor {
  /**
   * Variable count used to allocate the band.
   */
  n: number;

  /** Whether the upper base may supply a negative zero off its diagonal. */
  mayHaveNegativeZero?: boolean;

  /**
   * Half-bandwidth used to allocate the band.
   */
  band: number;

  /**
   * Upper K during assembly, then U in place; every entry is reset from P
   * before rebuilding a changed system.
   */
  system: Float64Array[];

  /**
   * Packed rows of finalized U(t,i) for increasing t in [max(0,i-band),i);
   * Cholesky overwrites every coefficient.
   */
  forward: Float64Array;

  /**
   * Exact numeric prefix offsets for packed forward rows, n+1 entries; avoids
   * imposing Int32 limits on curvature storage.
   */
  forwardStart: Readonly<Float64Array>;

  /** Reusable scratch for diagonal baselines during dependent-pivot checks. */
  initial?: Float64Array;

  /** Reusable scratch for nonzero off-diagonal offsets during Cholesky. */
  offsets?: Int32Array;

  /** Reusable scratch for nonzero off-diagonal terms during Cholesky. */
  terms?: Float64Array;
}
