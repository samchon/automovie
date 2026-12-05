import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { jump } from "./jump";

/**
 * A box jump: a jump onto a box, landing on its top. The composition gives
 * `to` as the top's place with its height as `y`, `on` as the box's prop, and
 * an `apex` above the climb.
 */
export const humanSportThrowBoxJump: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["boxJump"]
> = AutoMovieMotionHumanActionRow.of("boxJump", jump, {});
