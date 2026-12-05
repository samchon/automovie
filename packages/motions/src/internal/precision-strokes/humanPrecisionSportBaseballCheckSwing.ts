import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A checked baseball swing: started at the pitch and held back at half its
 * path, before the bat crosses the plate; it never meets the ball.
 */
export const humanPrecisionSportBaseballCheckSwing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["baseballCheckSwing"]
> = createPrecisionSportStroke(
  "baseballCheckSwing",
  PRECISION_STROKE_FORMS.baseballCheckSwing,
);
