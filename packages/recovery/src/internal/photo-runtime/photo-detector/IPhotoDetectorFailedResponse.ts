import type { PhotoDetectorFailureReason } from "../../../photo/runtime/structures/PhotoDetectorFailureReason";

/** The worker refused or failed a request. */
export interface IPhotoDetectorFailedResponse {
  /** Failed discriminant. */
  type: "failed";

  /**
   * The answered request's ordinal.
   *
   * @type uint32
   */
  id: number;

  /** What failed. */
  reason: PhotoDetectorFailureReason;

  /** A sentence quoting nothing from the photo. */
  message: string;
}
