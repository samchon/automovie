import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The point a limb track asks for over its action interval.
 */
export interface IAuthoredLimbPoint extends AutoMovieEngineKeyframeSearch.IInterval {
  /** The point at an action second. */
  point: (t: number) => IAutoMovieVector3;
}
