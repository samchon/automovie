import type { IPhotoPose } from "./IPhotoPose";
import type { IPhotoSilhouette } from "./IPhotoSilhouette";

/**
 * The best scored person on a photo, with the foreground the detector
 * predicted.
 *
 * On a photo of several people a person confirms or corrects the choice. The
 * detection's instances hold the others that were found.
 */
export interface IPhotoPerson {
  /** The person's detector sites. */
  pose: IPhotoPose;

  /** The person's foreground. */
  silhouette: IPhotoSilhouette;
}
