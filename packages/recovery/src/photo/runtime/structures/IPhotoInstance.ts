import type { IPhotoInstancePoint } from "./IPhotoInstancePoint";
import type { IPhotoRegion } from "./IPhotoRegion";
import type { IPhotoSilhouette } from "./IPhotoSilhouette";

/** One subject one detector found on a photo. */
export interface IPhotoInstance {
  /** The `id` of the detector in the model set. */
  detector: string;

  /** The model's own score, or null when it gives none. */
  score: number | null;

  /** The part of the photo the detector read. */
  region: IPhotoRegion;

  /**
   * Photo columns per column the detector read: 1 at native resolution, more
   * when the region was shrunk.
   *
   * @minimum 1
   */
  scaleX: number;

  /**
   * Photo rows per row the detector read.
   *
   * @minimum 1
   */
  scaleY: number;

  /** Its points, with names from the model set or the engine. */
  points: IPhotoInstancePoint[];

  /** Its foreground, or null when the detector gives none. */
  silhouette: IPhotoSilhouette | null;
}
