import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed cue stroke with the other hand set on the table.
 */
export const humanPrecisionSportCueStroke: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["cueStroke"]
> = createPrecisionSportStroke("cueStroke", PRECISION_STROKE_FORMS.cueStroke);
