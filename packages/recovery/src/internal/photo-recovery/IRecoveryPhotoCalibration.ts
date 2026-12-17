import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/** Candidate forward calibration tested on disjoint board captures. */
export interface IRecoveryPhotoCalibration {
  /** Applies to the admitted capture mode only. */
  readonly lens: IRecoveryPhotoLens;

  /**
   * Largest Euclidean discrepancy on an unused validation corner in pixels.
   *
   * @minimum 0
   */
  readonly heldOutErrorPx: number;

  /**
   * Largest Euclidean discrepancy on any accepted anchor in pixels.
   *
   * @minimum 0
   */
  readonly anchorErrorPx: number;

  /**
   * Largest observed undistorted ray radius. This is a lens regularity
   * domain only. Corner coverage inside the disk can be incomplete.
   *
   * @minimum 0
   */
  readonly radius: number;

  /**
   * Excluded anchor indices per original capture in input order.
   *
   * @minItems 4
   */
  readonly rejected: readonly (readonly number[])[];
}
