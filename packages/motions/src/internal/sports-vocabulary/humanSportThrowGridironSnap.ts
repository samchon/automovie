import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_GRIDIRON_SNAP } from "./presets/HUMAN_THROWCATCH_GRIDIRON_SNAP";

/*
 * Gridiron snap from a folded stance. Release 22 degrees after a 0.24 s
 * windup. A farther target is a faster throw.
 */
export const humanSportThrowGridironSnap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["gridironSnap"]
> = AutoMovieMotionHumanActionRow.of(
  "gridironSnap",
  throwObject,
  HUMAN_THROWCATCH_GRIDIRON_SNAP,
);
