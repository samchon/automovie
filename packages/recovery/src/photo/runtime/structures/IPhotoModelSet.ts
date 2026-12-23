import type { IPhotoDetectorSpec } from "./IPhotoDetectorSpec";

/**
 * The detectors of one installation, as plain data.
 *
 * The browser session and the installer read the same document, so another
 * model, another animal or a smaller model for a phone needs a new document
 * and no change of this package.
 */
export interface IPhotoModelSet {
  /** Every detector to run on a photo. */
  detectors: IPhotoDetectorSpec[];

  /** Sources and licences of the models, which the installer writes beside them. */
  notice?: string;
}
