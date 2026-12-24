import type { IPhotoEngineMask } from "./IPhotoEngineMask";
import type { IPhotoEnginePoint } from "./IPhotoEnginePoint";

/** One subject an engine found in the image it was given. */
export interface IPhotoEngineInstance {
  /** The model's own score, or null when it gives none. */
  score: number | null;

  /** Its points in the model's order. */
  points: IPhotoEnginePoint[];

  /** Its foreground over the whole image, or null when it gives none. */
  mask: IPhotoEngineMask | null;
}
