import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_CRICKET_BOWL } from "./presets/HUMAN_THROWCATCH_CRICKET_BOWL";

/*
 * A high cricket release directed toward the authored pitch bounce. Release 4
 * degrees below the horizontal after a 0.42 s windup. A farther target is a
 * faster throw.
 */
export const humanSportThrowCricketBowl: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["cricketBowl"]
> = AutoMovieMotionHumanActionRow.of(
  "cricketBowl",
  throwObject,
  HUMAN_THROWCATCH_CRICKET_BOWL,
);
