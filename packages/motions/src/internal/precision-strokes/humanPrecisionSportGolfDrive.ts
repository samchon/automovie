import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A two-handed full drive through the club face.
 */
export const humanPrecisionSportGolfDrive: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["golfDrive"]
> = createPrecisionSportStroke("golfDrive", PRECISION_STROKE_FORMS.golfDrive);
