import type { IPhotoDetectorResult } from "./IPhotoDetectorResult";
import type { IPhotoEngineInstance } from "./IPhotoEngineInstance";

/** A detector an engine opened. */
export interface IPhotoEngineSession {
  /**
   * Find every instance in one image, without state from an earlier image.
   *
   * @param image The pixels to read.
   * @returns The instances, or the failure.
   */
  detect(
    image: ImageData,
  ): Promise<IPhotoDetectorResult<IPhotoEngineInstance[]>>;

  /** Release everything it holds. */
  close(): void;
}
