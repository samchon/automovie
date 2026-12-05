import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconPrecisionSportParams,
} from "@automovie/interface";
import { PRECISION_STROKE_FORMS } from "./PRECISION_STROKE_FORMS";
import { createPrecisionSportStroke } from "./createPrecisionSportStroke";

/**
 * A one-handed overhead badminton clear lifting the shuttle deep (provisional
 * angles).
 */
export const humanPrecisionSportBadmintonClear: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconPrecisionSportParams["badmintonClear"]
> = createPrecisionSportStroke(
  "badmintonClear",
  PRECISION_STROKE_FORMS.badmintonClear,
);
