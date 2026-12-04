import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { kickBall } from "../../ballStrike/internal/kickBall";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_THROWCATCH_KICK_LEFT } from "./presets/HUMAN_THROWCATCH_KICK_LEFT";

/*
 * The same with the left foot.
 */
export const humanSportThrowKickLeft: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["kickLeft"]
> = AutoMovieMotionHumanActionRow.of(
  "kickLeft",
  kickBall,
  HUMAN_THROWCATCH_KICK_LEFT,
);
