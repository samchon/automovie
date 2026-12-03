import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Finite ordered world-space subject box in metres, supplied by its numerical
 * owner. Zero extent is permitted; framing uses a conventional minimum
 * neighbourhood radius.
 */
export interface IAutoMovieRenderViewerSubjectBounds {
  /** Lower world corner, in metres. */
  min: IAutoMovieVector3;

  /** Upper world corner, in metres. */
  max: IAutoMovieVector3;
}
