import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

/** The fraction of a declared interval an output second lies at. */
export function worldRootPhaseOf(
  interval: IAutoMovieRetainedWorldRootComparison.IPhaseInterval,
  seconds: number,
): number {
  return (seconds - interval.from) / (interval.to - interval.from);
}
