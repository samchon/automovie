import type { IPhotoFaceOmission } from "./IPhotoFaceOmission";
import type { IPhotoFacePose } from "./IPhotoFacePose";
import type { IPhotoFaceScale } from "./IPhotoFaceScale";

/** How a portrait was read. */
export interface IPhotoFaceFindings {
  /**
   * Null when the supplied scale is invalid, or, without one, when the pose or
   * the cheek landmarks cannot give the frontal cheek chord.
   */
  scale: IPhotoFaceScale | null;

  /** Null when a pose landmark is missing or not finite, or the fit is degenerate. */
  pose: IPhotoFacePose | null;

  /**
   * Widest gap between paired inner lip landmarks over the interocular
   * distance, both in the photo. Null when a landmark is missing or not
   * finite, or the eye centres coincide.
   *
   * @minimum 0
   */
  lipGap: number | null;

  /** Fields left at the baseline, in fit order. */
  omissions: IPhotoFaceOmission[];
}
