import type { IAutoMovieMotionPhases } from "@automovie/interface";

/** Read the elapsed seconds between two named clock instants. */
export function readHumanPhaseSpan<Instant extends string>(
  phases: IAutoMovieMotionPhases<Instant>,
  start: NoInfer<Instant>,
  end: NoInfer<Instant>,
): number {
  return phases.time(end) - phases.time(start);
}
