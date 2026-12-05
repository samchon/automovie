import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A two-handed tennis backhand, both hands on the grip, driven more by the
 * trunk's turn than the one-handed stroke.
 */
export const humanPrecisionSportTennisTwoHandBackhand: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["tennisTwoHandBackhand"]
> = createPrecisionSportStroke(
  "tennisTwoHandBackhand",
  PRECISION_STROKE_FORMS.tennisTwoHandBackhand,
);
