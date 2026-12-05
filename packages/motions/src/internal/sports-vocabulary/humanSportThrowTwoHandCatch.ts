import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { catchObject } from "../../internal/prop-interception/catchObject";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_THROWCATCH_TWO_HAND_CATCH } from "./presets/HUMAN_THROWCATCH_TWO_HAND_CATCH";

/**
 * A goalkeeper's or a receiver's catch in both hands.
 */
export const humanSportThrowTwoHandCatch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["twoHandCatch"]
> = AutoMovieMotionHumanActionRow.of(
  "twoHandCatch",
  catchObject,
  HUMAN_THROWCATCH_TWO_HAND_CATCH,
);
