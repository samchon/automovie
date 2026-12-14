import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The point a limb track asks for over its action interval.
 */
export interface IAuthoredLimbPoint extends AutoMovieCoreKeyframeSearch.IInterval {
  /** The point at an action second. */
  point: (t: number) => IAutoMovieVector3;
}
