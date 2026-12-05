import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A short putting stroke along the chosen green line.
 */
export const humanPrecisionSportGolfPutt: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["golfPutt"]
> = createPrecisionSportStroke("golfPutt", PRECISION_STROKE_FORMS.golfPutt);
