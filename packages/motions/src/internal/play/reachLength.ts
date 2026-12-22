import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanReachTiming,
} from "@automovie/interface";

/**
 * The phase length of one travel: the authored time over the reach the compiler
 * measures, or the measured law itself when none is authored.
 */
export function reachLength(
  authored: IAutoMovieMotionHumanReachTiming | undefined,
  measured: IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport,
): IAutoMovieMotionHumanPhases.Length {
  if (authored === undefined) return measured;
  return typeof authored === "number"
    ? authored
    : { type: "transport", reach: measured.reach, pace: authored };
}
