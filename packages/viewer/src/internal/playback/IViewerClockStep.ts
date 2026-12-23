import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** The second to place now and the clock that continues from it. */
export interface IViewerClockStep extends IAutoMovieCompilerFilm.IPlayback {
  /** Whether a looping clock passed its end during this step. */
  readonly wrapped: boolean;
}
