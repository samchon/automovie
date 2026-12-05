import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed squash drive along the side wall through the racket face
 * (provisional angles).
 */
export const humanPrecisionSportSquashDrive: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["squashDrive"]
> = createPrecisionSportStroke(
  "squashDrive",
  PRECISION_STROKE_FORMS.squashDrive,
);
