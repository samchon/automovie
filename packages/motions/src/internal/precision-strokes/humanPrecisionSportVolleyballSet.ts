import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * An overhead set pushed steeply up from the palm.
 */
export const humanPrecisionSportVolleyballSet: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["volleyballSet"]
> = createPrecisionSportStroke(
  "volleyballSet",
  PRECISION_STROKE_FORMS.volleyballSet,
);
