import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A goal's needed step and its horizontal direction from the entry root.
 */
export interface INeed {
  step: number;
  direction: IAutoMovieVector3;
}
