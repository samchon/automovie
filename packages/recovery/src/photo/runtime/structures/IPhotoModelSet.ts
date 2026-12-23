import type { IPhotoDetectorSpec } from "./IPhotoDetectorSpec";
import type { IPhotoSegmenterSpec } from "./IPhotoSegmenterSpec";

/**
 * The models of one installation, as plain data.
 *
 * The browser session and the installer read the same document, so another
 * model, another animal or a smaller model for a phone needs a new document
 * and no change of this package.
 */
export interface IPhotoModelSet {
  /** Every detector to run on a photo. */
  detectors: IPhotoDetectorSpec[];

  /**
   * Models that a caller runs on a photo by name. Omit it for the packaged
   * ones, and give an empty list to install none.
   */
  segmenters?: IPhotoSegmenterSpec[];

  /** Sources and licences of the models, which the installer writes beside them. */
  notice?: string;
}
