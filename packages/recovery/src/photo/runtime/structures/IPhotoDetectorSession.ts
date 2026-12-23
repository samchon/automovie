import type { IPhotoDetection } from "./IPhotoDetection";
import type { IPhotoDetectorBudget } from "./IPhotoDetectorBudget";
import type { IPhotoDetectorResult } from "./IPhotoDetectorResult";
import type { IPhotoRegion } from "./IPhotoRegion";

/**
 * One subject's detectors.
 *
 * Open a new session for each subject and close the previous one, so no
 * detector state or late answer crosses subjects. Photos run one at a time in
 * request order; each starts from reset detectors, so one photo never steers
 * another.
 */
export interface IPhotoDetectorSession {
  /**
   * Run every detector of the session on one photo.
   *
   * The browser applies EXIF orientation once and releases the decoded image after detection.
   *
   * @param image The local photo file.
   * @param budget Limits on the file and working images.
   * @param face The region, or regions, for the detectors that read one, such as
   *   the face at native resolution, or null to skip them.
   * @param signal Aborting closes the session.
   * @returns The detection, or the refusal or failure.
   * @throws {DOMException} An `AbortError` when `signal` aborts or the session
   *   closes first.
   * @throws {Error} When the session is already closed.
   */
  detect(
    image: Blob,
    budget: IPhotoDetectorBudget,
    face: IPhotoRegion | readonly IPhotoRegion[] | null,
    signal?: AbortSignal,
  ): Promise<IPhotoDetectorResult<IPhotoDetection>>;

  /** Cancel outstanding requests and dispose the detectors after the active graph finishes. */
  close(): void;
}
