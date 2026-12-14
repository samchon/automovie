import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachDisc } from "./IReachDisc";

export function contains(disc: IReachDisc, point: IAutoMovieVector3): boolean {
  return AutoMovieCoreVector3.distance(disc.center, point) <= disc.radius;
}
