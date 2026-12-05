import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed table tennis forehand drive through the bat's face
 * (provisional angles).
 */
export const humanPrecisionSportTableTennisForehand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tableTennisForehand"]
> = createPrecisionSportStroke(
  "tableTennisForehand",
  PRECISION_STROKE_FORMS.tableTennisForehand,
);
