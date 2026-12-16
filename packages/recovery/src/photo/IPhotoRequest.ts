import type { IAutoMovieHumanAppearance } from "@automovie/interface";
import type { IMarks } from "./photoMarks";
import type { IPhotoDetection } from "./runtime";
import type { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";
import type { IPhotoImage } from "./IPhotoImage";
import type { IPhotoReader } from "./IPhotoReader";
import type { IPhotoPortrait } from "./IPhotoPortrait";

export interface IPhotoRequest {
  images: readonly IPhotoImage[];
  baseline: AutoMovieRecoveryHumanPhoto.IBaseline;
  appearance?: IAutoMovieHumanAppearance;
  /** Known height in millimetres. Omit for reference scaling or ratios. */
  stature?: number;
  /** Select a portrait to apply estimates. Otherwise keep the baseline head. */
  portrait?: IPhotoPortrait;
  /** Recovery opens and closes its own session unless a reader is supplied. */
  reader?: IPhotoReader;
  /** Same-origin model directory for the built-in reader. */
  models?: string;
  signal?: AbortSignal;
  /** Return confirmed marks in oriented photo pixels. Omit occluded sites. */
  confirm(detection: IPhotoDetection, index: number): IMarks | Promise<IMarks>;
}
