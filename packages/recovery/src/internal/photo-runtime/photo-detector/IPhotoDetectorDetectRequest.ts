import type { IPhotoDetectorBudget } from "../../../photo/runtime/structures/IPhotoDetectorBudget";
import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";

/** Ask the worker to read one photo. */
export interface IPhotoDetectorDetectRequest {
  /** Detect discriminant. */
  type: "detect";

  /**
   * The request's ordinal within its worker.
   *
   * @type uint32
   */
  id: number;

  /** The local photo file. */
  image: Blob;

  /** Limits on the file and working images. */
  budget: IPhotoDetectorBudget;

  /** The face region, or null to skip the face. */
  face: IPhotoRegion | null;
}
