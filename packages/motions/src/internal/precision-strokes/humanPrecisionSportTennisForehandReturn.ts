import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed forehand meets the tennis ball on the racket face.
 */
export const humanPrecisionSportTennisForehandReturn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tennisForehandReturn"]
> = createPrecisionSportStroke(
  "tennisForehandReturn",
  PRECISION_STROKE_FORMS.tennisForehandReturn,
);
