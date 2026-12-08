import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The carried point's place about the hip axis: its part along the axis,
 * its part across it (both from the axis's point).
 */
export interface IArmAbout {
  along: IAutoMovieVector3;
  across: IAutoMovieVector3;
}
