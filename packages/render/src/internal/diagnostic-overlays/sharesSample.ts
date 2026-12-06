import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Both records join consecutive samples of one scope, so they share a sample
 * exactly when their clock intervals meet. The film clock dates every sample,
 * including an off-grid one without an output frame. The first witness can
 * precede its enclosing sample but lies after the sample before it, so it
 * still bounds the episode's first sample from below.
 */
export function sharesSample(
  range: IAutoMovieInspectionDiagnostics.ICoverageRange,
  episode: IAutoMovieInspectionDiagnostics.IEpisode,
): boolean {
  return (
    episode.first.time.filmTime <= range.last.filmTime &&
    episode.last.filmTime >= range.first.filmTime
  );
}
