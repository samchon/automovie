import type { IAutoMovieMotionHumanStrikingQuality } from "@automovie/interface";

/** Return whether the declared contact keeps the staged path on the first surface. */
export function stopsStrikingPathAtSurface(
  accuracy: IAutoMovieMotionHumanStrikingQuality.Accuracy | undefined,
): boolean {
  return accuracy !== "graze" && accuracy !== "miss";
}
