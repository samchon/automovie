import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_GRIDIRON_PASS } from "./presets/HUMAN_THROWCATCH_GRIDIRON_PASS";

/*
 * Overarm gridiron pass. Release 17 degrees after a 0.45 s windup. A farther
 * target is a faster throw.
 */
export const humanSportThrowGridironPass: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["gridironPass"]
> = AutoMovieMotionHumanActionRow.of(
  "gridironPass",
  throwObject,
  HUMAN_THROWCATCH_GRIDIRON_PASS,
);
