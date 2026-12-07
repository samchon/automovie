import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

export function captureFindingEpisodeExtent(
  episode: IAutoMovieInspectionDiagnostics.IEpisode,
): IAutoMovieInspectionDiagnostics.IInterval {
  const first: number = episode.first.time.filmTime;
  const worst: number = episode.worst.time.filmTime;
  const last: number = episode.last.filmTime;
  return {
    start: Math.min(first, worst, last),
    end: Math.max(first, worst, last),
  };
}
