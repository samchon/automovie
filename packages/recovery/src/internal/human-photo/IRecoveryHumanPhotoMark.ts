import type {
  AutoMovieRecoveryHumanPhotoField,
  AutoMovieRecoveryHumanPhotoSource,
} from "@automovie/interface";

/** One photo's unscaled reading of a measure, pixels. */
export interface IRecoveryHumanPhotoMark {
  /** The measure read. */
  field: AutoMovieRecoveryHumanPhotoField;

  /** The reading's length on the photo, pixels, finite and positive. */
  pixels: number;

  /** `corrected` when a person placed any level or edge the reading uses. */
  source: AutoMovieRecoveryHumanPhotoSource;

  /** Input path of the observation, for refusing a reading it yields. */
  path: string;
}
