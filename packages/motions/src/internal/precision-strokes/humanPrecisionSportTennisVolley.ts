import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A tennis forehand volley: a short backswing and follow-through, the ball
 * met in front before it bounces.
 */
export const humanPrecisionSportTennisVolley: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tennisVolley"]
> = createPrecisionSportStroke(
  "tennisVolley",
  PRECISION_STROKE_FORMS.tennisVolley,
);
