import type { IPhotoFace } from "./IPhotoFace";
import type { IPhotoInstance } from "./IPhotoInstance";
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

  /**
   * Everything every detector found: each person, face, animal or object. The
   * built-in reader always gives it. A caller's own reader may omit it.
   */
  instances?: IPhotoInstance[];

  /**
   * The best scored instance of the detector `person`, or null without one
   * that has a score, a foreground and a confidence for each point.
   */
  person: IPhotoPerson | null;

  /** The best instance of the detector `face`, or null when none was requested or found. */
  face: IPhotoFace | null;
}
