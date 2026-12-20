import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderSelectPlacedChecksTrack } from "./IAutoMovieRenderSelectPlacedChecksTrack";

/** Continuous tracks evaluated across the film's cut. */
export interface IAutoMovieRenderSelectPlacedChecksContinuity {
  /** Retained production borrowed for the entire observation. */
  readonly production: IAutoMovieProductionReader;
  /** Deliberate breaks in authored takes. */
  readonly discontinuities?: IAutoMovieClassifyPlaybackBoundary.IProps["discontinuities"];
  /** Tracks to check. */
  readonly tracks: readonly IAutoMovieRenderSelectPlacedChecksTrack[];
}
