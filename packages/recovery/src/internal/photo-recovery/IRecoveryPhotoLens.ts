/** A shared forward lens model in its original pixel-centre chart. */
export interface IRecoveryPhotoLens {
  /**
   * Upper triangular row-major pinhole calibration with final diagonal one.
   *
   * @minItems 9
   * @maxItems 9
   */
  readonly matrix: readonly number[];

  /** Radial k1 and k2, then tangential p1 and p2. Null for a corrected chart. */
  readonly distortion: readonly [number, number, number, number] | null;
}
