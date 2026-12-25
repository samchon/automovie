/**
 * Sparse camera-and-point Jacobian block for one landmark.
 *
 * Each observation contributes two residual rows (`x`, `y`) whose camera
 * entries occupy only the observing camera's contiguous slice
 * `[cameraOffset, cameraOffset + cameraSize)` instead of a dense `cameraWidth`
 * row.
 */
export interface IRecoveryMapSparseBlock {
  /** Number of observations (`2 * observationCount` scalar rows). */
  readonly observationCount: number;
  /** Row-major `2 * observationCount` by `3` weighted point Jacobian. */
  readonly pointRows: Float64Array;
  /** Starting camera-unknown column offset for each observation (`length = observationCount`). */
  readonly cameraOffsets: Int32Array;
  /** Number of free camera unknowns for each observation (`length = observationCount`, `0` when fixed). */
  readonly cameraSizes: Int32Array;
  /** Starting element offset into `cameraValues` for each observation (`length = observationCount`). */
  readonly cameraValueStarts: Int32Array;
  /** Packed weighted camera Jacobian values (`2 * cameraSizes[o]` per observation, row 0 then row 1). */
  readonly cameraValues: Float64Array;
  /** Weighted right-hand side (`length = 2 * observationCount`). */
  readonly right: Float64Array;
}
