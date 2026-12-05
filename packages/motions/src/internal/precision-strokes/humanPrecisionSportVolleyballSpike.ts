import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * An overhead attack driven down from the palm.
 */
export const humanPrecisionSportVolleyballSpike: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["volleyballSpike"]
> = createPrecisionSportStroke(
  "volleyballSpike",
  PRECISION_STROKE_FORMS.volleyballSpike,
);
