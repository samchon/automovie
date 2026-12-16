import type { IPhotoDetection } from "../../../photo/runtime/structures/IPhotoDetection";

/** The worker read one photo. */
export interface IPhotoDetectorDetectedResponse {
  /** Detected discriminant. */
  type: "detected";

  /**
   * The answered request's ordinal.
   *
   * @type uint32
   */
  id: number;

  /** What the detectors found. */
  detection: IPhotoDetection;
}
