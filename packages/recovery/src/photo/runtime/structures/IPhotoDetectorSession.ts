import type { IPhotoDetection } from "./IPhotoDetection";
import type { IPhotoDetectorBudget } from "./IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "./IPhotoDetectorResult";
import type { IPhotoRegion } from "./IPhotoRegion";

/**
 * One subject's detectors, loaded in their own worker.
 *
 * Open a new session for each subject and close the previous one, so no
 * detector state or late answer crosses subjects. Photos run one at a time in
 * request order; each starts from reset detectors, so one photo never steers
 * another.
 */
export interface IPhotoDetectorSession {
  /**
   * Detect the person, foreground and optionally the face on one photo.
   *
   * The photo stays in the browser: the worker decodes it with its EXIF
   * orientation applied once and keeps no copy after answering.
   *
   * @param image The local photo file.
   * @param budget Limits on the file and working images.
   * @param face A region holding the face at native resolution, or null to skip
   *   the face.
   * @param signal Aborting it terminates the worker and closes the session.
   * @returns The detection, or the refusal or failure.
   * @throws {DOMException} An `AbortError` when `signal` aborts or the session
   *   closes first.
   * @throws {Error} When the session is already closed.
   */
  detect(
    image: Blob,
    budget: IPhotoDetectorBudget,
    face: IPhotoRegion | null,
    signal?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetection>>;

  /** Terminate the worker, abandoning any photo it is reading. */
  close(): void;
}
