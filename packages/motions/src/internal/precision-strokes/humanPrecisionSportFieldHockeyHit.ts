import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A two-handed field hockey hit along the ground through the stick's blade
 * (provisional angles).
 */
export const humanPrecisionSportFieldHockeyHit: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["fieldHockeyHit"]
> = createPrecisionSportStroke(
  "fieldHockeyHit",
  PRECISION_STROKE_FORMS.fieldHockeyHit,
);
