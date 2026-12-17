import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import type { IReachDisc } from "./IReachDisc";

export function nearestInDisc(
  { center, radius }: IReachDisc,
): IAutoMovieVector3 {
  const distance: number = AutoMovieCoreVector3.length(center);
  return distance <= radius
    ? ZERO
    : AutoMovieCoreVector3.scale(center, (distance - radius) / distance);
}
