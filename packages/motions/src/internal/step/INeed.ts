import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A measured reach before the stance translates its shoulder or hip.
 */
export interface INeed {
  root: IAutoMovieVector3;
  target: IAutoMovieVector3;
  reach: number;
  /** A point carried by the same body moves with the limb root. */
  carried?: boolean;
}
