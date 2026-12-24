import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/** Candidate forward calibration tested on disjoint board captures. */
export interface IRecoveryPhotoCalibration {
  /** Applies to the admitted capture mode only. */
  readonly lens: IRecoveryPhotoLens;

  /**
   * Every number of the lens: fx, fy, skew, cx, cy and the coefficients of the
   * model.
   */
  readonly parameters: readonly IRecoveryPhotoCalibration.IParameter[];

  /**
   * Smallest singular value of the column-normalized design over the largest.
   * A small ratio means that the boards hardly separate some unknowns.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly designRatio: number;

  /**
   * Largest Euclidean discrepancy on an unused validation corner in pixels.
   * Null where no validation capture could check the lens.
   *
   * @minimum 0
   */
  readonly heldOutErrorPx: number | null;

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
   * Excluded anchor indices per original capture in input order. A capture that
   * could not be used lists all of its anchors.
   *
   * @minItems 3
   */
  readonly rejected: readonly (readonly number[])[];
}
export namespace IRecoveryPhotoCalibration {
  /** One number of the lens and how well the boards determine it. */
  export interface IParameter {
    /** Name in the calibration matrix or in the model. */
    readonly name: string;

    /** Fitted or held value. */
    readonly value: number;

    /**
     * Standard deviation from the residuals of the anchors. Null for a held
     * value, when the corners give no more numbers than there are unknowns or
     * when the search stopped before its least error.
     *
     * @minimum 0
     */
    readonly deviation: number | null;

    /**
     * Whether the value is larger than its standard deviation. A coefficient
     * that is not determined says that the boards do not support the model. A
     * held value is not determined by the boards.
     */
    readonly determined: boolean;
  }
}
