import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A two-handed cricket drive through the post-bounce ball, from an authored
 * front-foot stance.
 */
export const humanPrecisionSportCricketDrive: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["cricketDrive"]
> = createPrecisionSportStroke(
  "cricketDrive",
  PRECISION_STROKE_FORMS.cricketDrive,
);
