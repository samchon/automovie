import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurface as IHumanPropSweepCollidersSurface } from "./ISurface";

/**
 * Read a collider's surface at its point nearest a flight segment, at seconds
 * since the sweep's zero.
 */
export type Surface = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  t: number,
) => IHumanPropSweepCollidersSurface;
