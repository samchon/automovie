import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed padel forehand through the solid racket's face (provisional
 * angles).
 */
export const humanPrecisionSportPadelForehand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["padelForehand"]
> = createPrecisionSportStroke(
  "padelForehand",
  PRECISION_STROKE_FORMS.padelForehand,
);
