import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";

/** One still and its detection limits. */
export interface IPhotoDetectorDetectRequest {
  /** The local photo file. */
  image: Blob;

  /** Limits on the file and working images. */
  budget: IPhotoDetectorBudget;

  /** The regions for the detectors that read one; empty skips them. */
  regions: readonly IPhotoRegion[];
}
