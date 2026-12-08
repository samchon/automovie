import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * An episode while its end and worst witness can still advance.
 */
export type IMutableEpisode = {
  -readonly [K in keyof IAutoMovieInspectionDiagnostics.IEpisode]: IAutoMovieInspectionDiagnostics.IEpisode[K];
};
