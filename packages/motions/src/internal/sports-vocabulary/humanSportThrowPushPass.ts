import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_THROWCATCH_PUSH_PASS } from "./presets/HUMAN_THROWCATCH_PUSH_PASS";

/*
 * A one-hand push pass, a free throw or a shot put (the two-hand chest and
 * bounce passes are `ballSport` kinds `chestPass` and `bouncePass`): a push
 * from before the chest. The leap of a jump shot and the glide of a shot put
 * are not planned. Toss: release 50 degrees after a 0.35 s windup. A farther
 * target is a faster throw.
 */
export const humanSportThrowPushPass: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["pushPass"]
> = AutoMovieMotionHumanActionRow.of(
  "pushPass",
  throwObject,
  HUMAN_THROWCATCH_PUSH_PASS,
);
