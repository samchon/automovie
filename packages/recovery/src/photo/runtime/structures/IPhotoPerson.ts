import type { IPhotoPose } from "./IPhotoPose";
import type { IPhotoSilhouette } from "./IPhotoSilhouette";

/**
 * The one person BlazePose found on a photo, with the foreground it predicted.
 *
 * BlazePose keeps the first detection after suppression, so a photo of several
 * people yields one of them; a person confirms or corrects it.
 */
export interface IPhotoPerson {
  /** The person's detector sites. */
  pose: IPhotoPose;

  /** The person's foreground. */
  silhouette: IPhotoSilhouette;
}
