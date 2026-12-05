import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A compact two-handed chip with a steeper launch.
 */
export const humanPrecisionSportGolfChip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["golfChip"]
> = createPrecisionSportStroke("golfChip", PRECISION_STROKE_FORMS.golfChip);
