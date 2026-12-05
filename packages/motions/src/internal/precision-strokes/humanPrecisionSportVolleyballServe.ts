import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed overhead serve struck from the palm, the arm high and the ball
 * sent rising over the net.
 */
export const humanPrecisionSportVolleyballServe: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["volleyballServe"]
> = createPrecisionSportStroke(
  "volleyballServe",
  PRECISION_STROKE_FORMS.volleyballServe,
);
