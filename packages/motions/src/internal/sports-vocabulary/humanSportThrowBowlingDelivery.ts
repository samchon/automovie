import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { throwObject } from "../../throwing/internal/throwObject";
import { HUMAN_BOWLING_DELIVERY } from "./presets/HUMAN_BOWLING_DELIVERY";

/*
 * The low delivery of a one-handed ten-pin bowling approach. Release 1 degree
 * below the horizontal after a 0.58 s windup, along the lane. A farther
 * target is a faster throw.
 */
export const humanSportThrowBowlingDelivery: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["bowlingDelivery"]
> = AutoMovieMotionHumanActionRow.of(
  "bowlingDelivery",
  throwObject,
  HUMAN_BOWLING_DELIVERY,
);
