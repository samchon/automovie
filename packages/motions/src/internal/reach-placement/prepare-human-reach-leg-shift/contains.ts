import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReachDisc } from "./IReachDisc";

export function contains(disc: IReachDisc, point: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(disc.center, point) <= disc.radius;
}
