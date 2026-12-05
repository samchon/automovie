import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { catchObject } from "../../internal/prop-interception/catchObject";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_THROWCATCH_GLOVE_CATCH } from "./presets/HUMAN_THROWCATCH_GLOVE_CATCH";

/**
 * A catch of a fly ball or a thrown ball in one hand.
 */
export const humanSportThrowGloveCatch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["gloveCatch"]
> = AutoMovieMotionHumanActionRow.of(
  "gloveCatch",
  catchObject,
  HUMAN_THROWCATCH_GLOVE_CATCH,
);
