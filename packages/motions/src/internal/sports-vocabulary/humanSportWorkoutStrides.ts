import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { run } from "../../lexicon/internal/run";

/*
 * Strides: a run at an easy fast pace to the place the composition gives.
 */
export const humanSportWorkoutStrides: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["strides"]
> = AutoMovieMotionHumanActionRow.of("strides", run, { pace: "run" });
