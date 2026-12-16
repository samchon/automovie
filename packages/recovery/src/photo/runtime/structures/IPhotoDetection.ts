import type { IPhotoFace } from "./IPhotoFace";
import type { IPhotoPerson } from "./IPhotoPerson";
import type { PhotoDetectorBackend } from "./PhotoDetectorBackend";

/**
 * What the detectors found on one photo, kept for the person's corrections.
 *
 * Nothing here names an anatomical landmark or a measure: levels and widths
 * come from these readings only after a person places or confirms them.
 * Coordinates are pixel centres of the photo after its EXIF orientation:
 * pixel (i, j) is centred at x = i, y = j, with x right and y down.
 */
export interface IPhotoDetection {
  /**
   * The photo's width after orientation, pixels.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * The photo's height after orientation, pixels.
   *
   * @type uint32
   * @exclusiveMinimum 0
   */
  height: number;

  /** The backend that ran the detectors. */
  backend: PhotoDetectorBackend;

  /** The person BlazePose found, or null when it found none. */
  person: IPhotoPerson | null;

  /** The face in the requested region, or null when none was requested or found. */
  face: IPhotoFace | null;
}
