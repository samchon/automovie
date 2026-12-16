import type { PhotoDetectorFailureReason } from "./PhotoDetectorFailureReason";

/**
 * A refusal or failure of the photo detectors.
 *
 * The message quotes nothing from the photo, its name, pixels or detections,
 * so a page may show or log it.
 */
export interface IPhotoDetectorFailure {
  /** Failure discriminant. */
  success: false;

  /** What failed. */
  reason: PhotoDetectorFailureReason;

  /** A sentence describing the failure. */
  message: string;
}
