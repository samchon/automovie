import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_RUGBY_PASS } from "./presets/HUMAN_THROWCATCH_RUGBY_PASS";

/*
 * Rugby pass with a two-hand release to the receiver's mark. Release 18
 * degrees after a 0.3 s windup. A farther target is a faster throw.
 */
export const humanSportThrowRugbyPass: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["rugbyPass"]
> = AutoMovieMotionHumanActionRow.of(
  "rugbyPass",
  throwObject,
  HUMAN_THROWCATCH_RUGBY_PASS,
);
