import type {
  IAutoMovieBuildupState,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";

/**
 * One completed stage of a build-up, with the colours its present parts take
 * and the legend that names them.
 */
export interface ICaptureStage {
  /** The engine's resolved build-up state at this stage. */
  state: IAutoMovieBuildupState;

  /** The request's hides, then every part absent at this stage. */
  hide: string[];

  /** The stage colours, then the request's own colours. */
  color: IAutoMovieInspectionColorAssignment[];

  /**
   * The stage labels and colour names, ready for a coloured cell's caption.
   */
  legend: string;
}
