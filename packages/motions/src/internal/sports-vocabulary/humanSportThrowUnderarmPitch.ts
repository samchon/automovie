import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_UNDERARM_PITCH } from "./presets/HUMAN_THROWCATCH_UNDERARM_PITCH";

/*
 * A softball pitch or a bowling delivery: underarm. The windmill is not
 * planned. Underarm: release 40 degrees after a 0.45 s windup. A farther
 * target is a faster throw.
 */
export const humanSportThrowUnderarmPitch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["underarmPitch"]
> = AutoMovieMotionHumanActionRow.of(
  "underarmPitch",
  throwObject,
  HUMAN_THROWCATCH_UNDERARM_PITCH,
);
