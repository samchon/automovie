import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A sacrifice bunt: the bat held out before the body, barrel above the
 * handle, meets the pitch with almost no stroke, so the ball drops dead in
 * front of the plate.
 */
export const humanPrecisionSportBaseballBunt: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["baseballBunt"]
> = createPrecisionSportStroke(
  "baseballBunt",
  PRECISION_STROKE_FORMS.baseballBunt,
);
