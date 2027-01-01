import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";

/** The training subset frozen by one board consensus. */
export interface IRecoveryPhotoBoardFit {
  /**
   * Forward map from board metres to native pixels.
   *
   * @minItems 9
   * @maxItems 9
   */
  readonly homography: readonly number[];

  /**
   * Corners admitted before nonlinear refinement.
   *
   * @minItems 4
   */
  readonly corners: readonly IRecoveryPhotoCorner[];

  /** Original indices omitted from subsequent optimization. */
  readonly rejected: readonly number[];

  /** Random draws and usable samples when the requested stopping count was not reached. */
  readonly exhausted?: { draws: number; usable: number; required: number };
}
