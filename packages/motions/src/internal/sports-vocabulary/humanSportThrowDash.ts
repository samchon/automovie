import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { run } from "../../lexicon/internal/run";

/*
 * A sprint: the acceleration out of the start, a base run or a run-up, at
 * sprint pace. The `sprint` run: about 6.8 m/s at the reference hip
 * (IAutoMovieMotionHumanRun.IParams.pace); a start, a charge or a
 * finish.
 */
export const humanSportThrowDash: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportThrow"]["dash"]
> = AutoMovieMotionHumanActionRow.of("dash", run, { pace: "sprint" });
