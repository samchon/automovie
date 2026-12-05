import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A tennis overhead smash: the racket brought down from above the head onto
 * a high ball, struck downward.
 */
export const humanPrecisionSportTennisSmash: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tennisSmash"]
> = createPrecisionSportStroke(
  "tennisSmash",
  PRECISION_STROKE_FORMS.tennisSmash,
);
