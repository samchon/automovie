import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { kickBall } from "../../ballStrike/internal/kickBall";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_THROWCATCH_KICK_RIGHT } from "./presets/HUMAN_THROWCATCH_KICK_RIGHT";

/*
 * A football pass, shot, cross or punt with the right foot; the composition
 * gives the ball and where it goes.
 */
export const humanSportThrowKickRight: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["kickRight"]
> = AutoMovieMotionHumanActionRow.of(
  "kickRight",
  kickBall,
  HUMAN_THROWCATCH_KICK_RIGHT,
);
