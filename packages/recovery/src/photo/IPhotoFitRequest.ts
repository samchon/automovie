import type { IAutoMovieHumanAppearance } from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";
import type { IPhotoObservation } from "./IPhotoObservation";
import type { IPhotoPortrait } from "./IPhotoPortrait";

export interface IPhotoFitRequest {
  views: readonly IPhotoObservation[];
  baseline: AutoMovieRecoveryHumanPhoto.IBaseline;
  appearance?: IAutoMovieHumanAppearance;
  /** Known height in millimetres. Omit for reference scaling or ratios. */
  stature?: number;
  /** Select a portrait to apply estimates. Otherwise keep the baseline head. */
  portrait?: IPhotoPortrait;
}
