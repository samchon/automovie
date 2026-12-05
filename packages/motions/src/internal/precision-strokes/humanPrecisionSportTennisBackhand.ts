import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed tennis backhand: the racket shoulder leads toward the net and
 * the ball is met in front of it on the side away from the racket hand.
 */
export const humanPrecisionSportTennisBackhand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tennisBackhand"]
> = createPrecisionSportStroke(
  "tennisBackhand",
  PRECISION_STROKE_FORMS.tennisBackhand,
);
