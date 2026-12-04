import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_SOFTBALL_WINDMILL } from "./presets/HUMAN_THROWCATCH_SOFTBALL_WINDMILL";

/*
 * A fastpitch softball delivery with an underhand windmill. Release 2 degrees
 * after a 0.64 s windup. A farther target is a faster throw.
 */
export const humanSportThrowSoftballWindmill: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["softballWindmill"]
> = AutoMovieMotionHumanActionRow.of(
  "softballWindmill",
  throwObject,
  HUMAN_THROWCATCH_SOFTBALL_WINDMILL,
);
