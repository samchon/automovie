import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";

/** A shared forward lens model in its original pixel-centre chart. */
export interface IRecoveryPhotoLens {
  /**
   * Upper triangular row-major pinhole calibration with final diagonal one.
   *
   * @minItems 9
   * @maxItems 9
   */
  readonly matrix: readonly number[];

  /**
   * Meaning of the distortion coefficients, by name or as functions of the
   * caller.
   *
   * @default "brown"
   */
  readonly model?: IRecoveryPhotoLensModel.Id | IRecoveryPhotoLensModel;

  /** Coefficients in the order of the model. Null for a corrected chart. */
  readonly distortion: readonly number[] | null;
}
