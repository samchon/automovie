import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A low dig that lifts the ball from the hand below the waist.
 */
export const humanPrecisionSportVolleyballDig: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["volleyballDig"]
> = createPrecisionSportStroke(
  "volleyballDig",
  PRECISION_STROKE_FORMS.volleyballDig,
);
